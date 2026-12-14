import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function TopBarSearchResults({ anchor, children }) {
  const [position, setPosition] = useState(null);
  useLayoutEffect(() => {
    const element = anchor.current;
    if (!element) return;
    const measure = () => {
      const { left, right, bottom, width } = element.getBoundingClientRect();
      const leftEdge = Math.max(8, left);
      const visibleWidth = Math.min(right, window.innerWidth - 8) - leftEdge;
      setPosition(width > 0 && visibleWidth > 0 ? { left: leftEdge, top: bottom + 8, width: visibleWidth, maxHeight: Math.min(384, Math.max(0, window.innerHeight - bottom - 16)) } : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    element.closest('header')?.addEventListener('transitionend', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      element.closest('header')?.removeEventListener('transitionend', measure);
    };
  }, [anchor]);
  if (!position) return null;
  return createPortal(<section aria-label="Search results" className="fixed z-[10000] overflow-y-auto rounded-xl border-2 border-primary bg-popover text-popover-foreground shadow-2xl"
    data-no-filter data-readable-surface style={position}
    onMouseDown={event => { if (event.target.closest('button, a')) event.preventDefault(); }}>
    {children}
  </section>, document.body);
}