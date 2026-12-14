import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { accounts, budgets, journal, loadLedger } from '@/components/treasury/ledgerData';
import { ledgerRequest } from '@/components/treasury/useLedgerAccess';
import LedgerDashboard from '@/components/treasury/LedgerDashboard';
import LedgerBudgets from '@/components/treasury/LedgerBudgets';
import LedgerJournal from '@/components/treasury/LedgerJournal';
import LedgerAccounts from '@/components/treasury/LedgerAccounts';
import LedgerInvoices from '@/components/treasury/LedgerInvoices';

const tabs = [['dashboard', 'Executive Dashboard', LedgerDashboard], ['budgets', 'Project Budgets', LedgerBudgets], ['journal', 'General Ledger', LedgerJournal], ['accounts', 'Chart of Accounts', LedgerAccounts], ['invoices', 'Invoices & AR', LedgerInvoices]];
export default function PrivateTreasuryLedger({ userId }) {
  const queryKey = ['private-treasury-ledger', userId];
  const result = useQuery({ queryKey: [...queryKey, 'summary'], queryFn: loadLedger, retry: false, gcTime: 0 });
  const team = { queryKey, issuer: 'Gaia Global Treasury', canUpdate: true, budgets, accounts, journal: { create: values => journal.create(values), update: (id, values) => journal.update(id, values), list: args => journal.filter({ ar_staging: { $ne: true } }, args) } };
  const request = (action, fields) => ledgerRequest('ggt_private', undefined, action, fields);
  return <section data-dark-contrast aria-label="Private GGT ledger" className="space-y-4 border border-border bg-card px-5 py-5">
    <h2 className="font-heading text-xl font-semibold">Gaia Global Treasury · Private Ledger</h2>
    {result.isPending ? <p role="status">Loading treasury ledger…</p> : result.isError ? <p role="alert">Could not load the treasury ledger. <Button variant="outline" onClick={() => result.refetch()}>Retry</Button></p> : <Tabs defaultValue="dashboard">
      <TabsList aria-label="Private treasury ledger sections" className="h-auto flex-wrap justify-start gap-1">{tabs.map(([id, name]) => <TabsTrigger key={id} value={id}>{name}</TabsTrigger>)}</TabsList>
      {tabs.map(([id, , Panel]) => <TabsContent key={id} value={id}><Panel data={result.data} team={team} request={request} /></TabsContent>)}
    </Tabs>}
  </section>;
}