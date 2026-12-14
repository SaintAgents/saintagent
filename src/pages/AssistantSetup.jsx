import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import AssistantSettings from '@/components/myassistant/AssistantSettings';
import { navigationSetting } from '@/components/myassistant/AssistantNavigationReview';
import { readAssistantPreferences, writeAssistantPreferences } from '@/components/myassistant/assistantPreferences';

export default function AssistantSetup() {
  const { user } = useAuth();
  const [draft, setDraft] = useState(() => readAssistantPreferences(user?.id));
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const change = patch => { setDraft(previous => ({ ...previous, ...patch })); setStatus(''); };
  function deploy(e) {
    e.preventDefault();
    const { name, greeting, icon, accent, greetingVoice, speechRate, dailyGreeting, briefing, disabled, includeSnapshot } = draft;
    try { writeAssistantPreferences(user.id, { name, greeting, icon, accent, greetingVoice, speechRate, dailyGreeting, briefing, disabled, includeSnapshot, [navigationSetting]: draft[navigationSetting] === true }); setFailed(false); setStatus('Setup deployed to My Assistant on this browser.'); }
    catch { setFailed(true); setStatus('Could not save your setup on this browser.'); }
  }
  return <section data-readable-surface className="mx-auto my-6 max-w-2xl space-y-4 rounded-xl border bg-card p-5 text-card-foreground sm:p-8">
    <h1 className="font-heading text-2xl font-semibold">Assistant Setup</h1>
    <p className="text-sm text-muted-foreground">Review your preferences, then deploy them to your floating assistant.</p>
    <form onSubmit={deploy} className="space-y-4">
      <AssistantSettings settings={draft} onChange={change} />
      <div className="space-y-1 border-t pt-4">
        <h2 className="font-semibold">Take the Wheel &amp; Drive</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft[navigationSetting] === true} disabled={draft.disabled} onChange={e => change({ [navigationSetting]: e.target.checked })} /> Allow navigation proposals</label>
        <p className="text-sm text-muted-foreground">Off by default. When enabled, My Assistant can propose opening a supported SaintAgent page if its navigation tool is available. You must approve each proposal. It can’t click controls, fill forms, or submit changes.</p>
      </div>
      <Button type="submit">Deploy</Button>{' '}<Button variant="outline" asChild><Link to="/CommandDeck">Command Deck</Link></Button>
      {status && <p role={failed ? 'alert' : 'status'}>{status}</p>}
    </form>
  </section>;
}