import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Crosshair, Maximize, Minimize, RefreshCw, Search, Sparkles } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import AnimatedBrandLogo from '@/components/hud/AnimatedBrandLogo';

const shield = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/5650186ed_SA_shield.png';

export default function CommandHeader({ user, profile, now, root, mode, setMode, unread, unreadOpen, onSearch, onGuide, onUnread, onRefresh, refreshing }) {
  const [online,setOnline] = useState(navigator.onLine), [full,setFull] = useState(false), [error,setError] = useState('');
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine), screen = () => setFull(document.fullscreenElement === root.current);
    window.addEventListener('online',connection); window.addEventListener('offline',connection); document.addEventListener('fullscreenchange',screen);
    return () => { window.removeEventListener('online',connection); window.removeEventListener('offline',connection); document.removeEventListener('fullscreenchange',screen); };
  },[root]);
  async function toggleFull() {
    setError('');
    try { if (full) await document.exitFullscreen(); else await root.current.requestFullscreen(); }
    catch { setError('Full screen is unavailable in this view.'); }
  }
  const name = profile?.display_name || user.full_name || 'SaintAgent member';
  return <header className="cc-panel cc-header">
    <div className="cc-heading-main"><Link to="/CommandDeck" className="cc-control cc-icon" aria-label="Back to Command Deck" title="Command Deck"><ArrowLeft size={17}/></Link><div><h1>My Command Center</h1><p>Personal Intelligence &amp; Operations</p></div></div>
    <div className="cc-identity"><Avatar className="cc-avatar"><AvatarImage alt="" src={profile?.avatar_url || profile?.gallery_images?.find(Boolean) || user.avatar_url || user.picture} /><AvatarFallback className="bg-transparent">{name.trim().charAt(0).toUpperCase()}</AvatarFallback></Avatar><div><strong>{name}</strong><small>{profile?.sa_number ? `SA#${profile.sa_number}` : 'SaintAgent member'}</small></div></div>
    <div className="cc-time"><time dateTime={now.toISOString()}>{now.toLocaleTimeString([], { hour:'numeric', minute:'2-digit' })}</time><small>{now.toLocaleDateString([], { month:'short', day:'numeric' })} · {new Intl.DateTimeFormat([], { timeZoneName:'short' }).formatToParts(now).find(p => p.type === 'timeZoneName')?.value}</small></div>
    <div className="cc-actions"><span className="cc-status" data-tone={online ? 'green' : 'red'}><i />{online ? 'Network online' : 'Offline'}</span><button className="cc-control cc-primary" onClick={onRefresh} disabled={refreshing || !online} aria-busy={refreshing}><RefreshCw size={16} className={refreshing ? 'motion-safe:animate-spin' : ''}/>{refreshing ? 'Updating…' : 'Update & refresh'}</button><button type="button" className="cc-control" aria-expanded={unreadOpen} aria-controls={unreadOpen ? 'cc-unread-notifications' : undefined} onClick={onUnread}>{unread == null ? 'Unread notifications' : `${unread.toLocaleString()} unread notifications`}</button><button className="cc-control" onClick={onSearch}><Search size={16}/> Search <kbd>Ctrl/⌘ K</kbd></button><button className="cc-control cc-primary" onClick={onGuide}><Sparkles size={16}/> My Guide</button><button className="cc-control cc-icon" onClick={() => setMode(mode === 'Focus' ? 'Overview' : 'Focus')} aria-pressed={mode === 'Focus'} title="Focus mode" aria-label="Focus mode"><Crosshair size={17}/></button><button className="cc-control cc-icon" onClick={toggleFull} title={full ? 'Exit full screen' : 'Full screen'} aria-label={full ? 'Exit full screen' : 'Full screen'}>{full ? <Minimize size={17}/> : <Maximize size={17}/>}</button></div>
    {error && <p role="status" className="basis-full order-last">{error}</p>}
    <div className="ml-auto size-10 shrink-0 overflow-hidden rounded-full border border-secondary bg-sidebar [&>video]:scale-125" data-keep-round>
      <AnimatedBrandLogo fallback={shield} className="block size-full object-cover" />
    </div>
  </header>;
}