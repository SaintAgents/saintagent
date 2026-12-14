import { errorResponse, validId } from '../../shared/ledgerTeamAccess.ts';

const approvals = ['Draft', 'Pending Dual-Sign', 'Approved', 'Verified', 'Rejected'];
const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

export async function ledgerAudit(store, scope, fields) {
  const { from, to, budgetId, accountId, approval, cursor } = fields;
  if (fields.missingReceipts != null && typeof fields.missingReceipts !== 'boolean') return errorResponse('Check the receipt filter.', 400);
  if ((from && !date(from)) || (to && !date(to)) || (from && to && from > to) || (budgetId && !validId(budgetId)) || (accountId && !validId(accountId)) || (approval && !approvals.includes(approval)) || (cursor != null && (typeof cursor !== 'string' || cursor.length > 5000))) return errorResponse('Check the audit filters.', 400);
  const query = { ...scope, ar_staging: { $ne: true } };
  if (from || to) query.transaction_date = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  if (budgetId) query.budget_id = budgetId;
  if (accountId) query.account_id = accountId;
  if (fields.missingReceipts) Object.assign(query, { direction: 'Outflow', approval: { $ne: 'Rejected' }, $or: [{ receipt_ref: '' }, { receipt_ref: { $exists: false } }] });
  if (approval) query.approval = approval;
  const page = await store.entry.filter(query, { sort: '-transaction_date', limit: fields.reviewPage === true ? 20 : 200, ...(cursor ? { cursor } : {}) });
  const codes = async (entity, key) => {
    const ids = [...new Set(page.items.map(row => row[key]).filter(Boolean))];
    if (!ids.length) return new Map();
    const { items } = await entity.filter({ ...scope, id: { $in: ids } }, { limit: 200 });
    return new Map(items.map(row => [row.id, row.code]));
  };
  const [budgets, accounts] = await Promise.all([codes(store.budget, 'budget_id'), codes(store.account, 'account_id')]);
  const items = page.items.map(row => [row.id, row.transaction_date, budgets.get(row.budget_id) || row.budget_id, accounts.get(row.account_id) || row.account_id, row.direction, row.counterparty, row.memo || '', row.amount_cents / 100, row.approval, row.receipt_ref || '']);
  return Response.json({ items, has_more: page.has_more, next_cursor: page.next_cursor });
}

export async function ledgerReview(store, scope, core) {
  const end = new Date();
  const start = new Date(end.getTime() - 29 * 86400000).toISOString().slice(0, 10);
  const today = end.toISOString().slice(0, 10);
  const [budgets, spend, draft, pending, missingReceipts] = await Promise.all([
    store.budget.filter(scope, { sort: 'code', limit: 100 }),
    store.entry.aggregate({ query: { ...scope, direction: 'Outflow', approval: { $in: ['Approved', 'Verified'] }, transaction_date: { $gte: start, $lte: today } }, groupBy: 'budget_id', sum: ['amount_cents'], limit: 100 }),
    store.entry.count({ ...scope, approval: 'Draft', ar_staging: { $ne: true } }),
    store.entry.count({ ...scope, approval: 'Pending Dual-Sign' }),
    store.entry.count({ ...scope, direction: 'Outflow', approval: { $ne: 'Rejected' }, $or: [{ receipt_ref: '' }, { receipt_ref: { $exists: false } }] }),
  ]);
  const totals = new Map(spend.rows.map(r => [r.budget_id, Number(r.sum_amount_cents) || 0]));
  const centers = budgets.items.map((r, i) => ({ label: `Center ${i + 1}`, name: r.name, code: r.code, allocated: r.budget_cents / 100, spent: (totals.get(r.id) || 0) / 100 }));
  const facts = { start, today, draft, pending, missingReceipts, centers };
  if (!centers.length && !draft && !pending && !missingReceipts) return Response.json({ ...facts, advice: '' });
  const anonymous = centers.map(({ label, allocated, spent }) => ({ label, allocated, spent }));
  const advice = await core.InvokeLLM({ prompt: `Write up to four concise advisory sentences for a USD accounting ledger. Use only these aggregates: ${JSON.stringify({ draft, pending, missingReceipts, centers: anonymous })}. Spend is approved or verified outflow in the past 30 days, allocations are total budgets, not cash balances. Suggest reviewing receipts, approval queues and potentially reallocating only after verifying commitments and timing. Cite center aliases as provided; no absolute reallocation amounts, approvals, transfers, or claims of actions taken. Plain text only.` });
  return Response.json({ ...facts, advice });
}