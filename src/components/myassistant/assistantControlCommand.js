import { formReview, normalizeControl, pageControls } from '@/components/myassistant/currentPageControls';

export const controlExamples = 'Try “Take control and click Next”, “Fill Project Name with Community Garden”, or “Submit for Review”.';
const unquote = text => text.trim().replace(/^["“](.*)["”]$/s, '$1');
export function controlCommand(raw) {
  const prefix = /^(?:please\s+)?take (?:the wheel|control)(?:\s*[,.:]\s*|\s+|$)(?:and\s+)?/i;
  const explicit = prefix.test(raw);
  const text = raw.replace(prefix, '').replace(/^please\s+/i, '').trim();
  if (/^(?:list|show)(?: me)? (?:the )?(?:page )?controls[.!?]?$/i.test(text) || (explicit && !text)) return { kind: 'list', explicit };
  const fill = text.match(/^(?:fill(?: in)?|set|change|enter) (?:the )?(.+?) (?:with|to) (.+)$/is);
  if (fill) return { kind: 'fill', label: unquote(fill[1]), value: unquote(fill[2]), explicit };
  const click = text.match(/^(?:click(?: on)?|press|tap) (?:the )?(.+?)\s*[.!?]?$/i);
  if (click) return { kind: 'click', label: unquote(click[1]), explicit };
  const submit = text.match(/^(submit|save)(?:\s+(.+?))?[.!?]?$/i);
  if (submit) return { kind: 'submit', label: [submit[1], submit[2]].filter(Boolean).join(' '), explicit };
  return explicit ? { kind: 'list', explicit } : null;
}

export function preparePageAction(command) {
  const controls = pageControls();
  if (command.kind === 'list') return { help: true, fields: [...new Set(controls.filter(c => c.field && !c.disabled).map(c => c.label))], buttons: [...new Set(controls.filter(c => c.click && !c.disabled).map(c => c.label))] };
  const label = normalizeControl(command.label);
  let matches = controls.filter(item => (command.kind === 'fill' ? item.field : item.click) && item.aliases.some(alias => normalizeControl(alias) === label));
  if (!matches.length && label === 'submit' && command.kind === 'submit') matches = controls.filter(item => item.click && item.node.type === 'submit');
  if (matches.length !== 1 || matches[0].disabled) return { message: matches.length > 1 ? `More than one control matches “${command.label}”. Use a more specific label or choose it on the page.` : matches[0]?.disabled ? `“${matches[0].label}” is disabled. Complete the required steps first.` : `No available control named “${command.label}” was found on this page. Ask to list page controls.` };
  const { node, label: name } = matches[0];
  const fill = command.kind === 'fill';
  let value = command.value;
  if (fill && node.tagName === 'SELECT') {
    const options = Array.from(node.options).filter(option => !option.disabled && !option.closest('optgroup:disabled') && normalizeControl(option.label) === normalizeControl(value));
    if (node.multiple || options.length !== 1) return { message: `Choose an available option by its label for “${name}”.` };
    value = options[0].value;
  } else if (fill && node.type === 'checkbox') {
    if (!/^(checked|unchecked)$/i.test(value)) return { message: `Set “${name}” to checked or unchecked.` };
    value = /^checked$/i.test(value);
  } else if (fill && (value.length > 6000 || (node.maxLength >= 0 && value.length > node.maxLength))) return { message: `That value is too long for “${name}”.` };
  const before = fill ? (node.type === 'checkbox' ? node.checked : node.value) : undefined;
  return { command, node, name, value, before, review: fill ? null : formReview(node), submit: !fill && (command.kind === 'submit' || node.type === 'submit' || /^(submit|save)\b/i.test(name)) };
}

export function applyPageAction(action) {
  const fresh = preparePageAction(action.command);
  if (!fresh.node || fresh.node !== action.node || fresh.name !== action.name || fresh.value !== action.value || fresh.before !== action.before || JSON.stringify(fresh.review) !== JSON.stringify(action.review)) return 'The page changed before approval. Ask again to review the current control.';
  const { node, value, name } = fresh;
  if (action.command.kind !== 'fill') {
    if (node.matches('[role="tab"],[role="combobox"],button[aria-haspopup="menu"]')) node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    else node.click();
    return `Activated “${name}”. Check the page for the result.`;
  }
  if (node.type === 'checkbox') { if (node.checked !== value) node.click(); }
  else {
    const copy = node.cloneNode();
    copy.value = value;
    if (copy.value !== value) return `That value is not accepted by “${name}”.`;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), 'value').set.call(node, value);
    node.dispatchEvent(new Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  }
  return `Filled “${name}”. Review the result on the page before saving.`;
}