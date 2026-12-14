import { today } from '@/components/treasury/ledgerData';

const definitions = [['OPS', 'Corporate Operations', 120000], ['TECH', 'Platform & Infrastructure', 180000], ['LEGAL', 'Legal & Compliance', 60000], ['PROG', 'Community Programs', 90000]];
const chart = [['4100', 'Grants & Support', 'Revenue / Support', 'Credit'], ['5100', 'Software & Cloud', 'Operating Expense', 'Debit'], ['5200', 'Professional Services', 'Operating Expense', 'Debit'], ['6100', 'Program Services', 'Program Expense', 'Debit']].map(([code, name, account_group, normal_balance], i) => ({ id: String(i), code, name, account_group, normal_balance }));
const sample = [[0, 0, 'Inflow', 'Example Foundation', 250000, 'Verified'], [1, 1, 'Outflow', 'Example Cloud', 27500, 'Approved'], [2, 2, 'Outflow', 'Example Counsel', 17500, 'Verified'], [3, 3, 'Outflow', 'Example Program Partner', 25000, 'Approved'], [1, 1, 'Outflow', 'Example Cloud', 12000, 'Pending Dual-Sign'], [0, 2, 'Outflow', 'Example Contractor', 2400, 'Draft']];
const year = today().slice(0, 4);
const entries = sample.map(([budget, account, direction, counterparty, dollars, approval], i) => ({ id: `DEMO-TXN-${String(i + 1).padStart(3, '0')}`, transaction_date: today(), budget_id: definitions[budget][0], account_id: chart[account].id, direction, counterparty, amount_cents: dollars * 100, approval, memo: 'Fictional sample transaction', receipt_ref: i < 4 ? `DEMO-REF-${i + 1}` : '' }));
const posted = entries.filter(e => ['Approved', 'Verified'].includes(e.approval));
const sum = (items, direction) => items.reduce((n, e) => n + (!direction || e.direction === direction ? e.amount_cents : 0), 0);
const projects = definitions.map(([code, name, dollars]) => ({ id: code, code, name, lead: 'Example team lead', phase: 'Active', budget_cents: dollars * 100, inflow: sum(posted.filter(e => e.budget_id === code), 'Inflow'), spend: sum(posted.filter(e => e.budget_id === code), 'Outflow') }));
export const demoLedger = { year, projects, totalBudget: projects.reduce((n, p) => n + p.budget_cents, 0), chart: chart.map(a => ({ ...a, balance: sum(posted.filter(e => e.account_id === a.id), a.normal_balance === 'Credit' ? 'Inflow' : 'Outflow') })), totalIn: sum(posted, 'Inflow'), totalOut: sum(posted, 'Outflow'), journalGross: sum(entries), journalNet: sum(entries, 'Inflow') - sum(entries, 'Outflow') };
export const demoTeam = { queryKey: ['ggt-demo-ledger'], canUpdate: false, journal: { list: async () => ({ items: entries, has_more: false }) } };
export async function demoLedgerRequest(action, filters, invoiceEntries = []) {
  if (action === 'vendors') return { items: [
    { id: 'cloud', name: 'Example Cloud', category: 'Cloud / AI', cadence: 'Monthly', amount_cents: 1250000, next_due: today(), ytd: 2750000 },
    { id: 'counsel', name: 'Example Counsel', category: 'Counsel', cadence: 'Quarterly', amount_cents: 1750000, next_due: today(), ytd: 1750000 },
    { id: 'partner', name: 'Example Program Partner', category: 'Other', cadence: 'None', amount_cents: 0, ytd: 2500000 },
  ] };
  if (action === 'governance') return { policy: { entity_name: 'Gaia Global Enterprises Corp. (sample)', jurisdiction: 'Example jurisdiction', ein_status: 'Pending', registered_agent: 'Example Registered Agent', filings: 'Illustrative formation filing only', ownership: 'Sample group structure: Gaia Global Treasury, Saintagent.world, RAD Laboratories, and Light Financial System.', doc_refs: 'DEMO-FORMATION-01', threshold_cents: 1000000 }, signers: [{ name: 'Example Finance Lead' }, { name: 'Example Treasurer' }], canManage: false, candidates: [] };
  if (action === 'review_queue') return { items: [{ id: 'DEMO-TXN-005', date: today(), vendor: 'Example Cloud', memo: 'Fictional sample transaction', amount: 1200000, receipt: 'DEMO-REF-05', budget: 'TECH', account: '1', signatures: 1 }], has_more: false };
  if (action === 'audit') {
    const { from, to, budgetId, accountId, approval, missingReceipts } = filters;
    const items = [...invoiceEntries, ...entries].filter(e => (!from || e.transaction_date >= from) && (!to || e.transaction_date <= to) && (!budgetId || e.budget_id === budgetId) && (!accountId || e.account_id === accountId) && (!approval || e.approval === approval) && (!missingReceipts || (e.direction === 'Outflow' && !e.receipt_ref))).map(e => [e.id, e.transaction_date, e.budget_id, chart.find(a => a.id === e.account_id)?.code, e.direction, e.counterparty, e.memo, e.amount_cents / 100, e.approval, e.receipt_ref]);
    return { items, has_more: false };
  }
  if (action === 'review') return { start: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10), today: today(), draft: 1, pending: 1, missingReceipts: 2, centers: projects.map((p, i) => ({ label: `Center ${i + 1}`, name: p.name, code: p.code, allocated: p.budget_cents / 100, spent: p.spend / 100 })), advice: 'Sample recommendation: check the two missing receipts, route the pending item for review, and confirm future commitments before reallocating any budget.' };
  throw new Error('This example ledger is read-only.');
}