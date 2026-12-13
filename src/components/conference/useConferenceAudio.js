import { useCallback, useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import conferenceMesh from '@/components/conference/conferenceMesh';

export default function useConferenceAudio(code, onEnd, guest) {
  const room = useRef(null), mesh = useRef(null), mic = useRef(null), attempt = useRef(0);
  const [peers, setPeers] = useState([]), [streams, setStreams] = useState({}), [states, setStates] = useState([]);
  const [status,setStatus] = useState('Connecting to the call…'), [admitted,setAdmitted] = useState(false);
  const [muted,setMuted] = useState(false), [held,setHeld] = useState(false), [micStatus,setMicStatus] = useState('off');
  const [chat,setChat] = useState([]), [video,setVideo] = useState(null), [guestLink,setGuestLink] = useState(null);
  const [brainstorm,setBrainstorm] = useState(null);
  const mixed = useRef(null);
  const setBrainstormTrack = useCallback(track => {
    mixed.current = track;
    return mesh.current?.track(track || mic.current);
  }, []);
  const getMic = useCallback(() => mic.current, []);
  const send = useCallback(msg => room.current?.send(msg), []);
  useEffect(() => {
    if (mic.current) mic.current.enabled = !held && !muted;
  }, [muted,held,micStatus]);
  const requestMic = useCallback(async deviceId => {
    const n = ++attempt.current;
    setMicStatus('pending');
    const timer = setTimeout(() => { if (n === attempt.current) setMicStatus('waiting'); }, 8000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,...(deviceId ? {deviceId:{exact:deviceId}} : {})}});
      const track = stream.getAudioTracks()[0];
      if (!track) { if (n === attempt.current) setMicStatus(mic.current ? 'ready' : 'missing'); return; }
      if (n !== attempt.current || !mesh.current) { track.stop(); return; }
      track.enabled = false;
      const previous = mic.current;
      if (!mixed.current) await mesh.current.track(track);
      if (n !== attempt.current || !mesh.current) { track.stop(); return; }
      mic.current = track; previous?.stop(); setMicStatus('ready');
    } catch (error) { if (n === attempt.current) setMicStatus(mic.current ? 'ready' : error.name === 'NotFoundError' ? 'missing' : error.name === 'NotAllowedError' ? 'denied' : 'unavailable'); }
    finally { clearTimeout(timer); }
  }, []);
  useEffect(() => {
    if (typeof RTCPeerConnection !== 'function') { setStatus('This browser does not support WebRTC audio calls.'); return; }
    const conn = base44.actors.ConferenceSignal(code).connect(); room.current = conn;
    const session = conferenceMesh({send:(to,signal) => conn.send({type:'signal',to,signal}),changed:setStates,getTrack:() => mixed.current || mic.current,
      receiveTrack:(seat,stream) => setStreams(old => ({...old,[seat]:stream})),removed:seat => setStreams(old => Object.fromEntries(Object.entries(old).filter(([id]) => id !== seat))),failed:() => setStatus('Could not connect audio to a participant.')});
    mesh.current = session;
    const timeout = setTimeout(() => setStatus('Could not confirm admission. Leave and reopen the invitation to retry.'), 10000);
    const sub = conn.subscribe(msg => {
      if (msg.type === 'guest-proof' && guest) conn.send({type:'guest-join',...guest});
      if (msg.type === 'admitted') {
        session.admit(msg.seat); clearTimeout(timeout); setAdmitted(true); setStatus('');
        setChat(msg.chat || []); setVideo(msg.video || null);
        setGuestLink(prev => msg.guestLinkActive ? prev || {} : null);
      }
      if (msg.type === 'brainstorm') setBrainstorm(msg.state);
      if (msg.type === 'chat') setChat(prev => [...prev, msg.entry].slice(-40));
      if (msg.type === 'video') setVideo(msg.room);
      if (msg.type === 'guest-link') setGuestLink({token:msg.token,expires:msg.expires});
      if (msg.type === 'guest-revoked') setGuestLink(null);
      if (msg.type === 'roster') { setPeers(msg.peers); session.roster(msg.peers); }
      if (msg.type === 'signal') session.signal(msg.from,msg.signal);
      if (msg.type === 'notice') setStatus(msg.text);
      if (msg.type === 'ended' || msg.type === 'rejected') onEnd(msg.text);
    });
    return () => { clearTimeout(timeout); ++attempt.current; sub.unsubscribe(); conn.close(); session.dispose(); mic.current?.stop(); mic.current = null; mesh.current = null; room.current = null; };
  }, [code,onEnd,guest]);
  return {peers,streams,states,status,admitted,muted,setMuted,held,setHeld,micStatus,requestMic,chat,video,guestLink,stats:() => mesh.current?.stats() || Promise.resolve([]),retry:() => { setStatus(''); mesh.current?.retry(); },send,brainstorm,getMic,setBrainstormTrack};
}