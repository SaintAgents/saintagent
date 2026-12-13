import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export const ONLINE_MEMBERS_FILTER = { presence: 'online' };

export function useOfflineMembers(filters, enabled = true) {
  const { user } = useAuth();
  const request = Object.fromEntries(Object.entries(filters).flatMap(([field, value]) => {
    const normalized = typeof value === 'string' ? value.trim() : value;
    if (normalized == null || normalized === '' || normalized === 'all' ||
      (field === 'sort' && normalized === 'rank') || (field === 'minRP' && normalized === 0) ||
      (field === 'maxRP' && normalized === 10000)) return [];
    return [[field, normalized]];
  }));
  return useInfiniteQuery({
    enabled: enabled && !!user?.id,
    queryKey: ['member-directory-presence', user?.id, request],
    queryFn: async ({ pageParam }) => (await base44.functions.invoke('listOfflineMembers', { ...request, cursor: pageParam })).data,
    initialPageParam: null,
    getNextPageParam: page => page.nextCursor ?? undefined,
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: false,
  });
}