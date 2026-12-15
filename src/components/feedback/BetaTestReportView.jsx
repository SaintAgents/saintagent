import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import BetaTestScreenshot from '@/components/feedback/BetaTestScreenshot';
import BetaTestReportReview from '@/components/feedback/BetaTestReportReview';
import { Button } from '@/components/ui/button';

export default function BetaTestReportView({ reportId, onClose }) {
  const report = useQuery({ queryKey: ['beta-test-report', reportId], queryFn: () => base44.entities.BetaTestReport.get(reportId), retry: false });
  return <section data-dark-contrast className="mb-4 space-y-3 rounded-md border bg-card p-4">
    <div className="flex items-center justify-between gap-3"><h2 className="font-heading text-lg font-semibold">Beta Test Report</h2><Button variant="outline" onClick={onClose}>Close report</Button></div>
    {report.isPending ? <p role="status">Loading report…</p> : report.isError || !report.data ? <p role="alert">This report is unavailable or you don’t have permission to view it.</p> : <>
      <h3 className="font-semibold">{report.data.page_label}</h3>
      <p className="text-sm text-muted-foreground">Reported by {report.data.reporter_name} · {new Date(report.data.created_date).toLocaleString()}</p>
      <p className="whitespace-pre-wrap break-words">{report.data.notes}</p>
      <BetaTestScreenshot uri={report.data.screenshot_uri} />
      <BetaTestReportReview report={report.data} />
    </>}
  </section>;
}