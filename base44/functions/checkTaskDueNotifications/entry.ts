import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { shiftTaskDay, taskDayDifference, taskToday } from '../../shared/projectTaskCalendar.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (user?.role !== 'admin') return Response.json({ error: 'Admin access required.' }, { status: user ? 403 : 401 });
    const { dryRun } = await req.json().catch(() => ({})) ?? {};
    const entities = client.asServiceRole.entities;
    const today = taskToday();
    const query = { due_date: { $gte: today, $lte: shiftTaskDay(today, 7) }, status: { $ne: 'completed' }, assignee_id: { $exists: true, $ne: '' } };
    let cursor, checked = 0, notificationsCreated = 0;
    do {
      const page = await entities.ProjectTask.filter(query, { sort: 'id', limit: 50, cursor });
      cursor = page.has_more ? page.next_cursor : undefined;
      checked += page.items.length;
      if (dryRun === true || !page.items.length) continue;
      const keys = [...new Set(page.items.map(task => task.assignee_id).filter(Boolean))];
      if (!keys.length) continue;
      const ids = keys.filter(key => /^[a-f\d]{24}$/i.test(key));
      const users = ids.length ? await entities.User.filter({ id: { $in: ids } }, '-created_date', ids.length) : [];
      const emailById = new Map(users.map(user => [user.id, user.email]));
      const recipient = task => task.assignee_id?.includes('@') ? task.assignee_id : emailById.get(task.assignee_id);
      const emails = [...new Set(page.items.map(recipient).filter(Boolean))];
      if (!emails.length) continue;
      const [profiles, existing] = await Promise.all([
        entities.UserProfile.filter({ user_id: { $in: emails } }, '-created_date', 100),
        entities.Notification.filter({ type: 'task_due', user_id: { $in: emails }, 'metadata.task_id': { $in: page.items.map(task => task.id) }, created_date: { $gte: `${shiftTaskDay(today, -1)}T00:00:00.000Z` } }, '-created_date', 500),
      ]);
      const preferences = new Map(profiles.reverse().map(profile => [profile.user_id, profile.task_notification_prefs]));
      const sent = new Set(existing.filter(item => taskToday(new Date(item.created_date)) === today).map(item => `${item.user_id}:${item.metadata?.task_id}:${item.metadata?.due_date}`));
      const jobs = page.items.flatMap(task => {
        const email = recipient(task);
        if (!email || sent.has(`${email}:${task.id}:${task.due_date}`)) return [];
        const prefs = preferences.get(email);
        const days = taskDayDifference(today, task.due_date);
        if (prefs?.task_due_reminder === false || !Number.isFinite(days) || days < 0 || days > (prefs?.task_due_days_before ?? 1)) return [];
        const date = new Date(`${task.due_date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
        return [{ user_id: email, type: 'task_due', title: days ? 'Task Due Soon' : 'Task Due Today', message: `“${task.title}” is due ${date}.`, priority: days ? 'high' : 'urgent', action_url: `/Projects?id=${encodeURIComponent(task.project_id)}`, action_label: 'View Project', metadata: { project_id: task.project_id, task_id: task.id, due_date: task.due_date, days_until_due: days } }];
      });
      for (let i = 0; i < jobs.length; i += 5) {
        const batch = jobs.slice(i, i + 5);
        await Promise.all(batch.map(job => entities.Notification.create(job)));
        notificationsCreated += batch.length;
      }
    } while (cursor);
    return Response.json({ success: true, checked, notificationsCreated, dryRun: dryRun === true });
  } catch (error) {
    console.error('Task reminder job failed', error.status);
    return Response.json({ error: 'Could not process task reminders.' }, { status: 500 });
  }
}