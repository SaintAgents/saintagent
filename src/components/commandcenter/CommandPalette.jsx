import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search, Sparkles } from 'lucide-react';
import { commandSources } from '@/components/commandcenter/commandSources';

export default function CommandPalette({ open, close, onAttention, onGlobalSearch, initial }) {
  const shell = useRef(null), nav = useNavigate(), [query,setQuery] = useState(initial || '');
  useEffect(() => { if (open && !shell.current.open) shell.current.showModal(); },[open]);
  const needle = query.trim().toLowerCase();
  const matches = commandSources.filter(s => `${s.label} ${s.source}`.toLowerCase().includes(needle)).slice(0,7);
  const actions = [
    { label:'What needs my attention?', act:onAttention },
    { label:'Open global search', act:() => onGlobalSearch(query.trim()) },
  ];
  function guide() { nav('/MyGuide',{ state:{ commandQuestion:query.trim() || 'Help me prioritize my SaintAgent work today.' } }); }
  function submit(e) {
    e.preventDefault();
    if (/\b(needs? (my )?attention|what (is|needs) urgent|what is overdue)\b/.test(needle)) { close(); onAttention(); }
    else guide();
  }
  return <dialog ref={shell} className="cc-dialog" onCancel={e => { e.preventDefault(); close(); }} aria-label="Universal command palette">
    <form onSubmit={submit}>
      <div className="cc-panel-head"><h2><Search size={17}/> Universal Command</h2><button className="cc-control" type="button" onClick={close}>Esc / Close</button></div>
      <div className="cc-pad"><input className="cc-input" autoFocus aria-label="Search or enter a command" value={query} maxLength={400} onChange={e => setQuery(e.target.value)} placeholder="What needs my attention?" /></div>
      <div className="cc-pad cc-palette-results"><small>Actions</small>{actions.map(({label,act}) => <button key={label} className="cc-control" type="button" onClick={() => { close(); act(); }}>{label}<ArrowUpRight size={13}/></button>)}
        {!!matches.length && <small>Modules</small>}{matches.map(s => <button key={s.id} className="cc-control" type="button" onClick={() => nav(s.path)}>{s.label}<ArrowUpRight size={13}/></button>)}
        <button type="submit" className="cc-control cc-primary"><Sparkles size={16}/> {needle ? 'Review command in My Guide' : 'Ask My Guide'}</button>
      </div>
    </form>
  </dialog>;
}