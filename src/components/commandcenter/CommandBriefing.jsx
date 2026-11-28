import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { commandDate } from '@/components/commandcenter/useCommandOverview';
import { commandSources } from '@/components/commandcenter/commandSources';
import { commandGuideSnapshot } from '@/components/commandcenter/commandGuideContext';
export default function CommandBriefing({ now, data, profile }) {
  const intention = profile.data?.[0]?.intentions?.find(text => typeof text === 'string' && text.trim());
  const counts = [['schedule','confirmed meetings today'],['priorities','priority tasks'],['followups','follow-ups due'],['opportunities','unread interest matches']];
  const facts = counts.flatMap(([id,label]) => data[id].data?.total == null ? [] : [`${data[id].data.total} ${label}`]);
  const next = data.schedule.data?.rows?.find(row => Date.parse(row.date) >= +now);
  const briefing = facts.length ? `${facts.join(' · ')}.` : counts.some(([id]) => data[id].isPending) ? 'Gathering your authorized records…' : 'Your briefing is unavailable right now.';
  const commandReview = counts.map(([id]) => commandGuideSnapshot(commandSources.find(source => source.id === id), data[id]));
  const guideQuestion = 'Review my Daily Briefing. What should I handle first, and what can wait?';
  return <section className="cc-panel cc-briefing" aria-label="Daily briefing">
    <div className="cc-kicker">DAILY BRIEFING</div>
    <h2>Here is what matters most across your world today.</h2>
      <p>Primary intention: {profile.isPending ? 'Loading…' : profile.isError ? 'Unavailable' : intention || <Link className="cc-record" to="/Profile">Set an intention</Link>}</p>
      <p aria-live="polite">{briefing}</p>
      <p>Up next: {next ? <Link className="cc-record" to="/Meetings">{next.label} · {commandDate(next.date)}</Link> : data.schedule.isPending ? 'Loading…' : !data.schedule.data?.rows ? 'Schedule unavailable' : 'No upcoming confirmed meeting in this view'}</p>
      {counts.some(([id]) => data[id].isPending) ? <button className="cc-action cc-primary cc-card-button" type="button" title="Ask My Guide" aria-label="Ask My Guide" disabled><Sparkles size={16} /><span>Ask My Guide</span></button> : <Link className="cc-action cc-primary cc-card-button" to="/MyGuide" title="Ask My Guide" aria-label="Ask My Guide about today’s briefing" state={{ commandQuestion:guideQuestion, commandReview }}><Sparkles size={16} /><span>Ask My Guide <ArrowUpRight className="inline" size={15} /></span></Link>}
  </section>;
}