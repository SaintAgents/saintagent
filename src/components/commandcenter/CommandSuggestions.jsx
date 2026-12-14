import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { commandDate } from '@/components/commandcenter/useCommandOverview';

const actions = [
  ['priorities','Review priority tasks. Start with anything blocked or urgent.','/Planner'],
  ['decisions','Respond to pending meeting invitations.','/Meetings'],
  ['schedule','Check today’s meetings and set an agenda for the next one.','/Meetings'],
  ['followups','Review the CRM follow-ups that are due.','/CRM'],
  ['opportunities','Shortlist an opportunity that fits your interests.','/Missions'],
  ['projects','Check the next milestone on a project in progress.','/Projects'],
];

export default function CommandSuggestions({ refresh }) {
  const result = refresh.data;
  const next = actions.filter(([key]) => result?.counts[key] > 0).slice(0,3);
  return <section className="cc-panel cc-suggestions" data-tone="violet" aria-busy={refresh.isPending}>
    <header className="cc-panel-head"><h2><Sparkles size={17}/> Top Suggestions</h2>{result && <small>Updated {commandDate(result.updatedAt)}</small>}</header>
    {refresh.isPending ? <p className="cc-pad" role="status">Refreshing dashboard records, running Matches, and scanning for recurring synchronicities…</p> : !result ? <p className="cc-pad" role="status">{refresh.isError ? 'Refresh didn’t finish. Try Update & refresh again.' : 'Select Update & refresh for fresh matches, synchronicity patterns, and suggested next steps.'}</p> : <>
      {result.errors.length > 0 && <p className="cc-pad" role="status">Could not refresh: {result.errors.join(', ')}. {result.refreshHint}</p>}
      <div className="cc-suggestion-grid cc-pad" aria-live="polite">
        <div><h3>Matches</h3>{result.matchTotal == null ? <p>{result.matchNeedsProfile ? <>Set up <Link className="cc-record" to="/Profile">your profile</Link> to run a match scan.</> : 'Match scan unavailable.'}</p> : result.matches.length ? <><p>{result.matchTotal} candidates in this scan. Top matches:</p><ul>{result.matches.map(({name,score},i) => <li key={i}>{name} · {Math.round(score)}%</li>)}</ul></> : <p>No match suggestions in this scan.</p>}<Link className="cc-record" to="/Matches">Open Matches <ArrowUpRight size={13}/></Link></div>
        <div><h3>Synchronicity Engine</h3>{result.signalCount == null ? <p>Synchronicity scan unavailable.</p> : result.themes.length ? <><p>Recurring themes in your {result.signalCount} recent entries:</p><ul>{result.themes.map(([name,n]) => <li key={name} className="capitalize">{name} · {n} entries</li>)}</ul><p>Pick one theme and note the context next time it appears.</p></> : <p>{result.signalCount ? 'No repeated themes in the recent entries checked.' : 'No recent entries to scan yet.'}</p>}<Link className="cc-record" to="/SynchronicityEngine">Open Synchronicity Engine <ArrowUpRight size={13}/></Link></div>
        <div><h3>Suggested next steps</h3>{next.length ? <ol className="list-decimal pl-4">{next.map(([key,text,path]) => <li key={key}><Link className="cc-record" to={path}>{text}</Link></li>)}</ol> : <p>No next steps surfaced from the records checked.</p>}</div>
      </div>
    </>}
  </section>;
}