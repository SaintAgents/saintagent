import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { downloadAssistantReply } from '@/components/myassistant/assistantMessageContext';
import { printAssistantReply } from '@/components/myassistant/printAssistantReply';

export default function AssistantReplyActions({ text, voice, onSaveObjective, onReviewBio, onProtocol }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(text); setStatus('Reply copied.'); }
    catch { setStatus('Copy is unavailable. You can select and copy the reply manually.'); }
  }
  return <details><summary className="cursor-pointer text-xs">Use this reply</summary><div className="flex flex-wrap gap-1">
    {voice.canSpeak && <Button size="sm" variant="ghost" onClick={() => voice.speak(text)}>Read aloud</Button>}
    <Button size="sm" variant="ghost" onClick={copy}>Copy reply</Button>
    <Button size="sm" variant="ghost" onClick={() => { if (!printAssistantReply(text)) setStatus('Could not open the print dialog.'); }}>Print / Save as PDF</Button>
    <Button size="sm" variant="ghost" onClick={() => downloadAssistantReply(text)}>Download Markdown</Button>
    <Button size="sm" variant="ghost" onClick={() => onSaveObjective(text)}>Review as objective</Button>
    <Button size="sm" variant="ghost" onClick={() => onProtocol(text)}>Review as protocol</Button>
    <Button size="sm" variant="ghost" onClick={() => onReviewBio(text)}>Review as profile bio</Button>
    </div>{status && <p role="status" className="text-xs">{status}</p>}
  </details>;
}