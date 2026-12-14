import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LedgerDemo from '@/components/treasury/LedgerDemo';
import PrivateTreasuryLedger from '@/components/treasury/PrivateTreasuryLedger';
import LedgerWorkspacePicker from '@/components/treasury/LedgerWorkspacePicker';
import TeamLedger from '@/components/treasury/TeamLedger';
import { useAuth } from '@/lib/AuthContext';

export default function TreasuryLedger() {
  const [active, setActive] = useState(null);
  const toggleGgt = kind => setActive(current => current?.kind === kind ? null : { kind });
  const { user } = useAuth();
  return <section data-dark-contrast className="mx-auto max-w-[96rem] space-y-6 px-5 py-8 text-foreground">
    <div className="space-y-3 border border-border border-l-4 border-l-primary bg-card px-5 py-6 sm:px-8">
      <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Business Accounting Toolkit</h1>
      <p className="text-sm text-muted-foreground">Open the Accounting Ledger in a business you own or have joined, or open a funded project you have access to. Each workspace keeps its own books.</p>
      <div className="flex flex-wrap gap-2">
        <LedgerWorkspacePicker userId={user?.id} onSelect={setActive} />
        <Button asChild variant="outline"><Link to="/BusinessEntities?tab=mine">Open My Businesses</Link></Button>
        <Button asChild variant="outline"><Link to="/Projects">Browse Projects</Link></Button>
      </div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {user?.role === 'admin' && <section className="space-y-2 border border-border bg-card px-5 py-4">
        <h2 className="font-heading font-semibold">GGT Private Ledger</h2>
        <p className="text-sm text-muted-foreground">Live treasury records. Administrators only.</p>
        <Button variant="outline" aria-expanded={active?.kind === 'private'} onClick={() => toggleGgt('private')}>{active?.kind === 'private' ? 'Close Private Ledger' : 'Open Live Private Ledger'}</Button>
      </section>}
      <section className="space-y-2 border border-border bg-card px-5 py-4">
        <h2 className="font-heading font-semibold">GGT Sample Ledger</h2>
        <p className="text-sm text-muted-foreground">Practice with fictional data. Changes don’t affect live records.</p>
        <Button variant="outline" aria-expanded={active?.kind === 'demo'} onClick={() => toggleGgt('demo')}>{active?.kind === 'demo' ? 'Close Sample Ledger' : 'Open Sample Ledger'}</Button>
      </section>
    </div>
    {active?.kind === 'private' && user?.role === 'admin' && <PrivateTreasuryLedger userId={user.id} />}
    {active?.kind === 'demo' && <LedgerDemo />}
    {active?.id && user?.id && <section className="space-y-3" aria-label={active.label}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-semibold">{active.label} · {active.kind === 'business' ? 'Business' : 'Funded project'}</h2>
        <Button variant="outline" onClick={() => setActive(null)}>Close workspace ledger</Button>
      </div>
      <TeamLedger key={`${active.kind}:${active.id}`} kind={active.kind} workspaceId={active.id} userId={user.id} />
    </section>}
  </section>;
}