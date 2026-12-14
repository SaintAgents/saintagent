import React, { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LedgerTable from '@/components/treasury/LedgerTable';
import { money } from '@/components/treasury/ledgerData';

const categories = [['Draft', 'Drafts', 'draft'], ['Pending Dual-Sign', 'Pending dual sign-off', 'pending'], ['receipts', 'Missing receipt references', 'missingReceipts']];
export default function LedgerReviewFlags({ request, result, queryKey }) {
  const [filter, setFilter] = useState('');
  const list = useInfiniteQuery({
    queryKey: [...queryKey, filter], enabled: !!filter, gcTime: 0, retry: false, refetchOnMount: 'always',
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => request('audit', { cursor: pageParam, reviewPage: true, ...(filter === 'receipts' ? { missingReceipts: true } : { approval: filter }) }),
    getNextPageParam: page => page.has_more ? page.next_cursor || undefined : undefined,
  });
  const rows = (list.data?.pages || []).flatMap(page => page.items).map(([id, date, cost, account, , counterparty, , usd, approval]) => ({ id, cells: [date, cost, account, counterparty, money(usd * 100), approval] }));
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">{categories.map(([key, label, count]) => <Button key={key} type="button" variant={filter === key ? 'default' : 'outline'} aria-pressed={filter === key} onClick={() => setFilter(filter === key ? '' : key)}>{label}: {result[count]}</Button>)}</div>
    {filter && (list.isPending ? <p role="status">Loading flagged entries…</p> : list.isError ? <p role="alert">Could not load flagged entries. <Button variant="outline" onClick={() => list.refetch()}>Retry</Button></p> : <LedgerTable headers={['Date', 'Cost Center', 'Account', 'Counterparty', 'Amount', 'Approval']} rows={rows} empty="No entries match this flag." />)}
    {filter && list.hasNextPage && <Button variant="outline" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? 'Loading…' : 'Load more entries'}</Button>}
  </div>;
}