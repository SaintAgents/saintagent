import React, { useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Speech } from 'lucide-react';
import { Button } from '@/components/ui/button';
import useLiveAssistantCall from '@/components/myassistant/useLiveAssistantCall';

export default function AssistantConversationMode({ children, onStart }) {
  const [show, setShow] = useState(false);
  const launch = useRef(null);
  const call = useLiveAssistantCall();
  const running = call.status === 'connecting' || call.status === 'live';
  function start() { onStart(); setShow(true); void call.start(); }
  function back() { call.stop('ready'); setShow(false); requestAnimationFrame(() => launch.current?.focus()); }
  return <>
    <audio ref={call.playback} autoPlay playsInline hidden />
    {!show ? <>
      <div className="shrink-0 px-3 py-2">
        <Button ref={launch} type="button" className="h-11 w-full justify-start" onClick={start} title="Start a live voice conversation with My Assistant">
          <Speech className="!size-5" aria-hidden="true" /> Live voice chat
        </Button>
      </div>
      {children}
    </> : <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <h3 className="flex items-center gap-2 font-semibold"><Speech className="size-5" aria-hidden="true" /> Live conversation</h3>
      <p role={call.status === 'error' ? 'alert' : 'status'} className="text-sm">{call.message || (call.status === 'connecting' ? 'Connecting to My Assistant…' : call.status === 'live' ? (call.muted ? 'Microphone muted' : 'Microphone on. Speak naturally.') : 'Conversation ended.')}</p>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto text-sm">
        {call.captions.member && <p className="whitespace-pre-wrap break-words"><strong>You:</strong> {call.captions.member}</p>}
        {call.captions.assistant && <p className="whitespace-pre-wrap break-words"><strong>My Assistant:</strong> {call.captions.assistant}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {call.blocked && <Button size="sm" type="button" onClick={call.resume}>Enable audio</Button>}
        {call.status === 'live' && <Button size="sm" type="button" variant="outline" onClick={call.toggleMute} aria-pressed={call.muted}>{call.muted ? <MicOff /> : <Mic />} {call.muted ? 'Unmute' : 'Mute'}</Button>}
        {running ? <Button size="sm" type="button" variant="destructive" onClick={() => call.stop()}><PhoneOff /> End call</Button>
          : <Button size="sm" type="button" onClick={start}><Speech /> Start again</Button>}
        <Button size="sm" type="button" variant="ghost" onClick={back}>Back to chat</Button>
      </div>
    </div>}
  </>;
}