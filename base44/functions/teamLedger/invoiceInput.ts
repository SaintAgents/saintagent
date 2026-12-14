const termsDays = { 'Due on Receipt': 0, 'Net 15': 15, 'Net 30': 30, 'Net 60': 60 };
export const MAX_CENTS = 100000000000000;
export const text = (value, max) => typeof value === 'string' && value.trim().length <= max ? value.trim() : null;
export const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
export const shiftDate = (date, days) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
export function invoiceInput(values) {
  const { client_name, client_email = '', issue_date, terms, notes = '', line_items } = values ?? {};
  if (!text(client_name, 160) || text(notes, 1500) === null || text(client_email, 254) === null || (client_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client_email.trim()))) return null;
  if (!validDate(issue_date) || !Object.hasOwn(termsDays, terms) || !Array.isArray(line_items) || !line_items.length || line_items.length > 25) return null;
  const items = [];
  let total = 0;
  for (const row of line_items) {
    const { description, quantity, unit_cents } = row ?? {};
    if (!text(description, 200) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000 || !Number.isSafeInteger(unit_cents) || unit_cents < 0 || unit_cents > MAX_CENTS) return null;
    const line_cents = quantity * unit_cents;
    total += line_cents;
    if (!Number.isSafeInteger(total) || total > MAX_CENTS) return null;
    items.push({ description: description.trim(), quantity, unit_cents, line_cents });
  }
  const due = shiftDate(issue_date, termsDays[terms]);
  if (!total || !validDate(due)) return null;
  return { client_name: client_name.trim(), client_email: client_email.trim(), issue_date, due_date: due, terms, notes: notes.trim(), line_items: items, total_cents: total, balance_cents: total, pending_journal_id: '' };
}