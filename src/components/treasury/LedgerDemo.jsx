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
import LedgerInvoices from '@/components/treasury/LedgerInvoices';
import useDemoInvoices, { demoIssuer } from '@/components/treasury/useDemoInvoices';
import { localDay } from '@/components/treasury/invoiceData';
import { demoLedger, demoLedgerRequest, demoTeam } from '@/components/treasury/ledgerDemoData';

const tabs = [['dashboard', 'Executive Dashboard', LedgerDashboard], ['budgets', 'Project Budgets', LedgerBudgets], ['journal', 'General Ledger', LedgerJournal], ['accounts', 'Chart of Accounts', LedgerAccounts], ['invoices', 'Invoices & AR', LedgerInvoices], ['assistant', 'Sample Ledger Review', LedgerAssistant], ['audit', 'Audit Export', LedgerAudit], ['vendors', 'Vendors', LedgerVendors], ['forecast', 'Cash Flow Forecast', LedgerForecast], ['governance', 'Governance', LedgerGovernance]];
export default function LedgerDemo() {
  const ar = useDemoInvoices();
  const sum = rows => rows.reduce((total, row) => total + row.amount_cents, 0);
  const posted = ar.entries.filter(row => row.transaction_date <= localDay());
  const ytd = posted.filter(row => row.transaction_date.startsWith(demoLedger.year));
  const data = { ...demoLedger, totalIn: demoLedger.totalIn + sum(posted), journalGross: demoLedger.journalGross + sum(ar.entries), journalNet: demoLedger.journalNet + sum(ar.entries), projects: demoLedger.projects.map(row => ({ ...row, inflow: row.inflow + sum(posted.filter(entry => entry.budget_id === row.id)) })), chart: demoLedger.chart.map(row => ({ ...row, balance: row.balance + sum(ytd.filter(entry => entry.account_id === row.id)) })) };
  const team = { ...demoTeam, issuer: demoIssuer, journal: { list: async () => ({ items: [...ar.entries, ...(await demoTeam.journal.list()).items].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)), has_more: false }) } };
  return <section aria-label="GGT demo ledger" className="space-y-4 border border-border bg-card px-5 py-5">
    <h2 className="font-heading text-xl font-semibold">Gaia Global Treasury · Demo</h2>
    <p className="text-sm text-muted-foreground">All amounts, vendors, transactions, and receipt references here are fictional. Nothing is saved to a business ledger.</p>
    <Tabs defaultValue="dashboard" onValueChange={() => window.base44NativeBridge?.haptics?.selection()}>
      <TabsList aria-label="Demo ledger sections" className="h-auto flex-wrap justify-start gap-1">{tabs.map(([id, label]) => <TabsTrigger key={id} value={id} className="min-h-10">{label}</TabsTrigger>)}</TabsList>
      {tabs.map(([id, , Panel]) => <TabsContent key={id} value={id} className="mt-5"><Panel data={data} team={id === 'invoices' ? { ...team, canUpdate: true } : team} request={id === 'invoices' ? ar.request : (action, fields) => demoLedgerRequest(action, fields, ar.entries)} demo /></TabsContent>)}
    </Tabs>
  </section>;
}