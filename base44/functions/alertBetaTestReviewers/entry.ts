import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';

export default async function(req) {
  try {
    const api = createClientFromRequest(req);
    const user = await api.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: 'Sign in to send a report.' }, { status: 401 });
    const payload = await req.json().catch(() => ({}));
    const { checkId, pageLabel, requestKey } = payload || {};
    if (typeof checkId !== 'string' || !/^[\w:-]{1,120}$/.test(checkId) || typeof pageLabel !== 'string' || !pageLabel.trim() || pageLabel.length > 160 || typeof requestKey !== 'string' || !/^[a-f0-9-]{36}$/i.test(requestKey)) {
      return Response.json({ error: 'Select a valid checklist item.' }, { status: 400 });
    }
    const svc = api.asServiceRole.entities;
    const [previous, checklists, staff] = await Promise.all([
      svc.BetaTestReport.filter({ reporter_id: user.id, request_key: requestKey }, '-created_date', 1),
      api.entities.BetaTestChecklist.filter({ created_by_id: user.id, check_id: checkId }, '-updated_date', 1),
      svc.User.filter({ role: { $in: ['admin', 'coordinator'] } }),
    ]);
    const recipients = [...new Set(staff.map(account => account.email).filter(Boolean))];
    if (!recipients.length) return Response.json({ error: 'No admin or coordinator is available to notify.' }, { status: 409 });
    let report = previous[0];
    if (!report) {
      const entry = checklists[0];
      const notes = typeof entry?.notes === 'string' ? entry.notes.trim() : '';
      if (!notes) return Response.json({ error: 'Add a note before alerting reviewers.' }, { status: 400 });
      const recent = await svc.BetaTestReport.count({ reporter_id: user.id, created_date: { $gte: new Date(Date.now() - 3600000).toISOString() } });
      if (recent >= 20) return Response.json({ error: 'Report limit reached. Try again in an hour.' }, { status: 429 });
      report = await svc.BetaTestReport.create({ reporter_id: user.id, reporter_name: user.full_name || 'Beta tester', request_key: requestKey, check_id: checkId,
        page_label: pageLabel.trim(), notes, ...(entry.screenshot_uri ? { screenshot_uri: entry.screenshot_uri } : {}) });
    }
    const action_url = `/BetaFeedback?testReport=${encodeURIComponent(report.id)}`;
    const sent = await svc.Notification.filter({ action_url, user_id: { $in: recipients } }, '-created_date', recipients.length);
    const alreadySent = new Set(sent.map(row => row.user_id));
    const pending = recipients.filter(email => !alreadySent.has(email));
    if (pending.length) await svc.Notification.bulkCreate(pending.map(email => ({ user_id: email, type: 'system', title: 'New beta test report', message: 'A tester sent a private report for review.', action_url, action_label: 'Open report', is_read: false })));
    return Response.json({ id: report.id, notified: recipients.length });
  } catch (error) {
    console.error('Beta test report failed', error?.status);
    return Response.json({ error: 'Could not finish sending the report. Please retry.' }, { status: 500 });
  }
}