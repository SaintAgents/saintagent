import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LedgerDashboard from '@/components/treasury/LedgerDashboard';
import LedgerBudgets from '@/components/treasury/LedgerBudgets';
import LedgerJournal from '@/components/treasury/LedgerJournal';
import LedgerAccounts from '@/components/treasury/LedgerAccounts';
import LedgerAssistant from '@/components/treasury/LedgerAssistant';
import LedgerAudit from '@/components/treasury/LedgerAudit';
import LedgerVendors from '@/components/treasury/LedgerVendors';
import LedgerForecast from '@/components/treasury/LedgerForecast';
import LedgerGovernance from '@/components/treasury/LedgerGovernance';
import { demoLedger, demoLedgerRequest, demoTeam } from '@/components/treasury/ledgerDemoData';

const tabs = [['dashboard', 'Executive Dashboard', LedgerDashboard], ['budgets', 'Project Budgets', LedgerBudgets], ['journal', 'General Ledger', LedgerJournal], ['accounts', 'Chart of Accounts', LedgerAccounts], ['assistant', 'Sample Ledger Review', LedgerAssistant], ['audit', 'Audit Export', LedgerAudit], ['vendors', 'Vendors', LedgerVendors], ['forecast', 'Cash Flow Forecast', LedgerForecast], ['governance', 'Governance', LedgerGovernance]];
export default function LedgerDemo() {
  return <section aria-label="GGT demo ledger" className="space-y-4 border border-border bg-card px-5 py-5">
    <h2 className="font-heading text-xl font-semibold">Gaia Global Treasury · Demo</h2>
    <p className="text-sm text-muted-foreground">All amounts, vendors, transactions, and receipt references here are fictional. Nothing is saved to a business ledger.</p>
    <Tabs defaultValue="dashboard" onValueChange={() => window.base44NativeBridge?.haptics?.selection()}>
      <TabsList aria-label="Demo ledger sections" className="h-auto flex-wrap justify-start gap-1">{tabs.map(([id, label]) => <TabsTrigger key={id} value={id} className="min-h-10">{label}</TabsTrigger>)}</TabsList>
      {tabs.map(([id, , Panel]) => <TabsContent key={id} value={id} className="mt-5"><Panel data={demoLedger} team={demoTeam} request={demoLedgerRequest} demo /></TabsContent>)}
    </Tabs>
  </section>;
}