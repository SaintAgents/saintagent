import { Link } from 'react-router-dom';
import { ArrowUpRight, Pin, Sparkles } from 'lucide-react';
import { commandDate } from '@/components/commandcenter/useCommandOverview';
import { openDeepDive } from '@/components/deepdive/deepDive';
import { commandGuideSnapshot } from '@/components/commandcenter/commandGuideContext';
export default function CommandCard({ source, result, card, expanded, onDragStart, onDrop, onCollapse }) {
  const { Icon } = source;
  const rows = result.data?.rows;
  const span = [4,6,12].includes(card?.span) ? card.span : expanded ? 12 : 6;
  return <article className="cc-panel cc-card" data-tone={source.tone} style={{ '--cc-span':span }} onDragOver={e => { if (e.dataTransfer.types.includes('application/x-command-card')) e.preventDefault(); }} onDrop={onDrop}>
    <div className="cc-card-tools"><div className="cc-kicker" draggable onDragStart={onDragStart} title="Drag to reorder; keyboard controls are in Customize cards">⠿ {source.metric || 'MEMBER INTELLIGENCE'} {card?.pinned && <Pin size={13} aria-label="Pinned" />}</div><div className="cc-actions"><button className="cc-control" type="button" onClick={() => result.refetch()} disabled={result.isFetching}>Refresh</button><button className="cc-control" type="button" onClick={onCollapse} aria-expanded={!card?.collapsed}>{card?.collapsed ? 'Expand' : 'Collapse'}</button></div></div>
    <h3><Icon size={19} />{source.label}</h3>
    {!card?.collapsed && <>
      <p>{source.source}</p>
      {result.isPending ? <p role="status" className="cc-loading">Loading records…</p> : !rows ? <p>Records are temporarily unavailable.</p> : !rows.length ? <p>{source.empty}</p> : <ul>
        {rows.slice(0,expanded ? 8 : 3).map(({ label,date,link,note },i) => <li key={i}>
          <div>{link ? <Link className="cc-record" to={link}>{label} <ArrowUpRight size={13} /></Link> : label}{expanded && note && <p>{note}</p>}</div>
          {date && <small>{commandDate(date)}</small>}
        </li>)}
      </ul>}
      {rows?.length > 0 && (result.data.more || rows.length > (expanded ? 8 : 3)) && <p><small>Open the workspace for more.</small></p>}
      {result.dataUpdatedAt > 0 && rows && <p><small>Checked {commandDate(new Date(result.dataUpdatedAt).toISOString())}</small></p>}
    </>}
    <div className="cc-actions"><Link className="cc-action" to={source.path}>Open workspace <ArrowUpRight size={15} /></Link>
      {source.id === 'research' && !card?.collapsed && <button className="cc-control" type="button" onClick={() => { if (document.fullscreenElement?.matches('[data-command-center]')) document.exitFullscreen().then(() => openDeepDive()); else openDeepDive(); }}>Start Deep Dive</button>}
      {!card?.collapsed && (result.isPending ? <button className="cc-action" type="button" disabled><Sparkles size={15} /> Ask My Guide</button> : <Link className="cc-action" to="/MyGuide" state={{ commandQuestion:`Review ${source.label} and help me decide what to do next.`, commandReview:[commandGuideSnapshot(source, result)] }}><Sparkles size={15} /> Ask My Guide</Link>)}
    </div>
  </article>;
}