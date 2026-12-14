import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { setWatching, watchKey } from '@/components/watch/watchItems';
import { systemConfirm } from '@/components/system/systemDialogs';

const actions = {
  read: { label:'Mark as read', sources:['activity','opportunities'], write:row => base44.entities.Notification.update(row.id, { is_read:true }), keys:user => [['notifications'], ['command-unread-notifications', user.id]] },
  followup: { label:'Complete follow-up', sources:['followups','contacts'], write:row => base44.entities.Contact.update(row.id, { next_followup_date:null, followup_note:null }), keys:user => [['myContacts',user.email]] },
  unwatch: { label:'Stop watching', sources:['watch'], write:(row,user) => setWatching(user.id, row.watchItem, false), keys:user => [watchKey(user.id)] },
};

export default function CommandRecordAction({ row }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const action = actions[row.action];
  const key = ['command-record-action', user?.id, row.action, row.id];
  const mutation = useMutation({
    mutationKey:key,
    scope:{ id:JSON.stringify(key) },
    mutationFn:() => action.write(row,user),
    onSuccess:async () => {
      window.base44NativeBridge?.haptics?.notification?.('success');
      const keys = [...action.keys(user), ...action.sources.map(id => ['command-overview',user.id,id])];
      await Promise.all(keys.map(queryKey => client.invalidateQueries({ queryKey })));
    },
  });
  if (!action || !user?.id || !row.id) return null;
  async function run() {
    if (row.action !== 'read' && !await systemConfirm(row.action === 'followup' ? `Complete the follow-up for ${row.label} and clear its reminder?` : `Stop watching ${row.label}?`)) return;
    if (!client.isMutating({ mutationKey:key, exact:true })) mutation.mutate();
  }
  return <div>
    <button type="button" className="cc-control" disabled={mutation.isPending || mutation.isSuccess} onClick={run} aria-label={`${action.label}: ${row.label}`}>{mutation.isPending ? 'Saving…' : mutation.isSuccess ? 'Saved' : action.label}</button>
    {mutation.isError && <small role="alert">{(mutation.error?.status ?? mutation.error?.response?.status) === 403 ? 'You don’t have permission to make this change.' : 'Couldn’t save. Try again.'}</small>}
  </div>;
}