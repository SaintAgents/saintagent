import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';

export default async function(req) {
  try {
    const api = createClientFromRequest(req);
    const user = await api.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Sign in to review a report.' }, { status: 401 });
    if (!['admin', 'coordinator'].includes(user.role)) return Response.json({ error: 'Only reviewers can change report status.' }, { status: 403 });

    const { reportId, status } = (await req.json().catch(() => null)) || {};
    if (typeof reportId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(reportId) || !['new', 'reviewed', 'fixed', 'ready_for_retest'].includes(status)) {
      return Response.json({ error: 'A valid report and review status are required.' }, { status: 400 });
    }
    const report = await api.asServiceRole.entities.BetaTestReport.update(reportId, { review_status: status }).catch(error => error.status === 404 ? null : Promise.reject(error));
    if (!report) return Response.json({ error: 'Report not found.' }, { status: 404 });
    return Response.json({ status: report.review_status });
  } catch (error) {
    console.error('Beta test report review failed', error?.status);
    return Response.json({ error: 'Could not save the review status.' }, { status: 500 });
  }
}