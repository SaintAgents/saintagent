import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AssistantContextControls from '@/components/myassistant/AssistantContextControls';
import AssistantBioReview from '@/components/myassistant/AssistantBioReview';
import AssistantActionHistory from '@/components/myassistant/AssistantActionHistory';
import { useQuery } from '@tanstack/react-query';
import { Brain, Compass, Eye, HelpCircle, Mic, MicOff, Sparkles, Star, VolumeX } from 'lucide-react';
import RightSideTabs from '@/components/hud/RightSideTabs';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AssistantMessages from '@/components/myassistant/AssistantMessages';
import AssistantSavedWork from '@/components/myassistant/AssistantSavedWork';
import AssistantSettings from '@/components/myassistant/AssistantSettings';
import AssistantWindow from '@/components/myassistant/AssistantWindow';
import AssistantLauncher from '@/components/myassistant/AssistantLauncher';
import useAssistantConversation from '@/components/myassistant/useAssistantConversation';
import useAssistantVoice from '@/components/myassistant/useAssistantVoice';
import AssistantConversationMode from '@/components/myassistant/AssistantConversationMode';
import AssistantWalkthrough from '@/components/myassistant/AssistantWalkthrough';
import useAssistantView from '@/components/myassistant/useAssistantView';

const defaults = { name: 'My Assistant', icon: 'sparkles', accent: 'primary', greeting: '', voice: '', autoOpen: false, briefing: false };
const icons = { sparkles: Sparkles, compass: Compass, star: Star, brain: Brain, eye: Eye };
const accents = { primary: 'border-t-primary', secondary: 'border-t-secondary', accent: 'border-t-accent' };
const routes = { 'command deck': '/CommandDeck', projects: '/Projects', missions: '/Missions', circles: '/Circles', marketplace: '/Marketplace', messages: '/Messages', settings: '/Settings', 'daily ops': '/DailyOps', meetings: '/Meetings', notes: '/Notes', 'observation deck': '/ObservationDeck' };
const autoOpened = new Set();

export default function MyAssistant({ userId, currentPage, supportOnly = false, previewOnly = false }) {
  const key = `sa-my-assistant:${userId}:preferences`;
  const [settings, setSettings] = useState(() => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(key)) }; } catch { return defaults; } });
  const [open, setOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const [tab, setTab] = useState(supportOnly ? 'support' : 'chat');
  const showSupport = useCallback(() => { setTab('support'); setOpen(true); }, []);
  const [initialWork, setInitialWork] = useState('memory');
  const [input, setInput] = useState('');
  const [researchDraft, setResearchDraft] = useState('');
  const [selected, setSelected] = useState(null);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [workDraft, setWorkDraft] = useState('');
  const [bioDraft, setBioDraft] = useState(null);
  const [transcriptReady, setTranscriptReady] = useState(false);
  const { pathname, search } = useLocation();
  const pageKey = pathname + search;
  const getAssistantView = useAssistantView(pageKey);
  const selection = selected?.pageKey === pageKey ? selected.text : '';
  const id = new URLSearchParams(search).get('id');
  const recordHint = /^(MissionDetail|EventDetail|ListingDetail|News|ProjectTrack)$/i.test(currentPage) && /^[\w-]{1,100}$/.test(id || '') ? id : undefined;
  const displayTab = supportOnly ? 'support' : tab;
  const field = useRef(null);
  const launcher = useRef(null);
  const focusInput = useRef(false);
  const navigate = useNavigate();
  const chat = useAssistantConversation(userId, activated);
  const voice = useAssistantVoice(open && displayTab === 'chat' && bioDraft === null && !settings.disabled, settings.voice);
  const count = useQuery({ queryKey: ['my-assistant-counts', userId], enabled: open && !supportOnly && tab !== 'support', staleTime: 30000, queryFn: async () => {
    const { rows } = await base44.entities.PersonalAssistantItem.aggregate({ query: { created_by_id: userId, status: 'active' }, groupBy: 'kind' });
    return Object.fromEntries(rows.map(row => [row.kind, row.count]));
  } });
  function show(focus = true) { focusInput.current = focus; setActivated(true); setOpen(true); setTab('chat'); }
  function close() { voice.stop(); setOpen(false); requestAnimationFrame(() => launcher.current?.focus()); }
  useEffect(() => {
    if (!supportOnly && !autoOpened.has(userId)) { autoOpened.add(userId); if (settings.autoOpen && !settings.disabled) show(false); }
  }, [userId, supportOnly]);
  useEffect(() => { if (open && tab === 'chat' && focusInput.current) { focusInput.current = false; field.current?.focus(); } }, [open, tab]);
  useEffect(() => {
    if (supportOnly || settings.disabled) return;
    const summon = event => {
      const draft = event.detail?.draft;
      if (typeof draft === 'string' && draft.trim()) {
        if (event.detail?.researchHandoff) setResearchDraft(draft.trim().slice(0, 6000));
        else setInput(current => current.trim() ? current : draft.trim().slice(0, 6000));
      }
      show();
    };
    const keyboard = e => { if (!e.repeat && !e.defaultPrevented && e.altKey && e.shiftKey && e.code === 'KeyA') { e.preventDefault(); open && tab === 'chat' ? close() : show(); } };
    document.addEventListener('openMyAssistant', summon);
    document.addEventListener('keydown', keyboard);
    return () => { document.removeEventListener('openMyAssistant', summon); document.removeEventListener('keydown', keyboard); };
  }, [open, supportOnly, tab, settings.disabled]);
  function saveSettings(patch) {
    const next = { ...settings, ...patch }; setSettings(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }
  function pickFile(next) {
    setFileError('');
    if (next && (next.size === 0 || next.size > 10 * 1024 * 1024 || !/\.(pdf|txt|md|csv|png|jpe?g|webp)$/i.test(next.name))) {
      setFileError('Choose a non-empty PDF, text, CSV or supported image up to 10 MB.'); return;
    }
    setFile(next);
  }
  async function send(raw) {
    const text = raw.trim();
    if (!text || chat.sending || chat.loading || settings.disabled || supportOnly) return;
    const match = text.match(/^(?:please )?(?:open|go to|navigate to|take me to) (?:the )?(.+?)[.!?]?$/i);
    const target = match?.[1]?.toLowerCase();
    if (!file && !selection && target && Object.hasOwn(routes, target)) { setInput(''); setTranscriptReady(false); navigate(routes[target]); return; }
    voice.stop();
    setInput('');
    if (await chat.send(text, { page: currentPage, route: pathname.replace(/^(\/[^/]+)\/.+$/, '$1/:record'), view: getAssistantView(), recordHint, selectedText: selection || undefined, file })) {
      setSelected(null); setFile(null); setTranscriptReady(false);
    } else setInput(previous => previous || text);
  }
  const Icon = supportOnly ? HelpCircle : icons[settings.icon] || Sparkles;
  const title = supportOnly ? 'Saint Support' : settings.name.trim() || defaults.name;
  return <>
    {!open && ((supportOnly || settings.disabled) ? <Button ref={launcher} data-deck-tour="help" onClick={showSupport} title="Open Saint Support" className={`fixed bottom-[calc(6rem+var(--activity-ticker-height,0px))] right-4 z-[170] gap-2 shadow-lg md:bottom-[calc(1.5rem+var(--activity-ticker-height,0px))] md:right-16 md:inline-flex ${settings.disabled && !supportOnly ? 'inline-flex' : 'hidden'}`} aria-label="Open Saint Support" aria-controls="sa-assistant-panel"><HelpCircle />Saint Support</Button> : <AssistantLauncher launcher={launcher} userId={userId} previewOnly={previewOnly} label={`Open ${title}`} onOpen={() => tab === 'support' ? showSupport() : show()} />)}
    <AssistantWindow title={title} icon={Icon} accent={accents[settings.accent] || accents.primary} open={open} onClose={close}>
      {!supportOnly && <div className="flex shrink-0 flex-wrap items-center gap-1 border-b px-3 py-2">
        {[['chat', 'Chat'], ['support', 'Saint Support'], ['work', count.isSuccess ? `Saved work · ${count.data.memory || 0} memories` : 'Saved work'], ['actions', 'Actions'], ['settings', 'Settings']].filter(([id]) => !settings.disabled || id === 'support' || id === 'settings').map(([id, label]) => <Button size="sm" variant={tab === id ? 'default' : 'ghost'} className="aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-current" aria-pressed={tab === id} key={id} onClick={() => { setInitialWork('memory'); setWorkDraft(''); if (id === 'chat') setActivated(true); if (id === 'support') voice.stop(); setTab(id); }}>{label}</Button>)}
        {tab === 'chat' && !settings.disabled && bioDraft === null && <Button size="sm" variant="ghost" disabled={chat.sending || chat.loading} onClick={() => { if (window.confirm('Start a new conversation? This stops resuming the current chat; it does not delete saved work or erase chat history.')) { chat.reset(); setInput(''); setSelected(null); setFile(null); setTranscriptReady(false); voice.stop(); } }}>New chat</Button>}
      </div>}
      <RightSideTabs currentPage={currentPage} readView={getAssistantView} visible={open && displayTab === 'support'} panelOpen={open} onOpen={showSupport} onClose={close} previewOnly={previewOnly} />
      {open && displayTab !== 'support' && (displayTab === 'chat' && !settings.disabled ? bioDraft !== null ? <AssistantBioReview draft={bioDraft} onClose={() => setBioDraft(null)} /> : <AssistantConversationMode onStart={voice.stop}>
        <AssistantWalkthrough key={pageKey} page={currentPage} voice={voice} />
        {settings.briefing && <Button className="mx-3 mt-2 self-start" size="sm" disabled={chat.loading || chat.sending} onClick={() => send('Give me a daily briefing on my active objectives, projects and missions, with the next three priorities and any blockers visible in my records.')}>Daily briefing</Button>}
        {!!count.data?.objective && <Button className="mx-3 mt-2 self-start" size="sm" onClick={() => { setInitialWork('objective'); setWorkDraft(''); setTab('work'); }}>Resume work · {count.data.objective} active</Button>}
        <AssistantMessages chat={chat} greeting={settings.greeting} onPrompt={send} voice={voice} onSupport={() => { voice.stop(); showSupport(); }} onReviewBio={setBioDraft} onSaveObjective={text => { setWorkDraft(text); setInitialWork('objective'); setTab('work'); }} />
        {voice.voiceError && <p role="alert" className="px-3 text-xs">{voice.voiceError}</p>}
        {!voice.canListen && <p className="px-3 text-xs text-muted-foreground">Dictation is unavailable on this device. You can still type a message.</p>}
        {researchDraft && <div className="shrink-0 space-y-2 border-t p-2 text-xs">
          <details><summary className="cursor-pointer font-medium">Review research draft</summary><p className="max-h-32 overflow-auto whitespace-pre-wrap break-words p-1">{researchDraft}</p></details>
          <div className="flex flex-wrap gap-1"><Button size="sm" type="button" variant="outline" disabled={input.trim().length + researchDraft.length + (input.trim() ? 2 : 0) > 6000} onClick={() => { setInput(current => [current.trim(), researchDraft].filter(Boolean).join('\n\n')); setResearchDraft(''); field.current?.focus(); }}>{input.trim() ? 'Append to message' : 'Use draft'}</Button><Button size="sm" type="button" variant="ghost" onClick={() => setResearchDraft('')}>Dismiss</Button></div>
        </div>}
        <AssistantContextControls page={currentPage} recordHint={recordHint} selection={selection} setSelection={text => setSelected(text ? { pageKey, text } : null)} file={file} setFile={pickFile} disabled={chat.sending} />
        {fileError && <p role="alert" className="px-3 text-xs">{fileError}</p>}
        {(voice.listening || voice.speaking || transcriptReady) && <p role="status" className="px-3 text-xs">{voice.listening ? 'Listening…' : voice.speaking ? 'Speaking…' : 'Review or edit the transcript before sending.'}</p>}
        <form className="flex shrink-0 items-center gap-1 border-t p-2" onSubmit={e => { e.preventDefault(); send(input); }}>
          <Input ref={field} aria-label="Message My Assistant" placeholder="Ask or say what you want to do…" value={input} maxLength={6000} onChange={e => setInput(e.target.value)} />
          {voice.canListen && <Button type="button" size="icon" aria-pressed={voice.listening} aria-label={voice.listening ? 'Stop dictation' : 'Dictate a message'} onClick={() => voice.listen(text => { if (text.trim()) { setInput(current => [current.trim(), text.trim()].filter(Boolean).join(' ').slice(0, 6000)); setTranscriptReady(true); } })} disabled={chat.sending || chat.loading}>{voice.listening ? <MicOff /> : <Mic />}</Button>}
          {voice.canSpeak && <Button size="icon" type="button" aria-label="Stop reading aloud" onClick={voice.stop}><VolumeX /></Button>}
          <Button type="submit" size="sm" disabled={!input.trim() || voice.listening || chat.sending || chat.loading || !!chat.retry}>Send</Button>
        </form>
      </AssistantConversationMode> : <div className="min-h-0 flex-1 overflow-auto">{tab === 'work' ? <AssistantSavedWork userId={userId} initialKind={initialWork} initialText={workDraft} onResume={text => { setInput(`Help me resume this objective: ${text}`); setActivated(true); focusInput.current = true; setTab('chat'); }} /> : tab === 'actions' ? <AssistantActionHistory userId={userId} /> : <AssistantSettings settings={settings} onChange={saveSettings} voices={voice.voices} />}</div>)}
    </AssistantWindow>
  </>;
}