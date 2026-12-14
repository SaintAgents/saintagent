import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse, findRecord, isIdentity, validId } from '../../shared/ledgerTeamAccess.ts';
import { nextTaskDay, taskToday, validTaskDay } from '../../shared/projectTaskCalendar.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return errorResponse('Sign in to manage recurring tasks.', 401);
    const { taskId, cadence } = await req.json().catch(() => ({})) ?? {};
    if (!validId(taskId) || !['off', 'daily', 'weekly', 'monthly'].includes(cadence)) return errorResponse('Choose a valid task and repeat schedule.', 400);
    const [task] = await client.entities.ProjectTask.filter({ id: taskId }, '-created_date', 1);
    if (!task || !validId(task.project_id)) return errorResponse('Task not found.', 404);
    const project = await findRecord(client.entities.Project, task.project_id);
    if (!project || (user.role !== 'admin' && project.created_by_id !== user.id && (project.created_by_id || !isIdentity(project.created_by, user)))) return errorResponse('Only the project creator or an admin can change the repeat schedule.', 403);
    if (task.recurrence?.lease > Date.now()) return errorResponse('This task is generating a repeat. Try again shortly.', 409);
    if (cadence !== 'off' && !validTaskDay(task.due_date)) return errorResponse('Save a due date before setting a repeat schedule.', 400);
    if (task.recurrence?.cadence === cadence && task.recurrence?.anchor === task.due_date) return Response.json({ recurrence: task.recurrence });
    const recurrence = cadence === 'off' ? { cadence, next: '', lease: 0 } : { cadence, anchor: task.due_date, next: nextTaskDay(task.due_date, cadence, taskToday()), project: project.id, lease: 0 };
    const changed = await client.asServiceRole.entities.ProjectTask.updateMany({ id: task.id, project_id: project.id, updated_date: task.updated_date, 'recurrence.lease': task.recurrence?.lease ?? null }, { $set: { recurrence } });
    if (changed.updated !== 1) return errorResponse('This task changed. Reopen it and try again.', 409);
    await client.asServiceRole.entities.ProjectTaskHistory.create({ project_id: project.id, task_id: task.id, kind: 'update', changes: ['recurrence'] }).catch(error => console.error('Repeat schedule history failed', error.status));
    return Response.json({ recurrence });
  } catch (error) {
    console.error('Could not save recurrence', error.status);
    return errorResponse('Could not save the repeat schedule.', 500);
  }
}