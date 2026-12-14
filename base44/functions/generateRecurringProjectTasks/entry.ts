import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse } from '../../shared/ledgerTeamAccess.ts';
import { nextTaskDay, shiftTaskDay, taskToday, validTaskDay } from '../../shared/projectTaskCalendar.ts';

async function generate(tasks, task, today) {
  const rule = task.recurrence;
  if (rule.project !== task.project_id || !validTaskDay(rule.anchor) || !validTaskDay(rule.next) || rule.lease > Date.now()) return false;
  const lease = Date.now() + 420000;
  const guard = { id: task.id, project_id: task.project_id, 'recurrence.next': rule.next, 'recurrence.lease': rule.lease };
  const locked = await tasks.updateMany(guard, { $set: { recurrence: { ...rule, lease } } });
  if (locked.updated !== 1) return false;
  const owned = { ...guard, 'recurrence.lease': lease };
  try {
    const key = `${task.id}:${rule.next}`;
    const { items } = await tasks.filter({ project_id: task.project_id, recurrence_key: key }, { limit: 1 });
    if (!items.length) {
      const fields = ['project_id', 'milestone_id', 'title', 'description', 'assignee_id', 'assignee_name', 'assignee_avatar', 'priority', 'order', 'estimated_hours', 'skill_tags'];
      const copy = Object.fromEntries(fields.filter(field => task[field] != null).map(field => [field, task[field]]));
      await tasks.create({ ...copy, status: 'todo', due_date: rule.next, recurrence_key: key });
    }
    await tasks.updateMany(owned, { $set: { recurrence: { ...rule, lease: 0, next: nextTaskDay(rule.anchor, rule.cadence, rule.next < today ? today : rule.next) } } });
    return !items.length;
  } catch (error) {
    await tasks.updateMany(owned, { $set: { recurrence: { ...rule, lease: 0 } } });
    throw error;
  }
}

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (user?.role !== 'admin') return errorResponse('Admin access required.', user ? 403 : 401);
    const { dryRun } = await req.json().catch(() => ({}));
    const entities = client.asServiceRole.entities;
    const tasks = entities.ProjectTask;
    const today = taskToday();
    const query = { 'recurrence.cadence': { $in: ['daily', 'weekly', 'monthly'] }, 'recurrence.next': { $gte: '0001-01-01', $lte: shiftTaskDay(today, 7) } };
    let cursor, created = 0, checked = 0, failed = 0;
    do {
      const page = await tasks.filter(query, { sort: 'id', limit: 50, cursor });
      cursor = page.has_more ? page.next_cursor : undefined;
      checked += page.items.length;
      if (dryRun === true || !page.items.length) continue;
      const ids = [...new Set(page.items.map(task => task.project_id))];
      const { items: projects } = await entities.Project.filter({ id: { $in: ids } }, { limit: ids.length });
      const existing = new Set(projects.map(project => project.id));
      const eligible = page.items.filter(task => existing.has(task.project_id));
      for (let i = 0; i < eligible.length; i += 5) {
        const results = await Promise.allSettled(eligible.slice(i, i + 5).map(task => generate(tasks, task, today)));
        for (const result of results) {
          if (result.status === 'rejected') { failed++; console.error('Recurring task generation failed', result.reason?.status); }
          else if (result.value) created++;
        }
      }
    } while (cursor);
    return Response.json({ checked, created, failed, dryRun: dryRun === true }, { status: failed ? 500 : 200 });
  } catch (error) {
    console.error('Recurring task job failed', error.status);
    return errorResponse('Could not generate recurring tasks.', 500);
  }
}