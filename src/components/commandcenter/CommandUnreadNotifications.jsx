import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { commandSources } from '@/components/commandcenter/commandSources';
import { commandDate } from '@/components/commandcenter/useCommandOverview';
import CommandRecordAction from '@/components/commandcenter/CommandRecordAction';

const activity = commandSources.find(source => source.id === 'activity');

export default function CommandUnreadNotifications({ user }) {
  const query = useInfiniteQuery({
    queryKey: ['command-unread-notifications', user.id, user.email],
    initialPageParam: null,
    queryFn: ({ pageParam }) => base44.entities.Notification.filter(activity.unreadCount(user), {
      sort: '-created_date', limit: 20, ...(pageParam ? { cursor: pageParam } : {}),
    }),
    getNextPageParam: page => page.has_more ? page.next_cursor ?? undefined : undefined,
    retry: false,
    staleTime: 60000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const rows = query.data?.pages.flatMap(page => page.items.map(activity.format)) ?? [];

  return <section id="cc-unread-notifications" className="cc-panel mb-3" data-tone="violet" aria-labelledby="cc-unread-heading">
    <header className="cc-panel-head"><h2 id="cc-unread-heading">Unread notifications</h2></header>
    <p className="px-3 pt-2">SaintAgent alerts not yet marked as read, newest first.</p>
    {query.isPending && <p className="cc-pad" role="status">Loading unread notifications…</p>}
    {query.isError && <div className="cc-pad cc-actions">
      <p role="alert">Couldn’t load {query.isFetchNextPageError ? 'more notifications' : 'unread notifications'}.</p>
      <button className="cc-control" type="button" disabled={query.isFetching} onClick={() => query.isFetchNextPageError ? query.fetchNextPage() : query.refetch()}>Try again</button>
    </div>}
    {!query.isPending && !query.isError && !rows.length && <p className="cc-pad">You have no unread notifications.</p>}
    {rows.length > 0 && <ul className="cc-rows max-h-80 overflow-y-auto" aria-label="Unread notifications, newest first" tabIndex={0}>
      {rows.map(item => <li key={item.id}>
        <small>{[commandDate(item.date), item.kind?.replaceAll('_', ' ')].filter(Boolean).join(' · ')}</small>
        {item.link ? <Link to={item.link}>{item.label}</Link> : <strong>{item.label}</strong>}
        {item.note && <p className="break-words">{item.note}</p>}
        {item.action && <CommandRecordAction row={item} />}
      </li>)}
    </ul>}
    {query.hasNextPage && !query.isError && <div className="cc-pad">
      <button className="cc-control" type="button" disabled={query.isFetching} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading more…' : 'Load more notifications'}</button>
    </div>}
  </section>;
}