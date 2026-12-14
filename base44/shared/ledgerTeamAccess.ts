export const validId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
export const isIdentity = (id, user) => Boolean(id && (id === user.id || id === user.email));
export const missingAsNull = e => e.status === 404 ? null : Promise.reject(e);
export const findRecord = (entity, id) => entity.get(id).catch(missingAsNull);
export const errorResponse = (error, status) => Response.json({ error }, { status });

export function canManageProject(project, user) {
  return user.role === 'admin' || isProjectOwner(project, user);
}

export function isProjectOwner(project, user) {
  if (project.claim_status === 'approved' && project.claimed_by) return isIdentity(project.claimed_by, user);
  return isIdentity(project.owner_id, user) || project.created_by_id === user.id || isIdentity(project.created_by, user);
}

export const onRecordTeam = (record, user) => record.team_member_ids?.some(id => isIdentity(id, user)) ?? false;

export async function activeProjectMember(entities, project, user) {
  if (canManageProject(project, user) || onRecordTeam(project, user)) return true;
  return (await entities.ProjectTeamMember.filter({ project_id: project.id, user_id: { $in: [user.id, user.email].filter(Boolean) }, status: 'active' }, { limit: 1 })).items.length > 0;
}