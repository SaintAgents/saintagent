import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import BadgesBar from '@/components/badges/BadgesBar';
import { cn } from '@/lib/utils';

export default function SidebarMemberInfo({ compact, profile, user, notifications = [], mode, onModeChange, onNavigate }) {
  const memberId = profile?.sa_number || profile?.user_id;
  const { data: badges = [] } = useQuery({ queryKey: ['userBadges', memberId], enabled: !!memberId && !compact, staleTime: 1800000, refetchOnWindowFocus: false,
    queryFn: () => base44.entities.Badge.filter({ user_id: memberId, status: 'active' }, '-created_date', 500) });
  if (!user) return null;
  const name = profile?.display_name || user.full_name || 'Member';
  const status = ({ focus: 'Focus', dnd: 'Do Not Disturb', online: 'Online', offline: 'Offline' })[profile?.status] || 'Online';
  const unread = notifications.some(notification => !notification.is_read);
  const modes = <Button type="button" variant="outline" size="sm" className="h-7 shrink-0 px-1.5" aria-label={`Navigation: ${mode}. Switch to ${mode === 'simple' ? 'Advanced' : 'Simple'}`} title={`Switch to ${mode === 'simple' ? 'Advanced' : 'Simple'} navigation`} onClick={() => onModeChange(mode === 'simple' ? 'advanced' : 'simple')}>{compact ? (mode === 'simple' ? 'S' : 'A') : mode === 'simple' ? 'Simple' : 'Advanced'}</Button>;
  return <div data-sidebar-member-info aria-label="Member information" className={cn('relative shrink-0 border-t bg-background p-1.5 text-foreground', compact ? 'flex flex-col items-center gap-1' : 'flex items-center gap-2')}>
    <Link to="/Matches" onClick={onNavigate} className="relative grid min-h-10 min-w-10 shrink-0 place-items-center" aria-label={`AI Matching · ${name} · ${status}${unread ? ' · Unread notifications' : ''}`} title={`AI Matching · ${name} · ${status}${unread ? ' · Unread notifications' : ''}`}>
      <Avatar className="size-8"><AvatarImage src={profile?.avatar_url} alt="" /><AvatarFallback>{name.slice(0, 1)}</AvatarFallback></Avatar>
      <Sparkles className="absolute -bottom-0.5 left-0 size-3 text-primary" aria-hidden="true" />
      <span aria-hidden="true" className={cn('absolute bottom-0 right-0 size-2.5 rounded-full border border-background', profile?.status === 'dnd' ? 'bg-destructive' : profile?.status === 'offline' ? 'bg-muted-foreground' : 'bg-chart-2')} />
      {unread && <span aria-hidden="true" className="absolute right-0 top-0 size-2 rounded-full bg-primary" />}
    </Link>
    {!compact && <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold" title={name}>{name}</p><p className="truncate text-xs capitalize text-muted-foreground">{user.role} · {status}</p><BadgesBar badges={badges} defaultIfEmpty={false} max={3} /></div>}
    {modes}
  </div>;
}