import React, { useState } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LedgerTable from '@/components/treasury/LedgerTable';
import NewLedgerInvoice from '@/components/treasury/NewLedgerInvoice';
import LedgerInvoiceDetail from '@/components/treasury/LedgerInvoiceDetail';
import RecordInvoicePayment from '@/components/treasury/RecordInvoicePayment';
import { bucketIndex, bucketNames, invoiceStatus, lateDays } from '@/components/treasury/invoiceData';
import useInvoiceAgingDay from '@/components/treasury/useInvoiceAgingDay';
import { money } from '@/components/treasury/ledgerData';

export default function LedgerInvoices({ data, team, request, demo }) {
  const [view, setView] = useState(null);
  const client = useQueryClient(), day = useInvoiceAgingDay();
  const queryKey = [...team.queryKey, 'invoices'];
  const totals = useQuery({ queryKey: [...queryKey, 'aging', day], queryFn: () => request('ar_summary', { day }), gcTime: 0, retry: false });
  const invoices = useInfiniteQuery({ queryKey: [...queryKey, 'register'], initialPageParam: null, gcTime: 0, retry: false, queryFn: ({ pageParam }) => request('invoices', { cursor: pageParam }), getNextPageParam: page => page.has_more ? page.next_cursor : undefined });
  const refresh = () => client.invalidateQueries({ queryKey: team.queryKey });
  const revenue = data.chart.filter(a => a.account_group === 'Revenue / Support' && a.normal_balance === 'Credit');
  const buckets = totals.data?.buckets;
  const records = invoices.data?.pages.flatMap(page => page.items) ?? [];
  const active = records.find(row => row.id === view?.invoice?.id) || view?.invoice;
  const rows = records.map(item => {
    const days = lateDays(item.due_date, day);
    return { id: item.id, cells: [item.invoice_number, item.client_name, item.due_date, invoiceStatus(item, day), item.balance_cents ? bucketNames[bucketIndex(days)] : '—', money(item.total_cents), money(item.balance_cents),
      <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => setView({ type: 'detail', invoice: item })}>View invoice</Button>{team.canUpdate && item.balance_cents > 0 && !item.pending_journal_id && <Button size="sm" variant="outline" onClick={() => setView({ type: 'payment', invoice: item })}>Record payment</Button>}</div>] };
  });
  return <div className="space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-heading text-xl font-semibold">Invoices &amp; Receivables</h3><p className="text-sm text-muted-foreground">USD balances aged by due date, as of {day}.</p></div>{team.canUpdate && <Button disabled={!data.projects.length || !revenue.length} onClick={() => setView({ type: 'new' })}>New Invoice</Button>}</div>
    {team.canUpdate && (!data.projects.length || !revenue.length) && <p className="text-sm text-muted-foreground">Add a cost center and a credit revenue account before issuing invoices.</p>}
    {totals.isError ? <p role="alert">Could not load aging totals. <Button variant="outline" onClick={() => totals.refetch()}>Retry</Button></p> : <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">{['Total Open AR', ...bucketNames].map((name, i) => <div key={name} className="border border-border bg-card px-4 py-3"><dt className="text-sm text-muted-foreground">{name}</dt><dd className="font-heading text-xl font-semibold tabular-nums">{buckets ? money(i ? buckets[i - 1] : buckets.reduce((sum, n) => sum + n, 0)) : '…'}</dd></div>)}</dl>}
    {invoices.isPending ? <p role="status">Loading invoices…</p> : !invoices.data ? <p role="alert">Could not load invoices. <Button variant="outline" onClick={() => invoices.refetch()}>Retry</Button></p> : <LedgerTable headers={['Invoice #', 'Client / payer', 'Due date', 'Status', 'Aging', 'Total', 'Balance due', 'Actions']} rows={rows} empty="No invoices have been issued yet." />}
    {invoices.hasNextPage && <Button variant="outline" disabled={invoices.isFetchingNextPage} onClick={() => invoices.fetchNextPage()}>{invoices.isFetchingNextPage ? 'Loading…' : invoices.isFetchNextPageError ? 'Retry next page' : 'Load more'}</Button>}
    {view?.type === 'new' && <NewLedgerInvoice data={data} demo={demo} revenue={revenue} issuer={team.issuer} request={request} close={() => setView(null)} saved={invoice => { refresh(); setView({ type: 'detail', invoice }); }} />}
    {view?.type === 'detail' && <LedgerInvoiceDetail invoice={active} team={team} request={request} demo={demo} refresh={refresh} close={() => setView(null)} pay={() => setView({ type: 'payment', invoice: active })} />}
    {view?.type === 'payment' && <RecordInvoicePayment invoice={view.invoice} request={request} refresh={refresh} close={() => setView(null)} />}
  </div>;
}