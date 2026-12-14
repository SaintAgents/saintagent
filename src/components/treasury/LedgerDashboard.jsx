import React from 'react';
import LedgerCharts from '@/components/treasury/LedgerCharts';
import LedgerTable from '@/components/treasury/LedgerTable';
import { money, percent } from '@/components/treasury/ledgerData';

function health(spend, budget) {
  if (spend > 0 && !budget || budget && spend / budget > .9) return ['Over / Critical', 'bg-destructive/15'];
  if (budget && spend / budget > .75) return ['Watch', 'bg-chart-4/30'];
  return ['On Track', 'bg-muted'];
}

export default function LedgerDashboard({ data }) {
  const { projects, totalBudget, totalIn, totalOut } = data;
  const utilization = totalBudget > 0 ? totalOut / totalBudget : null;
  const tiles = [['Total operating budget', money(totalBudget)], ['Actual inflows', money(totalIn)], ['Actual disbursements', money(totalOut)], ['Net operating cash flow', money(totalIn - totalOut)], ['Budget utilization', percent(utilization)]];
  const rows = projects.map(p => {
    const [label, tone] = health(p.spend, p.budget_cents);
    return { id: p.id, cells: [p.name, p.lead, p.phase, money(p.budget_cents), money(p.inflow), money(p.spend), money(p.budget_cents - p.spend), percent(p.budget_cents ? p.spend / p.budget_cents : null), <span className={`inline-block whitespace-nowrap rounded px-2 py-1 text-xs font-semibold ${tone}`}>{label}</span>] };
  });
  return <div className="space-y-5">
    <p className="text-sm text-muted-foreground">Actuals include approved and verified entries through today. Net cash flow excludes opening balances.</p>
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{tiles.map(([label, value]) => <div key={label} className="border-l-4 border-primary bg-card p-4 shadow-sm"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd></div>)}</dl>
    <section className="space-y-3"><h2 className="font-semibold">Project & cost center summary</h2>
      <LedgerTable headers={['Project / Cost Center', 'Lead / Owner', 'Status', 'Allocated Budget', 'Actual Inflows', 'Actual Expenses', 'Remaining Budget', 'Burn %', 'Budget Health']} rows={rows} totals={['Total portfolio', '', '', money(totalBudget), money(totalIn), money(totalOut), money(totalBudget - totalOut), percent(utilization), health(totalOut, totalBudget)[0]]} />
    </section>
    <LedgerCharts projects={projects} />
  </div>;
}