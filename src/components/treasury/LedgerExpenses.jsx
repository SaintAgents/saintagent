import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LedgerEditor from '@/components/treasury/LedgerEditor';
import useLedgerVendors from '@/components/treasury/useLedgerVendors';
import { today } from '@/components/treasury/ledgerData';

export default function LedgerExpenses({ data, team, request }) {
  const vendors = useLedgerVendors(team, request);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const items = vendors.data?.items || [];
  const options = entries => entries.map(e => ({ value: e.id, label: [e.code, e.name].filter(Boolean).join(' · ') }));
  const fields = [
    { key: 'expense_kind', label: 'Submission type', options: ['Expense', 'Reimbursement'], required: true },
    { key: 'transaction_date', label: 'Expense date', type: 'date', required: true },
    { key: 'budget_id', label: 'Cost center', options: options(data.projects), required: true },
    { key: 'account_id', label: 'Account code', options: options(data.chart), required: true },
    { key: 'vendor_id', label: 'Vendor', options: options(items), required: true },
    { key: 'amount_cents', label: 'Amount (USD)', amount: true, min: .01, required: true },
    { key: 'receipt_ref', label: 'Doc Vault receipt ID or link', maxLength: 240, required: true },
    { key: 'memo', label: 'Memo', multiline: true, maxLength: 1000 },
  ];
  return <div className="space-y-4">
    <h3 className="text-lg font-semibold">Expense & Reimbursement</h3>
    <p className="text-sm text-muted-foreground">Submissions appear in the General Ledger as drafts. A receipt reference does not grant access to the underlying document. <Link className="underline" to="/DocumentVault" target="_blank" rel="noopener">Open Doc Vault</Link></p>
    {!team.canUpdate ? <p>Update permission is required to submit an expense.</p> : vendors.isPending ? <p role="status">Loading vendors…</p> : vendors.isError ? <p role="alert">Could not load vendors. <Button variant="outline" onClick={() => vendors.refetch()}>Retry</Button></p> : <>
      {(!items.length || !data.projects.length || !data.chart.length) && <p>Add a vendor, cost center, and account before submitting an expense.</p>}
      <Button disabled={!items.length || !data.projects.length || !data.chart.length} onClick={() => { setSaved(false); setOpen(true); }}>New submission</Button>
    </>}
    {open && team.canUpdate && <LedgerEditor title="Submit expense or reimbursement" description="This saves a draft. No payment is sent." fields={fields} record={{ expense_kind: 'Expense', transaction_date: today() }} entity={{ create: async values => { await request('submit_expense', { values }); setSaved(true); } }} refreshKey={team.queryKey} onClose={() => setOpen(false)} />}
    {saved && !open && <p role="status">Saved as a draft in the General Ledger.</p>}
  </div>;
}