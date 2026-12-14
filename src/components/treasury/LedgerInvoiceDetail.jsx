import React, { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import InvoicePreview from '@/components/treasury/InvoicePreview';
import LedgerTable from '@/components/treasury/LedgerTable';
import { errorText } from '@/components/treasury/invoiceData';
import { money } from '@/components/treasury/ledgerData';

export default function LedgerInvoiceDetail({ invoice, team, request, refresh, close, pay, demo }) {
  const payments = useInfiniteQuery({ queryKey: [...team.queryKey, 'payments', invoice.id], initialPageParam: null, gcTime: 0, retry: false, queryFn: ({ pageParam }) => request('invoice_payments', { recordId: invoice.id, cursor: pageParam }), getNextPageParam: page => page.has_more ? page.next_cursor : undefined });
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const finish = async () => {
    setBusy(true); setError('');
    try { await request('finish_invoice_payment', { recordId: invoice.id }); await refresh(); }
    catch (err) { setError(errorText(err, 'Could not finish posting. Retry to use the existing payment, not a new one.')); }
    finally { setBusy(false); }
  };
  const rows = payments.data?.pages.flatMap(page => page.items.map(item => ({ id: item.id, cells: [item.transaction_date, item.payment_method, item.receipt_ref || '—', money(item.amount_cents), item.id.slice(-10).toUpperCase()] }))) ?? [];
  return <Dialog open onOpenChange={open => !open && !busy && close()}><DialogContent data-dark-contrast className="max-h-[85dvh] w-[min(94vw,47rem)] max-w-none overflow-y-auto">
    <DialogTitle>{invoice.invoice_number}</DialogTitle><DialogDescription>Printable invoice and posted payment history.</DialogDescription>
    {invoice.pending_journal_id && <div role="status" className="space-y-2 border border-border px-3 py-2"><p>A payment is recorded against the balance but still needs its General Ledger posting confirmed.</p>{team.canUpdate && <Button disabled={busy} onClick={finish}>{busy ? 'Confirming…' : 'Finish posting'}</Button>}{error && <p role="alert">{error}</p>}</div>}
    <InvoicePreview invoice={invoice} demo={demo} />
    <h3 className="font-semibold">Posted payments</h3>
    {payments.isPending ? <p role="status">Loading payments…</p> : !payments.data ? <p role="alert">Could not load payments. <Button variant="outline" onClick={() => payments.refetch()}>Retry</Button></p> : <LedgerTable headers={['Received', 'Method', 'Reference', 'Amount', 'Ledger entry']} rows={rows} empty="No payments posted yet." />}
    {payments.hasNextPage && <Button variant="outline" disabled={payments.isFetchingNextPage} onClick={() => payments.fetchNextPage()}>{payments.isFetchNextPageError ? 'Retry next page' : 'More payments'}</Button>}
    {team.canUpdate && !invoice.pending_journal_id && invoice.balance_cents > 0 && <div><Button onClick={pay}>Record payment</Button></div>}
  </DialogContent></Dialog>;
}