import { useState } from 'react';

const key = 'recentSearches';
const normalize = term => term.trim().replace(/\s+/g, ' ').toLowerCase();
function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(saved) ? saved.filter(term => typeof term === 'string').slice(0, 10) : [];
  } catch { return []; }
}

export default function useRecentPageSearches(query) {
  const [recent, setRecent] = useState(readHistory);
  const [focused, setFocused] = useState(false);
  const term = normalize(query);
  const remember = value => {
    const entry = value.trim().slice(0, 200);
    if (entry.length < 2) return;
    const next = [entry, ...readHistory().filter(old => normalize(old) !== normalize(entry))].slice(0, 10);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Search still works without storage. */ }
    setRecent(next);
  };
  return {
    recent, remember,
    suggestions: focused && term ? recent.filter(old => normalize(old) !== term && normalize(old).startsWith(term)).slice(0, 5) : [],
    focusProps: {
      onFocus: () => { setRecent(readHistory()); setFocused(true); },
      onBlur: event => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
        remember(query);
      },
    },
  };
}