import React, { useCallback, useEffect, useRef, useState } from 'react';
import { systemConfirm } from '@/components/system/systemDialogs.js';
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
import AssistantHistory from '@/components/myassistant/AssistantHistory';
import AssistantCheckpoints from '@/components/myassistant/AssistantCheckpoints';
import AssistantHelpPrompts from '@/components/myassistant/AssistantHelpPrompts';
import { assistantDefaults as defaults, readAssistantPreferences, writeAssistantPreferences } from '@/components/myassistant/assistantPreferences';
import { assistantFileError } from '@/components/myassistant/assistantAttachments';
import AssistantWindow from '@/components/myassistant/AssistantWindow';
import AssistantLauncher from '@/components/myassistant/AssistantLauncher';
import useAssistantConversation from '@/components/myassistant/useAssistantConversation';
import useAssistantVoice from '@/components/myassistant/useAssistantVoice';
import AssistantConversationMode from '@/components/myassistant/AssistantConversationMode';
import AssistantWalkthrough from '@/components/myassistant/AssistantWalkthrough';
import AssistantScreenControl from '@/components/myassistant/AssistantScreenControl';
import AssistantNavigationReview, { navigationSetting } from '@/components/myassistant/AssistantNavigationReview';
import useAssistantView from '@/components/myassistant/useAssistantView';
import { assistantPageIntent } from '@/components/myassistant/assistantPageIntent';
import AssistantPageApproval from '@/components/myassistant/AssistantPageApproval';
import AssistantControlReview from '@/components/myassistant/AssistantControlReview';
import useAssistantPageControl from '@/components/myassistant/useAssistantPageControl';

const icons = { sparkles: Sparkles, compass: Compass, star: Star, brain: Brain, eye: Eye };
const accents = { primary: 'border-t-primary', secondary: 'border-t-secondary', accent: 'border-t-accent' };

const autoOpened = new Set();

export default function MyAssistant({ userId, currentPage, supportOnly = false, previewOnly = false, betaTestKey }) {
  const compact = Boolean(betaTestKey);
  const lastBetaTest = useRef(null);
  const [settings, setSettings] = useState(() => readAssistantPreferences(userId));
  const [help, setHelp] = useState(false);
  const [workTab, setWorkTab] = useState('objective');
  useEffect(() => {
    const sync = e => { if (e.detail?.userId === userId) setSettings(e.detail.settings); };
    window.addEventListener('assistantPreferencesChanged', sync);
    return () => window.removeEventListener('assistantPreferencesChanged', sync);
  }, [userId]);
  const [open, setOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const [tab, setTab] = useState(supportOnly ? 'support' : 'chat');
  const showSupport = useCallback(() => { setTab('support'); setOpen(true); }, []);
  const [input, setInput] = useState('');
  const [driveRequest, setDriveRequest] = useState(null);
  const [researchDraft, setResearchDraft] = useState('');
  const [selected, setSelected] = useState(null);
  const [files, setFiles] = useState([]);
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
  const displayTab = supportOnly || settings.disabled ? 'support' : tab;
  const driveEnabled = settings[navigationSetting] === true && !previewOnly && !compact;
  const pageControl = useAssistantPageControl(driveEnabled, pageKey);
  useEffect(() => { setDriveRequest(null); pageControl.clear(); }, [pageKey, displayTab, driveEnabled]);
  const field = useRef(null);
  const launcher = useRef(null);
  const focusInput = useRef(false);
  const navigate = useNavigate();
  const chat = useAssistantConversation(userId, activated);
  const deviceVoice = useAssistantVoice(open && displayTab === 'chat' && bioDraft === null && !settings.disabled, settings.voice);
  const voice = { ...deviceVoice, canSpeak: deviceVoice.canSpeak && settings.spokenReplies, speak: text => { if (settings.spokenReplies) deviceVoice.speak(text); } };
  const count = useQuery({ queryKey: ['my-assistant-counts', userId], enabled: open && !supportOnly && tab !== 'support', staleTime: 30000, queryFn: async () => {
    const { rows } = await base44.entities.PersonalAssistantItem.aggregate({ query: { created_by_id: userId, status: 'active' }, groupBy: 'kind' });
    return Object.fromEntries(rows.map(row => [row.kind, row.count]));
  } });
  function show(focus = true) { focusInput.current = focus; setActivated(true); setOpen(true); setTab('chat'); }
  function close() { setDriveRequest(null); pageControl.clear(); voice.stop(); setOpen(false); requestAnimationFrame(() => launcher.current?.focus()); }
  useEffect(() => {
    if (!supportOnly && !autoOpened.has(userId)) { autoOpened.add(userId); if (settings.autoOpen && !settings.disabled) show(false); }
  }, [userId, supportOnly]);
  useEffect(() => {
    if (lastBetaTest.current === betaTestKey) return;
    const leavingTest = lastBetaTest.current && !betaTestKey;
    lastBetaTest.current = betaTestKey;
    if (leavingTest) { voice.stop(); setOpen(false); }
    if (!betaTestKey) return;
    setHelp(false);
    setBioDraft(null);
    if (supportOnly || settings.disabled) showSupport();
    else show(false);
  }, [betaTestKey, supportOnly, settings.disabled]);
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
    if (patch.spokenReplies === false) voice.stop();
    setSettings(previous => ({ ...previous, ...patch }));
    try { writeAssistantPreferences(userId, patch); } catch { /* keep the session setting if storage is unavailable */ }
  }
  function addFiles(incoming) {
    if (!incoming.length || chat.sending || chat.loading) return;
    const error = assistantFileError(files, incoming);
    setFileError(error);
    if (!error) setFiles(current => [...current, ...incoming]);
  }
  function resume(id, note) {
    if (!chat.reopen(id)) return;
    if (note) setInput(`Help me resume from this checkpoint: ${note}`);
    show();
  }
  function openWork(kind, draft = '') { setWorkDraft(draft); setWorkTab(kind); setTab(kind === 'objective' || kind === 'checkpoint' ? 'work' : kind); }
  const goToSetup = () => { close(); navigate('/AssistantSetup'); };
  const latestReply = chat.messages.findLast(message => message.role === 'assistant' && !message.hidden && typeof message.content === 'string' && message.content.trim())?.content;
  async function send(raw) {
    const text = raw.trim();
    if (!text || chat.sending || chat.loading || settings.disabled || supportOnly) return;
    const intent = !previewOnly && !compact && !files.length && !selection && assistantPageIntent(text);
    if (!previewOnly && !files.length && !selection && !intent?.destination && pageControl.request(text)) {
      setDriveRequest(null); voice.stop(); setInput(''); setTranscriptReady(false);
      return;
    }
    pageControl.clear();
    if (intent) {
      voice.stop(); setInput(''); setTranscriptReady(false);
      if (intent.review) {
        const hint = !driveEnabled ? 'Turn on Take Control to request page navigation.' : !intent.destination ? 'Name a page, for example: “Take control and open Projects.”' : '';
        setDriveRequest({ pageKey, destination: intent.destination, hint });
      } else { setDriveRequest(null); navigate(`/${intent.destination}`); }
      return;
    }
    voice.stop();
    setInput('');
    const driveRequestId = driveEnabled ? window.crypto.randomUUID() : undefined;
    setDriveRequest(driveRequestId ? { id: driveRequestId, pageKey } : null);
    if (await chat.send(text, { page: currentPage, betaTest: compact, route: pathname.replace(/^(\/[^/]+)\/.+$/, '$1/:record'), view: getAssistantView(), recordHint, selectedText: selection || undefined, files, includeSnapshot: settings.includeSnapshot, driveRequestId })) {
      setSelected(null); setFiles([]); setFileError(''); setTranscriptReady(false);
    } else setInput(previous => previous || text);
  }
  const Icon = supportOnly ? HelpCircle : icons[settings.icon] || Sparkles;
  const title = supportOnly ? 'Saint Support' : settings.name.trim() || defaults.name;
  const control = !previewOnly && <AssistantScreenControl enabled={driveEnabled} onToggle={() => {
    setDriveRequest(null);
    saveSettings({ [navigationSetting]: !driveEnabled });
    window.base44NativeBridge?.haptics?.selection?.();
  }} />;
  return <>
    {!open && ((supportOnly || settings.disabled) ? <Button ref={launcher} data-deck-tour="help" onClick={showSupport} title="Open Saint Support" className={`fixed bottom-[calc(6rem+var(--activity-ticker-height,0px))] right-4 z-[170] gap-2 shadow-lg md:bottom-[calc(1.5rem+var(--activity-ticker-height,0px))] md:right-16 md:inline-flex ${settings.disabled && !supportOnly ? 'inline-flex' : 'hidden'}`} aria-label="Open Saint Support" aria-controls="sa-assistant-panel"><HelpCircle />Saint Support</Button> : <AssistantLauncher launcher={launcher} userId={userId} previewOnly={previewOnly} label={`Open ${title}`} onOpen={() => show()} />)}
    <AssistantWindow title={compact ? `${title} · Beta Test` : title} compact={compact} icon={Icon} accent={accents[settings.accent] || accents.primary} open={open} onClose={() => { setHelp(false); close(); }} onMinimize={close} settings={settings} change={saveSettings} fullControls={!supportOnly} userId={userId} offerDaily={displayTab === 'chat'} onHelp={() => { if (!settings.disabled) show(false); setHelp(value => !value); }} onSetup={goToSetup}>
      {!supportOnly && <div className="flex shrink-0 flex-wrap items-center gap-1 border-b px-3 py-2">
        {[['chat', 'Chat'], ['support', 'Saint Support'], ['history', 'History'], ['work', 'Saved Work'], ['actions', 'Actions']].filter(([id]) => (!settings.disabled || id === 'support') && (!compact || id === 'chat' || id === 'support')).map(([id, label]) => <Button size="sm" variant={tab === id ? 'default' : 'ghost'} className="aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-current" aria-pressed={tab === id} key={id} onClick={() => { if (id === 'work') openWork('objective'); else { if (id === 'chat') setActivated(true); setTab(id); } if (id !== 'chat') voice.stop(); }}>{label}</Button>)}
        {tab === 'chat' && !settings.disabled && bioDraft === null && <Button size="sm" variant="ghost" disabled={chat.sending || chat.loading} onClick={async () => { if (await systemConfirm('Start a new conversation? Saved work and history will stay available.')) { chat.reset(); setInput(''); setSelected(null); setFiles([]); setFileError(''); setTranscriptReady(false); voice.stop(); } }}>New chat</Button>}
        {settings.disabled && <Button size="sm" variant="ghost" onClick={goToSetup}>Assistant Setup</Button>}
      </div>}
      {open && help && !supportOnly && !settings.disabled && <AssistantHelpPrompts onPick={prompt => { setInput(prompt); setHelp(false); show(); requestAnimationFrame(() => field.current?.focus()); }} />}
      <RightSideTabs currentPage={currentPage} readView={getAssistantView} visible={open && displayTab === 'support'} panelOpen={open} onOpen={showSupport} onClose={close} previewOnly={previewOnly} suppressAutoOpen={compact} />
      {open && displayTab !== 'support' && (displayTab === 'chat' && !settings.disabled ? bioDraft !== null ? <AssistantBioReview draft={bioDraft} onClose={() => setBioDraft(null)} /> : <AssistantConversationMode compact={compact} onStart={() => { voice.stop(); setDriveRequest(null); }} driveEnabled={driveEnabled} control={control} navigationEnabled={!previewOnly} pageControl={pageControl}>
        <AssistantWalkthrough key={pageKey} page={currentPage} voice={voice}>{!compact && control}</AssistantWalkthrough>
        {!compact && settings.briefing && <Button className="mx-3 mt-2 self-start" size="sm" disabled={chat.loading || chat.sending} onClick={() => send('Give me a daily briefing on my active objectives, projects and missions, with the next three priorities and any blockers visible in my records.')}>Daily briefing</Button>}
        {!compact && !!count.data?.objective && <Button className="mx-3 mt-2 self-start" size="sm" onClick={() => openWork('objective')}>Resume work · {count.data.objective} active</Button>}
        <AssistantMessages chat={chat} greeting={settings.greeting} onPrompt={send} voice={voice} onSupport={() => { voice.stop(); showSupport(); }} onReviewBio={setBioDraft} onSaveObjective={text => openWork('objective', text)} onProtocol={text => openWork('instruction', text)} />
        {driveRequest?.pageKey === pageKey && (driveRequest.hint ? <p role="status" className="px-3 py-2 text-sm">{driveRequest.hint}</p> : driveEnabled && (driveRequest.destination ? <AssistantPageApproval destination={driveRequest.destination}
          onApprove={() => { setDriveRequest(null); navigate(`/${driveRequest.destination}`); }} onCancel={() => setDriveRequest({ pageKey, hint: 'Navigation cancelled.' })} /> : <AssistantNavigationReview key={driveRequest.id} messages={chat.messages} requestId={driveRequest.id} />))}
        <AssistantControlReview control={pageControl} />
        {voice.voiceError && <p role="alert" className="px-3 text-xs">{voice.voiceError}</p>}
        {!compact && !voice.canListen && <p className="px-3 text-xs text-muted-foreground">Dictation is unavailable on this device. You can still type a message.</p>}
        {researchDraft && <div className="shrink-0 space-y-2 border-t p-2 text-xs">
          <details><summary className="cursor-pointer font-medium">Review research draft</summary><p className="max-h-32 overflow-auto whitespace-pre-wrap break-words p-1">{researchDraft}</p></details>
          <div className="flex flex-wrap gap-1"><Button size="sm" type="button" variant="outline" disabled={input.trim().length + researchDraft.length + (input.trim() ? 2 : 0) > 6000} onClick={() => { setInput(current => [current.trim(), researchDraft].filter(Boolean).join('\n\n')); setResearchDraft(''); field.current?.focus(); }}>{input.trim() ? 'Append to message' : 'Use draft'}</Button><Button size="sm" type="button" variant="ghost" onClick={() => setResearchDraft('')}>Dismiss</Button></div>
        </div>}
        {(!compact || files.length > 0 || selection) && <AssistantContextControls page={currentPage} recordHint={recordHint} selection={selection} setSelection={text => setSelected(text ? { pageKey, text } : null)} files={files} addFiles={addFiles} removeFile={index => { setFiles(current => current.filter((_, i) => i !== index)); setFileError(''); }} disabled={chat.sending || chat.loading} />}
        {fileError && <p role="alert" className="px-3 text-xs">{fileError}</p>}
        {(voice.listening || voice.speaking || transcriptReady) && <p role="status" className="px-3 text-xs">{voice.listening ? 'Listening…' : voice.speaking ? 'Speaking…' : 'Review or edit the transcript before sending.'}</p>}
        <form className="flex shrink-0 items-center gap-1 border-t p-2" onSubmit={e => { e.preventDefault(); send(input); }} onPaste={e => { const pasted = Array.from(e.clipboardData.files); if (pasted.length) { e.preventDefault(); addFiles(pasted); } }} onDragOver={e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }} onDrop={e => { const dropped = Array.from(e.dataTransfer.files); if (dropped.length) { e.preventDefault(); addFiles(dropped); } }}>
          <Button type="button" size="icon" variant="ghost" aria-label={`Teach your assistant${count.isSuccess ? `, ${count.data.memory || 0} active saved memories` : ''}`} title="Teach your assistant" onClick={() => openWork('memory')}><Brain />{count.isSuccess && <span>{count.data.memory || 0}</span>}</Button>
          <Input ref={field} aria-label="Message My Assistant" placeholder="Ask or say what you want to do…" value={input} maxLength={6000} onChange={e => setInput(e.target.value)} />
          {voice.canListen && <Button type="button" size="icon" aria-pressed={voice.listening} aria-label={voice.listening ? 'Stop dictation' : 'Dictate a message'} onClick={() => voice.listen(text => { if (text.trim()) { setInput(current => [current.trim(), text.trim()].filter(Boolean).join(' ').slice(0, 6000)); setTranscriptReady(true); } })} disabled={chat.sending || chat.loading}>{voice.listening ? <MicOff /> : <Mic />}</Button>}
          {voice.canSpeak && <Button size="icon" type="button" aria-label="Stop reading aloud" onClick={voice.stop}><VolumeX /></Button>}
          <Button type="submit" size="sm" disabled={!input.trim() || voice.listening || chat.sending || chat.loading || !!chat.retry}>Send</Button>
        </form>
        {!compact && <div className="shrink-0 px-2 pb-1"><Button type="button" size="sm" variant="ghost" onClick={() => openWork('instruction')}>Protocols</Button>{latestReply && <Button type="button" size="sm" variant="ghost" onClick={() => openWork('instruction', latestReply)}>Use last reply as a draft</Button>}</div>}
      </AssistantConversationMode> : !settings.disabled && <div className="min-h-0 flex-1 overflow-auto">
        {tab === 'history' && <AssistantHistory userId={userId} currentId={chat.id} onResume={resume} />}
        {tab === 'actions' && <AssistantActionHistory userId={userId} />}
        {tab === 'work' && <div className="flex gap-2 border-b p-3">{[['checkpoint', 'Checkpoints'], ['objective', 'In Progress']].map(([kind, label]) => <Button key={kind} size="sm" variant={workTab === kind ? 'default' : 'ghost'} aria-pressed={workTab === kind} onClick={() => openWork(kind)}>{label}</Button>)}</div>}
        {tab === 'work' && workTab === 'checkpoint' ? <AssistantCheckpoints userId={userId} conversationId={chat.id} onResume={resume} /> : ['work', 'memory', 'instruction'].includes(tab) && <AssistantSavedWork key={tab} userId={userId} initialKind={tab === 'work' ? 'objective' : tab} initialText={workDraft} onResume={text => { setInput(`Help me resume this objective: ${text}`); show(); }} />}
      </div>)}
    </AssistantWindow>
  </>;
}