import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LedgerDemo from '@/components/treasury/LedgerDemo';

export default function TreasuryLedger() {
  const [showDemo, setShowDemo] = useState(false);
  return <section data-dark-contrast className="mx-auto max-w-[96rem] space-y-6 px-5 py-8 text-foreground">
    <div className="space-y-3 border border-border border-l-4 border-l-primary bg-card px-5 py-6 sm:px-8">
      <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Business Accounting Toolkit</h1>
      <p className="text-sm text-muted-foreground">Open the Accounting Ledger in a business you own or have joined, or open a funded project you have access to. Each workspace keeps its own books.</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild><Link to="/BusinessEntities?tab=mine">Open My Businesses</Link></Button>
        <Button asChild variant="outline"><Link to="/Projects">Browse Projects</Link></Button>
        <Button variant="outline" aria-expanded={showDemo} onClick={() => setShowDemo(open => !open)}>{showDemo ? 'Close GGT Demo' : 'Load GGT Demo'}</Button>
      </div>
    </div>
    {showDemo && <LedgerDemo />}
  </section>;
}