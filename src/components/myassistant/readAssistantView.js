const EXCLUDED = '#sa-assistant-panel, [data-assistant-context-private], .session-record-block, [contenteditable], [hidden], [aria-hidden="true"], [inert], [data-state="closed"][role="dialog"]';
const HEADING = 'h1, h2, h3, [role="heading"]';
const CONTROL = '[role="tab"], button, summary';
const POPUP = '[role="dialog"], [role="alertdialog"], [role="menu"], [data-assistant-popup], [data-floating-panel], [id="profile-drawer"], #dock-deck, .dock-float';
const POPUP_CONTROL = `${CONTROL}, [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], label`;

function popupType(node) {
  if (node.dataset.assistantPopup) return node.dataset.assistantPopup;
  if (node.matches('[data-sheet-side], [data-safe-bottom-drawer], [id="profile-drawer"]')) return 'Drawer';
  if (node.matches('[role="menu"]')) return 'Menu';
  if (node.matches('[data-floating-panel], #dock-deck, .dock-float')) return 'Floating panel';
  return 'Dialog';
}

function rendered(node) {
  return !node.closest(EXCLUDED) && node.getClientRects().length > 0 &&
    (node.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? window.getComputedStyle(node).visibility === 'visible');
}

function inView(node) {
  if (!rendered(node)) return false;
  const { top, bottom, left, right } = node.getBoundingClientRect();
  return bottom > Math.max(0, top) && right > Math.max(0, left) && top < window.innerHeight && left < window.innerWidth;
}

function label(node, useText = true) {
  const namedBy = (node.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
    .map(id => document.getElementById(id)).filter(el => el && !el.closest(EXCLUDED))
    .map(el => el.textContent).join(' ');
  const text = (node.getAttribute('aria-label') || namedBy || node.getAttribute('title') ||
    (useText ? (node.innerText ?? node.textContent) : '') || '').replace(/\s+/g, ' ').trim();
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

function popupTitle(node, kind, headings) {
  const trigger = node.id && Array.from(document.querySelectorAll('[aria-controls][aria-expanded="true"]'))
    .find(el => el.getAttribute('aria-controls') === node.id && inView(el));
  return label(node, false) || labels(node, '[data-assistant-popup-title]', 1)[0] || headings[0] || (trigger && label(trigger)) || kind;
}

export function readAssistantPopups() {
  return Array.from(document.querySelectorAll(POPUP))
    .filter(node => !node.closest('[data-state="closed"]') && inView(node)).reverse().slice(0, 5)
    .map(node => {
      const kind = popupType(node);
      const headings = labels(node, HEADING, 4);
      return { kind, title: popupTitle(node, kind, headings), headings,
        activeTabs: labels(node, '[role="tab"][aria-selected="true"]', 3, rendered),
        controls: labels(node, POPUP_CONTROL, 8) };
    });
}

// Read only named UI elements, never screenshots, field values, or page body text.
export default function readAssistantView() {
  const main = Array.from(document.querySelectorAll('main[data-page], main, [role="main"]')).find(rendered);
  return {
    popups: readAssistantPopups(),
    visibleAlert: Array.from((main || document).querySelectorAll('[role="alert"]')).some(inView),
    ...(main ? { headings: labels(main, HEADING, 8),
      activeTabs: labels(main, '[role="tab"][aria-selected="true"]', 4, rendered),
      controls: labels(main, CONTROL, 12) } : {}),
  };
}