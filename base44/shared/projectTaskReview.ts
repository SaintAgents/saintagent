export const taskReviewFields = ['title', 'description', 'milestone_id', 'assignee_id', 'due_date', 'start_date', 'depends_on', 'dependencies', 'estimated_hours'];
const encoder = new TextEncoder();
export const predecessorIds = task => [...new Set([...(task.depends_on || []), ...(task.dependencies || []).map(edge => edge.task_id)])].sort();
export async function taskRevision(task) {
  const work = taskReviewFields.slice(0, 7).map(field => task[field] ?? null);
  const edges = (task.dependencies || []).map(edge => JSON.stringify([edge.task_id ?? null, edge.type ?? 'FS', edge.lag_days ?? 0])).sort();
  const data = JSON.stringify([task.id, task.project_id, ...work, predecessorIds(task), edges, task.estimated_hours ?? null]);
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(data));
  return [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function taskGate(entities, task, includeRoot = false) {
  const graph = new Map([[task.id, task]]);
  let paths = predecessorIds(task);
  while (paths.length) {
    const ids = [...new Set(paths.filter(id => !graph.has(id)))];
    if (!ids.length) break;
    if (ids.some(id => typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) || graph.size + ids.length > 300) return 'Dependencies are missing or too numerous to verify.';
    const { items, has_more } = await entities.ProjectTask.filter({ project_id: task.project_id, id: { $in: ids } }, { limit: ids.length });
    if (has_more || items.length !== ids.length) return 'A dependency is missing or belongs to a different project.';
    for (const item of items) graph.set(item.id, item);
    paths = items.flatMap(predecessorIds);
  }
  const ordered = [];
  const visiting = new Set(), visited = new Set();
  function visit(id) {
    if (visiting.has(id)) return false;
    if (visited.has(id)) return true;
    visiting.add(id);
    if (!predecessorIds(graph.get(id)).every(visit)) return false;
    visiting.delete(id);
    visited.add(id);
    ordered.push(graph.get(id));
    return true;
  }
  if (!visit(task.id)) return 'Remove the circular dependency before signing off.';
  if (!includeRoot) ordered.pop();
  if (!ordered.length) return '';
  const revisions = await Promise.all(ordered.map(taskRevision));
  const query = { project_id: task.project_id, kind: 'review', task_id: { $in: ordered.map(item => item.id) }, revision: { $in: revisions }, decision: 'approved' };
  const approved = new Set();
  let cursor;
  do {
    const page = await entities.ProjectTaskHistory.filter(query, { sort: 'id', limit: 100, cursor });
    page.items.forEach(item => approved.add(`${item.task_id}:${item.revision}`));
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  const blocked = ordered.find((item, index) => !approved.has(`${item.id}:${revisions[index]}`));
  return blocked ? `Waiting for signed approval on “${blocked.title}”.` : '';
}