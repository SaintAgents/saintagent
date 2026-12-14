import React from 'react';
import { useQuery } from '@tanstack/react-query';
import LedgerAccessPanel from '@/components/treasury/LedgerAccessPanel';
import useLedgerAccess, { ledgerRequest, teamLedgerKey } from '@/components/treasury/useLedgerAccess';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LedgerDashboard from '@/components/treasury/LedgerDashboard';
import LedgerBudgets from '@/components/treasury/LedgerBudgets';
import LedgerJournal from '@/components/treasury/LedgerJournal';
import LedgerAccounts from '@/components/treasury/LedgerAccounts';
import LedgerAssistant from '@/components/treasury/LedgerAssistant';
import LedgerAudit from '@/components/treasury/LedgerAudit';
import LedgerVendors from '@/components/treasury/LedgerVendors';
import LedgerExpenses from '@/components/treasury/LedgerExpenses';
import LedgerForecast from '@/components/treasury/LedgerForecast';
import LedgerGovernance from '@/components/treasury/LedgerGovernance';
import LedgerInvoices from '@/components/treasury/LedgerInvoices';

const tabs = [['dashboard', 'Dashboard', LedgerDashboard], ['budgets', 'Budgets', LedgerBudgets], ['journal', 'General Ledger', LedgerJournal], ['accounts', 'Chart of Accounts', LedgerAccounts], ['invoices', 'Invoices & AR', LedgerInvoices], ['assistant', 'AI Ledger Assistant', LedgerAssistant], ['audit', 'Audit Export', LedgerAudit], ['expenses', 'Expenses', LedgerExpenses], ['vendors', 'Vendors', LedgerVendors], ['forecast', 'Cash Flow Forecast', LedgerForecast], ['governance', 'Governance', LedgerGovernance]];

export default function TeamLedger({ kind, workspaceId, userId, toolkit = false }) {
  const queryKey = teamLedgerKey(kind, workspaceId, userId);
  const readKey = toolkit ? [...queryKey, 'toolkit'] : queryKey;
  const request = (action, fields) => ledgerRequest(kind, workspaceId, action, toolkit ? { ...fields, toolkit } : fields);
  const accessQuery = useLedgerAccess(kind, workspaceId, userId, toolkit);
  const access = accessQuery.data;
  const ledger = useQuery({ queryKey: [...readKey, 'summary'], queryFn: () => request('summary'), enabled: Boolean(access?.canView && !access.invited), retry: false, gcTime: 0 });
  const entity = type => ({ create: values => request('save', { type, values }), update: (recordId, values) => request('save', { type, recordId, values }) });
  const team = { queryKey: readKey, issuer: ledger.data?.issuer, canUpdate: access?.canUpdate === true, budgets: entity('budget'), accounts: entity('account'), journal: { ...entity('entry'), list: ({ cursor }) => request('entries', { cursor }) } };
  const denied = [401, 403, 404].includes(ledger.error?.status ?? ledger.error?.response?.status);
  const toolkitDenied = toolkit && [403, 404].includes(accessQuery.error?.status ?? accessQuery.error?.response?.status);
  return <section data-dark-contrast className="min-w-0 space-y-4 border border-border bg-card px-5 py-5">
    <div><h2 className="font-heading text-xl font-semibold">{access?.workspaceName ? `${access.workspaceName} · Accounting Ledger` : 'Accounting Ledger'}</h2><p className="text-sm text-muted-foreground">Shared with this {kind === 'business' ? 'business' : 'funded project'} team. Amounts are tracked in USD; no money is moved.</p></div>
    {toolkitDenied ? <p role="alert">This workspace can’t be connected. Only its owner or a confirmed team member with ledger update permission can connect it.</p> : accessQuery.isError ? <p role="alert">Could not check ledger access. <Button variant="outline" onClick={() => accessQuery.refetch()}>Retry</Button></p> : accessQuery.isPending ? <p role="status">Checking ledger access…</p> : access.invited ? <LedgerAccessPanel access={access} request={request} queryKey={queryKey} /> : !access.canView ? <p>You don’t have access to this ledger.</p> : <>
    <p className="text-sm text-muted-foreground">{team.canUpdate ? 'You have update permission.' : 'View only. Update permission is granted by the workspace owner.'}</p>
    {ledger.isPending ? <p role="status">Loading ledger…</p> : ledger.isError ? <div role="alert">{denied ? 'You don’t have access to this ledger.' : <>Could not load the ledger. <Button variant="outline" onClick={() => ledger.refetch()}>Retry</Button></>}</div> :
      <Tabs defaultValue="dashboard" onValueChange={() => window.base44NativeBridge?.haptics?.selection()}>
        <TabsList aria-label="Accounting ledger sections" className="h-auto max-w-full flex-wrap justify-start gap-1">
          {tabs.map(([key, label]) => <TabsTrigger key={key} value={key} className="min-h-10">{label}</TabsTrigger>)}
          {access.canManage && <TabsTrigger value="access" className="min-h-10">Team Access</TabsTrigger>}
        </TabsList>
        {tabs.map(([key, , Panel]) => <TabsContent key={key} value={key} className="mt-4">
          {key === 'dashboard' && team.canUpdate && !ledger.data.projects.length && <p className="mb-4 text-sm text-muted-foreground">Start by adding a cost center in Budgets and an account in Chart of Accounts.</p>}
          <Panel data={ledger.data} team={team} request={request} />
        </TabsContent>)}
        {access.canManage && <TabsContent value="access" className="mt-4"><LedgerAccessPanel access={access} request={request} queryKey={queryKey} /></TabsContent>}
      </Tabs>}
    </>}
  </section>;
}