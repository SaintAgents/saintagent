import React, { useState } from 'react';
import { systemConfirm } from '@/components/system/systemDialogs.js';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function AssistantCheckpoints({ userId, conversationId, onResume }) {
  const [text, setText] = useState('');
  const key = ['assistant-checkpoints', userId], client = useQueryClient();
  const checkpoint = base44.entities.AssistantCheckpoint;
  const query = useInfiniteQuery({ queryKey: key, initialPageParam: undefined, queryFn: ({ pageParam }) => checkpoint.filter({ created_by_id: userId }, { sort: '-created_date', limit: 20, cursor: pageParam }), getNextPageParam: page => page.has_more ? page.next_cursor : undefined });
  const mutation = useMutation({ mutationFn: id => id ? checkpoint.delete(id) : checkpoint.create({ conversation_id: conversationId, text: text.trim() }), onSuccess: (_, id) => { if (!id) setText(''); return client.invalidateQueries({ queryKey: key }); } });
  return <section className="space-y-2 border-b p-4 text-sm">
    <h3 className="font-semibold">Checkpoints</h3><p>Save a place to resume. No work runs in the background.</p>
    {conversationId && <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (text.trim() && !mutation.isPending) mutation.mutate(null); }}>
      <Textarea aria-label="Note to resume from" placeholder="What should you pick up next?" value={text} maxLength={2000} onChange={e => setText(e.target.value)} />
      <Button size="sm" type="submit" disabled={mutation.isPending || !text.trim()}>Save checkpoint</Button>
    </form>}
    {mutation.isError && <p role="alert">Could not update the checkpoint.</p>}
    {query.isPending && <p role="status">Loading checkpoints…</p>}
    {query.isError && <Button size="sm" onClick={() => query.refetch()}>Retry loading checkpoints</Button>}
    {query.isSuccess && !query.data.pages[0]?.items.length && <p>No checkpoints saved yet.</p>}
    {query.data?.pages.flatMap(page => page.items).map(item => <div className="space-y-1 border-t pt-2" key={item.id}>
      <p className="whitespace-pre-wrap break-words">{item.text}</p>
      <Button size="sm" variant="outline" onClick={() => onResume(item.conversation_id, item.text)}>Resume</Button>{' '}
      <Button size="sm" variant="ghost" disabled={mutation.isPending} onClick={async () => { if (await systemConfirm('Remove this checkpoint?')) mutation.mutate(item.id); }}>Remove</Button>
    </div>)}
    {query.hasNextPage && <Button size="sm" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>Load more</Button>}
  </section>;
}