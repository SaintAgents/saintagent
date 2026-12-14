import { errorResponse, validId } from '../../shared/ledgerTeamAccess.ts';
import { shiftDate, text, validDate } from './invoiceInput.ts';

export async function invoicePayments({ invoices, store, scope, journalScope, fields, canUpdate }) {
  if (!validId(fields.recordId)) return errorResponse('Choose an invoice.', 400);
  const [invoice] = await invoices.filter({ scope, id: fields.recordId }, '-created_date', 1);
  if (!invoice) return errorResponse('Invoice not found in this ledger.', 404);
  const key = { ...journalScope, invoice_id: invoice.id };
  if (fields.action === 'invoice_payments') {
    const page = await store.entry.filter({ ...key, ar_staging: { $ne: true } }, { sort: '-transaction_date', limit: 25, ...(fields.cursor ? { cursor: fields.cursor } : {}) });
    return Response.json({ ...page, items: page.items.map(({ id, transaction_date, amount_cents, payment_method, receipt_ref }) => ({ id, transaction_date, amount_cents, payment_method, receipt_ref })) });
  }
  if (!canUpdate) return errorResponse('You need update permission to record payments.', 403);
  const finish = async id => {
    await store.entry.updateMany({ ...key, id, ar_staging: true }, { $set: { approval: 'Approved', ar_staging: false } });
    const [posted] = await store.entry.filter({ ...key, id, ar_staging: false, approval: 'Approved' }, '-created_date', 1);
    if (!posted) return errorResponse('Posting could not be confirmed. Use Finish posting to retry.', 409);
    await invoices.updateMany({ scope, id: invoice.id, pending_journal_id: id }, { $set: { pending_journal_id: '' } });
    return Response.json({ ok: true, journal_id: id });
  };
  if (fields.action === 'finish_invoice_payment') return invoice.pending_journal_id ? await finish(invoice.pending_journal_id) : Response.json({ ok: true });
  const { amount_cents, transaction_date, payment_method, receipt_ref = '', payment_key } = fields.values ?? {};
  if (typeof payment_key !== 'string' || !/^[\da-f-]{36}$/i.test(payment_key) || !Number.isSafeInteger(amount_cents) || amount_cents < 1 || !validDate(transaction_date) || transaction_date < invoice.issue_date || transaction_date > shiftDate(new Date().toISOString().slice(0, 10), 1) || !['ACH', 'Wire', 'Card', 'Check', 'Stablecoin'].includes(payment_method) || text(receipt_ref, 240) === null) return errorResponse('Check the amount, method and payment date (on or after the issue date).', 400);
  const [prior] = await store.entry.filter({ ...key, payment_key, ar_staging: false }, '-created_date', 1);
  if (prior) return Response.json({ ok: true, journal_id: prior.id });
  if (invoice.pending_journal_id) {
    const [pending] = await store.entry.filter({ ...key, id: invoice.pending_journal_id, payment_key }, '-created_date', 1);
    return pending ? await finish(pending.id) : errorResponse('Finish posting the previous payment first.', 409);
  }
  if (amount_cents > invoice.balance_cents) return errorResponse('Payment exceeds the balance due.', 400);
  // Stage an invisible journal row, then claim it and reduce AR in one conditional write.
  const candidate = await store.entry.create({ ...key, payment_key, payment_method, ...(!journalScope.scope ? { ar_managed: true } : {}), ar_staging: true, budget_id: invoice.budget_id, account_id: invoice.account_id, direction: 'Inflow', counterparty: invoice.client_name, memo: `${invoice.invoice_number} · ${payment_method} payment`, receipt_ref: receipt_ref.trim(), approval: 'Draft', transaction_date, amount_cents });
  const claimed = await invoices.updateMany({ scope, id: invoice.id, pending_journal_id: '', balance_cents: invoice.balance_cents }, { $set: { pending_journal_id: candidate.id, balance_cents: invoice.balance_cents - amount_cents } });
  if (claimed.updated !== 1) {
    await store.entry.delete(candidate.id);
    return errorResponse('The invoice changed. Refresh before recording this payment again.', 409);
  }
  return await finish(candidate.id);
}