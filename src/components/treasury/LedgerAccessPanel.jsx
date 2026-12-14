import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import LedgerMemberInvite from '@/components/treasury/LedgerMemberInvite';

export default function LedgerAccessPanel({ access, request, queryKey }) {
  const client = useQueryClient();
  const allowed = access.canManage;
  const roster = useQuery({ queryKey: [...queryKey, 'roster'], queryFn: () => request('roster'), enabled: allowed, retry: false, gcTime: 0 });
  const change = useMutation({
    mutationFn: ({ action, ...fields }) => request(action, fields),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  const busy = change.isPending;
  const submit = (action, fields) => change.mutate({ action, ...fields });
  const error = change.isError && <p role="alert" className="text-sm text-destructive">{change.error?.response?.data?.error || 'Could not change ledger access. Please try again.'}</p>;
  if (access.invited) return <div className="space-y-3">
    <p>The workspace owner invited you to this ledger. Confirm your team membership to view it. Editing requires a separate permission.</p>
    <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => submit('accept')}>Confirm membership</Button><Button variant="outline" disabled={busy} onClick={() => submit('decline')}>Decline</Button></div>
    {error}
  </div>;
  if (!allowed) return null;
  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">Invite teammates to confirm their membership. Confirmed members can view this ledger. Grant update permission to let them connect it to the Business Accounting Toolkit and add or edit records.</p>
    <Button variant="outline" disabled={busy} onClick={() => submit('owner_update', { canUpdate: !access.canUpdate })}>{access.canUpdate ? 'Turn off my update access' : 'Enable my update access'}</Button>
    <LedgerMemberInvite busy={busy} onInvite={profileId => change.mutateAsync({ action: 'invite', profileId })} />
    {roster.isPending ? <p role="status">Loading ledger roster…</p> : roster.isError ? <p role="alert">Could not load the ledger roster. <Button variant="outline" onClick={() => roster.refetch()}>Retry</Button></p> : !roster.data.members.length ? <p>No teammates invited yet.</p> :
      <ul className="divide-y divide-border">{roster.data.members.map(member => <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div><strong>{member.display_name}</strong><p className="text-sm text-muted-foreground">{member.status === 'invited' ? 'Awaiting confirmation' : member.can_update ? 'Confirmed · Can update' : 'Confirmed · View only'}</p></div>
        <div className="flex flex-wrap gap-2">
          {member.status === 'confirmed' && <Button variant="outline" size="sm" disabled={busy} onClick={() => submit('permission', { memberId: member.id, canUpdate: !member.can_update })}>{member.can_update ? 'Remove update permission' : 'Grant update permission'}</Button>}
          <Button variant="outline" size="sm" disabled={busy} onClick={() => submit('revoke', { memberId: member.id })}>{member.status === 'invited' ? 'Cancel invitation' : 'Revoke access'}</Button>
        </div>
      </li>)}</ul>}
    {error}
  </div>;
}