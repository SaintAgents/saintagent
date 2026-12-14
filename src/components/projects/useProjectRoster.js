import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export const rosterKey = projectId => ['projectTeamMembers', projectId];
export async function projectRoster(projectId, action, fields = {}) {
  const { data } = await base44.functions.invoke('projectRoster', { projectId, action, ...fields });
  return data;
}

export function useProjectRoster(projectId, user) {
  return useQuery({ queryKey: [...rosterKey(projectId), user?.id], queryFn: () => projectRoster(projectId, 'list'), enabled: Boolean(projectId && user?.id) });
}

export function canOpenProjectLedger(project, user, roster) {
  if (!user || project.status !== 'funded') return false;
  const isMe = id => Boolean(id && (id === user.email || id === user.id));
  const owner = project.claim_status === 'approved' && project.claimed_by ? isMe(project.claimed_by) : [project.owner_id, project.created_by_id, project.created_by].some(isMe);
  return user.role === 'admin' || owner || project.team_member_ids?.some(isMe) || roster?.members.some(m => m.status === 'active' && isMe(m.user_id));
}