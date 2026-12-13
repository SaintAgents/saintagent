const EXCLUDED = '#sa-assistant-panel, [data-assistant-context-private], .session-record-block, [contenteditable], [hidden], [aria-hidden="true"], [inert], [data-state="closed"][role="dialog"]';
const HEADING = 'h1, h2, h3, [role="heading"]';
const CONTROL = '[role="tab"], button, summary';

function rendered(node) {
  return !node.closest(EXCLUDED) && node.getClientRects().length > 0 &&
    (node.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? window.getComputedStyle(node).visibility === 'visible');
}

function inView(node) {
  if (!rendered(node)) return false;
  const { top, bottom, left, right } = node.getBoundingClientRect();
  return bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth;
}

function label(node) {
  const namedBy = (node.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
    .map(id => document.getElementById(id)).filter(el => el && !el.closest(EXCLUDED))
    .map(el => el.textContent).join(' ');
  const text = (node.getAttribute('aria-label') || namedBy || node.getAttribute('title') ||
    (node.matches('[role="dialog"], [role="alertdialog"]') ? '' : node.textContent) || '').replace(/\s+/g, ' ').trim();
  return text.length <= 100 && /\p{L}/u.test(text) ? text : undefined;
}

function labels(root, selector, limit, predicate = inView) {
  const result = new Set();
  for (const node of root.querySelectorAll(selector)) {
    const text = predicate(node) && label(node);
    if (text) result.add(text);
    if (result.size === limit) break;
  }
  return [...result];
}

// Read only named UI elements at send time, never screenshots, field values, or page body text.
export default function readAssistantView() {
  const main = Array.from(document.querySelectorAll('main[data-page], main, [role="main"]')).find(rendered);
  const dialog = Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"]')).filter(inView).at(-1);
  const root = dialog || main;
  if (!root) return undefined;
  return {
    ...(dialog ? { dialog: label(dialog) || labels(dialog, HEADING, 1)[0] || 'Open dialog' } : {}),
    headings: labels(root, HEADING, 8),
    activeTabs: labels(root, '[role="tab"][aria-selected="true"]', 4, rendered),
    controls: labels(root, CONTROL, 12),
  };
}