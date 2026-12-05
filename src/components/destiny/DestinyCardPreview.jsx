import { useState } from 'react';
import PlayingCardFace from '@/components/destiny/PlayingCardFace';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export default function DestinyCardPreview({ label, card, reading }) {
  const [mode, setMode] = useState(null);
  return (
    <div className="w-28" onPointerEnter={(event) => {
      if (event.pointerType === 'mouse') setMode(current => current ?? 'hover');
    }} onPointerLeave={(event) => {
      if (event.pointerType === 'mouse') setMode(current => current === 'hover' ? null : current);
    }}>
      <Popover open={mode !== null} onOpenChange={(open) => setMode(open ? 'pinned' : null)}>
        <PopoverTrigger asChild>
          <button type="button" aria-label={`${label}: ${reading.title}. Show card meaning`} className="flex w-full cursor-help flex-col items-center gap-1 rounded-lg border border-transparent p-2 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" onClick={(event) => {
            event.preventDefault();
            setMode(current => current === 'pinned' ? null : 'pinned');
          }}>
            <PlayingCardFace card={card} />
            <span className="text-xs font-medium text-slate-700">{label}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent sideOffset={0} collisionPadding={12} className="z-[9999] w-64 max-w-[calc(100vw-1.5rem)]" onOpenAutoFocus={(event) => event.preventDefault()} onCloseAutoFocus={(event) => event.preventDefault()} aria-label={reading.title}>
          <p className="text-sm font-semibold text-slate-900">{reading.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{reading.meaning}</p>
        </PopoverContent>
      </Popover>
    </div>
  );
}