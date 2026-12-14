import { errorResponse, findRecord, validId } from '../../shared/ledgerTeamAccess.ts';
import { ledgerInput, date } from './ledgerInput.ts';

export async function listVendors(store, scope) {
  const today = new Date().toISOString().slice(0, 10);
  const [vendors, spend] = await Promise.all([
    store.vendor.filter({ scope }, { limit: 100, sort: 'name' }),
    store.entry.aggregate({ query: { scope, direction: 'Outflow', vendor_id: { $exists: true }, approval: { $in: ['Approved', 'Verified'] }, transaction_date: { $gte: `${today.slice(0, 4)}-01-01`, $lte: today } }, groupBy: 'vendor_id', sum: ['amount_cents'], limit: 100 }),
  ]);
  const totals = new Map(spend.rows.map(row => [row.vendor_id, Number(row.sum_amount_cents) || 0]));
  return Response.json({ items: vendors.items.map(({ id, name, category, cadence, amount_cents, next_due, end_date }) => ({ id, name, category, cadence, amount_cents, next_due, end_date, ytd: totals.get(id) || 0 })) });
}

export async function saveVendor(store, scope, recordId, values) {
  const { name, category, cadence, amount_cents, next_due, end_date } = values ?? {};
  if (typeof name !== 'string' || !name.trim() || name.length > 160 || !['Counsel', 'Contractor', 'Cloud / AI', 'Other'].includes(category) || !['None', 'Monthly', 'Quarterly', 'Annually'].includes(cadence)) return errorResponse('Check the vendor name, category, and cadence.', 400);
  const scheduled = cadence !== 'None';
  if (scheduled && (!Number.isSafeInteger(amount_cents) || amount_cents <= 0 || amount_cents > 100000000000000 || !date(next_due) || (end_date && (!date(end_date) || end_date < next_due)))) return errorResponse('Recurring obligations need a positive amount and valid dates.', 400);
  const input = { name: name.trim(), category, cadence, amount_cents: scheduled ? amount_cents : 0, next_due: scheduled ? next_due : '', end_date: scheduled && end_date ? end_date : '' };
  if (recordId != null) {
    if (!validId(recordId) || (await findRecord(store.vendor, recordId))?.scope !== scope) return errorResponse('Vendor not found in this ledger.', 404);
    await store.vendor.update(recordId, input);
  } else {
    if (await store.vendor.count({ scope }) >= 100) return errorResponse('A ledger can hold at most 100 vendors.', 409);
    await store.vendor.create({ ...input, scope });
  }
  return Response.json({ ok: true });
}

export async function submitExpense(store, scope, values) {
  const { vendor_id, expense_kind, receipt_ref } = values ?? {};
  if (!validId(vendor_id) || !['Expense', 'Reimbursement'].includes(expense_kind) || typeof receipt_ref !== 'string' || !receipt_ref.trim()) return errorResponse('Choose a vendor and add a Doc Vault receipt reference.', 400);
  const vendor = await findRecord(store.vendor, vendor_id);
  if (vendor?.scope !== scope) return errorResponse('Vendor not found in this ledger.', 404);
  const input = await ledgerInput(store, scope, 'entry', { ...values, counterparty: vendor.name, direction: 'Outflow', approval: 'Draft' });
  if (!input) return errorResponse('Check the date, amount, cost center, and account.', 400);
  await store.entry.create({ ...input, scope, expense_kind, vendor_id });
  return Response.json({ ok: true });
}