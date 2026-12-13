import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { UserRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { memberSearchPath } from '@/components/search/useMemberSearch';

export function useOfflineMembers(filters, enabled = true) {
  return useInfiniteQuery({
    enabled,
    queryKey: ['offline-directory', filters],
    queryFn: async ({ pageParam }) => (await base44.functions.invoke('listOfflineMembers', { ...filters, cursor: pageParam })).data,
    initialPageParam: null,
    getNextPageParam: page => page.nextCursor ?? undefined,
    staleTime: 60_000,
    retry: false,
  });
}

export default function OfflineMembers({ filters }) {
  const query = useOfflineMembers(filters);
  return <OfflineMemberResults query={query} />;
}

export function OfflineMemberResults({ query, online = false, layout = 'grid', renderMember }) {
  const members = query.data?.pages.flatMap(page => page.items) ?? [];
  const total = query.data?.pages[0]?.total;
  const heading = online ? 'Online Now' : 'Offline';
  const label = online ? 'online' : 'offline';
  return <section aria-label={heading}>
    <div className="mb-4 flex items-center gap-2">
      <span className={online ? 'size-2.5 rounded-full bg-emerald-500' : 'size-2.5 rounded-full bg-muted-foreground'} aria-hidden="true" />
      <h2 className="text-lg font-semibold">{heading}</h2>
      {total !== undefined && <Badge variant="secondary">{total}</Badge>}
    </div>
    {query.isPending && <p role="status">Loading {label} members…</p>}
    {query.isError && !members.length && <div role="alert">{heading} members couldn’t be loaded. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></div>}
    {query.isSuccess && !members.length && <p>No {label} members match these filters.</p>}
    <div className={layout === 'list' ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
      {members.map(member => renderMember?.(member) ?? <article key={member.id} data-readable-surface className="flex min-w-0 items-center gap-3 rounded-xl border bg-card p-4 text-card-foreground">
        <Link to={member.publicCard ? `/Profile?member=${encodeURIComponent(member.publicCard)}` : memberSearchPath(member)} aria-label={`View ${member.name || 'member'}’s profile`} className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
          <Avatar><AvatarImage src={member.avatar} alt="" /><AvatarFallback><UserRound aria-hidden="true" className="size-4" /></AvatarFallback></Avatar>
        </Link>
        <div className="min-w-0 break-words">
          <Link className="font-semibold hover:underline" to={member.publicCard ? `/v/${encodeURIComponent(member.publicCard)}` : memberSearchPath(member)}>{member.name || 'Member'}</Link>
          {member.handle && <p className="text-sm text-muted-foreground">@{member.handle}</p>}
          {member.rank && <p className="text-xs capitalize text-muted-foreground">{member.rank}</p>}
        </div>
      </article>)}
    </div>
    {(query.hasNextPage || query.isFetchNextPageError) && <Button className="mt-4" variant="outline" disabled={query.isFetching} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : query.isFetchNextPageError ? 'Retry loading more' : `Load more ${label} members`}</Button>}
  </section>;
}