import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { makeBrainstormMedia, waitForIce } from '@/components/conference/brainstormMedia';

export default function useBrainstormVoice(code, audio) {
  const {brainstorm,send,getMic,setBrainstormTrack,held,micStatus,states} = audio;
  const run = useRef(null), playback = useRef(null);
  const [busy,setBusy] = useState(false), [error,setError] = useState(''), [blocked,setBlocked] = useState(false);
  const [caption,setCaption] = useState({});
  const end = useCallback((id, sessionId) => base44.functions.invoke('endVoiceSession',{code,id,sessionId}).catch(() => {}),[code]);
  const stop = useCallback((tellRoom = true) => {
    const round = run.current;
    if (!round) return;
    run.current = null;
    round.abort.abort(); clearTimeout(round.timer);
    if (round.media) round.media.inputTrack.enabled = false;
    if (round.relayed) void setBrainstormTrack(null)?.catch(() => {});
    round.pc?.close(); round.media?.close();
    if (playback.current) playback.current.srcObject = null;
    if (tellRoom) send({type:'brainstorm-stop',id:round.id});
    if (round.sessionId) void end(round.id,round.sessionId);
    setBusy(false); setBlocked(false); setCaption({});
  },[end,send,setBrainstormTrack]);
  useEffect(() => {
    if (run.current && (run.current.id !== brainstorm?.id || held || micStatus !== 'ready' || states.some(state => state !== 'connected'))) stop();
  },[brainstorm?.id,held,micStatus,states,stop]);
  useEffect(() => {
    const close = () => stop();
    window.addEventListener('pagehide',close);
    return () => { window.removeEventListener('pagehide',close); close(); };
  },[stop]);
  async function resume() {
    try { await run.current?.media?.ctx.resume(); await playback.current?.play(); setBlocked(false); }
    catch { setBlocked(true); }
  }
  async function start() {
    if (run.current || !brainstorm?.id || !getMic()) return;
    const round = {id:brainstorm.id,abort:new AbortController(),relayed:false};
    const fail = message => { if (run.current === round) { setError(message); stop(); } };
    const done = () => fail('The AI voice session ended. Select Ask AI to start another.');
    run.current = round; setBusy(true); setError(''); setCaption({});
    try {
      const media = round.media = makeBrainstormMedia(getMic(),audio.streams);
      await media.ctx.resume();
      if (run.current !== round) return;
      const pc = round.pc = new RTCPeerConnection();
      pc.addTrack(media.inputTrack);
      const channel = pc.createDataChannel('oai-events');
      let greeted = false, readyToSpeak = false;
      const open = () => {
        if (run.current !== round || !readyToSpeak || greeted || channel.readyState !== 'open') return;
        greeted = true;
        clearTimeout(round.timer);
        round.timer = setTimeout(done, round.duration);
        media.inputTrack.enabled = true;
        channel.send(JSON.stringify({type:'session.commentary.append',delegation_id:null,content:'Begin the conversation now.'}));
        setBusy(false);
      };
      channel.onopen = open;
      channel.onclose = done;
      channel.onmessage = ({data}) => {
        let event;
        try { event = JSON.parse(data); } catch { return; }
        if (event?.type === 'error') { fail(event.error?.message || 'The AI voice session could not continue.'); return; }
        const field = {'session.input_transcript.delta':'group','session.output_transcript.delta':'sage'}[event?.type];
        if (field && typeof event.delta === 'string') setCaption(prev => ({...prev,[field]:((prev[field] || '') + event.delta).slice(-600)}));
      };
      pc.onconnectionstatechange = () => { if (['failed','closed','disconnected'].includes(pc.connectionState)) done(); };
      pc.ontrack = ({track}) => {
        if (run.current !== round) return;
        track.onended = done;
        round.relayed = true;
        void media.speak(track,setBrainstormTrack,value => {
          if (run.current !== round || !playback.current) return;
          playback.current.srcObject = new MediaStream([value]);
          playback.current.play().catch(() => { if (run.current === round) setBlocked(true); });
          readyToSpeak = true; open();
        }).catch(() => fail('Could not share the AI’s voice with the call.'));
      };
      round.timer = setTimeout(() => fail('The AI audio connection timed out.'),30000);
      await pc.setLocalDescription(await pc.createOffer());
      await waitForIce(pc,round.abort.signal);
      if (run.current !== round) return;
      const {data} = await base44.functions.invoke('createVoiceSession',{code,id:round.id,sdp:pc.localDescription.sdp});
      if (run.current !== round) { void end(round.id,data.sessionId); return; }
      round.sessionId = data.sessionId;
      const expiry = typeof data.expiresAt === 'number' ? (data.expiresAt < 1e12 ? data.expiresAt * 1000 : data.expiresAt) : Date.parse(data.expiresAt);
      round.duration = Number.isFinite(expiry) ? Math.max(0,Math.min(1800000,expiry-Date.now())) : 1800000;
      await pc.setRemoteDescription({type:'answer',sdp:data.sdp});
    } catch (e) { fail(e.response?.data?.error || 'Could not connect to the AI. Try Ask AI again.'); }
  }
  return {start,stop,resume,busy,error,caption,playback,blocked};
}