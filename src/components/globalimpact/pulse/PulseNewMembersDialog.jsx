import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatTime } from '@/components/live/activity';

export default function PulseNewMembersDialog({ event, close }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['pulse-new-members', user?.id], enabled: !event.is_demo && !!user?.id,
    queryFn: async () => (await base44.functions.invoke('listPulseNewMembers', {})).data.members,
    staleTime: 30_000, retry: false,
  });
  const members = event.is_demo ? event.sampleMembers ?? [] : query.data ?? [];
  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent data-readable-surface className="max-h-[85dvh] overflow-auto">
      <DialogHeader><DialogTitle>New Members</DialogTitle><DialogDescription>{event.is_demo ? 'Fictional members from this demo update.' : 'Public profiles of members who joined in the last 30 days, newest first.'}</DialogDescription></DialogHeader>
      <div className="space-y-1 border-b pb-3">
        <p className="font-semibold">{event.headline}</p>
        {event.description && <p className="whitespace-pre-wrap">{event.description}</p>}
        {formatTime(event.created_date) && <p className="text-xs text-muted-foreground">{formatTime(event.created_date)}</p>}
        {!event.is_demo && /^\/v\/[a-z0-9_-]+$/i.test(event.action_path || '') && <Link to={event.action_path} onClick={close} className="text-sm underline">Open announced profile</Link>}
      </div>
      {!event.is_demo && (query.isPending ? <p role="status">{user ? 'Loading new members…' : 'Sign in to see recent members.'}</p> : query.isError ? <p role="alert">New members couldn’t be loaded. <Button variant="outline" size="sm" onClick={() => query.refetch()}>Retry</Button></p> : !members.length ? <p>No public profiles from the last 30 days.</p> : null)}
      {!!members.length && <ul className="divide-y" aria-label="Recently joined members">{members.map(member => <li key={member.id || member.name} className="flex items-center gap-3 py-2">
        <Avatar><AvatarImage src={member.avatar} alt="" /><AvatarFallback>{member.name.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
        <div className="min-w-0 break-words">
          {event.is_demo ? <p className="font-medium">{member.name}</p> : <Link to={`/v/${encodeURIComponent(member.id)}`} className="font-medium underline" onClick={close}>{member.name}</Link>}
          <p className="text-xs text-muted-foreground">{event.is_demo ? member.note : `Joined ${formatTime(member.joinedAt)}`}</p>
        </div>
      </li>)}</ul>}
    </DialogContent>
  </Dialog>;
}