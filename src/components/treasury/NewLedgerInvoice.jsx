import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import InvoiceLineItems, { emptyLine } from '@/components/treasury/InvoiceLineItems';
import InvoicePreview from '@/components/treasury/InvoicePreview';
import { cents, errorText, localDay, shiftDay, terms } from '@/components/treasury/invoiceData';
import { money, tableField } from '@/components/treasury/ledgerData';

export default function NewLedgerInvoice({ data, revenue, issuer, request, close, saved, demo }) {
  const [form, setForm] = useState({ client_name: '', client_email: '', issue_date: localDay(), terms: 'Net 30', budget_id: '', account_id: '', notes: '' });
  const [lines, setLines] = useState(() => [emptyLine()]);
  const [preview, setPreview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const set = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));
  const line_items = lines.map(({ description, quantity, price }) => ({ description: description.trim(), quantity: Number(quantity), unit_cents: cents(price), line_cents: Number(quantity) * cents(price) }));
  const total = line_items.reduce((sum, item) => sum + item.line_cents, 0);
  const due = shiftDay(form.issue_date, terms[form.terms]);
  const review = e => { e.preventDefault(); setError('');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return setError('Choose a valid issue date for these terms.');
    if (!form.client_name.trim() || !line_items.every(row => row.description && Number.isSafeInteger(row.line_cents)) || !(total > 0 && total <= 100000000000000)) return setError('Enter a payer and complete the line items with a positive invoice total.');
    setPreview({ ...form, issuer, line_items, due_date: due, balance_cents: total, total_cents: total });
  };
  const issue = async () => { setBusy(true); setError('');
    try { const invoice = await request('create_invoice', { values: { ...form, line_items } }); saved(invoice); }
    catch (err) { setError(errorText(err, 'Could not create the invoice.')); }
    finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={open => !open && !busy && close()}><DialogContent className="max-h-[85dvh] w-[min(94vw,47rem)] max-w-none overflow-y-auto" data-dark-contrast>
    <DialogTitle>{preview ? 'Review invoice' : 'New invoice'}</DialogTitle><DialogDescription>{preview ? 'Issuing adds this invoice to receivables. It does not send an email.' : 'Build an itemized USD invoice.'}</DialogDescription>
    {preview ? <><InvoicePreview invoice={preview} demo={demo} /><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => { setPreview(null); setError(''); }}>Back to edit</Button><Button disabled={busy} onClick={issue}>{busy ? 'Issuing…' : 'Issue invoice'}</Button></div></> : <form onSubmit={review} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Client / payer<Input required maxLength={160} value={form.client_name} onChange={set('client_name')} /></label>
        <label className="text-sm">Billing email (optional)<Input type="email" maxLength={254} value={form.client_email} onChange={set('client_email')} /></label>
        <label className="text-sm">Issue date<Input required type="date" max="9999-12-31" value={form.issue_date} onChange={set('issue_date')} /></label>
        <label className="text-sm">Payment terms<select className={tableField} value={form.terms} onChange={set('terms')}>{Object.keys(terms).map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Project / cost center<select className={tableField} required value={form.budget_id} onChange={set('budget_id')}><option value="">Select cost center</option>{data.projects.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
        <label className="text-sm">Revenue account code<select className={tableField} required value={form.account_id} onChange={set('account_id')}><option value="">Select revenue account</option>{revenue.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
      </div>
      <InvoiceLineItems lines={lines} setLines={setLines} />
      <label className="text-sm">Notes or payment instructions (optional)<textarea className={tableField} maxLength={1500} value={form.notes} onChange={set('notes')} /></label>
      <p className="font-semibold">Total: {money(Number.isFinite(total) ? total : 0)} · Due: {due || '—'}</p><Button type="submit">Preview invoice</Button>
    </form>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
  </DialogContent></Dialog>;
}