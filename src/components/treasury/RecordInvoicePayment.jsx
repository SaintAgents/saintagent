import React, { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cents, errorText, localDay, methods } from '@/components/treasury/invoiceData';
import { money, tableField } from '@/components/treasury/ledgerData';

export default function RecordInvoicePayment({ invoice, request, close, refresh }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [attempted, setAttempted] = useState(false);
  const key = useRef(null);
  const save = async e => {
    e.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    values.amount_cents = cents(values.amount);
    delete values.amount;
    if (!(values.amount_cents > 0 && values.amount_cents <= invoice.balance_cents)) return setError('Enter an amount from $0.01 up to the balance due.');
    key.current ||= crypto.randomUUID();
    setBusy(true); setError(''); setAttempted(true);
    try {
      await request('record_invoice_payment', { recordId: invoice.id, values: { ...values, payment_key: key.current } });
      await refresh(); close();
    } catch (err) {
      await refresh();
      if ([400, 403, 404].includes(err?.response?.status)) { setAttempted(false); setError(errorText(err, 'Could not record the payment.')); }
      else setError(`${errorText(err, 'Could not confirm posting.')} Retry this payment or close to check the register before recording another.`);
    } finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={open => !open && !busy && close()}><DialogContent data-dark-contrast className="max-h-[85dvh] w-[min(94vw,31rem)] max-w-none overflow-y-auto">
    <DialogTitle>Record payment</DialogTitle><DialogDescription>{invoice.invoice_number} · Balance due {money(invoice.balance_cents)}. Logs money already received and posts an Inflow; it does not process a payment.</DialogDescription>
    <form onSubmit={save} className="space-y-3">
      <fieldset inert={busy || attempted ? '' : undefined} className="space-y-3">
        <label className="block text-sm">Amount (USD)<Input name="amount" type="number" min="0.01" max={invoice.balance_cents / 100} step="0.01" required defaultValue={(invoice.balance_cents / 100).toFixed(2)} /></label>
        <label className="block text-sm">Date received<Input name="transaction_date" type="date" required min={invoice.issue_date} max={localDay()} defaultValue={localDay()} /></label>
        <label className="block text-sm">Method<select name="payment_method" className={tableField}>{methods.map(method => <option key={method}>{method}</option>)}</select></label>
        <label className="block text-sm">Reference (optional)<Input name="receipt_ref" maxLength={240} /></label>
      </fieldset>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? 'Posting…' : attempted ? 'Retry same payment' : 'Record and post'}</Button>
    </form>
  </DialogContent></Dialog>;
}