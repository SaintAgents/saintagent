import { useId, useRef } from 'react';
import { cn } from '@/lib/utils';

export default function SidebarSectionSizer({ label, open, height, onResize, fill = false, topHandle = false, maxSize = 900, defaultSizeClass, fixedContent, children }) {
  const id = useId();
  const body = useRef(null);
  const drag = useRef(null);
  const min = topHandle ? 44 : fill ? 112 : 84;
  const cap = topHandle ? `min(40dvh, ${maxSize}px)` : 'calc(100dvh - 120px)';
  const maxHeight = () => Math.max(min, topHandle ? Math.min(maxSize, window.innerHeight * 0.4, body.current.scrollHeight) : Math.min(900, window.innerHeight - 120));
  const resize = next => onResize(topHandle && next <= 0 ? 0 : Math.round(Math.min(maxHeight(), Math.max(min, next))));
  const collapsed = topHandle && open && height === 0;
  const current = () => topHandle && !collapsed ? Math.max(min, body.current.getBoundingClientRect().height) : body.current.getBoundingClientRect().height;
  const sized = open && Number.isFinite(height);
  const automatic = open && fill && !sized;
  const direction = topHandle ? -1 : 1;
  const keyStep = topHandle ? 44 : 24;
  const handle = open && <div role="separator" tabIndex={0} aria-controls={id} aria-orientation="horizontal"
      aria-label={`Resize ${label}`} title={`Drag up or down to resize ${label}; double-click to reset`}
      className={cn('group flex h-3 shrink-0 touch-none cursor-ns-resize select-none items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring', topHandle && '[@media(pointer:coarse)]:h-7')}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, start: event.clientY, size: current() };
      }}
      onPointerMove={event => {
        if (drag.current?.id === event.pointerId) resize(drag.current.size + direction * (event.clientY - drag.current.start));
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onDoubleClick={() => onResize(undefined)}
      onKeyDown={event => {
        const next = { ArrowUp: () => resize(current() - direction * keyStep), ArrowDown: () => resize(current() + direction * keyStep), Home: () => resize(topHandle ? 0 : min), End: () => resize(maxHeight()), Enter: () => onResize(undefined) }[event.key];
        if (!next) return;
        event.preventDefault();
        next();
      }}><span aria-hidden="true" className="pointer-events-none h-0.5 w-7 bg-muted-foreground group-hover:bg-primary group-focus-visible:bg-primary" /></div>;
  return <div className={cn('flex flex-col', automatic ? 'min-h-32 flex-1' : 'shrink-0')}>
    {topHandle && handle}
    {!collapsed && fixedContent}
    <div id={id} ref={body} aria-hidden={collapsed || undefined} className={cn(
      fill && open && 'flex min-h-0 flex-col',
      automatic && 'flex-1',
      (sized || topHandle) && (fill ? 'overflow-hidden' : 'overflow-y-auto'),
      topHandle && defaultSizeClass,
      collapsed && 'invisible',
    )} style={topHandle ? { maxHeight: `min(${sized ? `${height}px` : 'var(--section-default-size, 100%)'}, max(${min}px, ${cap}))` } : sized ? { height, maxHeight: `min(900px, max(${min}px, ${cap}))` } : undefined}>{children}</div>
    {!topHandle && handle}
  </div>;
}