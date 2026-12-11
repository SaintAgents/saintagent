import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ConferenceChat({messages, send}) {
  const [draft,setDraft] = useState(''), [lastSend,setLastSend] = useState(0);
  return <section className="space-y-2 border-t pt-3" aria-label="Conference chat">
    <h3 className="text-sm font-semibold">In-call chat</h3>
    {messages.length ? <ul role="log" className="max-h-44 space-y-1 overflow-y-auto text-sm">{messages.map(({id,name,text,guest}) => <li key={id} className="break-words"><strong>{name}{guest ? ' (guest)' : ''}: </strong>{text}</li>)}</ul> : <p className="text-sm text-muted-foreground">No messages yet.</p>}
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const now = Date.now(); if (!draft.trim() || now - lastSend < 1000) return; send({type:'chat',text:draft.trim()}); setLastSend(now); setDraft(''); }}>
      <Input aria-label="Chat message" className="min-w-0" value={draft} maxLength={1000} onChange={e => setDraft(e.target.value)} />
      <Button variant="outline" type="submit" disabled={!draft.trim()}>Send</Button>
    </form>
  </section>;
}