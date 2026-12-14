import { validId, findRecord } from '../../shared/ledgerTeamAccess.ts';
const text = (v, max, required = true) => typeof v === 'string' && v.length <= max && (!required || v.trim().length > 0);
const cents = (v, min) => Number.isSafeInteger(v) && v >= min && v <= 100000000000000;
export const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

export async function ledgerInput(store, scope, type, values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return null;
  if (type === 'budget' || type === 'account') {
    const { code, name, notes = '' } = values;
    if (!text(code, 40) || !text(name, 120) || !text(notes, 1000, false)) return null;
    const common = { code: code.trim(), name: name.trim(), notes };
    if (type === 'budget') {
      const { lead, budget_cents, phase } = values;
      return text(lead, 120) && cents(budget_cents, 0) && ['Planned', 'Active', 'On Hold', 'Restricted', 'Completed'].includes(phase) ? { ...common, lead, budget_cents, phase } : null;
    }
    const { account_group, normal_balance } = values;
    return ['Revenue / Support', 'Operating Expense', 'Program Expense', 'Reserve / Other'].includes(account_group) && ['Credit', 'Debit'].includes(normal_balance) ? { ...common, account_group, normal_balance } : null;
  }
  const { transaction_date, budget_id, account_id, direction, counterparty, memo = '', amount_cents, approval, receipt_ref = '' } = values;
  if (!date(transaction_date) || !validId(budget_id) || !validId(account_id) || !['Inflow', 'Outflow'].includes(direction) || !text(counterparty, 160) || !text(memo, 1000, false) || !cents(amount_cents, 1) || !['Draft', 'Pending Dual-Sign', 'Approved', 'Verified', 'Rejected'].includes(approval) || !text(receipt_ref, 240, false)) return null;
  const [budget, account] = await Promise.all([findRecord(store.budget, budget_id), findRecord(store.account, account_id)]);
  return budget?.scope === scope && account?.scope === scope ? { transaction_date, budget_id, account_id, direction, counterparty, memo, amount_cents, approval, receipt_ref } : null;
}