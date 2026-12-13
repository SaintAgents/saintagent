import { useEffect, useRef } from 'react';
import readAssistantView, { readAssistantPopups } from '@/components/myassistant/readAssistantView';

const ASSISTANT = '#sa-assistant-panel, [aria-controls="sa-assistant-panel"]';

export default function useAssistantView(pageKey) {
  const handoff = useRef(null);
  useEffect(() => {
    handoff.current = null;
    // Read before the popup's outside-click handler can dismiss it.
    const capture = event => {
      if (!(event.target instanceof Element) || !event.target.closest(ASSISTANT)) {
        handoff.current = null;
        return;
      }
      const popups = readAssistantPopups();
      if (popups.length) handoff.current = { pageKey, popups, at: Date.now() };
    };
    window.addEventListener('pointerdown', capture, true);
    return () => window.removeEventListener('pointerdown', capture, true);
  }, [pageKey]);

  return () => {
    const view = readAssistantView();
    const prior = handoff.current;
    handoff.current = null;
    if (prior?.pageKey !== pageKey || Date.now() - prior.at > 60000) return view;
    const dismissed = prior.popups.filter(before => !view.popups.some(now => now.title === before.title && now.kind === before.kind));
    return dismissed.length ? { ...view, popupsBeforeAssistantInteraction: dismissed } : view;
  };
}