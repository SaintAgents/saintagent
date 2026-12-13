import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export const isMemberDirectoryQuery = value => /^(?:all\s+)?(?:members?|people|member directory)$/i.test((value || '').trim());

export const memberSearchPath = member => `/Profile?directoryMember=${encodeURIComponent(member.id)}`;

export default function useMemberSearch({ search, enabled, filters, sortBy, sortOrder }) {
  const term = isMemberDirectoryQuery(search) ? '' : search.trim();
  const [debounced, setDebounced] = useState(term);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  const waiting = enabled && term !== debounced;
  const query = useInfiniteQuery({
    queryKey: ['member-search', debounced, filters, sortBy, sortOrder],
    enabled: enabled && !waiting,
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => (await base44.functions.invoke('searchMembers', { search: debounced, filters, sortBy, sortOrder, cursor: pageParam })).data,
    getNextPageParam: page => page.nextCursor ?? undefined,
    staleTime: 30_000,
    retry: false,
  });
  return { ...query, rows: waiting ? [] : query.data?.pages.flatMap(page => page.items) ?? [], total: waiting ? 0 : query.data?.pages[0]?.total ?? 0,
    isLoading: waiting || query.isLoading, isError: !waiting && query.isError };
}