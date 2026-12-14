import React from 'react';
import { systemConfirm } from '@/components/system/systemDialogs.js';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LedgerTable from '@/components/treasury/LedgerTable';
import LedgerDocRefs from '@/components/treasury/LedgerDocRefs';
import { money } from '@/components/treasury/ledgerData';

export default function LedgerSignOffQueue({ team, request, data }) {
  const client = useQueryClient();
  const queue = useInfiniteQuery({ queryKey: [...team.queryKey, 'sign-off'], initialPageParam: undefined, queryFn: ({ pageParam }) => request('review_queue', { cursor: pageParam }), getNextPageParam: page => page.has_more ? page.next_cursor : undefined, gcTime: 0, retry: false });
  const review = useMutation({ mutationFn: ({ id, action }) => request(action, { recordId: id }), onSuccess: () => client.invalidateQueries({ queryKey: team.queryKey }) });
  const rows = (queue.data?.pages || []).flatMap(page => page.items).map(row => ({ id: row.id, cells: [row.date, row.vendor, data.projects.find(p => p.id === row.budget)?.name || row.budget, data.chart.find(a => a.id === row.account)?.code || row.account, row.memo || '—', money(row.amount), <LedgerDocRefs value={row.receipt} />,  `${row.signatures} / 2`, <div className="flex flex-wrap gap-2">
    {row.canSign && <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ id: row.id, action: 'sign_dual' })}>Sign</Button>}
    {row.canReject && <Button size="sm" variant="outline" disabled={review.isPending} onClick={async () => { if (await systemConfirm('Reject this pending ledger entry?')) review.mutate({ id: row.id, action: 'reject_dual' }); }}>Reject</Button>}
    {!row.canSign && !row.canReject && 'View only'}
  </div>] }));
  return <div className="space-y-3 border-t border-border pt-4">
    <h4 className="font-semibold">Entries awaiting sign-off</h4>
    {queue.isPending ? <p role="status">Loading entries…</p> : queue.isError ? <p role="alert">Could not load the queue. <Button variant="outline" onClick={() => queue.refetch()}>Retry</Button></p> : <LedgerTable headers={['Date', 'Counterparty', 'Cost Center', 'Account', 'Memo', 'Amount', 'Receipt', 'Signatures', 'Review']} rows={rows} empty="No entries are waiting for sign-off." />}
    {queue.hasNextPage && <Button variant="outline" disabled={queue.isFetchingNextPage} onClick={() => queue.fetchNextPage()}>Load more</Button>}
    {review.isError && <p role="alert">{review.error?.response?.data?.error || 'Could not record the decision.'}</p>}
    {review.isSuccess && <p role="status">Review recorded.</p>}
  </div>;
}