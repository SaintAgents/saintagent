import { Button } from '@/components/ui/button';
import useBrainstormVoice from '@/components/conference/useBrainstormVoice';

export default function ConferenceBrainstorm({ code, host, audio }) {
  const { brainstorm: round, send, peers, streams, states, held, micStatus } = audio;
  const voice = useBrainstormVoice(code,audio);
  if (!host && !round) return null;
  const ready = !held && micStatus === 'ready' && states.length === peers.length - 1 && states.every(state => state === 'connected') && Object.keys(streams).length === peers.length - 1;
  const stop = () => { voice.stop(false); send({type:'brainstorm-stop',id:round.id}); };
  return <div className="space-y-2 border-t pt-3" aria-label="AI brainstorming">
    {!round && host && <Button variant="outline" onClick={() => send({type:'brainstorm-request'})}>Ask AI</Button>}
    {round?.phase === 'consent' && <>
      <p className="text-sm">The host wants to bring Sage, an AI brainstorming facilitator, into the audio call. If everyone agrees, Sage will receive call audio and speak in the room.</p>
      <p className="text-sm" role="status">{round.approved} of {round.total} participants agreed.</p>
      <div className="flex flex-wrap gap-2">
        {!round.allowed && <Button variant="outline" onClick={() => send({type:'brainstorm-allow',id:round.id})}>Allow AI to listen</Button>}
        {host && round.approved === round.total && <Button disabled={!ready || voice.busy} onClick={voice.start}>{voice.busy ? 'Connecting AI…' : 'Start brainstorming'}</Button>}
        <Button variant="outline" onClick={stop}>{round.allowed || host ? 'Cancel Ask AI' : 'Decline'}</Button>
      </div>
      {host && round.approved === round.total && !ready && <p className="text-sm">Enable your microphone and wait for everyone’s audio to connect.</p>}
    </>}
    {round && round.phase !== 'consent' && <div className="flex flex-wrap items-center gap-2">
      <p role="status" className="text-sm">{round.phase === 'active' && !(host && voice.busy) ? 'Sage can hear the call' : 'Connecting Sage…'}</p>
      <Button variant="outline" onClick={stop}>Stop AI</Button>
    </div>}
    {host && <audio ref={voice.playback} autoPlay />}
    {host && voice.blocked && <Button variant="outline" onClick={voice.resume}>Enable AI playback</Button>}
    {host && voice.error && <p role="status" className="text-sm">{voice.error}</p>}
    {host && round?.phase === 'active' && (voice.caption.group || voice.caption.sage) && <div className="space-y-1 text-sm" aria-label="Live AI captions">{voice.caption.group && <p>Group: {voice.caption.group}</p>}{voice.caption.sage && <p>Sage: {voice.caption.sage}</p>}</div>}
  </div>;
}