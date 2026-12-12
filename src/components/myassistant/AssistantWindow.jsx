import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minimize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AssistantWindow({ title, icon: Icon, accent, open, onClose, children }) {
  const [full, setFull] = useState(false);
  const [position, setPosition] = useState(null);
  const panel = useRef(null);
  const drag = useRef(null);
  const hasPosition = position !== null;
  useEffect(() => {
    if (!open || !hasPosition) return;
    const resetPosition = () => setPosition(null);
    window.addEventListener('resize', resetPosition);
    return () => window.removeEventListener('resize', resetPosition);
  }, [open, hasPosition]);
  const placed = !full && position;
  return createPortal(<section id="sa-assistant-panel" ref={panel} role="dialog" aria-label={title} data-readable-surface data-managed-position
    data-assistant-takeover={full ? '' : undefined} data-assistant-positioned={placed ? '' : undefined}
    className={`fixed ${open ? 'flex' : 'hidden'} session-record-block min-h-0 flex-col overflow-hidden border shadow-2xl ${full ? '' : 'h-[35rem] rounded-xl md:h-[36rem] md:w-[27rem] md:resize'}`}
    style={placed ? { '--assistant-x': `${position.x}px`, '--assistant-y': `${position.y}px` } : undefined}>
    <div className={`flex shrink-0 items-center gap-2 border-t-4 border-b ps-[.75rem] pe-[.75rem] py-2 ${accent}`}>
      <div className={`flex min-w-0 flex-1 items-center gap-2 ${!full ? 'md:cursor-move md:touch-none' : ''}`}
        onPointerDown={e => {
          if (full || window.innerWidth < 768 || e.button !== 0) return;
          const rect = panel.current.getBoundingClientRect();
          drag.current = { id: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={e => {
          const start = drag.current;
          if (start?.id !== e.pointerId) return;
          const rect = panel.current.getBoundingClientRect();
          setPosition({ x: Math.max(0, Math.min(window.innerWidth - rect.width, e.clientX - start.dx)), y: Math.max(0, Math.min(window.innerHeight - rect.height, e.clientY - start.dy)) });
        }}><Icon className="size-4 shrink-0" /><h2 className="truncate text-sm font-semibold">{title}</h2></div>
      <Button size="icon" variant="ghost" aria-label={full ? 'Exit Takeover' : 'Open Takeover'} onClick={() => { panel.current.style.removeProperty('width'); panel.current.style.removeProperty('height'); setFull(!full); }}>
        {full ? <Minimize2 /> : <Maximize2 />}
      </Button>
      <Button size="icon" variant="ghost" className="shrink-0" aria-label="Minimize assistant" onClick={onClose}><X /></Button>
    </div>
    {children}
  </section>, document.body);
}