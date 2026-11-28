import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { commandDate } from '@/components/commandcenter/useCommandOverview';
export default function CommandBriefing({ now, data, profile }) {
  const intention = profile.data?.[0]?.intentions?.find(text => typeof text === 'string' && text.trim());
  const counts = [['schedule','confirmed meetings today'],['priorities','priority tasks'],['followups','follow-ups due'],['opportunities','unread interest matches']];
  const facts = counts.flatMap(([id,label]) => data[id].data?.total == null ? [] : [`${data[id].data.total} ${label}`]);
  const next = data.schedule.data?.rows?.find(row => Date.parse(row.date) >= +now);
  const briefing = facts.length ? `${facts.join(' · ')}.` : counts.some(([id]) => data[id].isPending) ? 'Gathering your authorized records…' : 'Your briefing is unavailable right now.';
  const guideQuestion = facts.length ? `Help me prioritize my SaintAgent work today. My Command Center shows: ${facts.join(', ')}. Suggest next steps for me to review, and tell me what else you need to know.` : 'Help me decide what to prioritize in my SaintAgent Command Center today.';
  return <section className="cc-panel cc-briefing" aria-label="Daily briefing">
    <div className="cc-kicker">DAILY BRIEFING</div>
    <h2>Here is what matters most across your world today.</h2>
      <p>Primary intention: {profile.isPending ? 'Loading…' : profile.isError ? 'Unavailable' : intention || <Link className="cc-record" to="/Profile">Set an intention</Link>}</p>
      <p aria-live="polite">{briefing}</p>
      <p>Up next: {next ? <Link className="cc-record" to="/Meetings">{next.label} · {commandDate(next.date)}</Link> : data.schedule.isPending ? 'Loading…' : !data.schedule.data?.rows ? 'Schedule unavailable' : 'No upcoming confirmed meeting in this view'}</p>
      <Link className="cc-action cc-primary" to="/MyGuide" state={{ commandQuestion:guideQuestion }}><Sparkles size={16} /> Ask My Guide <ArrowUpRight size={15} /></Link>
  </section>;
}