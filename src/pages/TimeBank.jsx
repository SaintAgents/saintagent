import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import TimeLogForm, { credits, hours } from '@/components/timebank/TimeLogForm';
import TimeBankHistory from '@/components/timebank/TimeBankHistory';
import TimeBankRules from '@/components/timebank/TimeBankRules';

const invoke = async input => (await base44.functions.invoke('communityTime', input)).data;

export default function TimeBank() {
  const { user } = useAuth();
  const query = useInfiniteQuery({ queryKey: ['timeBank', user?.id], queryFn: ({ pageParam }) => invoke({ action: 'read', cursor: pageParam }), initialPageParam: null, getNextPageParam: page => page.more || undefined, enabled: !!user?.id, retry: false });
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const run = async (input, success) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const response = await invoke(input);
      const refreshed = await query.refetch();
      setMessage({ text: `${response.duplicate ? 'This change was already recorded.' : success}${refreshed.isError ? ' Refresh to see your latest history.' : ''}` });
      return true;
    } catch (error) {
      setMessage({ error: true, text: error?.response?.data?.error || 'Could not confirm the change. Refresh before trying again.' });
      return false;
    } finally { pending.current = false; setBusy(false); }
  };
  const data = query.data?.pages[0];
  const wallet = data?.summary;
  const values = wallet && [[wallet.balance < 0 ? 'Owed to the community' : 'Available time credits', credits(Math.abs(wallet.balance))], ['Net credits', credits(wallet.balance)], ['Credits earned', credits(wallet.earned)], ['Credits spent', credits(wallet.spent)], ['Hours given', hours(wallet.given)], ['Hours received', hours(wallet.received)], ['Lifetime hours', hours(wallet.given + wallet.received)]];

  return <div data-dark-contrast className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-5 sm:px-6">
    <header><Link to="/Marketplace" className="text-sm underline">Marketplace</Link><h1 className="mt-2 text-3xl font-bold">Time Bank</h1><p className="mt-1 text-muted-foreground">Log the time you give and the help you receive.</p></header>
    {query.isPending ? <p role="status">Loading your time wallet…</p> : <>
      {query.isError && <p role="alert">Couldn’t load the latest wallet or history. <Button variant="outline" size="sm" onClick={() => query.refetch()}>Retry</Button></p>}
      {data && <>
        <section className="rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Time wallet</h2><dl className="my-4 grid grid-cols-2 gap-4 md:grid-cols-4">{values.map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-semibold tabular-nums">{value}</dd></div>)}</dl><p className="text-sm text-muted-foreground">Community time earns or spends {data.policy.credits_per_hour} credits per hour. Negative balances are {data.policy.allow_negative ? 'allowed' : 'not allowed'}. Manual professional and hybrid logs record hours only. Time credits are not cash, GGG, or redeemable currency.</p></section>
        {message && <div role={message.error ? 'alert' : 'status'} className="sticky top-28 z-10 flex flex-wrap items-center gap-2 rounded-md border bg-card p-3 text-sm">{message.text}{message.error && <Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => query.refetch()}>Refresh wallet</Button>}</div>}
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <TimeLogForm policy={data.policy} balance={wallet.balance} busy={busy || query.isError} run={run} />
          <TimeBankHistory entries={query.data.pages.flatMap(p => p.entries)} balance={wallet.balance} allowNegative={data.policy.allow_negative} busy={busy || query.isFetchingNextPage || query.isError} more={query.hasNextPage} next={() => query.fetchNextPage()} run={run} />
        </div>
        {data.policy.canManage && <TimeBankRules key={JSON.stringify(data.policy)} policy={data.policy} busy={busy || query.isError} run={run} />}
      </>}
    </>}
  </div>;
}