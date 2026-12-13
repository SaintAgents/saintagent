import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import BusinessCardDialog from '@/components/profile/BusinessCardDialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

export default function DockBusinessCardButton({ user }) {
  const [open, setOpen] = useState(false);
  const profile = useQuery({
    queryKey: ['myProfile', user.email],
    queryFn: () => base44.entities.UserProfile.filter({ user_id: user.email }, '-updated_date', 1),
    enabled: open && !!user.email,
    staleTime: 300000,
    retry: false,
  });
  const card = profile.data?.[0];
  return <>
    <button type="button" className="dock-icon-button dock-business-card" aria-haspopup="dialog" onClick={() => setOpen(true)}>D-Biz Card</button>
    {open && (card ? <BusinessCardDialog open onOpenChange={setOpen} profile={card} aboveCanopy /> : (
      <Dialog open onOpenChange={setOpen}>
        <DialogContent className="z-[11000] w-[calc(100%_-_2rem)] max-w-sm" overlayClassName="z-[10999]">
          <DialogTitle>Digital Business Card</DialogTitle>
          {profile.isPending ? <p role="status">Loading your card…</p> : profile.isError ? <div className="space-y-2"><p role="alert">Couldn’t load your card.</p><Button size="sm" onClick={() => profile.refetch()}>Retry</Button></div> : <Link to="/Profile" className="underline" onClick={() => setOpen(false)}>Set up your profile first</Link>}
        </DialogContent>
      </Dialog>
    ))}
  </>;
}