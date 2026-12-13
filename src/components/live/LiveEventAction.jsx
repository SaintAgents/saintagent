import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { safePath, memberTarget, hasProjectDestination } from '@/components/live/activity';
import LiveProjectEvent from '@/components/live/LiveProjectEvent';

const categoryLinks = {
  matches: ['/Matches', 'Explore matches'],
  funding: ['/SharedSearch', 'Explore funding opportunities'],
  projects: ['/Projects', 'Browse projects'],
  research: ['/Intelligence', 'Explore research'],
  collaborations: ['/FindCollaborators', 'Explore collaborations'],
  needs: ['/Missions', 'Explore missions and needs'],
  opportunities: ['/SharedSearch', 'Explore opportunities'],
  watchlist: ['/Watchlist', 'Open Watchlist'],
  impact: ['/GlobalImpactDashboard', 'Explore global impact'],
  personal: ['/MyCommandCenter', 'Open My Command Center'],
  earnings: ['/ImpactDashboard', 'Explore earnings'],
  signals: ['/SharedSearch', 'Explore related projects'],
  new_members: ['/Profiles', 'Browse community profiles'],
  sign_ins: ['/Profiles', 'Browse community profiles'],
};

export default function LiveEventAction({ event, close }) {
  const path = safePath(event.action_path);
  const memberEvent = ['new_members', 'sign_ins'].includes(event.category);
  const announcedProfileId = !event.is_demo && memberEvent && /^\/v\/([a-f0-9]{24})$/i.exec(path || '')?.[1];
  const accountId = !event.is_demo && memberTarget(event);
  const direct = announcedProfileId ? `/member/${announcedProfileId}` : path || (/^[a-f0-9]{24}$/i.test(accountId || '') ? `/member/${accountId}` : null);
  const fallback = event.is_demo ? null : categoryLinks[event.category];
  const label = memberEvent ? 'View profile' : event.is_demo && event.category === 'research' ? 'Open sample research' : 'Open related record';
  if (!direct && hasProjectDestination(event)) return <LiveProjectEvent key={event.source_key} sourceKey={event.source_key} close={close} />;
  if (!direct && !fallback) return <p className="text-sm text-muted-foreground">{event.is_demo ? 'This demo has no linked record.' : 'No related record is linked to this update.'}</p>;
  return <Button asChild variant="outline" className="h-auto min-h-9 whitespace-normal text-left">
    <Link to={direct || fallback[0]} onClick={close}>{direct ? label : fallback[1]} <ArrowRight aria-hidden="true" /></Link>
  </Button>;
}