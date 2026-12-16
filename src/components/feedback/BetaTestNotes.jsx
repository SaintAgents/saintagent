import { useState } from 'react';
import { createPortal } from 'react-dom';
import { StickyNote, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import QuickNotes from '@/components/dock/QuickNotes';
import { widget } from '@/components/dock/dockCatalog';
import useBetaNotesDrag from '@/components/feedback/useBetaNotesDrag';

export default function BetaTestNotes({ prefs, commit, error, page }) {
  const [open, setOpen] = useState(true);
  const { panel, handle, style } = useBetaNotesDrag();
  const card = prefs.cards.find(item => item.type === 'Quick Notes');
  function save(note) {
    commit(previous => {
      const current = previous.cards.find(item => item.id === card?.id);
      return { cards: current
        ? previous.cards.map(item => item === current ? { ...item, settings: { ...item.settings, note } } : item)
        : [...previous.cards, { ...widget('Quick Notes', { note }), deck: previous.active }] };
    });
  }
  return createPortal(<section ref={panel} style={style} data-beta-test-notes data-readable-surface data-no-filter="true" className="fixed flex flex-col overflow-hidden rounded-md border shadow-xl session-record-block" aria-label="Beta test Quick Notes">
    <div className="flex shrink-0 items-stretch gap-2 border-b pr-1">
      <div {...handle} className="flex min-w-0 flex-1 touch-none select-none cursor-grab items-center gap-2 py-1 pl-3 active:cursor-grabbing" title="Drag to move Quick Notes">
        <StickyNote size={16} aria-hidden="true" />
        <h2 className="min-w-0 truncate text-sm font-semibold">Quick Notes</h2>
      </div>
      <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={open ? 'Collapse Quick Notes' : 'Open Quick Notes'} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? <X /> : <StickyNote />}</Button>
    </div>
    <div hidden={!open} className="min-h-0 overflow-auto py-2 pl-3 pr-3">
      <p className="mb-2 text-xs text-muted-foreground">Testing: {page}</p>
      <QuickNotes value={card?.settings?.note} save={save} startNew />
      {error && <p role="status" className="mt-2 text-xs">Could not sync Quick Notes to your account.</p>}
    </div>
  </section>, document.body);
}