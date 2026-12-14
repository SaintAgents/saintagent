import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LedgerTable from '@/components/treasury/LedgerTable';
import LedgerReviewFlags from '@/components/treasury/LedgerReviewFlags';
import { money } from '@/components/treasury/ledgerData';

export default function LedgerAssistant({ request, team, userId, demo = false }) {
  const review = useMutation({ mutationFn: () => request('review') });
  const result = review.data;
  const usd = n => money(n * 100);
  return <div className="space-y-4">
    <h3 className="text-lg font-semibold">{demo ? 'Sample Ledger Review' : 'AI Ledger Assistant'}</h3>
    <p className="text-sm text-muted-foreground">Review approvals, missing receipts, and recent spending. Suggestions never change records or move money.</p>
    <Button disabled={review.isPending} onClick={() => review.mutate()}>{review.isPending ? 'Analyzing ledger…' : result ? 'Run again' : demo ? 'Show sample review' : 'Analyze this ledger'}</Button>
    {review.isError && <p role="alert">Could not analyze this ledger. Please try again.</p>}
    {result && <div className="space-y-4" aria-live="polite">
      <LedgerReviewFlags key={review.submittedAt} result={result} request={request} queryKey={[...(team?.queryKey || ['treasury-ledger', userId]), 'review-flags']} />
      <p className="text-sm text-muted-foreground">Approved or verified outflows for {result.start} through {result.today}. Budget allocations are not cash balances.</p>
      <LedgerTable headers={['Reference', 'Cost Center', 'Allocated Budget', '30-Day Spend', 'Daily Burn']} empty="No cost centers to analyze yet." rows={result.centers.map(c => ({ id: c.label, cells: [c.label, `${c.code} · ${c.name}`, usd(c.allocated), usd(c.spent), usd(c.spent / 30)] }))} />
      {result.advice && <div className="space-y-2 border-t border-border pt-4"><h4 className="font-semibold">Suggestions to review</h4><p className="whitespace-pre-wrap">{result.advice}</p></div>}
    </div>}
  </div>;
}