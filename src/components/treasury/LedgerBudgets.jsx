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
export default function LedgerBudgets({ data }) {
  const [editing, setEditing] = useState(null);
  const { projects, totalBudget, totalOut } = data;
  const rows = projects.map(p => ({ id: p.id, cells: [p.code, p.name, p.lead, money(p.budget_cents), p.phase, money(p.spend), money(p.budget_cents - p.spend), p.notes, <Button variant="outline" size="sm" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>Edit</Button>] }));
  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">Change allocations, leads, or phases for the workbook’s eight cost centers. Variance updates when journal entries are approved or verified.</p>
    <LedgerTable headers={['Code', 'Project / Cost Center', 'Lead', 'Allocation', 'Phase', 'Actual Spend', 'Variance', 'Notes / Mandate', 'Action']} rows={rows} totals={['Total', '', '', money(totalBudget), '', money(totalOut), money(totalBudget - totalOut), '', '']} />
    {editing && <LedgerEditor title={`Edit ${editing.name}`} description="Changes are reflected in the executive dashboard." fields={fields} record={editing} entity={budgets} onClose={() => setEditing(null)} />}
  </div>;
}