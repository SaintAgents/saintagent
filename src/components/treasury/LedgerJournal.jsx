import React, { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LedgerEditor from '@/components/treasury/LedgerEditor';
import LedgerTable from '@/components/treasury/LedgerTable';
import LedgerDocRefs from '@/components/treasury/LedgerDocRefs';
import { approvals, directions, journal, ledgerKey, money, today } from '@/components/treasury/ledgerData';

const newEntry = () => ({ transaction_date: today(), approval: 'Draft' });
export default function LedgerJournal({ data, team, demo }) {
  const [editing, setEditing] = useState(null);
  const journalSource = team?.journal ?? journal;
  const canUpdate = !team || team.canUpdate;
  const actionCell = canUpdate ? ['Action'] : [];
  const entries = useInfiniteQuery({
    queryKey: [...(team?.queryKey ?? ledgerKey), 'journal'], initialPageParam: null,
    queryFn: ({ pageParam }) => journalSource.list({ sort: '-transaction_date', limit: 30, ...(pageParam ? { cursor: pageParam } : {}) }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
    gcTime: team ? 0 : undefined,
  });
  const projectOptions = data.projects.map(p => ({ value: p.id, label: p.name }));
  const accountOptions = data.chart.map(a => ({ value: a.id, label: `${a.code} · ${a.name}` }));
  const fields = [
    { key: 'transaction_date', label: 'Transaction date', type: 'date', required: true },
    { key: 'budget_id', label: 'Project / cost center', options: projectOptions, required: true },
    { key: 'account_id', label: 'Account category', options: accountOptions, required: true },
    { key: 'direction', label: 'Type', options: directions, required: true },
    { key: 'counterparty', label: 'Counterparty / vendor', maxLength: 160, required: true },
    { key: 'memo', label: 'Description / memo', multiline: true, maxLength: 1000 },
    { key: 'amount_cents', label: 'Amount (USD)', required: true, amount: true, min: .01 },
    { key: 'approval', label: 'Approval status', options: approvals, required: true },
    { key: 'receipt_ref', label: 'Doc Vault / receipt reference', maxLength: 240 },
  ];
  const rows = (entries.data?.pages ?? []).flatMap(page => page.items.map(t => ({ id: t.id, cells: [
    <span className="font-mono" title={t.id}>{t.id.slice(-10).toUpperCase()}</span>, t.transaction_date, projectOptions.find(p => p.value === t.budget_id)?.label ?? 'Unknown project', accountOptions.find(a => a.value === t.account_id)?.label ?? 'Unknown account', t.expense_kind ? `${t.direction} · ${t.expense_kind}` : t.direction, t.counterparty, t.memo || '—', money(t.amount_cents), money((t.direction === 'Outflow' ? -1 : 1) * t.amount_cents), t.approval, <LedgerDocRefs value={t.receipt_ref} demo={demo} />,
    ...(canUpdate ? [t.dual_sign ? 'Governance review' : <Button size="sm" variant="outline" aria-label={`Edit transaction for ${t.counterparty}`} onClick={() => setEditing(t)}>Edit</Button>] : []),
  ] })));
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-sm text-muted-foreground">Tag each entry with a cost center and account. Approval status records your review. Entries that meet the workspace threshold are routed to Governance for sign-off. No funds are moved. {team ? (canUpdate && (!projectOptions.length || !accountOptions.length) ? 'Add a cost center in Budgets and an account in Chart of Accounts to start logging.' : '') : 'Workbook sample transactions were not imported.'}</p>
      {canUpdate && <Button onClick={() => setEditing(newEntry())} disabled={!projectOptions.length || !accountOptions.length}>Log transaction</Button>}</div>
    {entries.isPending ? <p role="status">Loading transactions…</p> : !entries.data && entries.isError ? <p role="alert">Could not load transactions. <Button variant="outline" onClick={() => entries.refetch()}>Retry</Button></p> :
      <LedgerTable headers={['Txn ID', 'Date', 'Project / Cost Center', 'Account Category', 'Type', 'Counterparty / Vendor', 'Memo', 'Amount', 'Signed Cash Impact', 'Approval Status', 'Receipt Ref', ...actionCell]} rows={rows} empty="No transactions logged yet." totals={['', '', '', '', '', '', 'All entries (any status)', money(data.journalGross), money(data.journalNet), '', '', ...(canUpdate ? [''] : [])]} />}
    {entries.isFetchNextPageError && <p role="alert">Could not load the next page. Try again.</p>}
    {entries.hasNextPage && <Button variant="outline" disabled={entries.isFetchingNextPage} onClick={() => entries.fetchNextPage()}>{entries.isFetchingNextPage ? 'Loading…' : 'Load more'}</Button>}
    {canUpdate && editing && <LedgerEditor title={editing.id ? 'Edit transaction' : 'Log transaction'} description="Amounts are entered as positive values. The transaction type determines its cash impact." fields={fields} record={editing} entity={journalSource} refreshKey={team?.queryKey} onClose={() => setEditing(null)} />}
  </div>;
}