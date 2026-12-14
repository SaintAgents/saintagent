import { base44 } from '@/api/base44Client';

export const budgets = base44.entities.TreasuryBudget;
export const accounts = base44.entities.TreasuryAccount;
export const journal = base44.entities.TreasuryJournal;
export const phases = ['Planned', 'Active', 'On Hold', 'Restricted', 'Completed'];
export const directions = ['Inflow', 'Outflow'];
export const approvals = ['Draft', 'Pending Dual-Sign', 'Approved', 'Verified', 'Rejected'];
export const today = () => new Date().toISOString().slice(0, 10);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (cents = 0) => currency.format(cents / 100);
export const percent = ratio => ratio == null ? '—' : `${(100 * ratio).toFixed(1)}%`;
export const tableField = 'min-h-10 w-full rounded-md border border-input bg-background p-2 text-foreground';
export const ledgerKey = ['treasury-ledger'];

export async function loadLedger() {
  const date = today();
  const posted = { approval: { $in: ['Approved', 'Verified'] }, transaction_date: { $lte: date } };
  const ytd = { ...posted, transaction_date: { $gte: `${date.slice(0, 4)}-01-01`, $lte: date } };
  const sums = (groupBy, direction, query) => journal.aggregate({ groupBy, query: { ...query, direction }, sum: ['amount_cents'], limit: 100 });
  const [budgetPage, accountPage, allocated, projectIn, projectOut, accountIn, accountOut, journalTotals] = await Promise.all([
    budgets.list({ sort: 'code', limit: 100 }), accounts.list({ sort: 'code', limit: 100 }), budgets.aggregate({ sum: ['budget_cents'] }),
    sums('budget_id', 'Inflow', posted), sums('budget_id', 'Outflow', posted),
    sums('account_id', 'Inflow', ytd), sums('account_id', 'Outflow', ytd),
    journal.aggregate({ groupBy: 'direction', query: { ar_staging: { $ne: true } }, sum: ['amount_cents'] }),
  ]);
  const asMap = (result, key) => new Map(result.rows.map(row => [row[key], row.sum_amount_cents]));
  const inflows = asMap(projectIn, 'budget_id'), outflows = asMap(projectOut, 'budget_id');
  const credits = asMap(accountIn, 'account_id'), debits = asMap(accountOut, 'account_id');
  const sum = result => result.rows.reduce((n, r) => n + (r.sum_amount_cents ?? 0), 0);
  const projects = budgetPage.items.map(p => ({ ...p, inflow: inflows.get(p.id) ?? 0, spend: outflows.get(p.id) ?? 0 }));
  const chart = accountPage.items.map(a => ({ ...a, balance: ((credits.get(a.id) ?? 0) - (debits.get(a.id) ?? 0)) * (a.normal_balance === 'Credit' ? 1 : -1) }));
  const journalByType = asMap(journalTotals, 'direction');
  const journalIn = journalByType.get('Inflow') ?? 0, journalOut = journalByType.get('Outflow') ?? 0;
  return { projects, chart, totalBudget: allocated.rows[0]?.sum_budget_cents ?? 0, totalIn: sum(projectIn), totalOut: sum(projectOut), journalGross: journalIn + journalOut, journalNet: journalIn - journalOut, year: date.slice(0, 4) };
}