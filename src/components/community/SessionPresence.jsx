import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { presenceAvatar } from '@/components/community/presenceAvatar';

export default function SessionPresence({ userId }) {
  const queryClient = useQueryClient();
  useEffect(() => {
    let stopped = false;
    let inFlight = false;
    let lastWrite = 0;
    async function sync() {
      if (stopped || inFlight || document.visibilityState === 'hidden' || Date.now() - lastWrite < 30_000) return;
      inFlight = true;
      try {
        const [record] = await base44.entities.LiveStatus.filter({ user_id: userId }, '-updated_date', 1);
        if (stopped) return;
        const profile = queryClient.getQueryData(['myProfile', userId])?.[0];
        const patch = { last_heartbeat: new Date().toISOString() };
        if (profile?.user_id === userId) patch.avatar_url = presenceAvatar(profile, record?.visible_to);
        const wasInactive = !record || record.status === 'offline' || !(Date.parse(record.last_heartbeat) > Date.now() - 600_000);
        if (record) await base44.entities.LiveStatus.update(record.id, { ...patch, ...(record.status === 'offline' && { status: 'online' }) });
        else await base44.entities.LiveStatus.create({ user_id: userId, status: 'online', ...patch });
        lastWrite = Date.now();
        if (!stopped && wasInactive) {
          queryClient.invalidateQueries({ queryKey: ['liveStatus', userId] });
          queryClient.invalidateQueries({ queryKey: ['member-directory-presence'] });
        }
      } catch (error) {
        console.warn('Presence heartbeat could not be saved', error?.status ?? error?.name);
      } finally {
        inFlight = false;
      }
    }
    const start = setTimeout(sync, 1000);
    const interval = setInterval(sync, 120_000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stopped = true;
      clearTimeout(start);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [queryClient, userId]);
  return null;
}