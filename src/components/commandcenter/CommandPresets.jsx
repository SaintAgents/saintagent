import { useState } from 'react';
import { commandPresets } from '@/components/commandcenter/useCommandLayout';
export default function CommandPresets({ layout, commit }) {
  const [name,setName] = useState(''), [selection,setSelection] = useState('');
  const selected = layout.saved.find(item => item.id === selection);
  function save(e) {
    e.preventDefault();
    const title = name.trim();
    if (!title || layout.saved.length >= 30) return;
    const id = crypto.randomUUID();
    commit(old => ({ ...old,saved:[...old.saved,{ id,title,mode:old.mode,preset:old.preset,order:old.order,cards:old.cards,radar:old.radar }] }));
    setSelection(id); setName('');
  }
  return <div className="cc-pad cc-panel">
    <form onSubmit={save} className="cc-actions"><input className="cc-control" aria-label="Custom layout name" placeholder="Name this layout" value={name} onChange={e => setName(e.target.value)} maxLength={48} /><button className="cc-control" disabled={!name.trim() || layout.saved.length >= 30}>Save current layout</button>{layout.saved.length >= 30 && <small>30 saved layouts. Remove one to save another.</small>}</form>
    {!!layout.saved.length && <div className="cc-actions mt-2"><select className="cc-control" aria-label="Saved layouts" value={selection} onChange={e => setSelection(e.target.value)}><option value="">Saved layouts</option>{layout.saved.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
      <button className="cc-control" disabled={!selected} onClick={() => commit(old => ({ ...old,mode:selected.mode,preset:Object.hasOwn(commandPresets,selected.preset) ? selected.preset : 'Executive',order:[...new Set([...selected.order,...old.order])],cards:selected.cards,radar:selected.radar }))}>Load</button><button className="cc-control" disabled={!selected} onClick={() => { commit(old => ({ ...old,saved:old.saved.filter(item => item.id !== selection) })); setSelection(''); }}>Remove</button></div>}
  </div>;
}