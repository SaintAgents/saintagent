import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BetaTestChecklist from '@/components/feedback/BetaTestChecklist';
import BetaTestReportView from '@/components/feedback/BetaTestReportView';

export default function BetaTestTools({ userId }) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const reportId = params.get('testReport');
  return <>
    {reportId && <BetaTestReportView key={reportId} reportId={reportId} onClose={() => { const next = new URLSearchParams(params); next.delete('testReport'); setParams(next, { replace: true }); }} />}
    <section data-dark-contrast className="mb-4 space-y-3 rounded-md border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold"><ClipboardCheck aria-hidden="true" className="size-5" />Beta Test Checklist</h2>
        <Button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide checklist' : 'Open checklist'}</Button>
      </div>
      {open && <BetaTestChecklist key={userId} userId={userId} />}
    </section>
  </>;
}