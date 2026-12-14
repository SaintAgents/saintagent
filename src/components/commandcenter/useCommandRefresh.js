import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const inputs = ['priorities','decisions','schedule','projects','opportunities','followups'];
const statusOf = error => error?.status ?? error?.response?.status;
const task = run => Promise.resolve().then(run);

export default function useCommandRefresh(user, overview, profile) {
  return useMutation({ mutationFn: async () => {
    const matches = task(() => base44.functions.invoke('computeMatches', { preview:true }));
    const personalSignals = task(() => base44.entities.Synchronicity.filter({ user_id:user.email, status:'active' }, '-created_date', 12));
    const dashboard = Object.entries(overview).map(async ([id,result]) => [id,await result.refetch({ cancelRefetch:false })]);
    const [matchResult, signalResult, profileResult, ...cards] = await Promise.allSettled([matches,personalSignals,task(() => profile.refetch({ cancelRefetch:false })), ...dashboard]);
    const matchPayload = matchResult.value?.data ?? matchResult.value;
    const matchData = matchPayload?.ok && Number.isFinite(matchPayload.total) && Array.isArray(matchPayload.suggestions) ? matchPayload : null;
    const items = Array.isArray(signalResult.value) ? signalResult.value : signalResult.value?.items;
    const signals = Array.isArray(items) ? items : null;
    const latest = Object.fromEntries(cards.filter(card => card.status === 'fulfilled').map(card => card.value));
    const counts = Object.fromEntries(inputs.map(key => [key,latest[key]?.data?.total ?? null]));
    const failed = item => item.status === 'rejected' || item.value?.isError;
    const statuses = [matchResult,signalResult,profileResult,...cards].flatMap(item => item.status === 'rejected' ? [statusOf(item.reason)] : [statusOf(item.value?.error ?? item.value?.[1]?.error), ...(item.value?.[1]?.data?.failures || [])]);
    const errors = [!matchData && 'Matches', !signals && 'Synchronicity',
      cards.some(card => failed(card) || card.value?.[1]?.isError || card.value?.[1]?.data?.rows == null || card.value?.[1]?.data?.failures?.length) && 'Some dashboard records',
      failed(profileResult) && 'Profile'].filter(Boolean);
    const matchNeedsProfile = matchResult.reason?.data?.error === 'No profile' || matchResult.reason?.response?.data?.error === 'No profile';
    const refreshHint = statuses.includes(401) ? 'Your session may have expired. Sign in again before refreshing.' : statuses.includes(429) ? 'Too many requests. Wait a minute before refreshing again.' : '';
    const themes = new Map();
    for (const record of signals || []) {
      const unique = new Set([record.category, ...(Array.isArray(record.symbols) ? record.symbols : [])].filter(value => typeof value === 'string' && value.trim()).map(value => value.trim().slice(0,60).toLowerCase()));
      for (const value of unique) themes.set(value, (themes.get(value) || 0) + 1);
    }
    return { counts, matches:matchData?.suggestions || [], matchTotal:matchData?.total ?? null,
      signalCount:signals?.length ?? null, themes:[...themes].filter(([,count]) => count > 1).sort((a,b) => b[1]-a[1]).slice(0,3), errors, matchNeedsProfile, refreshHint, updatedAt:new Date().toISOString() };
  } });
}