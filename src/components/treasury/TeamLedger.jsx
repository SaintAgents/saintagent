import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LedgerDashboard from '@/components/treasury/LedgerDashboard';
import LedgerBudgets from '@/components/treasury/LedgerBudgets';
import LedgerJournal from '@/components/treasury/LedgerJournal';
import LedgerAccounts from '@/components/treasury/LedgerAccounts';

const tabs = [['dashboard', 'Dashboard', LedgerDashboard], ['budgets', 'Budgets', LedgerBudgets], ['journal', 'General Ledger', LedgerJournal], ['accounts', 'Chart of Accounts', LedgerAccounts]];

export default function TeamLedger({ kind, workspaceId, userId }) {
  const queryKey = ['team-ledger', userId, kind, workspaceId];
  const request = async (action, fields = {}) => (await base44.functions.invoke('teamLedger', { kind, workspaceId, action, ...fields })).data;
  const ledger = useQuery({ queryKey: [...queryKey, 'summary'], queryFn: () => request('summary'), retry: false, gcTime: 0 });
  const entity = type => ({ create: values => request('save', { type, values }), update: (recordId, values) => request('save', { type, recordId, values }) });
  const team = { queryKey, budgets: entity('budget'), accounts: entity('account'), journal: { ...entity('entry'), list: ({ cursor }) => request('entries', { cursor }) } };
  const denied = [401, 403, 404].includes(ledger.error?.status ?? ledger.error?.response?.status);
  return <section data-dark-contrast className="min-w-0 space-y-4 border border-border bg-card px-5 py-5">
    <div><h2 className="font-heading text-xl font-semibold">Accounting Ledger</h2><p className="text-sm text-muted-foreground">Shared with this {kind === 'business' ? 'business' : 'funded project'} team. Amounts are tracked in USD; no money is moved.</p></div>
    {ledger.isPending ? <p role="status">Loading ledger…</p> : ledger.isError ? <div role="alert">{denied ? 'You don’t have access to this ledger.' : <>Could not load the ledger. <Button variant="outline" onClick={() => ledger.refetch()}>Retry</Button></>}</div> :
      <Tabs defaultValue="dashboard" onValueChange={() => window.base44NativeBridge?.haptics?.selection()}>
        <TabsList aria-label="Accounting ledger sections" className="h-auto max-w-full flex-wrap justify-start gap-1">
          {tabs.map(([key, label]) => <TabsTrigger key={key} value={key} className="min-h-10">{label}</TabsTrigger>)}
        </TabsList>
        {tabs.map(([key, , Panel]) => <TabsContent key={key} value={key} className="mt-4">
          {key === 'dashboard' && !ledger.data.projects.length && <p className="mb-4 text-sm text-muted-foreground">Start by adding a cost center in Budgets and an account in Chart of Accounts.</p>}
          <Panel data={ledger.data} team={team} />
        </TabsContent>)}
      </Tabs>}
  </section>;
}