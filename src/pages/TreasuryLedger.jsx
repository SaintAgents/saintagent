import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LedgerDemo from '@/components/treasury/LedgerDemo';
import PrivateTreasuryLedger from '@/components/treasury/PrivateTreasuryLedger';
import { useAuth } from '@/lib/AuthContext';

export default function TreasuryLedger() {
  const [showDemo, setShowDemo] = useState(false);
  const [showPrivate, setShowPrivate] = useState(false);
  const { user } = useAuth();
  return <section data-dark-contrast className="mx-auto max-w-[96rem] space-y-6 px-5 py-8 text-foreground">
    <div className="space-y-3 border border-border border-l-4 border-l-primary bg-card px-5 py-6 sm:px-8">
      <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Business Accounting Toolkit</h1>
      <p className="text-sm text-muted-foreground">Open the Accounting Ledger in a business you own or have joined, or open a funded project you have access to. Each workspace keeps its own books.</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild><Link to="/BusinessEntities?tab=mine">Open My Businesses</Link></Button>
        <Button asChild variant="outline"><Link to="/Projects">Browse Projects</Link></Button>
        {user?.role === 'admin' && <Button variant="outline" aria-expanded={showPrivate} onClick={() => setShowPrivate(open => !open)}>{showPrivate ? 'Close Private GGT Ledger' : 'Open Private GGT Ledger'}</Button>}
        <Button variant="outline" aria-expanded={showDemo} onClick={() => setShowDemo(open => !open)}>{showDemo ? 'Close GGT Demo' : 'Load GGT Demo'}</Button>
      </div>
    </div>
    {showPrivate && user?.role === 'admin' && <PrivateTreasuryLedger userId={user.id} />}
    {showDemo && <LedgerDemo />}
  </section>;
}