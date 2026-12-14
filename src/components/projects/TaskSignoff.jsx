import { useState } from 'react';
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import TaskSignoffHistory from '@/components/projects/TaskSignoffHistory';

const api = async (taskId, action, fields = {}) => (await base44.functions.invoke('projectTaskSignoff', { taskId, action, ...fields })).data;
export default function TaskSignoff({ task, user }) {
  const [signature, setSignature] = useState('');
  const query = useInfiniteQuery({ queryKey: ['task-signoff', task.id, task.updated_date, user?.id], initialPageParam: null,
    queryFn: ({ pageParam }) => api(task.id, 'read', { cursor: pageParam }), getNextPageParam: page => page.history.next || undefined, retry: false });
  const data = query.data?.pages[0];
  const current = data?.current;
  const mutation = useMutation({ mutationFn: action => api(task.id, action, { reviewId: current?.id, ...(action === 'approve' ? { signature } : {}) }),
    onSuccess: async () => { setSignature(''); await query.refetch(); window.base44NativeBridge?.haptics?.notification?.('success'); },
    onError: () => window.base44NativeBridge?.haptics?.notification?.('error') });
  if (query.isPending) return <p className="text-sm" role="status">Loading task sign-off…</p>;
  if (query.isError && !data) return <p className="text-sm text-muted-foreground" role="status">{query.error?.response?.data?.error || 'Could not load task sign-off.'}</p>;
  const state = current?.decision;
  const text = state === 'approved' ? (data.blocked ? 'Signed, but blocked by a dependency' : 'Signed and approved') : state === 'pending' ? 'Awaiting signed approval' : state === 'changes_requested' ? 'Changes requested' : 'Not submitted for approval';
  return <section aria-label="Task sign-off" className="space-y-3 border-t pt-3">
    <div><h3 className="font-semibold">Task sign-off</h3><p className="text-sm" role="status">{text}</p></div>
    <p className="text-xs text-muted-foreground">Progress status isn’t approval. Linked tasks must have signed approval first. A project creator or admin who didn’t submit the task and isn’t assigned to it must sign.</p>
    {data.blocked && <p className="text-sm text-muted-foreground">{data.blocked}</p>}
    {data.canSubmit && (!state || state === 'changes_requested') && <Button size="sm" disabled={!!data.blocked || mutation.isPending} onClick={() => mutation.mutate('submit')}>Submit for approval</Button>}
    {state === 'pending' && data.canReview && <form className="space-y-2" onSubmit={event => { event.preventDefault(); mutation.mutate('approve'); }}>
      <label className="block text-sm font-medium">Typed-name signature<Input autoComplete="name" value={signature} maxLength={160} onChange={event => setSignature(event.target.value)} placeholder="Full name on your account" required /></label>
      <div className="flex flex-wrap gap-2"><Button size="sm" type="submit" disabled={!!data.blocked || !signature.trim() || mutation.isPending}>Sign and approve</Button><Button size="sm" type="button" variant="outline" disabled={mutation.isPending} onClick={() => mutation.mutate('return')}>Request changes</Button></div>
    </form>}
    {mutation.isPending && <p className="text-sm" role="status">Saving review…</p>}
    {mutation.isError && <p className="text-sm text-destructive" role="alert">{mutation.error?.response?.data?.error || 'Could not save the review.'}</p>}
    <TaskSignoffHistory query={query} />
  </section>;
}