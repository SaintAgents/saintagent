import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse, validId } from '../../shared/ledgerTeamAccess.ts';
import { taskReviewFields } from '../../shared/projectTaskReview.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (user?.role !== 'admin') return errorResponse('Admin access required.', user ? 403 : 401);
    const { kind, taskId, projectId, fields } = await req.json().catch(() => ({})) ?? {};
    if (!validId(taskId) || !validId(projectId) || !['create', 'update', 'delete'].includes(kind)) return errorResponse('Invalid task history event.', 400);
    const tracked = new Set([...taskReviewFields, 'status', 'priority', 'skill_tags', 'recurrence', 'project_id']);
    const changes = Array.isArray(fields) ? [...new Set(fields.filter(field => tracked.has(field)))] : [];
    if (kind === 'update' && !changes.length) return Response.json({ skipped: true });
    await client.asServiceRole.entities.ProjectTaskHistory.create({ project_id: projectId, task_id: taskId, kind, changes });
    return Response.json({ recorded: true });
  } catch (error) {
    console.error('Task history event failed', error.status);
    return errorResponse('Could not record task history.', 500);
  }
}