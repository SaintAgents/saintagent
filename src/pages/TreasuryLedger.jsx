import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LedgerDemo from '@/components/treasury/LedgerDemo';
import PrivateTreasuryLedger from '@/components/treasury/PrivateTreasuryLedger';
import LedgerWorkspacePicker from '@/components/treasury/LedgerWorkspacePicker';
import TeamLedger from '@/components/treasury/TeamLedger';
import { useAuth } from '@/lib/AuthContext';

export default function TreasuryLedger() {
  const [ggt, setGgt] = useState(null);
  const [params, setParams] = useSearchParams();
  const kind = params.get('workspaceType');
  const id = params.get('workspaceId');
  const connected = ['business', 'project'].includes(kind) && /^[a-f\d]{24}$/i.test(id ?? '');
  const changeWorkspace = workspace => setParams(current => {
    const next = new URLSearchParams(current);
    next.delete('workspaceType');
    next.delete('workspaceId');
    if (workspace) { next.set('workspaceType', workspace.kind); next.set('workspaceId', workspace.id); }
    return next;
  });
  const activeGgt = connected ? null : ggt;
  const toggleGgt = value => { if (connected) changeWorkspace(null); setGgt(activeGgt === value ? null : value); };
  const { user } = useAuth();
  return <section data-dark-contrast className="mx-auto max-w-[96rem] space-y-6 px-5 py-8 text-foreground">
    <div className="space-y-3 border border-border border-l-4 border-l-primary bg-card px-5 py-6 sm:px-8">
      <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Business Accounting Toolkit</h1>
      <p className="text-sm text-muted-foreground">Search for a business or funded project to connect its Accounting Ledger. You must own the workspace or have ledger update permission from its owner.</p>
      <div className="flex flex-wrap gap-2">
        <LedgerWorkspacePicker userId={user?.id} onSelect={workspace => { setGgt(null); changeWorkspace(workspace); }} />
        <Button asChild variant="outline"><Link to="/BusinessEntities?tab=mine">Open My Businesses</Link></Button>
        <Button asChild variant="outline"><Link to="/Projects">Browse Projects</Link></Button>
      </div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {user?.role === 'admin' && <section className="space-y-2 border border-border bg-card px-5 py-4">
        <h2 className="font-heading font-semibold">GGT Private Ledger</h2>
        <p className="text-sm text-muted-foreground">Live treasury records. Administrators only.</p>
        <Button variant="outline" aria-expanded={activeGgt === 'private'} onClick={() => toggleGgt('private')}>{activeGgt === 'private' ? 'Close Private Ledger' : 'Open Live Private Ledger'}</Button>
      </section>}
      <section className="space-y-2 border border-border bg-card px-5 py-4">
        <h2 className="font-heading font-semibold">GGT Sample Ledger</h2>
        <p className="text-sm text-muted-foreground">Practice with fictional data. Changes don’t affect live records.</p>
        <Button variant="outline" aria-expanded={activeGgt === 'demo'} onClick={() => toggleGgt('demo')}>{activeGgt === 'demo' ? 'Close Sample Ledger' : 'Open Sample Ledger'}</Button>
      </section>
    </div>
    {activeGgt === 'private' && user?.role === 'admin' && <PrivateTreasuryLedger userId={user.id} />}
    {activeGgt === 'demo' && <LedgerDemo />}
    {connected && user?.id && <section className="space-y-3" aria-label="Workspace connection">
      <Button variant="outline" onClick={() => changeWorkspace(null)}>Close workspace ledger</Button>
      <TeamLedger key={`${kind}:${id}`} kind={kind} workspaceId={id} userId={user.id} toolkit />
    </section>}
  </section>;
}