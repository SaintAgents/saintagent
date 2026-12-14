import { useQuery } from '@tanstack/react-query';

export default function useLedgerVendors(team, request) {
  return useQuery({ queryKey: [...team.queryKey, 'vendors'], queryFn: () => request('vendors'), gcTime: 0, retry: false });
}