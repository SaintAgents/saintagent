import React, { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ledgerRequest } from '@/components/treasury/useLedgerAccess';

export default function LedgerWorkspacePicker({ userId, onSelect }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('business');
  const [input, setInput] = useState('');
  const term = input.trim();
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  const results = useInfiniteQuery({
    queryKey: ['ledger-workspace-picker', userId, kind, search], enabled: open && Boolean(userId) && search === term,
    queryFn: ({ pageParam }) => ledgerRequest(kind, undefined, 'search_workspaces', { search, cursor: pageParam }),
    initialPageParam: null, getNextPageParam: page => page.nextCursor ?? undefined, retry: false, gcTime: 0,
  });
  const rows = [...new Map(results.data?.pages.flatMap(page => page.items).map(row => [row.id, row])).values()];
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button>Connect to a Business or Project</Button></DialogTrigger>
    <DialogContent data-readable-surface className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>Connect to a Business or Project</DialogTitle><DialogDescription>Open a ledger you can access, or review a pending invitation. Your records stay in their own workspace.</DialogDescription></DialogHeader>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Workspace type">
        {[['business', 'Businesses'], ['project', 'Funded projects']].map(([key, label]) => <Button key={key} type="button" variant={kind === key ? 'default' : 'outline'} aria-pressed={kind === key} className={kind === key ? 'font-bold underline underline-offset-4' : ''} onClick={() => { if (kind !== key) { setKind(key); window.base44NativeBridge?.haptics?.selection(); } }}>{label}</Button>)}
      </div>
      <Input aria-label={kind === 'business' ? 'Search business names' : 'Search funded project names'} placeholder={kind === 'business' ? 'Search business names…' : 'Search funded project names…'} value={input} maxLength={120} onChange={event => setInput(event.target.value)} />
      {term !== search || results.isPending ? <p role="status">Searching workspaces…</p> : <>
        {results.isError && <p role="alert">Couldn’t load workspaces. <Button variant="outline" onClick={() => results.isFetchNextPageError ? results.fetchNextPage() : results.refetch()}>Retry</Button></p>}
        {rows.length > 0 && <ul className="max-h-56 divide-y divide-border overflow-y-auto">{rows.map(row => <li key={row.id} className="py-1">
          <Button variant="ghost" className="h-auto min-h-10 w-full justify-between whitespace-normal text-left" onClick={() => { onSelect(row); setOpen(false); }}>
            <span className="min-w-0 break-words">{row.label}</span>{row.invited && <span className="shrink-0 text-xs">Invitation pending</span>}
          </Button>
        </li>)}</ul>}
        {!results.isError && rows.length === 0 && <p role="status">{results.hasNextPage ? 'No matches on this page.' : 'No matching ledgers or invitations.'}</p>}
        {results.hasNextPage && !results.isError && <Button variant="outline" disabled={results.isFetching} onClick={() => results.fetchNextPage()}>{results.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button>}
      </>}
    </DialogContent>
  </Dialog>;
}