import { useEffect, useRef, useState } from 'react';

export default function useAssistantVoice(open, voiceName) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  const session = useRef(null);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState(() => synth?.getVoices() || []);
  useEffect(() => {
    const update = () => setVoices(synth.getVoices());
    synth?.addEventListener('voiceschanged', update);
    return () => synth?.removeEventListener('voiceschanged', update);
  }, [synth]);
  useEffect(() => {
    if (open) return () => { session.current?.abort(); synth?.cancel(); setSpeaking(false); };
  }, [open, synth]);
  function speak(text) {
    if (!synth || !text) return;
    synth.cancel();
    const reply = new SpeechSynthesisUtterance(text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`#]/g, ''));
    reply.voice = voices.find(voice => voice.name === voiceName) || null;
    reply.onstart = () => setSpeaking(true);
    reply.onend = () => setSpeaking(false);
    reply.onerror = event => { setSpeaking(false); if (!['canceled', 'interrupted'].includes(event.error)) setVoiceError('Read-aloud is unavailable. You can still use the text reply.'); };
    setVoiceError('');
    synth.speak(reply);
  }
  function listen(onText) {
    if (!Recognition) return;
    if (session.current) { session.current.stop(); return; }
    synth?.cancel(); setSpeaking(false); setVoiceError('');
    const recognition = new Recognition();
    session.current = recognition;
    recognition.onend = () => { session.current = null; setListening(false); };
    recognition.onerror = event => { if (event.error !== 'aborted') setVoiceError('Could not listen. Check microphone access or type your message.'); };
    recognition.onresult = event => onText(event.results[0]?.[0]?.transcript || '');
    try { recognition.start(); setListening(true); }
    catch { session.current = null; setVoiceError('Could not start the microphone.'); }
  }
  return { canListen: !!Recognition, canSpeak: !!synth, listening, speaking, voiceError, voices, listen, speak, stop: () => { session.current?.abort(); synth?.cancel(); setSpeaking(false); } };
}