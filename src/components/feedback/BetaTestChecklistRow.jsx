import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import BetaTestItemEditor from '@/components/feedback/BetaTestItemEditor';

export default function BetaTestChecklistRow({ item, entry = {}, saving, save }) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  return <div className={`space-y-2 border-t py-2 ${item.depth === 2 ? 'pl-6' : ''}`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="flex min-w-0 items-center gap-2 text-sm font-medium">
        <Checkbox checked={!!entry.completed} disabled={saving} onCheckedChange={checked => { save(item.id, { completed: checked === true }).catch(() => {}); }} />
        {item.label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Link to={item.path} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline" aria-label={`Open ${item.label} in a new tab`}>Open <ExternalLink aria-hidden="true" className="size-3" /></Link>
        <Button type="button" size="sm" variant="ghost" aria-expanded={open} onClick={() => { setOpened(true); setOpen(!open); }}>{open ? 'Hide notes' : 'Notes & report'}</Button>
      </div>
    </div>
    {item.hint && <p className="text-sm text-muted-foreground">{item.hint}</p>}
    {opened && <div hidden={!open}><BetaTestItemEditor {...{ item, entry, save, saving }} /></div>}
  </div>;
}