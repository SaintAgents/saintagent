import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { greetingVoices, useGreetingPlayback } from '@/components/myassistant/AssistantGreeting';

export default function AssistantSettings({ settings, onChange }) {
  const preview = useGreetingPlayback();
  return <div className="grid gap-4 text-sm">
    <h2 className="font-semibold">Name &amp; Identity</h2>
    <label className="grid gap-1">Assistant name<Input maxLength={36} value={settings.name} onChange={e => onChange({ name: e.target.value })} /></label>
    <label className="grid gap-1">Greeting<Input maxLength={140} value={settings.greeting} onChange={e => onChange({ greeting: e.target.value })} /></label>
    <h2 className="font-semibold">Appearance</h2>
    <div className="grid grid-cols-2 gap-2">
      <label className="grid gap-1">Icon<select className="rounded border bg-background p-2" value={settings.icon} onChange={e => { onChange({ icon: e.target.value }); window.base44NativeBridge?.haptics?.selection(); }}><option value="sparkles">Sparkles</option><option value="compass">Compass</option><option value="star">Star</option><option value="brain">Brain</option><option value="eye">Eye</option></select></label>
      <label className="grid gap-1">Accent<select className="rounded border bg-background p-2" value={settings.accent} onChange={e => onChange({ accent: e.target.value })}><option value="primary">Violet</option><option value="secondary">Periwinkle</option><option value="accent">Lavender</option></select></label>
    </div>
    <h2 className="font-semibold">Voice</h2>
    <p className="text-muted-foreground">Greeting audio uses this voice and speed. Live Conversation uses a separate voice.</p>
    <label className="grid gap-1">Greeting voice<select className="rounded border bg-background p-2 capitalize" value={settings.greetingVoice} onChange={e => onChange({ greetingVoice: e.target.value })}>{greetingVoices.map(voice => <option key={voice} value={voice}>{voice[0].toUpperCase() + voice.slice(1)}</option>)}</select></label>
    <label className="grid gap-1">Greeting speed · {settings.speechRate}×<input type="range" min="0.75" max="1.5" step="0.05" value={settings.speechRate} onChange={e => onChange({ speechRate: Number(e.target.value) })} /></label>
    <Button type="button" variant="outline" className="justify-self-start" disabled={preview.busy} onClick={() => preview.play(settings)}>{preview.busy ? 'Preparing preview…' : 'Preview greeting voice'}</Button>
    {preview.error && <p role="alert">{preview.error}</p>}
    <h2 className="font-semibold">Briefing &amp; Proactive Help</h2>
    <label className="flex items-center gap-2"><input type="checkbox" checked={settings.briefing} onChange={e => onChange({ briefing: e.target.checked })} /> Show a daily briefing prompt</label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={settings.dailyGreeting} onChange={e => onChange({ dailyGreeting: e.target.checked })} /> Offer a spoken greeting on my first chat open each day</label>
    <h2 className="font-semibold">Access &amp; Privacy</h2>
    <label className="flex items-center gap-2"><input type="checkbox" checked={settings.includeSnapshot !== false} onChange={e => onChange({ includeSnapshot: e.target.checked })} /> Include a recent member snapshot with chat messages</label>
    <p className="text-muted-foreground">This controls automatic context only. It does not grant or revoke the assistant’s permission to look up records you ask about.</p>
    <label className="flex items-center gap-2"><input type="checkbox" checked={!!settings.disabled} onChange={e => onChange({ disabled: e.target.checked })} /> Disable the assistant launcher on this device</label>
  </div>;
}