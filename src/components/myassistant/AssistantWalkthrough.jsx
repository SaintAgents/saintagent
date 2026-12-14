import React, { useEffect, useRef, useState } from 'react';
import { Map, Volume2, VolumeX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildPageWalkthrough } from '@/components/myassistant/pageWalkthrough';

export default function AssistantWalkthrough({ page, voice, children }) {
  const [guide, setGuide] = useState(null);
  const narrated = useRef(false);
  const stop = useRef(voice.stop);
  stop.current = voice.stop;
  useEffect(() => () => { if (narrated.current) stop.current(); }, []);
  function read(next) {
    narrated.current = voice.canSpeak;
    if (voice.canSpeak) {
      voice.stop();
      voice.speak(`${next.title}. ${next.text}`);
    }
  }
  return <div className="shrink-0 border-b px-3 py-2">
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" type="button" variant="outline" aria-expanded={!!guide} onClick={() => {
        const next = buildPageWalkthrough(page);
        setGuide(next);
        read(next);
      }}><Map aria-hidden="true" /> Walkthrough</Button>
      {children}
    </div>
    {guide && <section aria-label="Current page walkthrough" className="mt-2 max-h-[22dvh] space-y-1 overflow-auto">
      <div className="flex items-center gap-1">
        <h3 className="min-w-0 flex-1 text-sm font-semibold">{guide.title}</h3>
        {voice.canSpeak && <Button type="button" size="icon" variant="ghost" aria-label={voice.speaking ? 'Stop narration' : 'Read walkthrough aloud'} onClick={() => voice.speaking ? voice.stop() : read(guide)}>{voice.speaking ? <VolumeX /> : <Volume2 />}</Button>}
        <Button type="button" size="icon" variant="ghost" aria-label="Dismiss walkthrough" onClick={() => { if (narrated.current) voice.stop(); narrated.current = false; setGuide(null); }}><X /></Button>
      </div>
      <p className="text-sm" role="status">{guide.text}</p>
    </section>}
  </div>;
}