import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Speech } from 'lucide-react';
import { Button } from '@/components/ui/button';
import useLiveAssistantCall from '@/components/myassistant/useLiveAssistantCall';
import { useLocation, useNavigate } from 'react-router-dom';
import { assistantPageIntent, assistantPageLabel } from '@/components/myassistant/assistantPageIntent';
import AssistantPageApproval from '@/components/myassistant/AssistantPageApproval';
import AssistantControlReview from '@/components/myassistant/AssistantControlReview';

export default function AssistantConversationMode({ children, onStart, driveEnabled, control, navigationEnabled, pageControl, compact }) {
  const [show, setShow] = useState(false);
  const launch = useRef(null);
  const transcript = useRef(null);
  const navigate = useNavigate();
  const { key } = useLocation();
  const [proposal, setProposal] = useState(null);
  const [feedback, setFeedback] = useState('');
  useEffect(() => { if (!driveEnabled) setProposal(null); }, [driveEnabled]);
  function openPage(destination) {
    setProposal(null);
    navigate(`/${destination}`);
    setFeedback(`Opened ${assistantPageLabel(destination)}.`);
  }
  const call = useLiveAssistantCall(text => {
    if (!navigationEnabled) return;
    const intent = assistantPageIntent(text);
    if (!intent?.destination && pageControl.request(text)) { setProposal(null); setFeedback(''); return; }
    if (!intent) return;
    pageControl.clear();
    setProposal(null);
    if (intent.review) {
      setFeedback(!driveEnabled ? 'Turn on Take Control to request page navigation.' : !intent.destination ? 'Name a page, for example: “Take control and open Projects.”' : '');
      if (driveEnabled && intent.destination) setProposal({ key, destination: intent.destination });
    } else openPage(intent.destination);
  });
  const running = call.status === 'connecting' || call.status === 'live';
  useEffect(() => {
    const log = transcript.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [call.captions]);
  function start() { onStart(); pageControl.clear(); setProposal(null); setFeedback(''); setShow(true); void call.start(); }
  function back() { pageControl.clear(); call.stop('ready'); setShow(false); requestAnimationFrame(() => launch.current?.focus()); }
  return <>
    <audio ref={call.playback} autoPlay playsInline hidden />
    {!show ? <>
      {!compact && <div className="shrink-0 px-3 py-2">
        <Button ref={launch} type="button" className="h-11 w-full justify-start" onClick={start} title="Start a live voice conversation with My Assistant">
          <Speech className="!size-5" aria-hidden="true" /> Live voice chat
        </Button>
      </div>}
      {children}
    </> : <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <h3 className="flex items-center gap-2 font-semibold"><Speech className="size-5" aria-hidden="true" /> Live conversation</h3>
      <p role={call.status === 'error' ? 'alert' : 'status'} className="text-sm">{call.message || (call.status === 'connecting' ? 'Connecting to My Assistant…' : call.status === 'live' ? (call.muted ? 'Microphone muted' : 'Microphone on. Speak naturally.') : 'Conversation ended.')}</p>
      <div ref={transcript} aria-label="Live transcript" className="min-h-0 flex-1 space-y-3 overflow-auto text-sm">
        {call.captions.member && <p className="whitespace-pre-wrap break-words"><strong>You:</strong> {call.captions.member}</p>}
        {call.captions.assistant && <p className="whitespace-pre-wrap break-words"><strong>My Assistant:</strong> {call.captions.assistant}</p>}
      </div>
      {control}
      {call.status === 'live' && <AssistantControlReview control={pageControl} />}
      {feedback && <p role="status" className="text-sm">{feedback}</p>}
      {call.status === 'live' && driveEnabled && proposal?.key === key && <AssistantPageApproval destination={proposal.destination}
        onApprove={() => openPage(proposal.destination)} onCancel={() => { setProposal(null); setFeedback('Navigation cancelled.'); }} />}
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