import React from 'react';
import { systemConfirm } from '@/components/system/systemDialogs.js';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { credits, hours } from '@/components/timebank/TimeLogForm';

export default function TimeBankHistory({ entries, balance, allowNegative, busy, more, next, run }) {
  const voidEntry = async entry => {
    const deficit = entry.direction === 'given' && entry.credit_cents > 0 ? Math.max(0, entry.credit_cents - balance) : 0;
    if (!await systemConfirm(`Void this log? It will remain in history but no longer count toward your totals.${deficit && allowNegative ? ` You’ll owe ${credits(deficit)} time credits.` : ''}`)) return;
    run({ action: 'void', id: entry.id, accepted_deficit: deficit }, 'Log voided. You can add a corrected entry.');
  };
  return <section className="rounded-xl border bg-card p-5">
    <h2 className="text-lg font-semibold">Time history</h2>
    {!entries.length && <p className="mt-3 text-sm text-muted-foreground">No time entries yet.</p>}
    <ul className="mt-3 divide-y">
      {entries.map(entry => <li className="py-3" key={entry.id}>
        <div className="flex flex-wrap items-baseline justify-between gap-2"><strong className="capitalize">{entry.direction} · {hours(entry.minutes)} h · {entry.category}</strong><span className="text-sm tabular-nums">{entry.state === 'voided' ? 'Voided' : entry.credit_cents ? `${entry.direction === 'given' ? '+' : '−'}${credits(entry.credit_cents)} credits` : 'No credit effect'}</span></div>
        <p className="text-sm text-muted-foreground capitalize">{entry.date} · {entry.exchange_type} · {entry.source === 'manual' ? 'Manual log' : 'Exchange'}{entry.rate > 0 ? ` · ${entry.rate} credits/hour` : ''}</p>
        <p className="my-1 break-words text-sm">{entry.description}</p>
        {(entry.partner || entry.organization) && <p className="break-words text-sm">{[entry.partner, entry.organization].filter(Boolean).join(' · ')}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-3">
          {entry.link_id && <Link className="text-sm underline" to={`${entry.link_type === 'mission' ? '/MissionDetail' : '/Projects'}?id=${encodeURIComponent(entry.link_id)}`}>Open linked {entry.link_type}</Link>}
          {entry.source === 'manual' && entry.state === 'active' && <Button size="sm" variant="outline" disabled={busy} onClick={() => voidEntry(entry)}>Void entry</Button>}
        </div>
      </li>)}
    </ul>
    {more && <Button variant="outline" className="mt-3" disabled={busy} onClick={next}>Load older entries</Button>}
  </section>;
}