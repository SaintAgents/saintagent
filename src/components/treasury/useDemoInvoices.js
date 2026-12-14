import { useRef, useState } from 'react';
import { bucketIndex, lateDays, localDay, shiftDay, terms } from '@/components/treasury/invoiceData';

export const demoIssuer = 'Gaia Global Treasury (Demo)';
const paymentRow = (invoice, amount_cents, transaction_date, payment_method, receipt_ref, payment_key) => ({ id: `DEMO-${crypto.randomUUID().slice(0, 10)}`, invoice_id: invoice.id, payment_key, transaction_date, payment_method, receipt_ref, amount_cents, budget_id: invoice.budget_id, account_id: invoice.account_id, direction: 'Inflow', approval: 'Approved', counterparty: invoice.client_name, memo: `${invoice.invoice_number} · ${payment_method} payment` });
function populate() {
  const day = localDay();
  const samples = [['Example Research Consortium', 'Telemetry feasibility study', 'TECH', 25000, -14, 0], ['Example Pilot Partner', 'Platform onboarding', 'TECH', 15000, 17, 5000], ['Example Community Foundation', 'Community program sponsorship', 'PROG', 12500, 45, 0], ['Example Legal Partner', 'Compliance program support', 'LEGAL', 9000, 75, 0], ['Example Founding Patrons', 'Ecosystem sponsorship', 'OPS', 50000, 105, 50000]];
  const invoices = samples.map(([client_name, description, budget_id, dollars, age, paid], i) => ({ id: `demo-invoice-${i + 1}`, issuer: demoIssuer, invoice_number: `DEMO-INV-${i + 1}`, client_name, description, budget_id, account_id: '0', terms: 'Net 30', issue_date: shiftDay(day, -age - 30), due_date: shiftDay(day, -age), total_cents: dollars * 100, balance_cents: (dollars - paid) * 100, line_items: [{ description, quantity: 1, unit_cents: dollars * 100, line_cents: dollars * 100 }] }));
  const entries = invoices.filter(i => i.balance_cents < i.total_cents).map((i, index) => paymentRow(i, i.total_cents - i.balance_cents, shiftDay(day, -index * 7), index ? 'Wire' : 'ACH', `DEMO-RECEIPT-${index + 1}`));
  return { invoices, entries };
}
export default function useDemoInvoices() {
  const [state, setState] = useState(populate);
  const current = useRef(state);
  const save = next => { current.current = next; setState(next); };
  const request = async (action, fields = {}) => {
    const { invoices, entries } = current.current;
    const { values, recordId, day } = fields;
    const page = (rows, limit) => { const offset = Number(fields.cursor || 0); return { items: rows.slice(offset, offset + limit), has_more: rows.length > offset + limit, next_cursor: String(offset + limit) }; };
    if (action === 'invoices') return page(invoices, 25);
    if (action === 'ar_summary') {
      const buckets = [0, 0, 0, 0]; invoices.forEach(invoice => { buckets[bucketIndex(lateDays(invoice.due_date, day))] += invoice.balance_cents; }); return { buckets };
    }
    if (action === 'invoice_payments') return page(entries.filter(row => row.invoice_id === recordId), 25);
    if (action === 'create_invoice') {
      const total_cents = values.line_items.reduce((n, item) => n + item.line_cents, 0);
      const invoice = { ...values, id: crypto.randomUUID(), issuer: demoIssuer, invoice_number: `DEMO-INV-${invoices.length + 1}`, due_date: shiftDay(values.issue_date, terms[values.terms]), total_cents, balance_cents: total_cents };
      save({ invoices: [invoice, ...invoices], entries }); return invoice;
    }
    const invoice = invoices.find(row => row.id === recordId);
    if (entries.some(row => row.invoice_id === recordId && row.payment_key === values.payment_key)) return { ok: true };
    if (!invoice || !Number.isSafeInteger(values.amount_cents) || values.amount_cents <= 0 || values.amount_cents > invoice.balance_cents || values.transaction_date < invoice.issue_date) throw Object.assign(new Error('Check the payment date and outstanding balance.'), { response: { status: 400, data: { error: 'Check the payment date and outstanding balance.' } } });
    save({ invoices: invoices.map(row => row.id === recordId ? { ...row, balance_cents: row.balance_cents - values.amount_cents } : row), entries: [paymentRow(invoice, values.amount_cents, values.transaction_date, values.payment_method, values.receipt_ref, values.payment_key), ...entries] });
    return { ok: true };
  };
  return { entries: state.entries, request };
}