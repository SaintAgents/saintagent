import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!caller) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const { kind, id, source_key: lookupKey } = await req.json().catch(() => ({}));
    if (kind === 'resolve') {
      if (typeof lookupKey !== 'string' || !/^[a-f0-9]{64}$/.test(lookupKey)) return Response.json({ error: 'Invalid announcement' }, { status: 400 });
      const entities = base44.asServiceRole.entities;
      const [destination] = await entities.LiveProjectDestination.filter({ source_key: lookupKey }, '-created_date', 1);
      if (!destination) return Response.json({ destination: null });
      const [project] = await entities.Project.filter({ id: destination.project_id }, '-created_date', 1);
      if (!project || project.is_demo || (caller.role !== 'admin' && project.owner_id !== caller.email && project.owner_id !== caller.id)) {
        return Response.json({ destination: null });
      }
      if (!destination.milestone_id) return Response.json({ destination: { project_id: project.id } });
      const [milestone] = await entities.ProjectMilestone.filter({ id: destination.milestone_id, project_id: project.id }, '-created_date', 1);
      return Response.json({ destination: milestone ? { project_id: project.id, milestone: milestone.name, project: project.title } : null });
    }
    if (caller.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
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
    const [[prior], [destination]] = await Promise.all([
      entities.LiveEvent.filter({ source_key }, '-created_date', 1),
      entities.LiveProjectDestination.filter({ source_key }, '-created_date', 1),
    ]);
    if (!destination) await entities.LiveProjectDestination.create({ source_key, project_id: project.id, ...(isFunding ? {} : { milestone_id: record.id }) });
    if (prior) return Response.json({ skipped: 'already announced' });
    // Community announcements intentionally omit project names, links, and financial details.
    await entities.LiveEvent.create({ source_key, audience: 'members', category: isFunding ? 'funding' : 'projects', priority: isFunding ? 'priority' : 'milestone', headline: isFunding ? 'A project was approved for funding' : 'A project reached a milestone' });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Project activity announcement failed', error.status || 'unknown status');
    return Response.json({ error: 'Unable to announce project activity' }, { status: 500 });
  }
}