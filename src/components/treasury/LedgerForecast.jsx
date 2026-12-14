import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import LedgerTable from '@/components/treasury/LedgerTable';
import useLedgerVendors from '@/components/treasury/useLedgerVendors';
import { money, tableField, today } from '@/components/treasury/ledgerData';

const steps = { Monthly: 1, Quarterly: 3, Annually: 12 };
const monthIndex = iso => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
const monthLabel = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export default function LedgerForecast({ data, team, request }) {
  const vendors = useLedgerVendors(team, request);
  const [opening, setOpening] = useState('');
  const date = today(), start = monthIndex(date);
  const cash = opening === '' ? null : Math.round(Number(opening) * 100);
  let balance = cash;
  const budget = data.projects.filter(p => p.phase === 'Active').reduce((n, p) => n + Math.max(0, p.budget_cents - p.spend), 0);
  let cumulative = 0, shortfall = '';
  const rows = Array.from({ length: 12 }, (_, i) => {
    const month = start + i, year = Math.floor(month / 12), monthNo = month % 12;
    const monthStart = new Date(Date.UTC(year, monthNo, 1));
    const due = (vendors.data?.items || []).filter(v => {
      if (!steps[v.cadence] || !v.next_due) return false;
      const delta = month - monthIndex(v.next_due);
      if (delta < 0 || delta % steps[v.cadence]) return false;
      const day = Math.min(Number(v.next_due.slice(8)), new Date(Date.UTC(year, monthNo + 1, 0)).getUTCDate());
      const occurrence = new Date(Date.UTC(year, monthNo, day)).toISOString().slice(0, 10);
      return occurrence >= date && (!v.end_date || occurrence <= v.end_date);
    }).reduce((n, v) => n + v.amount_cents, 0);
    cumulative += due;
    if (balance !== null) balance -= due;
    const label = monthLabel.format(monthStart);
    if (balance !== null && balance < 0 && !shortfall) shortfall = label;
    return { id: month, cells: [label, money(due), money(budget - cumulative), balance === null ? '—' : money(balance)] };
  });
  if (vendors.isPending) return <p role="status">Loading scheduled obligations…</p>;
  if (vendors.isError) return <p role="alert">Could not load scheduled obligations. <Button variant="outline" onClick={() => vendors.refetch()}>Retry</Button></p>;
  return <div className="space-y-3">
    <h3 className="text-lg font-semibold">12-Month Cash Flow & Runway</h3>
    <p className="text-sm text-muted-foreground">This scenario subtracts scheduled vendor bills from remaining active allocations and from the cash balance you enter. It excludes future receipts and unscheduled spending. Budget is not cash.</p>
    <label className="block max-w-xs">Starting cash (USD)<input className={tableField} type="number" step="0.01" value={opening} onChange={event => setOpening(event.target.value)} /></label>
    <p>{cash === null ? 'Enter starting cash to estimate runway.' : shortfall ? `Projected cash shortfall begins ${shortfall}.` : 'No cash shortfall projected within 12 months.'}</p>
    <LedgerTable headers={['Month', 'Scheduled Outflows', 'Remaining Active Budget', 'Projected Cash']} rows={rows} />
  </div>;
}