import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import LedgerTable from '@/components/treasury/LedgerTable';
import LedgerEditor from '@/components/treasury/LedgerEditor';
import { budgets, money, phases } from '@/components/treasury/ledgerData';

const fields = [
  { key: 'lead', label: 'Project lead', required: true, maxLength: 120 },
  { key: 'budget_cents', label: 'Allocated budget (USD)', required: true, amount: true, min: 0 },
  { key: 'phase', label: 'Phase status', required: true, options: phases },
  { key: 'notes', label: 'Notes / mandate', multiline: true, maxLength: 1000 },
];
const teamFields = [{ key: 'code', label: 'Cost center code', required: true, maxLength: 40 }, { key: 'name', label: 'Cost center name', required: true, maxLength: 120 }, ...fields];
export default function LedgerBudgets({ data, team }) {
  const [editing, setEditing] = useState(null);
  const { projects, totalBudget, totalOut } = data;
  const canUpdate = !team || team.canUpdate;
  const rows = projects.map(p => ({ id: p.id, cells: [p.code, p.name, p.lead, money(p.budget_cents), p.phase, money(p.spend), money(p.budget_cents - p.spend), p.notes, ...(canUpdate ? [<Button variant="outline" size="sm" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>Edit</Button>] : [])] }));
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{team ? 'Cost centers track planned budgets and actual spending.' : 'Change allocations, leads, or phases for the workbook’s eight cost centers.'} Variance updates when journal entries are approved or verified.</p>{team && canUpdate && <Button onClick={() => setEditing({ phase: 'Planned', budget_cents: 0 })}>Add cost center</Button>}</div>
    <LedgerTable headers={['Code', 'Project / Cost Center', 'Lead', 'Allocation', 'Phase', 'Actual Spend', 'Variance', 'Notes / Mandate', ...(canUpdate ? ['Action'] : [])]} rows={rows} totals={['Total', '', '', money(totalBudget), '', money(totalOut), money(totalBudget - totalOut), '', ...(canUpdate ? [''] : [])]} />
    {canUpdate && editing && <LedgerEditor title={editing.id ? `Edit ${editing.name}` : 'Add cost center'} description="Changes are reflected in the executive dashboard." fields={team ? teamFields : fields} record={editing} entity={team?.budgets ?? budgets} refreshKey={team?.queryKey} onClose={() => setEditing(null)} />}
  </div>;
}