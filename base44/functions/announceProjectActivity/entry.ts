import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const { kind, id } = await req.json().catch(() => ({}));
    if (!['funding', 'milestone'].includes(kind) || typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return Response.json({ error: 'A valid project activity is required' }, { status: 400 });
    }
    const entities = base44.asServiceRole.entities;
    const isFunding = kind === 'funding';
    const getOrNull = error => error.status === 404 ? null : Promise.reject(error);
    const record = await (isFunding ? entities.Project.get(id) : entities.ProjectMilestone.get(id)).catch(getOrNull);
    if (!record || record.status !== (isFunding ? 'funded' : 'completed')) return Response.json({ skipped: 'not confirmed' });
    const project = isFunding ? record : record.project_id ? await entities.Project.get(record.project_id).catch(getOrNull) : null;
    if (!project || project.is_demo || /\(demo\)\s*$/i.test(project.title || '')) return Response.json({ skipped: 'not a live project' });

    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${kind}:${id}`));
    const source_key = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    const [prior] = await entities.LiveEvent.filter({ source_key }, '-created_date', 1);
    if (prior) return Response.json({ skipped: 'already announced' });
    // Community announcements intentionally omit project names, links, and financial details.
    await entities.LiveEvent.create({ source_key, audience: 'members', category: isFunding ? 'funding' : 'projects', priority: isFunding ? 'priority' : 'milestone', headline: isFunding ? 'A project was approved for funding' : 'A project reached a milestone' });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Project activity announcement failed', error.status || 'unknown status');
    return Response.json({ error: 'Unable to announce project activity' }, { status: 500 });
  }
}