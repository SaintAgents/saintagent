export async function ledgerSummary(store, scope) {
  const today = new Date().toISOString().slice(0, 10);
  const year = today.slice(0, 4);
  const posted = { approval: { $in: ['Approved', 'Verified'] }, transaction_date: { $lte: today } };
  const ytd = { ...posted, transaction_date: { $gte: `${year}-01-01`, $lte: today } };
  const sumBy = (groupBy, extras = {}) => store.entry.aggregate({ groupBy, query: { scope, ar_staging: { $ne: true }, ...extras }, sum: ['amount_cents'], limit: 100 });
  const [budgetPage, accountPage, all, incoming, outgoing, allocated] = await Promise.all([
    store.budget.filter({ scope }, { sort: 'code', limit: 100 }), store.account.filter({ scope }, { sort: 'code', limit: 100 }),
    sumBy('direction'), sumBy('budget_id', { ...posted, direction: 'Inflow' }), sumBy('budget_id', { ...posted, direction: 'Outflow' }),
    store.budget.aggregate({ query: { scope }, sum: ['budget_cents'] }),
  ]);
  const [credits, debits] = await Promise.all([
    sumBy('account_id', { ...ytd, direction: 'Inflow' }), sumBy('account_id', { ...ytd, direction: 'Outflow' }),
  ]);
  const index = (result, key) => new Map(result.rows.map(row => [row[key], Number(row.sum_amount_cents) || 0]));
  const ins = index(incoming, 'budget_id'), outs = index(outgoing, 'budget_id');
  const dr = index(debits, 'account_id'), cr = index(credits, 'account_id');
  const byDirection = index(all, 'direction');
  const total = map => [...map.values()].reduce((a, b) => a + b, 0);
  const projectFields = ({ id, code, name, lead, budget_cents, phase, notes }) => ({ id, code, name, lead, budget_cents, phase, notes });
  const accountFields = ({ id, code, name, account_group, normal_balance, notes }) => ({ id, code, name, account_group, normal_balance, notes });
  const projects = budgetPage.items.map(projectFields).map(p => ({ ...p, inflow: ins.get(p.id) ?? 0, spend: outs.get(p.id) ?? 0 }));
  const chart = accountPage.items.map(accountFields).map(a => ({ ...a, balance: ((cr.get(a.id) ?? 0) - (dr.get(a.id) ?? 0)) * (a.normal_balance === 'Credit' ? 1 : -1) }));
  const grossIn = byDirection.get('Inflow') ?? 0, grossOut = byDirection.get('Outflow') ?? 0;
  return { projects, chart, year, totalBudget: Number(allocated.rows[0]?.sum_budget_cents) || 0, totalIn: total(ins), totalOut: total(outs), journalGross: grossIn + grossOut, journalNet: grossIn - grossOut };
}