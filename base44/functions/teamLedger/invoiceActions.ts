import { errorResponse, validId } from '../../shared/ledgerTeamAccess.ts';
import { invoiceInput, shiftDate, validDate } from './invoiceInput.ts';
import { invoicePayments } from './invoicePayments.ts';

export const invoiceActions = ['invoices', 'ar_summary', 'create_invoice', 'invoice_payments', 'record_invoice_payment', 'finish_invoice_payment'];
export async function handleInvoices({ entities, store, scope, journalScope, issuer, fields, canUpdate }) {
  const invoices = entities.LedgerInvoice;
  const { action, cursor, values } = fields;
  if (cursor != null && (typeof cursor !== 'string' || cursor.length > 5000)) return errorResponse('Invalid page.', 400);
  if (action === 'invoices') return Response.json(await invoices.filter({ scope }, { sort: '-created_date', limit: 25, ...(cursor ? { cursor } : {}) }));
  if (action === 'ar_summary') {
    const day = fields.day;
    if (!validDate(day) || Math.abs(Date.parse(day) - Date.now()) > 172800000) return errorResponse('Invalid aging date.', 400);
    const a = shiftDate(day, -30), b = shiftDate(day, -60);
    const ranges = [{ $gte: day }, { $lt: day, $gte: a }, { $lt: a, $gte: b }, { $lt: b }];
    const buckets = await Promise.all(ranges.map(async due_date => {
      const result = await invoices.aggregate({ query: { scope, due_date, balance_cents: { $gt: 0 } }, sum: ['balance_cents'] });
      return Number(result.rows[0]?.sum_balance_cents ?? 0);
    }));
    return Response.json({ buckets });
  }
  if (action === 'create_invoice') {
    if (!canUpdate) return errorResponse('You need update permission to create invoices.', 403);
    const input = invoiceInput(values);
    if (!input || !validId(values.budget_id) || !validId(values.account_id)) return errorResponse('Check the invoice fields, line items, cost center and revenue account.', 400);
    const [[budget], [account]] = await Promise.all([
      store.budget.filter({ ...journalScope, id: values.budget_id }, '-created_date', 1),
      store.account.filter({ ...journalScope, id: values.account_id, account_group: 'Revenue / Support', normal_balance: 'Credit' }, '-created_date', 1),
    ]);
    if (!budget || !account) return errorResponse('Select a cost center and revenue account from this ledger.', 400);
    const invoice_number = `INV-${input.issue_date.slice(0, 4)}-${crypto.randomUUID().slice(0, 13).replace('-', '').toUpperCase()}`;
    return Response.json(await invoices.create({ ...input, scope, invoice_number, issuer, budget_id: budget.id, account_id: account.id }));
  }
  return await invoicePayments({ invoices, store, scope, journalScope, fields, canUpdate });
}