import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { approvals, tableField } from '@/components/treasury/ledgerData';
import { downloadLedgerAudit } from '@/components/treasury/ledgerAuditDownload';

export default function LedgerAudit({ data, request, demo }) {
  const [filters, setFilters] = useState({ from: '', to: '', budgetId: '', accountId: '', approval: '' });
  const change = event => setFilters({ ...filters, [event.target.name]: event.target.value });
  const exportRun = useMutation({ mutationFn: async ({ format, ...query }) => {
    const items = []; let cursor;
    do {
      const result = await request('audit', { ...query, cursor });
      items.push(...result.items);
      const next = result.has_more ? result.next_cursor : undefined;
      if (result.has_more && (!next || next === cursor)) throw new Error('Could not finish loading audit records.');
      cursor = next;
    } while (cursor);
    if (items.length) downloadLedgerAudit(items, format, demo);
    return items.length;
  } });
  const submit = event => { event.preventDefault(); exportRun.mutate({ ...filters, format: event.nativeEvent.submitter?.value || 'csv' }); };
  return <form className="space-y-4" onSubmit={submit}>
    <h3 className="text-lg font-semibold">Filtered Audit Export</h3>
    <p className="text-sm text-muted-foreground">Download only transactions from this ledger that match the selected filters. Blank filters include all records.</p>
    <fieldset disabled={exportRun.isPending} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <label>From<input className={tableField} type="date" name="from" value={filters.from} onChange={change} max={filters.to || undefined} /></label>
      <label>Through<input className={tableField} type="date" name="to" value={filters.to} onChange={change} min={filters.from || undefined} /></label>
      <label>Cost center<select className={tableField} name="budgetId" value={filters.budgetId} onChange={change}><option value="">All cost centers</option>{data.projects.map(p => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></label>
      <label>Account<select className={tableField} name="accountId" value={filters.accountId} onChange={change}><option value="">All accounts</option>{data.chart.map(a => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label>
      <label>Approval<select className={tableField} name="approval" value={filters.approval} onChange={change}><option value="">All statuses</option>{approvals.map(a => <option key={a}>{a}</option>)}</select></label>
    </fieldset>
    <div className="flex flex-wrap gap-2"><Button type="submit" value="csv" disabled={exportRun.isPending}>Download CSV</Button><Button type="submit" value="xlsx" variant="outline" disabled={exportRun.isPending}>Download Excel</Button></div>
    {exportRun.isPending && <p role="status">Preparing the export…</p>}
    {exportRun.isSuccess && <p role="status">{exportRun.data ? `${exportRun.data} transactions exported.` : 'No transactions match these filters.'}</p>}
    {exportRun.isError && <p role="alert">{exportRun.error?.response?.data?.error || 'Could not download the audit export. Please try again.'}</p>}
  </form>;
}