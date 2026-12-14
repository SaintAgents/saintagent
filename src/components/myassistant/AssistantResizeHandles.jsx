import React, { useRef } from 'react';

const handles = {
  top: 'inset-x-3 top-0 h-2 cursor-ns-resize', bottom: 'inset-x-3 bottom-0 h-2 cursor-ns-resize',
  left: 'inset-y-3 left-0 w-2 cursor-ew-resize', right: 'inset-y-3 right-0 w-2 cursor-ew-resize',
  'top left': 'left-0 top-0 size-3 cursor-nwse-resize', 'top right': 'right-0 top-0 size-3 cursor-nesw-resize',
  'bottom left': 'bottom-0 left-0 size-3 cursor-nesw-resize', 'bottom right': 'bottom-0 right-0 size-3 cursor-nwse-resize',
};
const clamp = (value, low, high) => Math.max(low, Math.min(value, high));

export default function AssistantResizeHandles({ panel, onResize }) {
  const bounds = useRef(null), gesture = useRef(null);
  function resize(edge, rect, dx, dy) {
    const viewport = document.documentElement;
    const inset = window.getComputedStyle(bounds.current);
    const limit = { top: parseFloat(inset.top), left: parseFloat(inset.left), right: viewport.clientWidth - parseFloat(inset.right), bottom: window.innerHeight - parseFloat(inset.bottom) };
    const rem = parseFloat(window.getComputedStyle(viewport).fontSize);
    const left = edge.includes('left') ? clamp(rect.left + dx, limit.left, rect.right - Math.min(20 * rem, rect.right - limit.left)) : rect.left;
    const right = edge.includes('right') ? clamp(rect.right + dx, rect.left + Math.min(20 * rem, limit.right - rect.left), limit.right) : rect.right;
    const top = edge.includes('top') ? clamp(rect.top + dy, limit.top, rect.bottom - Math.min(18 * rem, rect.bottom - limit.top)) : rect.top;
    const bottom = edge.includes('bottom') ? clamp(rect.bottom + dy, rect.top + Math.min(18 * rem, limit.bottom - rect.top), limit.bottom) : rect.bottom;
    onResize({ x: left, y: top, width: right - left, height: bottom - top });
  }
  return <div className="hidden md:contents">
    <div ref={bounds} aria-hidden="true" className="pointer-events-none invisible fixed left-[env(safe-area-inset-left,0px)] right-[env(safe-area-inset-right,0px)] top-[var(--assistant-top)] bottom-[env(safe-area-inset-bottom,0px)]" />
    {Object.entries(handles).map(([edge, placement]) => <button key={edge} type="button" data-assistant-resize
      className={`absolute z-10 touch-none ${placement}`} aria-label={`Resize assistant from ${edge}`} tabIndex={edge.includes(' ') ? -1 : 0}
      onPointerDown={e => {
        if (e.button !== 0 || gesture.current) return;
        e.preventDefault();
        gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, rect: panel.current.getBoundingClientRect() };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e => {
        const start = gesture.current;
        if (start?.id === e.pointerId) resize(edge, start.rect, e.clientX - start.x, e.clientY - start.y);
      }}
      onLostPointerCapture={e => { if (gesture.current?.id === e.pointerId) gesture.current = null; }}
      onKeyDown={e => {
        const dx = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0;
        const dy = e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0;
        if (!(dx && /left|right/.test(edge)) && !(dy && /top|bottom/.test(edge))) return;
        e.preventDefault(); resize(edge, panel.current.getBoundingClientRect(), dx, dy);
      }} />)}
  </div>;
}