import { useLayoutEffect, useRef, useState } from 'react';

const clamp = (value, max) => Math.max(0, Math.min(value, max));
function fit(left, top, { width, height }) {
  const { clientWidth, clientHeight } = document.documentElement;
  return { left: clamp(left, clientWidth - width), top: clamp(top, clientHeight - height) };
}

export default function useBetaNotesDrag(enabled) {
  const panel = useRef(null), gesture = useRef(null);
  const [position, setPosition] = useState(null);
  useLayoutEffect(() => {
    if (!enabled) return;
    const element = panel.current;
    const keepInView = () => {
      const rect = element.getBoundingClientRect();
      setPosition(current => {
        if (!current) return null;
        const next = fit(current.left, current.top, rect);
        return next.left === current.left && next.top === current.top ? current : next;
      });
    };
    const observer = new ResizeObserver(keepInView);
    observer.observe(element);
    window.addEventListener('resize', keepInView);
    return () => { observer.disconnect(); window.removeEventListener('resize', keepInView); };
  }, [enabled]);

  const handle = {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      const rect = panel.current.getBoundingClientRect();
      gesture.current = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event) {
      const start = gesture.current;
      if (start?.id !== event.pointerId) return;
      const rect = panel.current.getBoundingClientRect();
      const left = event.clientX - start.dx, top = event.clientY - start.dy;
      if (!start.moved && Math.abs(left - rect.left) <= 3 && Math.abs(top - rect.top) <= 3) return;
      if (!start.moved) window.base44NativeBridge?.haptics?.impact('light');
      start.moved = true;
      setPosition(fit(left, top, rect));
    },
    onLostPointerCapture(event) {
      if (gesture.current?.id === event.pointerId) gesture.current = null;
    },
  };
  return { panel, handle, style: position ? { inset: `${position.top}px auto auto ${position.left}px` } : undefined };
}