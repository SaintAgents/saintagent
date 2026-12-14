import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

export default function TaskRecurrence({ task, canManage }) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(task.recurrence);
  const [choice, setChoice] = useState(saved?.cadence || 'off');
  const mutation = useMutation({
    mutationFn: async () => (await base44.functions.invoke('projectTaskRecurrence', { taskId: task.id, cadence: choice })).data.recurrence,
    onSuccess: next => {
      setSaved(next);
      queryClient.invalidateQueries({ queryKey: ['projectTasks', task.project_id] });
      window.base44NativeBridge?.haptics?.notification?.('success');
    },
    onError: () => window.base44NativeBridge?.haptics?.notification?.('error'),
  });
  if (!canManage && !saved?.next) return null;
  return <section className="space-y-2 border-t pt-3">
    {canManage ? <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm font-medium">Repeat task
        <select className="h-9 rounded-md border border-input bg-background px-2 text-foreground" value={choice} disabled={mutation.isPending} onChange={event => setChoice(event.target.value)}>
          <option value="off">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
        </select>
      </label>
      <Button type="button" size="sm" variant="outline" disabled={mutation.isPending || (!task.due_date && choice !== 'off') || (choice === (saved?.cadence || 'off') && (choice === 'off' || task.due_date === saved?.anchor))} onClick={() => mutation.mutate()}>{mutation.isPending ? 'Saving…' : 'Save repeat schedule'}</Button>
    </div> : <p className="text-sm font-medium">Repeats {saved.cadence}</p>}
    {canManage && <p className="text-xs text-muted-foreground">Repeats create a new to-do from this task’s saved details. Turning repeats off leaves existing copies in place.</p>}
    {!task.due_date && canManage && <p className="text-xs text-muted-foreground">Save a due date to start repeating this task.</p>}
    {saved?.next && <p className="text-xs text-muted-foreground" role="status">Next scheduled due date: <time dateTime={saved.next}>{new Date(`${saved.next}T12:00:00Z`).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })}</time></p>}
    {mutation.isError && <p className="text-sm text-destructive" role="alert">{mutation.error?.response?.data?.error || 'Could not save the repeat schedule.'}</p>}
  </section>;
}