import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, X } from 'lucide-react';
import { fastAccessLimit, unavailableFastAccess } from '@/components/hud/fastAccessCatalog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export default function QuickAccessSettings({ groups, pinned, config, displayIds, onSave, onReset, showPulse, onToggleTour, error, onClose }) {
  const [selected, setSelected] = useState('');
  const { ids, labels, folded } = config;
  const available = groups.map(group => ({ ...group, items: group.items.filter(item => !ids.includes(item.id)) }));
  const count = pinned.filter(item => !folded.includes(item.id)).length;
  const patch = change => onSave({ ...config, ...change });
  function move(id, delta) {
    const order = [...ids]; const index = order.indexOf(id); const target = order.indexOf(pinned[pinned.findIndex(item => item.id === id) + delta]?.id);
    if (target < 0) return;
    [order[index], order[target]] = [order[target], order[index]]; patch({ ids: order });
  }
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent data-readable-surface data-quick-access-panel className="max-h-[85dvh] w-11/12 max-w-lg overflow-y-auto rounded-xl [&[role=dialog][data-state=open]]:!z-[100001]" overlayClassName="z-[100000]">
      <DialogTitle>Customize Quick Access</DialogTitle>
      <DialogDescription>Icon Fast Access · {count} visible · {ids.length} of {fastAccessLimit} shortcuts assigned. The four row controls stay in place.</DialogDescription>
      <label className="flex items-center justify-between gap-3 border-b pb-3 text-sm">Pulse the First Tour “!”<input type="checkbox" className="size-4 accent-primary" checked={showPulse} onChange={event => onToggleTour(event.target.checked)} /></label>
      <form className="flex items-end gap-2" onSubmit={event => { event.preventDefault(); if (ids.length < fastAccessLimit && available.some(group => group.items.some(item => item.id === selected))) { patch({ ids: [...ids, selected] }); setSelected(''); } }}>
        <label className="grid min-w-0 flex-1 gap-1 text-sm">Add shortcut<select className="h-11 rounded-md border bg-background px-2 text-foreground" value={selected} onChange={event => setSelected(event.target.value)} disabled={ids.length >= fastAccessLimit}>
          <option value="">{ids.length >= fastAccessLimit ? '20-shortcut limit reached' : 'Choose a shortcut'}</option>
          {available.filter(group => group.items.length || unavailableFastAccess[group.label]).map(group => <optgroup key={group.label} label={group.label}>{group.items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}{unavailableFastAccess[group.label]?.map(label => <option key={label} disabled>{label} (not available)</option>)}</optgroup>)}
        </select></label><Button type="submit" className="h-11" disabled={!selected || ids.length >= fastAccessLimit}><Plus /> Add</Button>
      </form>
      {error && <p role="alert" className="text-sm">Quick access couldn’t be saved on this device.</p>}
      <ul>{pinned.map(({ id, label, Icon }, index) => <li key={id} className="flex flex-wrap items-center gap-1 border-b py-1 last:border-0">
        <Icon aria-hidden="true" className="size-4 shrink-0" /><input key={labels[id] || label} aria-label={`Hover label for ${label}`} title={label} defaultValue={labels[id] || label} placeholder={label} maxLength={60} className="h-9 min-w-24 flex-1 rounded border bg-background px-2 text-sm text-foreground" onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} onBlur={event => { const value = event.target.value.trim() || label; event.target.value = value; if (value !== (labels[id] || label)) patch({ labels: { ...labels, [id]: value } }); }} />
        <div className="flex items-center">
          <Button size="icon" variant="ghost" disabled={!index} aria-label={`Move ${label} up`} onClick={() => move(id, -1)}><ArrowUp /></Button>
          <Button size="icon" variant="ghost" disabled={index === pinned.length - 1} aria-label={`Move ${label} down`} onClick={() => move(id, 1)}><ArrowDown /></Button>
          {displayIds.has(id) ? <Button size="icon" variant="ghost" title={folded.includes(id) ? 'Restore to row' : 'Fold off row'} aria-label={`${folded.includes(id) ? 'Restore' : 'Fold'} ${label}`} onClick={() => patch({ folded: folded.includes(id) ? folded.filter(x => x !== id) : [...folded, id] })}>{folded.includes(id) ? <EyeOff /> : <Eye />}</Button> : <Button size="icon" variant="ghost" aria-label={`Remove ${label}`} title={`Remove ${label}`} onClick={() => patch({ ids: ids.filter(x => x !== id) })}><X /></Button>}
        </div>
      </li>)}</ul>
      <Button type="button" variant="outline" onClick={onReset}>Reset to defaults</Button>
    </DialogContent>
  </Dialog>;
}