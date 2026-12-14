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