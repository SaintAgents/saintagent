import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

export default function AssistantHistory({ userId, currentId, onResume }) {
  const history = useQuery({ queryKey: ['assistant-history', userId], queryFn: () => base44.agents.listConversations({ agent_name: 'my_assistant' }), staleTime: 0 });
  return <div className="space-y-2 p-4 text-sm">
    <h3 className="font-semibold">Conversation history</h3>
    {history.isPending && <p role="status">Loading conversations…</p>}
    {history.isError && <Button size="sm" onClick={() => history.refetch()}>Retry loading history</Button>}
    {history.isSuccess && !history.data?.length && <p>No saved conversations yet.</p>}
    {history.data?.map(item => <div className="flex items-center gap-2 border-b py-2" key={item.id}>
      <div className="min-w-0 flex-1 break-words">{item.metadata?.name || 'My Assistant'}{item.created_date && <div className="text-xs text-muted-foreground">{new Date(item.created_date).toLocaleString()}</div>}</div>
      <Button size="sm" variant="outline" onClick={() => onResume(item.id)}>{currentId === item.id ? 'Return' : 'Reopen'}</Button>
    </div>)}
  </div>;
}