const selectors = 'button, input, textarea, select, a[href], [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="combobox"], summary';
const sensitive = /\b(password|passcode|otp|one.time code|verification code|api key|private key|seed phrase|secret|card number|cvv|cvc|routing number|account number|two.factor|mfa|wallet|withdraw|transfer|pay now|checkout|purchase|delete account)\b/i;
const sensitiveRoute = /^\/(admin|login|register|forgot-password|reset-password|mfa|g3dex|gggcrypto|wallet|treasuryledger|accountingledger)(?:\/|$)/i;
export const pageSubmitReview = new WeakMap();
export const normalizeControl = value => value.trim().toLowerCase().replace(/\s*[*:]\s*$/, '').replace(/\s+/g, ' ');
const read = node => node?.textContent?.replace(/\s+/g, ' ').trim();
function names(node) {
  const labels = Array.from(node.labels || [], read).filter(Boolean);
  if (!labels.length && node.matches('input,textarea,select')) {
    const parent = node.parentElement;
    const candidates = parent?.querySelectorAll('label');
    if (candidates?.length === 1 && parent.querySelectorAll('input,textarea,select').length === 1 && !candidates[0].htmlFor) labels.push(read(candidates[0]));
  }
  const referenced = node.getAttribute('aria-labelledby')?.split(/\s+/).map(id => read(document.getElementById(id))).filter(Boolean).join(' ');
  return [node.getAttribute('aria-label'), referenced, ...labels, node.matches('input,textarea,select') ? null : read(node), node.getAttribute('title'), node.placeholder, node.type === 'submit' && node.tagName === 'INPUT' ? node.value : null].filter(Boolean);
}
const shown = node => node.getClientRects().length > 0 && window.getComputedStyle(node).visibility === 'visible' && !node.closest('[hidden],[inert],[aria-hidden="true"],[data-assistant-ignore]');
const isField = node => node.matches('textarea,select,input:is([type="text"],[type="search"],[type="email"],[type="url"],[type="tel"],[type="number"],[type="date"],[type="time"],[type="checkbox"],:not([type]))');
const canClick = node => node.matches('button,a[href],summary,input[type="submit"],[role="button"],[role="tab"],[role="checkbox"],[role="switch"],[role="combobox"]') && (!node.matches('a[href]') || (node.origin === location.origin && /^https?:$/.test(node.protocol) && !node.hasAttribute('download') && !sensitiveRoute.test(node.pathname)));
export function pageControls() {
  const root = document.querySelector('main[data-page]');
  if (!root || sensitiveRoute.test(location.pathname) || document.querySelector('[role="alertdialog"][data-state="open"], [role="dialog"][aria-modal="true"], [role="dialog"][data-state="open"]')) return [];
  return Array.from(root.querySelectorAll(selectors)).filter(node => shown(node) && (canClick(node) || isField(node))).flatMap(node => {
    const aliases = names(node);
    if (!aliases.length || sensitive.test([node.name, node.id, node.autocomplete, ...aliases].join(' ')) || /password|one-time-code|^cc-/.test(node.autocomplete || '')) return [];
    return [{ node, label: aliases[0], aliases, field: isField(node) && !node.readOnly, click: canClick(node), disabled: node.matches(':disabled,[aria-disabled="true"],[data-disabled]') }];
  });
}
export function formReview(node) {
  if (pageSubmitReview.has(node)) return pageSubmitReview.get(node);
  if (node.type !== 'submit' || !node.form) return null;
  const readable = new Map(pageControls().filter(item => item.field && item.node.form === node.form).map(item => [item.node, item.label]));
  return Array.from(node.form.elements).filter(field => readable.has(field)).map(field => [readable.get(field), field.type === 'checkbox' ? (field.checked ? 'Checked' : 'Not checked') : field.tagName === 'SELECT' ? Array.from(field.selectedOptions, item => item.label).join(', ') : field.value]);
}