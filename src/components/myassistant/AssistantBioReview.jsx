import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function AssistantBioReview({ draft, onClose }) {
  const [bio, setBio] = useState(draft);
  const [proposal, setProposal] = useState(null);
  const [saved, setSaved] = useState(false);
  const client = useQueryClient();
  const change = useMutation({ mutationFn: async action => {
    const { data } = await base44.functions.invoke('approveAssistantProfileEdit', { action, bio, approvalId: proposal?.approvalId });
    if (!data?.success || (action === 'approve' && data.changed !== 'bio')) throw new Error('The action was not confirmed.');
    return data;
  }, onSuccess: (data, action) => {
    if (action === 'prepare') setProposal(data);
    if (action === 'cancel') setProposal(null);
    if (action === 'approve' && data.changed === 'bio') {
      setSaved(true);
      client.invalidateQueries({ queryKey: ['myProfile'] });
      client.invalidateQueries({ queryKey: ['userProfile'] });
    }
    client.invalidateQueries({ queryKey: ['assistant-actions'] });
  } });
  return <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4 text-sm">
    <h3 className="font-semibold">Review a profile bio edit</h3>
    {saved ? <p role="status">Your profile bio was saved. No other fields were changed.</p> : <>
      <p>Target: your SaintAgent profile → Bio. This text may be visible to other members, depending on your profile settings.</p>
      {proposal ? <>
        <p><strong>{proposal.target} · Bio</strong></p>
        <div><strong>Current bio</strong><p className="whitespace-pre-wrap break-words">{proposal.previous || 'No bio yet.'}</p></div>
        <div><strong>Proposed bio</strong><p className="whitespace-pre-wrap break-words">{proposal.bio}</p></div>
        <div className="flex flex-wrap gap-2"><Button disabled={change.isPending} onClick={() => change.mutate('approve')}>Approve and save bio</Button><Button variant="outline" disabled={change.isPending} onClick={() => change.mutate('cancel')}>Edit proposal</Button></div>
      </> : <>
        <Textarea aria-label="Proposed bio" value={bio} rows={5} onChange={e => setBio(e.target.value)} />
        <p>{bio.length}/500 characters</p>
        <Button disabled={change.isPending || !bio.trim() || bio.length > 500} onClick={() => change.mutate('prepare')}>Review exact change</Button>
      </>}
    </>}
    {change.isPending && <p role="status">{change.variables === 'approve' ? 'Saving…' : 'Working…'}</p>}
    {change.isError && <p role="alert">{change.error.response?.data?.error || 'Could not confirm this action. Check your profile before retrying a save.'}</p>}
    {change.isError && proposal && <Button variant="outline" disabled={change.isPending} onClick={() => { setProposal(null); change.reset(); }}>Start a fresh review</Button>}
    <Button variant="ghost" disabled={change.isPending} onClick={() => { if (proposal && !saved && !change.isError) change.mutate('cancel', { onSuccess: onClose }); else onClose(); }}>Back to chat</Button>
  </div>;
}