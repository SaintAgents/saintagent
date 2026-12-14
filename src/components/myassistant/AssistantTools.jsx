import React, { useState } from 'react';
import { Grid3X3, HelpCircle, Maximize2, Settings2, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

export default function AssistantTools({ settings, change, onHelp, onSetup, onTakeover }) {
  const [open, setOpen] = useState(false);
  const labels = [['Help prompts', HelpCircle, onHelp], ['Assistant Setup', Settings2, onSetup], ['Take over screen', Maximize2, onTakeover], [settings.spokenReplies ? 'Mute spoken replies' : 'Unmute spoken replies', settings.spokenReplies ? Volume2 : VolumeX, () => change({ spokenReplies: !settings.spokenReplies })]];
  return <>
    {settings.fullToolbar && <div className="hidden gap-0 lg:flex">{labels.map(([label, Icon, action]) => <Button key={label} size="icon" variant="ghost" className="size-7" aria-label={label} title={label} onClick={action}><Icon /></Button>)}</div>}
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button size="icon" className="size-7" variant="ghost" title="Assistant Tools" aria-label="Assistant Tools"><Grid3X3 /></Button></PopoverTrigger>
      <PopoverContent align="end" className="z-[10003] w-60 space-y-1 p-2" data-readable-surface>
        {labels.map(([label, Icon, action]) => <Button key={label} size="sm" variant="ghost" className="w-full justify-start" onClick={() => { setOpen(false); action(); }}><Icon />{label}</Button>)}
        <label className="flex items-center gap-2 px-3 py-2 text-sm"><input type="checkbox" checked={settings.autoOpen} onChange={e => change({ autoOpen: e.target.checked })} /> Auto-open</label>
        <label className="hidden px-3 py-2 text-sm md:block">Window opacity · {settings.opacity}%<input className="block w-full" type="range" min="65" max="100" value={settings.opacity} onChange={e => change({ opacity: Number(e.target.value) })} /></label>
        <Button size="sm" variant="outline" className="w-full" onClick={() => { setOpen(false); change({ fullToolbar: !settings.fullToolbar }); }}>{settings.fullToolbar ? 'Show compact toolbar' : 'Show full toolbar'}</Button>
      </PopoverContent>
    </Popover>
  </>;
}