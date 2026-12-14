import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import LedgerEditor from '@/components/treasury/LedgerEditor';
import LedgerTable from '@/components/treasury/LedgerTable';
import useLedgerVendors from '@/components/treasury/useLedgerVendors';
import { money } from '@/components/treasury/ledgerData';

const fields = [
  { key: 'name', label: 'Vendor name', required: true, maxLength: 160 },
  { key: 'category', label: 'Category', required: true, options: ['Counsel', 'Contractor', 'Cloud / AI', 'Other'] },
  { key: 'cadence', label: 'Billing cadence', required: true, options: ['None', 'Monthly', 'Quarterly', 'Annually'] },
  { key: 'amount_cents', label: 'Amount per billing cycle (USD)', amount: true, min: 0 },
  { key: 'next_due', label: 'Next due date', type: 'date' },
  { key: 'end_date', label: 'End date (optional)', type: 'date' },
];
export default function LedgerVendors({ team, request }) {
  const vendors = useLedgerVendors(team, request);
  const [editing, setEditing] = useState(null);
  const entity = { create: values => request('save_vendor', { values }), update: (recordId, values) => request('save_vendor', { recordId, values }) };
  const rows = (vendors.data?.items || []).map(row => ({ id: row.id, cells: [row.name, row.category, row.cadence, row.cadence === 'None' ? '—' : money(row.amount_cents), row.next_due || '—', money(row.ytd), ...(team.canUpdate ? [<Button variant="outline" size="sm" onClick={() => setEditing(row)}>Edit</Button>] : [])] }));
  return <div className="space-y-4">
    <h3 className="text-lg font-semibold">Vendor & Retainer Directory</h3>
    <p className="text-sm text-muted-foreground">YTD spend includes approved and verified expenses linked to each vendor. Recurring retainers feed the cash forecast.</p>
    {team.canUpdate && <Button onClick={() => setEditing({ cadence: 'None' })}>Add vendor</Button>}
    {vendors.isPending ? <p role="status">Loading vendors…</p> : vendors.isError ? <p role="alert">Could not load vendors. <Button variant="outline" onClick={() => vendors.refetch()}>Retry</Button></p> : <LedgerTable headers={['Vendor', 'Category', 'Cadence', 'Recurring Amount', 'Next Due', 'YTD Spend', ...(team.canUpdate ? ['Action'] : [])]} rows={rows} empty="No vendors have been added." />}
    {editing && team.canUpdate && <LedgerEditor title={editing.id ? 'Edit vendor' : 'Add vendor'} description="For recurring bills, enter the amount and next due date. Select None if there is no recurring obligation." fields={fields} record={editing} entity={entity} refreshKey={team.queryKey} onClose={() => setEditing(null)} />}
  </div>;
}