import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Frame, Maximize2, Minus, Minimize2, Pin, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AssistantTools from '@/components/myassistant/AssistantTools';
import AssistantGreeting from '@/components/myassistant/AssistantGreeting';
import AssistantTakeoverLinks from '@/components/myassistant/AssistantTakeoverLinks';
import AssistantResizeHandles from '@/components/myassistant/AssistantResizeHandles';

export default function AssistantWindow({ title, icon: Icon, accent, open, onClose, onMinimize, children, settings, change, onHelp, onSetup, fullControls, userId, offerDaily, compact = false }) {
  const [takeover, setFull] = useState(false);
  const full = !compact && takeover;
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
  useEffect(() => setPosition(null), [compact]);
  const placed = !full && position;
  const toggleFull = () => setFull(value => !value);
  const closeWindow = () => { setFull(false); setPosition(null); onClose(); };
  return createPortal(<section id="sa-assistant-panel" ref={panel} role="dialog" aria-label={title} data-readable-surface data-managed-position
    data-assistant-takeover={full ? '' : undefined} data-assistant-positioned={placed ? '' : undefined}
    data-assistant-compact={compact ? '' : undefined}
    data-assistant-opacity={fullControls && !full && !compact ? '' : undefined}
    className={`fixed ${open ? 'flex' : 'hidden'} session-record-block min-h-0 flex-col overflow-hidden ${fullControls && settings.frameless ? 'border-0 shadow-none' : 'border shadow-2xl'} ${full ? '' : 'h-[35rem] rounded-xl md:h-[36rem] md:w-[27rem]'}`}
    style={{ '--assistant-opacity': settings.opacity / 100, ...(placed ? {
      '--assistant-x': `${placed.x}px`, '--assistant-y': `${placed.y}px`,
      '--assistant-width': placed.width == null ? undefined : `${placed.width}px`,
      '--assistant-height': placed.height == null ? undefined : `${placed.height}px`,
    } : {}) }}>
    <div className={`flex shrink-0 items-center gap-1 px-2 py-2 ${fullControls && settings.frameless ? '' : `border-t-4 border-b ${accent}`}`}>
      <div className={`flex min-w-0 flex-1 items-center gap-2 ${!full ? 'md:cursor-move md:touch-none' : ''}`}
        onPointerDown={e => {
          if (compact || full || (fullControls && settings.pinned) || window.innerWidth < 768 || e.button !== 0) return;
          const rect = panel.current.getBoundingClientRect();
          drag.current = { id: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={e => {
          const start = drag.current;
          if (start?.id !== e.pointerId) return;
          const rect = panel.current.getBoundingClientRect();
          setPosition({ width: rect.width, height: rect.height, x: Math.max(0, Math.min(document.documentElement.clientWidth - rect.width, e.clientX - start.dx)), y: Math.max(0, Math.min(window.innerHeight - rect.height, e.clientY - start.dy)) });
        }}><Icon className="size-4 shrink-0" /><h2 className="truncate text-sm font-semibold">{title}</h2></div>
      {fullControls && !compact ? <>
        {open && !settings.disabled && <AssistantGreeting settings={settings} userId={userId} offerDaily={offerDaily} />}
        {open && <AssistantTools settings={settings} change={change} onHelp={onHelp} onSetup={onSetup} onTakeover={toggleFull} />}
        <Button size="icon" variant="ghost" className="hidden size-7 md:inline-flex" aria-label="Pin window position" title="Pin window position" aria-pressed={settings.pinned} onClick={() => change({ pinned: !settings.pinned })}><Pin /></Button>
        <Button size="icon" variant="ghost" className="size-7" aria-label="Frameless mode" title="Frameless mode" aria-pressed={settings.frameless} onClick={() => change({ frameless: !settings.frameless })}><Frame /></Button>
      </> : null}
      {!compact && (full || !fullControls) && <Button size="icon" variant="ghost" className="size-7" aria-label={full ? 'Exit takeover' : 'Take over screen'} onClick={toggleFull}>{full ? <Minimize2 /> : <Maximize2 />}</Button>}
      {fullControls && <Button size="icon" variant="ghost" className="size-7" aria-label="Minimize assistant" title="Minimize assistant" onClick={onMinimize}><Minus /></Button>}
      <Button size="icon" variant="ghost" className="size-7 shrink-0" aria-label="Close assistant" onClick={closeWindow}><X /></Button>
    </div>
    {full && fullControls && <AssistantTakeoverLinks onNavigate={closeWindow} />}
    {children}
    {open && !full && <AssistantResizeHandles panel={panel} compact={compact} onResize={setPosition} />}
  </section>, document.body);
}