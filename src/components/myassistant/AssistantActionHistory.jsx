import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

const labels = { proposed: 'Proposed · not saved', applying: 'Approval received · awaiting result', completed: 'Completed · bio saved', failed: 'Failed · not saved', unconfirmed: 'Unconfirmed · check your profile before retrying', cancelled: 'Cancelled · not saved' };
export default function AssistantActionHistory({ userId }) {
  const history = useInfiniteQuery({ queryKey: ['assistant-actions', userId], initialPageParam: undefined,
    queryFn: ({ pageParam }) => base44.entities.AssistantActionLog.filter({ user_id: userId }, { sort: '-created_date', limit: 15, cursor: pageParam }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined });
  return <section className="space-y-3 p-4 text-sm">
    <h3 className="font-semibold">Recent assistant actions</h3>
    {history.isPending && <p role="status">Loading actions…</p>}
    {history.isError && <Button onClick={() => history.refetch()}>Retry loading actions</Button>}
    {history.isSuccess && !history.data.pages[0]?.items.length && <p>No actions have been proposed yet.</p>}
    {history.data?.pages.flatMap(page => page.items).map(item => <div className="border-t pt-2" key={item.id}>
      <p className="font-medium">Profile → Bio</p><p>{labels[item.status]}</p><p className="text-muted-foreground">{new Date(item.updated_date).toLocaleString()}</p>
    </div>)}
    {history.hasNextPage && <Button disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>Load more</Button>}
  </section>;
}