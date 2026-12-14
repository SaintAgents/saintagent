import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LedgerEditor from '@/components/treasury/LedgerEditor';
import LedgerSignOffQueue from '@/components/treasury/LedgerSignOffQueue';
import LedgerDocRefs from '@/components/treasury/LedgerDocRefs';
import { money } from '@/components/treasury/ledgerData';

const fields = [
  { key: 'entity_name', label: 'Legal entity name', required: true, maxLength: 160 },
  { key: 'jurisdiction', label: 'Jurisdiction', required: true, maxLength: 120 },
  { key: 'ein_status', label: 'EIN status', required: true, options: ['Pending', 'Issued', 'Verified'] },
  { key: 'registered_agent', label: 'Registered agent', maxLength: 200 },
  { key: 'filings', label: 'Formation filings', multiline: true, maxLength: 1500 },
  { key: 'ownership', label: 'Ownership and subsidiaries', multiline: true, maxLength: 1500 },
  { key: 'doc_refs', label: 'Doc Vault IDs or links (one per line)', multiline: true, maxLength: 1000 },
  { key: 'threshold_cents', label: 'Dual approval threshold (USD; 0 disables)', amount: true, required: true, min: 0 },
];
export default function LedgerGovernance({ team, request, demo, data }) {
  const [editing, setEditing] = useState(false);
  const query = useQuery({ queryKey: [...team.queryKey, 'governance'], queryFn: () => request('governance'), retry: false, gcTime: 0 });
  if (query.isPending) return <p role="status">Loading governance…</p>;
  if (query.isError) return <p role="alert">Could not load governance. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></p>;
  const { policy, candidates, canManage, signers } = query.data;
  const signerFields = [1, 2].map(n => ({ key: `signer${n}`, label: `Signatory ${n}`, options: candidates.map(m => ({ value: m.id, label: m.name })) }));
  const details = policy && [['Legal entity', policy.entity_name], ['Jurisdiction', policy.jurisdiction], ['EIN status', policy.ein_status], ['Registered agent', policy.registered_agent], ['Formation filings', policy.filings], ['Ownership and subsidiaries', policy.ownership], ['Documents', <LedgerDocRefs value={policy.doc_refs} demo={demo} />], ['Threshold', policy.threshold_cents ? money(policy.threshold_cents) : 'Not configured'], ['Signatories', signers.map(s => s.name).join(', ')]];
  return <div className="space-y-4">
    <h3 className="text-lg font-semibold">Governance & Signatory Matrix</h3>
    <p className="text-sm text-muted-foreground">At or above the threshold, outflows submitted for approval need two distinct signatories. Sign-off records approval only; it never releases funds.</p>
    {details ? <dl className="grid gap-3 md:grid-cols-2">{details.map(([label, value]) => <div key={label} className="border border-border px-3 py-2"><dt className="font-medium">{label}</dt><dd className="whitespace-pre-wrap break-words text-sm">{value || '—'}</dd></div>)}</dl> : <p>No governance record has been configured for this workspace.</p>}
    {!demo && <p className="text-sm"><Link to="/DocumentVault" target="_blank" rel="noopener" className="underline">Open Doc Vault</Link> to find a reference. Adding an ID or link does not grant access.</p>}
    {canManage && <Button variant="outline" onClick={() => setEditing(true)}>{policy ? 'Edit governance' : 'Set up governance'}</Button>}
    {editing && canManage && <LedgerEditor title="Governance & signatories" description="Select two distinct people from the confirmed ledger roster when enabling dual approval." fields={[...fields, ...signerFields]} record={{ threshold_cents: 0, ein_status: 'Pending', ...policy, signer1: policy?.signer_ids?.[0], signer2: policy?.signer_ids?.[1] }} entity={{ create: values => request('save_governance', { values }), update: (_, values) => request('save_governance', { values }) }} refreshKey={team.queryKey} onClose={() => setEditing(false)} />}
    <LedgerSignOffQueue team={team} request={request} data={data} />
  </div>;
}