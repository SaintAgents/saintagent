import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { safePath, hasProjectDestination } from '@/components/live/activity';
import LiveMemberEventAction from '@/components/live/LiveMemberEventAction';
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
};

export default function LiveEventAction({ event, close }) {
  if (!event.is_demo && ['new_members', 'sign_ins'].includes(event.category)) return <LiveMemberEventAction event={event} close={close} />;
  const direct = safePath(event.action_path);
  const fallback = event.is_demo ? null : categoryLinks[event.category];
  const label = event.is_demo && event.category === 'research' ? 'Open sample research' : 'Open related record';
  if (!direct && hasProjectDestination(event)) return <LiveProjectEvent key={event.source_key} sourceKey={event.source_key} close={close} />;
  if (!direct && !fallback) return <p className="text-sm text-muted-foreground">{event.is_demo ? 'This demo has no linked record.' : 'No related record is linked to this update.'}</p>;
  return <Button asChild variant="outline" className="h-auto min-h-9 whitespace-normal text-left">
    <Link to={direct || fallback[0]} onClick={close}>{direct ? label : fallback[1]} <ArrowRight aria-hidden="true" /></Link>
  </Button>;
}