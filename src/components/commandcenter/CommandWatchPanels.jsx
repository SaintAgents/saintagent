import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ListChecks, Radio, ArrowUpRight } from 'lucide-react';
import { commandDate } from '@/components/commandcenter/useCommandOverview';
import CommandRecordAction from '@/components/commandcenter/CommandRecordAction';

function Rows({ items, empty }) {
  return items.length ? <ul className="cc-rows">{items.map((row,i) => <li key={row.id || `${row.label}-${i}`} data-tone={row.tone}>
    <small>{row.caption || commandDate(row.date)}</small><Link to={row.link || row.path}>{row.label}<ArrowUpRight size={13} /></Link>
    {row.action && <CommandRecordAction row={row} />}
  </li>)}</ul> : <p className="cc-pad">{empty}</p>;
}
const attention = [['priorities','Assigned task','/Planner'],['decisions','Meeting invitation','/Meetings'],['followups','CRM follow-up','/CRM']];
export function CommandOperations({ data, now }) {
  const today = now.toLocaleDateString('sv-SE');
  const rows = [...(data.schedule.data?.rows || []).filter(row => new Date(row.date).toDateString() === now.toDateString()), ...(data.priorities.data?.rows || []).filter(row => row.date === today).map(row => ({ ...row,caption:'Due today · Assigned task' }))];
  return <section id="cc-operations" className="cc-panel"><header className="cc-panel-head"><h2><CalendarClock size={17} /> Today’s Operations</h2></header>
    <Rows items={rows.map(row => ({ ...row,path:row.caption ? '/Planner' : '/Meetings' }))} empty={data.schedule.isPending || data.priorities.isPending ? 'Loading operations…' : !data.schedule.data?.rows || !data.priorities.data?.rows ? 'Some operations are unavailable.' : 'No confirmed meetings or assigned tasks due today in this view.'} />
    <Link className="cc-action cc-footer-link" to="/Meetings">Open schedule</Link></section>;
}
export function CommandAttention({ data }) {
  const [filter,setFilter] = useState('All');
  const rows = attention.flatMap(([key,caption,path]) => (data[key].data?.rows || []).map(row => ({ ...row,path, caption:`${row.critical ? 'Critical' : 'Action'} · ${caption}`, tone:row.critical ? 'red' : 'orange' })));
  rows.sort((a,b) => Number(!!b.critical)-Number(!!a.critical) || (a.date || '9999').localeCompare(b.date || '9999'));
  return <section id="cc-attention" className="cc-panel"><header className="cc-panel-head"><h2><ListChecks size={17} /> Attention Queue</h2></header>
    <div className="cc-pad cc-actions">{['All','Critical'].map(value => <button key={value} className="cc-control" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}</div>
    <Rows items={(filter === 'Critical' ? rows.filter(row => row.critical) : rows).slice(0,8)} empty={attention.some(([key]) => data[key].isPending) ? 'Checking priorities…' : attention.some(([key]) => !data[key].data?.rows) ? 'Some sources are unavailable.' : filter === 'Critical' ? 'No critical items in this view.' : 'All clear for the sources checked.'} />
  </section>;
}
export function CommandStream({ result }) {
  const [frozen, setFrozen] = useState(null), [dismissed, setDismissed] = useState([]), [unread, setUnread] = useState(false), [expanded, setExpanded] = useState(false);
  const current = result.data?.rows || [];
  const rows = (frozen?.rows || current).filter(row => !dismissed.includes(row.id) && (!unread || row.unread));
  return <section id="cc-stream" className="cc-panel" data-tone="violet"><header className="cc-panel-head"><h2><Radio size={17} /> Intelligence Stream</h2></header>
    <div className="cc-pad cc-actions"><button className="cc-control" onClick={() => setFrozen(frozen ? null : { rows:current, at:result.dataUpdatedAt })}>{frozen ? 'Resume' : 'Pause'}</button><button className="cc-control" aria-pressed={unread} onClick={() => setUnread(!unread)}>Unread</button><button className="cc-control" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Show less' : 'Expand'}</button></div>
    <ul className="cc-rows">{rows.slice(0,expanded ? 8 : 4).map(row => <li key={row.id}><small>{commandDate(row.date)} · {row.kind?.replaceAll('_',' ')}{row.unread ? ' · Unread' : ''}</small>{row.link ? <Link to={row.link}>{row.label}</Link> : <strong>{row.label}</strong>}{expanded && row.note && <p>{row.note}</p>}<button className="cc-control" onClick={() => setDismissed(old => [...old,row.id])} aria-label={`Dismiss ${row.label}`}>Dismiss</button></li>)}</ul>
    {!rows.length && <p className="cc-pad">{result.isPending ? 'Loading intelligence…' : !result.data?.rows && !frozen ? 'Intelligence is unavailable.' : 'No items in this view.'}</p>}
    <small className="cc-pad">{frozen ? 'Paused' : 'Last synchronized'} {(frozen?.at || (!frozen && result.dataUpdatedAt)) ? commandDate(new Date(frozen?.at || result.dataUpdatedAt).toISOString()) : ''}</small>
  </section>;
}