import React, { useState } from 'react';
import useMemberSearch from '@/components/search/useMemberSearch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function LedgerMemberInvite({ busy, onInvite }) {
  const [term, setTerm] = useState('');
  const [sent, setSent] = useState('');
  const enabled = term.trim().length >= 2;
  const results = useMemberSearch({ search: term, enabled });
  return <div className="space-y-2">
    <label className="block text-sm font-medium" htmlFor="ledger-member-search">Invite a teammate</label>
    <Input id="ledger-member-search" value={term} maxLength={100} placeholder="Search by name or handle" onChange={e => { setTerm(e.target.value); setSent(''); }} />
    {sent && <p role="status">{sent} was invited to confirm membership.</p>}
    {enabled && (results.isLoading ? <p role="status">Searching…</p> : results.isError ? <p role="alert">Could not search for members.</p> : !results.rows.length ? <p>No members found.</p> :
      <><ul className="space-y-2">{results.rows.map(member => <li key={member.id} className="flex flex-wrap items-center justify-between gap-2">
        <span>{member.display_name}{member.handle ? ` · @${member.handle}` : ''}</span>
        <Button variant="outline" size="sm" disabled={busy} onClick={async () => {
          try { await onInvite(member.id); setSent(member.display_name); setTerm(''); } catch { /* The roster displays the error. */ }
        }}>Invite</Button>
      </li>)}</ul>{results.hasNextPage && <Button variant="outline" disabled={results.isFetchingNextPage} onClick={() => results.fetchNextPage()}>More members</Button>}</>)}
  </div>;
}