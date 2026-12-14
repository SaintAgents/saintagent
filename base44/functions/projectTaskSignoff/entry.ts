import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse, findRecord, isIdentity, validId } from '../../shared/ledgerTeamAccess.ts';
import { taskGate, taskRevision } from '../../shared/projectTaskReview.ts';

const nameKey = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!user) return errorResponse('Sign in to continue.', 401);
    const { taskId, action, signature, reviewId, cursor } = await req.json().catch(() => ({})) ?? {};
    if (!validId(taskId) || !['read', 'submit', 'approve', 'return'].includes(action) || (cursor != null && (typeof cursor !== 'string' || cursor.length > 1500))) return errorResponse('Invalid task review request.', 400);
    const task = await findRecord(client.entities.ProjectTask, taskId);
    const project = task && validId(task.project_id) && await findRecord(client.entities.Project, task.project_id);
    if (!project) return errorResponse('Task not found.', 404);
    const entities = client.asServiceRole.entities;
    const manager = user.role === 'admin' || project.created_by_id === user.id || (!project.created_by_id && isIdentity(project.created_by, user));
    const assignee = isIdentity(task.assignee_id, user);
    const belongs = manager || (await entities.ProjectTeamMember.filter({ project_id: project.id, user_id: { $in: [user.id, user.email].filter(Boolean) }, status: 'active' }, { limit: 1 })).items.length > 0;
    if (!belongs) return errorResponse('Task sign-off is only available to the project team.', 403);
    const store = entities.ProjectTaskHistory;
    const scope = { project_id: project.id, task_id: task.id };
    const revision = await taskRevision(task);
    const canSubmit = manager || assignee;
    const canReview = manager && !assignee;
    if (action === 'read' && cursor) {
      const history = await store.filter(scope, { cursor, sort: '-created_date', limit: 20 });
      return Response.json({ history: publicHistory(history, user, manager) });
    }
    const lookup = { ...scope, kind: 'review', revision };
    const [[approval], [latestReview]] = await Promise.all([
      store.filter({ ...lookup, decision: 'approved' }, '-created_date', 1),
      store.filter(lookup, '-created_date', 1),
    ]);
    const current = approval || latestReview;
    if (action === 'read') {
      const [history, blocked] = await Promise.all([store.filter(scope, { sort: '-created_date', limit: 20 }), taskGate(entities, task)]);
      return Response.json({ history: publicHistory(history, user, manager), current: current ? { id: current.id, decision: current.decision } : null, canSubmit, canReview: canReview && current?.submitter_id !== user.id, blocked });
    }
    if (action === 'submit' ? !canSubmit : !canReview || current?.submitter_id === user.id) return errorResponse('Sign-off requires a different reviewer who is a project creator or admin.', 403);
    if (action === 'submit' && ['pending', 'approved'].includes(current?.decision)) return Response.json({ ok: true });
    if (action !== 'submit' && (!validId(reviewId) || current?.id !== reviewId || current.decision !== 'pending')) return errorResponse('This review is no longer pending. Refresh the task.', 409);
    if (action === 'approve' && (typeof signature !== 'string' || signature.trim().length > 160 || !user.full_name?.trim() || nameKey(signature) !== nameKey(user.full_name))) return errorResponse('Type your full name as it appears on your account.', 400);
    if (action !== 'return') {
      const blocked = await taskGate(entities, task);
      if (blocked) return errorResponse(blocked, 409);
    }
    const latest = await findRecord(client.entities.ProjectTask, task.id);
    if (!latest || await taskRevision(latest) !== revision) return errorResponse('Task details changed. Refresh the task and try again.', 409);
    if (action === 'submit') {
      await store.create({ ...scope, kind: 'review', revision, submitter_id: user.id, decision: 'pending' });
    } else {
      const decision = action === 'approve' ? 'approved' : 'changes_requested';
      const change = await store.updateMany({ ...scope, id: current.id, revision, decision: 'pending' }, { $set: { decision, reviewer_id: user.id, ...(action === 'approve' ? { signature: signature.trim() } : {}), reviewed_at: new Date().toISOString() } });
      if (change.updated !== 1) return errorResponse('This review was already decided. Refresh the task.', 409);
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Task sign-off failed', error.status);
    return errorResponse('Could not complete the task review action.', 500);
  }
}

function publicHistory(page, user, manager) {
  return { next: page.has_more ? page.next_cursor : null, items: page.items.map(row => ({ id: row.id, kind: row.kind, date: row.created_date, changes: row.changes, decision: row.decision, reviewedAt: row.reviewed_at, signature: (manager || [row.submitter_id, row.reviewer_id].includes(user.id)) ? row.signature : undefined })) };
}