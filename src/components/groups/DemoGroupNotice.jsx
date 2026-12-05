import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

export default function DemoGroupNotice({ circle, user }) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const claim = useMutation({
    mutationFn: async () => {
      const { data } = await base44.functions.invoke('circleMembership', { id: circle.id, action: 'claim', confirmed: true });
      if (!data?.success) throw new Error('Claim was not confirmed.');
    },
    onSuccess: () => {
      setOpen(false);
      toast.success('Group claimed. You can now manage it.');
      client.invalidateQueries({ queryKey: ['circles'] });
    },
  });
  if (circle.is_demo !== true) return null;
  const available = circle.visibility === 'public';
  return <div className="my-3 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
    <p>{available ? 'Demo group. Like it? Claim it to make it your own and turn it into a real community.' : 'Demo group. This group isn’t available to claim.'}</p>
    {available && user?.email && <button type="button" className="font-semibold text-foreground underline underline-offset-2" onClick={() => { claim.reset(); setOpen(true); }}>Claim this group</button>}
    <Dialog open={open} onOpenChange={value => { if (!claim.isPending) setOpen(value); }}>
      <DialogContent data-group-contrast className="max-w-md">
        <DialogHeader><DialogTitle>Claim {circle.name}?</DialogTitle><DialogDescription>You’ll become the group owner and can manage its settings. The demo label will be removed. Existing members and content will stay.</DialogDescription></DialogHeader>
        {claim.isError && <p role="alert" className="text-sm text-destructive">{claim.error.response?.data?.error || 'Could not confirm the claim. Refresh the group before retrying.'}</p>}
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={claim.isPending} onClick={() => setOpen(false)}>Cancel</Button><Button disabled={claim.isPending} onClick={() => claim.mutate()}>{claim.isPending ? 'Claiming…' : 'Confirm claim'}</Button></div>
      </DialogContent>
    </Dialog>
  </div>;
}