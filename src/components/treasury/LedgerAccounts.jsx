import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import TeamLedgerAccountEditor from '@/components/treasury/TeamLedgerAccountEditor';
import LedgerTable from '@/components/treasury/LedgerTable';
import { money } from '@/components/treasury/ledgerData';

export default function LedgerAccounts({ data, team }) {
  const [editing, setEditing] = useState(null);
  const { chart, year } = data;
  const canUpdate = team?.canUpdate;
  const revenue = chart.filter(a => a.account_group === 'Revenue / Support').reduce((sum, a) => sum + a.balance, 0);
  const expenses = chart.filter(a => a.account_group === 'Operating Expense' || a.account_group === 'Program Expense').reduce((sum, a) => sum + a.balance, 0);
  const reserve = chart.filter(a => a.account_group === 'Reserve / Other').reduce((sum, a) => sum + a.balance, 0);
  const totals = [['Revenue & support', revenue], ['Operating & program expenses', expenses], ['Reserve / other outflow', reserve], ['Net surplus / (deficit)', revenue - expenses - reserve]];
  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">{year} year-to-date · Approved and verified transactions through today. Totals are shown in each account’s normal balance direction.</p>
    {canUpdate && <Button onClick={() => setEditing({})}>Add account</Button>}
    <LedgerTable headers={['Account Code', 'Account Label', 'Account Group', 'Normal Balance', 'YTD Total (USD)', 'Reporting Note', ...(canUpdate ? ['Action'] : [])]} rows={chart.map(a => ({ id: a.id, cells: [a.code, a.name, a.account_group, a.normal_balance, money(a.balance), a.notes, ...(canUpdate ? [<Button variant="outline" size="sm" onClick={() => setEditing(a)}>Edit</Button>] : [])] }))} />
    {canUpdate && editing && <TeamLedgerAccountEditor record={editing} team={team} onClose={() => setEditing(null)} />}
    <section className="max-w-xl space-y-3"><h2 className="font-semibold">Income statement rollup</h2><LedgerTable headers={['Summary', 'YTD Total (USD)']} rows={totals.slice(0, -1).map(([id, value]) => ({ id, cells: [id, money(value)] }))} totals={[totals[3][0], money(totals[3][1])]} /></section>
  </div>;
}