import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, ChevronUp, Microscope, Pin, RefreshCw, Sparkles } from 'lucide-react';
import { commandDate } from '@/components/commandcenter/useCommandOverview';
import { openDeepDive } from '@/components/deepdive/deepDive';
import { commandGuideSnapshot } from '@/components/commandcenter/commandGuideContext';
import CommandContactQueries from '@/components/commandcenter/CommandContactQueries';
import CommandRecordAction from '@/components/commandcenter/CommandRecordAction';
export default function CommandCard({ source, result, card, expanded, onDragStart, onDrop, onCollapse }) {
  const { Icon } = source;
  const rows = result.data?.rows;
  const span = [4,6,12].includes(card?.span) ? card.span : expanded ? 12 : 6;
  return <article className="cc-panel cc-card" data-tone={source.tone} style={{ '--cc-span':span }} onDragOver={e => { if (e.dataTransfer.types.includes('application/x-command-card')) e.preventDefault(); }} onDrop={onDrop}>
    <div className="cc-card-tools"><div className="cc-kicker" draggable onDragStart={onDragStart} title="Drag to reorder; keyboard controls are in Customize cards">⠿ {source.metric || 'MEMBER INTELLIGENCE'} {card?.pinned && <Pin size={13} aria-label="Pinned" />}</div><div className="cc-actions"><button className="cc-control cc-card-button" type="button" onClick={() => result.refetch()} disabled={result.isFetching} title="Refresh card" aria-label="Refresh card"><RefreshCw size={15} /><span>Refresh</span></button><button className="cc-control cc-card-button" type="button" onClick={onCollapse} aria-expanded={!card?.collapsed} title={card?.collapsed ? 'Expand card' : 'Collapse card'} aria-label={card?.collapsed ? 'Expand card' : 'Collapse card'}>{card?.collapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}<span>{card?.collapsed ? 'Expand' : 'Collapse'}</span></button></div></div>
    <h3><Icon size={19} />{source.label}</h3>
    {!card?.collapsed && <>
      <p>{source.source}</p>
      {result.isPending ? <p role="status" className="cc-loading">Loading records…</p> : !rows ? <p>Records are temporarily unavailable.</p> : !rows.length ? <p>{source.empty}</p> : <ul>
        {rows.slice(0,expanded ? 8 : 3).map((row,i) => <li key={row.id || i}>
          <div>{row.link ? <Link className="cc-record" to={row.link}>{row.label} <ArrowUpRight size={13} /></Link> : row.label}{expanded && row.note && <p>{row.note}</p>}{row.action && <CommandRecordAction row={row} />}</div>
          {row.date && <small>{commandDate(row.date)}</small>}
        </li>)}
      </ul>}
      {rows?.length > 0 && (result.data.more || rows.length > (expanded ? 8 : 3)) && <p><small>Open the workspace for more.</small></p>}
      {rows && (result.isError || result.data?.failures?.length > 0) ? <p role="status"><small>Refresh incomplete. Some records or totals may be out of date.</small></p> : result.dataUpdatedAt > 0 && rows ? <p><small>Checked {commandDate(new Date(result.dataUpdatedAt).toISOString())}</small></p> : null}
      {source.id === 'contacts' && <CommandContactQueries />}
    </>}
    <div className="cc-actions"><Link className="cc-action cc-card-button" to={source.path} title="Open workspace" aria-label="Open workspace"><span>Open workspace</span><ArrowUpRight size={15} /></Link>
      {source.id === 'research' && !card?.collapsed && <button className="cc-control cc-card-button" type="button" title="Start Deep Dive" aria-label="Start Deep Dive" onClick={() => { if (document.fullscreenElement?.matches('[data-command-center]')) document.exitFullscreen().then(() => openDeepDive()); else openDeepDive(); }}><Microscope size={15}/><span>Start Deep Dive</span></button>}
      {!card?.collapsed && (result.isPending ? <button className="cc-action cc-card-button" type="button" disabled title="Ask My Guide · loading records" aria-label="Ask My Guide"><Sparkles size={15} /><span>Ask My Guide</span></button> : <Link className="cc-action cc-card-button" to="/MyGuide" title="Ask My Guide" aria-label={`Ask My Guide about ${source.label}`} state={{ commandQuestion:`Review ${source.label} and help me decide what to do next.`, commandReview:[commandGuideSnapshot(source, result)] }}><Sparkles size={15} /><span>Ask My Guide</span></Link>)}
    </div>
  </article>;
}