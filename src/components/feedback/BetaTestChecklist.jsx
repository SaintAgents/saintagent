import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BetaTestChecklistRow from '@/components/feedback/BetaTestChecklistRow';
import { betaTestItems } from '@/components/feedback/betaTestPages';

export default function BetaTestChecklist({ userId, canOpenAdmin }) {
  const client = useQueryClient();
  const queue = useRef(Promise.resolve());
  const key = ['beta-test-checklist', userId];
  const records = base44.entities.BetaTestChecklist;
  const query = useQuery({ queryKey: key, queryFn: async () => {
    const entries = Object.create(null);
    let cursor;
    do {
      const page = await records.filter({ created_by_id: userId }, { sort: '-updated_date', limit: 200, cursor });
      for (const record of page.items) entries[record.check_id] ??= record;
      cursor = page.has_more ? page.next_cursor : undefined;
    } while (cursor);
    return entries;
  }, staleTime: Infinity, retry: false });
  const mutation = useMutation({ mutationFn: ({ id, patch }) => {
    const operation = queue.current.then(async () => {
      const current = client.getQueryData(key)?.[id];
      const record = current ? await records.update(current.id, patch) : await records.create({ check_id: id, ...patch });
      client.setQueryData(key, previous => ({ ...previous, [id]: record }));
    });
    queue.current = operation.catch(() => {});
    return operation;
  } });
  const entries = query.data || {};
  const items = canOpenAdmin ? betaTestItems : betaTestItems.filter(item => item.id !== 'Admin');
  const complete = items.filter(item => entries[item.id]?.completed).length;
  const percent = Math.round(complete / items.length * 100);
  const save = (id, patch) => mutation.mutateAsync({ id, patch });
  if (query.isPending) return <p role="status">Loading your checklist…</p>;
  if (query.isError) return <div role="alert">Could not load your checklist. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></div>;
  return <div className="space-y-3">
    <p className="text-sm">Open each page in a new tab and check it off after testing. Use Details to save notes or report an issue privately.</p>
    <div className="space-y-1"><p role="status" className="text-sm font-semibold">{complete} of {items.length} checks complete ({percent}%)</p><Progress aria-label="Beta test progress" value={percent} /></div>
    {mutation.isError && <p role="alert" className="text-sm">Could not save the checklist change. Please try again.</p>}
    <div className="max-h-[65dvh] space-y-2 overflow-y-auto overscroll-contain pr-1">
      {items.map(item => <BetaTestChecklistRow key={item.id} item={item} entry={entries[item.id]} saving={mutation.isPending} save={save} />)}
    </div>
  </div>;
}