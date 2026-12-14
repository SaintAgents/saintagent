import { Button } from '@/components/ui/button';

const date = value => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export default function TaskSignoffHistory({ query }) {
  const entries = query.data.pages.flatMap(page => page.history.items);
  return <details className="border-t pt-3 text-sm">
    <summary className="cursor-pointer font-medium">Task audit history</summary>
    {entries.length ? <ul className="mt-2 space-y-2">{entries.map(item => <li key={item.id} className="rounded-md border p-2">
      <time className="block text-xs text-muted-foreground" dateTime={item.date}>{date(item.date)}</time>
      {item.kind === 'review' ? <><div>Submitted for approval</div>{item.reviewedAt && <div>{item.decision === 'approved' ? 'Signed and approved' : 'Changes requested'}{item.signature ? ` by ${item.signature}` : ''} · <time dateTime={item.reviewedAt}>{date(item.reviewedAt)}</time></div>}</> : item.kind === 'update' ? <div>Updated: {item.changes?.map(field => field.replaceAll('_', ' ')).join(', ')}</div> : item.kind === 'create' ? 'Task created' : 'Task deleted'}
    </li>)}</ul> : <p className="mt-2 text-muted-foreground">No activity has been recorded for this task yet.</p>}
    {query.isFetchNextPageError && <p className="mt-2 text-destructive" role="alert">Could not load more history.</p>}
    {query.hasNextPage && <Button size="sm" className="mt-2" variant="outline" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load more history'}</Button>}
  </details>;
}