import React, { useEffect, useRef, useState } from 'react';
import { Clock, Volume2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

export const greetingVoices = ['river', 'honey', 'sunny', 'storm', 'spark'];
export function useGreetingPlayback() {
  const audio = useRef(null), generation = useRef(0);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  function cancel() { generation.current++; audio.current?.pause(); audio.current = null; }
  function stop() { cancel(); setBusy(false); }
  useEffect(() => cancel, []);
  async function play(settings) {
    stop(); const attempt = generation.current; setBusy(true); setError('');
    try {
      const { url } = await base44.integrations.Core.GenerateSpeech({ text: settings.greeting.trim() || 'Welcome back. What would you like to work on today?', voice: settings.greetingVoice });
      if (attempt !== generation.current) return;
      if (!url) throw new Error('Missing audio');
      audio.current = new Audio(url); audio.current.playbackRate = settings.speechRate; await audio.current.play();
    } catch { if (attempt === generation.current) setError('Could not play the greeting. Try again.'); }
    finally { if (attempt === generation.current) setBusy(false); }
  }
  return { play, stop, busy, error };
}
export default function AssistantGreeting({ settings, userId, offerDaily }) {
  const player = useGreetingPlayback();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!offerDaily || !settings.dailyGreeting || !settings.spokenReplies) return;
    const key = `sa-my-assistant:${userId}:last-greeting-offer`;
    const date = new Date().toLocaleDateString('en-CA');
    try {
      if (localStorage.getItem(key) === date) return;
      localStorage.setItem(key, date);
    } catch { return; }
    setOpen(true);
  }, [offerDaily, userId, settings.dailyGreeting, settings.spokenReplies]);
  useEffect(() => { if (!settings.spokenReplies) player.stop(); }, [settings.spokenReplies]);
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button size="icon" variant="ghost" className="size-7" aria-label="Daily greeting" title="Daily greeting"><Clock /></Button></PopoverTrigger>
    <PopoverContent align="end" className="z-[10003] space-y-2 p-3 text-sm" data-readable-surface>
      <strong>Daily greeting</strong><p>{settings.greeting || 'Welcome back. What would you like to work on today?'}</p>
      <Button size="sm" disabled={player.busy || !settings.spokenReplies} onClick={() => player.play(settings)}><Volume2 />{player.busy ? 'Preparing…' : 'Play greeting'}</Button>
      {!settings.spokenReplies && <p>Spoken replies are muted.</p>}{player.error && <p role="alert">{player.error}</p>}
    </PopoverContent>
  </Popover>;
}