import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Checkbox } from '@/components/ui/checkbox';

const stages = [
  ['new', 'Not yet reviewed'],
  ['reviewed', 'Reviewed'],
  ['fixed', 'Fixed'],
  ['ready_for_retest', 'Ready for retest'],
];

export default function BetaTestReportReview({ report }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const current = Math.max(0, stages.findIndex(([value]) => value === report.review_status));
  const canReview = user?.role === 'admin' || user?.role === 'coordinator';
  const save = useMutation({
    mutationFn: async status => {
      const { data } = await base44.functions.invoke('updateBetaTestReportReview', { reportId: report.id, status });
      return data.status;
    },
    onSuccess: status => {
      client.setQueryData(['beta-test-report', report.id], previous => previous && { ...previous, review_status: status });
      window.base44NativeBridge?.haptics?.notification('success');
    },
  });
  return <fieldset className="space-y-2 border-t pt-3">
    <legend className="pr-2 text-sm font-semibold">Report review</legend>
    <p role="status" className="text-sm">Status: {stages[current][1]}{save.isPending && ' · Saving…'}</p>
    {canReview && stages.slice(1).map(([value, label], index) => {
      const step = index + 1;
      return <label key={value} className="flex items-center gap-2 text-sm">
        <Checkbox checked={current >= step} disabled={save.isPending || step > current + 1}
          onCheckedChange={checked => save.mutate(checked ? value : stages[step - 1][0])} />
        {label}
      </label>;
    })}
    {save.isError && <p role="alert" className="text-sm">Could not save the review status. Please try again.</p>}
  </fieldset>;
}