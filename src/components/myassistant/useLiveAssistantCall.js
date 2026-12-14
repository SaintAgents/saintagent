import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { waitForIce } from '@/components/conference/brainstormMedia';

const endSession = sessionId => base44.functions.invoke('stopAssistantVoice', { sessionId }).catch(() => {});
const CAPTION = { 'session.input_transcript.delta': 'member', 'session.output_transcript.delta': 'assistant' };

export default function useLiveAssistantCall(onUtterance) {
  const playback = useRef(null), active = useRef(null);
  const utteranceHandler = useRef(onUtterance);
  useEffect(() => { utteranceHandler.current = onUtterance; }, [onUtterance]);
  const [status, setStatus] = useState('ready');
  const [message, setMessage] = useState('');
  const [muted, setMuted] = useState(false), [blocked, setBlocked] = useState(false);
  const [captions, setCaptions] = useState({});
  const release = useCallback(() => {
    const call = active.current;
    if (!call) return;
    active.current = null;
    clearTimeout(call.timer);
    clearTimeout(call.transcriptTimer);
    call.abort.abort();
    call.stream?.getTracks().forEach(track => track.stop());
    call.pc?.close();
    if (playback.current) playback.current.srcObject = null;
    if (call.sessionId) void endSession(call.sessionId);
  }, []);
  const stop = useCallback((status = 'ended', message = '') => {
    release(); setStatus(status); setMessage(message); setMuted(false); setBlocked(false);
  }, [release]);
  useEffect(() => {
    const hide = () => stop();
    window.addEventListener('pagehide', hide);
    return () => { window.removeEventListener('pagehide', hide); release(); };
  }, [release, stop]);

  async function resume() {
    const call = active.current;
    try { await playback.current.play(); if (active.current === call) setBlocked(false); }
    catch { if (active.current === call) setBlocked(true); }
  }

  async function start() {
    if (active.current) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      stop('error', 'Live voice is unavailable in this browser. You can still use text chat.'); return;
    }
    const call = { abort: new AbortController() };
    active.current = call;
    const finish = (status, text) => { if (active.current === call) stop(status, text); };
    const ended = () => finish('ended', 'The voice conversation ended.');
    setStatus('connecting'); setMessage(''); setCaptions({});
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (active.current !== call) { stream.getTracks().forEach(track => track.stop()); return; }
      call.stream = stream;
      const pc = call.pc = new RTCPeerConnection();
      const mic = stream.getAudioTracks()[0];
      mic.onended = () => finish('error', 'Microphone access was lost.');
      pc.addTrack(mic, stream);
      const channel = pc.createDataChannel('oai-events');
      channel.onopen = () => {
        if (active.current !== call) return;
        clearTimeout(call.timer);
        call.timer = setTimeout(ended, call.expiry - Date.now());
        channel.send(JSON.stringify({ type: 'session.commentary.append', delegation_id: null, content: 'Begin the conversation now.' }));
        setStatus('live');
      };
      channel.onclose = ended;
      channel.onmessage = ({ data }) => {
        if (active.current !== call) return;
        let event;
        try { event = JSON.parse(data); } catch { return; }
        if (event?.type === 'error') { finish('error', event.error?.message || 'The voice conversation could not continue.'); return; }
        const field = CAPTION[event?.type];
        if (field && typeof event.delta === 'string') setCaptions(prev => ({ ...prev, [field]: ((prev[field] || '') + event.delta).slice(-2400) }));
        if (field === 'member' && typeof event.delta === 'string') {
          call.utterance = ((call.utterance || '') + event.delta).slice(0, 2400);
          clearTimeout(call.transcriptTimer);
          call.transcriptTimer = setTimeout(() => {
            const text = call.utterance;
            call.utterance = '';
            if (active.current === call) utteranceHandler.current?.(text);
          }, 600);
        }
      };
      pc.ontrack = ({ track }) => {
        if (active.current !== call || !playback.current) return;
        track.onended = ended;
        playback.current.srcObject = new MediaStream([track]);
        void resume();
      };
      pc.onconnectionstatechange = () => {
        if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) ended();
      };
      call.timer = setTimeout(() => finish('error', 'The voice connection timed out. Try again.'), 30000);
      await pc.setLocalDescription(await pc.createOffer());
      await waitForIce(pc, call.abort.signal);
      if (active.current !== call) return;
      const { data } = await base44.functions.invoke('startAssistantVoice', { sdp: pc.localDescription.sdp });
      if (active.current !== call) { if (data?.sessionId) void endSession(data.sessionId); return; }
      call.sessionId = data.sessionId;
      const expiry = typeof data.expiresAt === 'number' ? data.expiresAt * (data.expiresAt < 1e12 ? 1000 : 1) : Date.parse(data.expiresAt);
      call.expiry = Math.min(expiry || Infinity, Date.now() + 1800000);
      await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
    } catch (error) {
      const text = ['NotAllowedError', 'SecurityError'].includes(error.name) ? 'Allow microphone access to start a voice conversation.'
        : error.name === 'NotFoundError' ? 'No microphone was found.'
        : error.data?.error || error.response?.data?.error || 'Could not connect to the assistant. Try again.';
      finish('error', text);
    }
  }

  function toggleMute() {
    const track = active.current?.stream?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setMuted(!track.enabled); }
  }
  return { playback, status, message, muted, blocked, captions, start, stop, resume, toggleMute };
}