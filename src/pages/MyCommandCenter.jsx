import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Crosshair } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import CommandBriefing from '@/components/commandcenter/CommandBriefing';
import CommandCard from '@/components/commandcenter/CommandCard';
import CommandHeader from '@/components/commandcenter/CommandHeader';
import CommandUnreadNotifications from '@/components/commandcenter/CommandUnreadNotifications';
import CommandSuggestions from '@/components/commandcenter/CommandSuggestions';
import useCommandRefresh from '@/components/commandcenter/useCommandRefresh';
import CommandGuide from '@/components/commandcenter/CommandGuide';
import CommandLayoutControls from '@/components/commandcenter/CommandLayoutControls';
import CommandPalette from '@/components/commandcenter/CommandPalette';
import { CommandOperations, CommandAttention, CommandStream } from '@/components/commandcenter/CommandWatchPanels';
import { commandSources } from '@/components/commandcenter/commandSources';
import { useCommandOverview } from '@/components/commandcenter/useCommandOverview';
import useCommandLayout, { commandModes, commandPresets } from '@/components/commandcenter/useCommandLayout';
import '@/components/commandcenter/commandCenter.css';
const CommandRadar = lazy(() => import('@/components/commandcenter/CommandRadar'));
const sourceById = Object.fromEntries(commandSources.map(s => [s.id,s]));
const telemetry = ['missions','projects','schedule','priorities','circles','contacts','opportunities','impact'];


function Overview({ user }) {
  const root = useRef(null), navigate = useNavigate(), [palette,setPalette] = useState(false);
  const { now,data } = useCommandOverview(user);
  const profile = useQuery({ queryKey:['myProfile',user.email], queryFn:() => base44.entities.UserProfile.filter({ user_id:user.email },'-updated_date',1), enabled:!!user.email, refetchOnMount:false, refetchOnWindowFocus:query => query.state.status === 'error' });
  const settings = useCommandLayout(user), { layout,visible,commit } = settings;
  const refresh = useCommandRefresh(user, data, profile);
  const [overviewRadar, setOverviewRadar] = useState(false);
  const compact = layout.mode === 'Overview';
  const setMode = mode => { if (mode === 'Overview') setOverviewRadar(false); commit(old => ({ ...old,mode })); };
  const { preset } = layout;
  const radar = compact ? overviewRadar : layout.radar;
  const toggleRadar = () => compact ? setOverviewRadar(value => !value) : commit(old => ({ ...old,radar:!old.radar }));
  const allowed = commandPresets[preset], cards = visible.filter(id => !allowed || allowed.includes(id));
  const attention = () => root.current?.querySelector('#cc-attention')?.scrollIntoView({ block:'center' });
  const [showUnread,setShowUnread] = useState(false);
  useEffect(() => { const key = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); } }; window.addEventListener('keydown',key); return () => window.removeEventListener('keydown',key); },[]);
  const guide = () => navigate('/MyGuide',{ state:{ commandQuestion:'Help me prioritize my SaintAgent work today. Suggest next steps for me to review.' } });
  return <section data-command-center data-compact={compact} className="cc-wrap" ref={root}>
    <div className="cc-shell">
      <CommandHeader user={user} profile={profile.data?.[0]} now={now} root={root} mode={layout.mode} setMode={setMode} unread={data.activity.data?.total} onSearch={() => setPalette(true)} onGuide={guide} unreadOpen={showUnread} onUnread={() => setShowUnread(open => !open)} onRefresh={() => refresh.mutate()} refreshing={refresh.isPending} />
      {showUnread && <CommandUnreadNotifications user={user} />}
      <CommandSuggestions refresh={refresh} />
      <div className="cc-top"><CommandBriefing now={now} data={data} profile={profile} />
        <nav className="cc-panel cc-strip" aria-label="Executive telemetry">{telemetry.map(id => { const {metric,label,Icon,path,tone} = sourceById[id], result = data[id]; return <Link key={id} to={path} data-tone={tone}><span className="cc-readout-label"><Icon size={14} /><ArrowUpRight size={12} /></span><strong className={result.isPending ? 'cc-loading' : ''}>{result.data?.total ?? '—'}</strong><span>{metric || label}</span><small>{result.isPending ? 'Syncing' : result.data?.total == null ? 'Unavailable' : id === 'impact' ? 'Recorded output' : 'Current records'}</small></Link>; })}</nav>
      </div>
      <div className="cc-console-tools cc-actions"><button className="cc-control" onClick={attention}><Crosshair size={16}/> What Needs My Attention?</button><button className="cc-control" aria-expanded={radar} onClick={toggleRadar}>{radar ? 'Minimize radar' : 'Show radar'}</button></div>
      <div className="cc-console" data-radar={radar}><CommandOperations data={data} now={now} />{radar && <Suspense fallback={<p className="cc-panel cc-pad cc-loading">Loading radar…</p>}><CommandRadar result={data.circles} /></Suspense>}<CommandAttention data={data} /></div>
      <div className="cc-heading"><div><div className="cc-kicker">WORKSPACE</div><h2>Operational Modules</h2></div><div className="cc-actions" role="group" aria-label="Dashboard view">{commandModes.map(mode => <button key={mode} className="cc-control" aria-pressed={layout.mode === mode} onClick={() => setMode(mode)}>{mode}</button>)}<select className="cc-control" aria-label="Workspace preset" value={preset} onChange={e => { const value = e.target.value; commit(old => ({ ...old,preset:value,mode:old.mode === 'Focus' ? 'Overview' : old.mode })); }}>{Object.keys(commandPresets).map(name => <option key={name}>{name}</option>)}</select></div></div>
      <CommandLayoutControls settings={settings} />
      {layout.mode !== 'Focus' && <div className="cc-lower"><div>{cards.length ? <div className="cc-grid">{cards.map(id => <CommandCard key={id} source={sourceById[id]} result={data[id]} card={layout.cards[id]} expanded={layout.mode === 'Expanded'} onCollapse={() => settings.patch(id,{ collapsed:!layout.cards[id]?.collapsed })} onDragStart={e => e.dataTransfer.setData('application/x-command-card',id)} onDrop={e => { const from = e.dataTransfer.getData('application/x-command-card'); if (!cards.includes(from) || !!layout.cards[from]?.pinned !== !!layout.cards[id]?.pinned) return; e.preventDefault(); settings.move(from,id); }} />)}</div> : <p className="cc-panel cc-pad">No cards are visible. Use Customize cards to show a card.</p>}</div><div className="cc-intel"><CommandGuide data={data} /><CommandStream result={data.activity} /></div></div>}
    </div>
    {palette && <CommandPalette open close={() => setPalette(false)} onAttention={attention} onGlobalSearch={query => { const open = () => document.dispatchEvent(new CustomEvent('openCommandGlobalSearch',{ detail:{ query } })); if (document.fullscreenElement === root.current) document.exitFullscreen().then(open); else open(); }} />}
  </section>;
}

export default function MyCommandCenter() {
  const { user } = useAuth();
  return user?.id ? <Overview key={user.id} user={user} /> : null;
}