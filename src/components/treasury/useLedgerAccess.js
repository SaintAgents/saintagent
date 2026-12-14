import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export const teamLedgerKey = (kind, workspaceId, userId) => ['team-ledger', userId, kind, workspaceId];
export const ledgerAccessKey = (...args) => [...teamLedgerKey(...args), 'access'];
export const ledgerRequest = async (kind, workspaceId, action, fields = {}) => (await base44.functions.invoke('teamLedger', { kind, workspaceId, action, ...fields })).data;
export const showLedger = access => Boolean(access?.canView || access?.invited);
export default function useLedgerAccess(kind, workspaceId, userId, toolkit = false) {
  const key = ledgerAccessKey(kind, workspaceId, userId);
  return useQuery({ queryKey: toolkit ? [...key, 'toolkit'] : key, queryFn: () => ledgerRequest(kind, workspaceId, 'access', toolkit ? { toolkit } : {}), enabled: Boolean(workspaceId && userId), retry: false, gcTime: 0 });
}