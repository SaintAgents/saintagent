import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LedgerDashboard from '@/components/treasury/LedgerDashboard';
import LedgerBudgets from '@/components/treasury/LedgerBudgets';
import LedgerJournal from '@/components/treasury/LedgerJournal';
import LedgerAccounts from '@/components/treasury/LedgerAccounts';
import { ledgerKey, loadLedger } from '@/components/treasury/ledgerData';
import { ledgerRequest } from '@/components/treasury/useLedgerAccess';
import LedgerAssistant from '@/components/treasury/LedgerAssistant';
import LedgerAudit from '@/components/treasury/LedgerAudit';

const request = (action, fields) => ledgerRequest('ggt_private', undefined, action, fields);

const tabs = [['dashboard', 'Executive Dashboard', LedgerDashboard], ['budgets', 'Project Budgets', LedgerBudgets], ['journal', 'General Ledger', LedgerJournal], ['accounts', 'Chart of Accounts', LedgerAccounts], ['assistant', 'AI Ledger Assistant', LedgerAssistant], ['audit', 'Audit Export', LedgerAudit]];

export default function TreasuryLedger() {
  const { user, isLoadingAuth } = useAuth();
  const isAdmin = user?.role === 'admin';
  const ledger = useQuery({ queryKey: [...ledgerKey, 'summary', user?.id], queryFn: loadLedger, enabled: isAdmin });
  if (isLoadingAuth) return <p role="status" className="m-6">Checking access…</p>;
  if (!isAdmin) return <p role="alert" className="m-6">The Treasury Ledger is restricted to SaintAgent administrators.</p>;
  return <section data-dark-contrast className="mx-auto max-w-[96rem] space-y-6 px-5 py-8 text-foreground">
    <Link to="/Admin" className="inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline"><ArrowLeft className="h-4 w-4" /> Admin Dashboard</Link>
    <div className="border border-border border-l-4 border-l-primary bg-card px-5 py-6 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Gaia Global Treasury · USD</p>
      <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">Gaia Global Treasury Accounting Ledger</h1>
      <p className="mt-2 text-sm text-muted-foreground">Multi-project budgets, journal entries, and income statement reporting.</p>
    </div>
    {ledger.isPending ? <p role="status">Loading treasury ledger…</p> : !ledger.data ? <div role="alert" className="space-y-3"><p>Could not load the treasury ledger.</p><Button variant="outline" onClick={() => ledger.refetch()}>Retry</Button></div> :
      <Tabs defaultValue="dashboard" onValueChange={() => window.base44NativeBridge?.haptics?.selection()}>
        <TabsList aria-label="Treasury ledger sections" className="h-auto max-w-full flex-wrap justify-start gap-1">{tabs.map(([id, label]) => <TabsTrigger key={id} value={id} className="min-h-10">{label}</TabsTrigger>)}</TabsList>
        {ledger.isRefetchError && <p role="alert" className="mt-3 text-sm">The latest figures could not be refreshed. <Button variant="outline" onClick={() => ledger.refetch()}>Retry</Button></p>}
        {tabs.map(([id, , Panel]) => <TabsContent key={id} value={id} className="mt-5"><Panel data={ledger.data} request={request} userId={user.id} /></TabsContent>)}
      </Tabs>}
  </section>;
}