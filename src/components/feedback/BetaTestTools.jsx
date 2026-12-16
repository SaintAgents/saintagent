import { useSearchParams } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import BetaTestChecklist from '@/components/feedback/BetaTestChecklist';
import BetaTestReportView from '@/components/feedback/BetaTestReportView';

export default function BetaTestTools({ userId, loadingUser, canOpenAdmin }) {
  const [params, setParams] = useSearchParams();
  const reportId = params.get('testReport');
  return <>
    {userId && reportId && <BetaTestReportView key={reportId} reportId={reportId} onClose={() => { const next = new URLSearchParams(params); next.delete('testReport'); setParams(next, { replace: true }); }} />}
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" data-beta-checklist-trigger className="mt-3 min-h-11 px-4" variant="secondary">
          <HelpCircle aria-hidden="true" /> Beta Test Checklist
        </Button>
      </DialogTrigger>
      <DialogContent data-dark-contrast className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto p-5">
        <div className="space-y-1 pr-8">
          <DialogTitle>Beta Test Checklist</DialogTitle>
          <DialogDescription>Track which pages you’ve checked and report anything that isn’t working.</DialogDescription>
        </div>
        {userId ? <BetaTestChecklist key={userId} userId={userId} canOpenAdmin={canOpenAdmin} /> : loadingUser ? <p role="status">Loading your account…</p> : <p role="alert">Could not load your account. Refresh the page to try again.</p>}
      </DialogContent>
    </Dialog>
  </>;
}