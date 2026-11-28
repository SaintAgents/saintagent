import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const inputs = ['priorities','decisions','schedule','projects','opportunities','followups'];

export default function useCommandRefresh(user, overview, profile) {
  return useMutation({ mutationFn: async () => {
    const matches = base44.functions.invoke('computeMatches', { preview:true });
    const personalSignals = base44.entities.Synchronicity.filter({ user_id:user.email, status:'active' }, { sort:'-created_date', limit:12 });
    const dashboard = Promise.all(Object.entries(overview).map(async ([id,result]) => [id,await result.refetch({ cancelRefetch:false })]));
    const [matchResult, signalResult, dashboardResult, profileResult] = await Promise.allSettled([matches,personalSignals,dashboard,profile.refetch({ cancelRefetch:false })]);
    const matchData = matchResult.status === 'fulfilled' && matchResult.value.data?.ok ? matchResult.value.data : null;
    const signals = signalResult.status === 'fulfilled' ? signalResult.value.items : null;
    const latest = Object.fromEntries(dashboardResult.status === 'fulfilled' ? dashboardResult.value : []);
    const counts = Object.fromEntries(inputs.map(key => [key,latest[key]?.isSuccess ? latest[key].data?.total ?? null : null]));
    const errors = [!matchData && 'Matches', !Array.isArray(signals) && 'Synchronicity',
      (dashboardResult.status === 'rejected' || Object.values(latest).some(result => result.isError || result.data?.rows == null)) && 'Some dashboard records',
      (profileResult.status === 'rejected' || profileResult.value.isError) && 'Profile'].filter(Boolean);
    const themes = new Map();
    for (const record of signals || []) {
      const unique = new Set([record.category, ...(record.symbols || [])].filter(value => typeof value === 'string' && value.trim()).map(value => value.trim().slice(0,60).toLowerCase()));
      for (const value of unique) themes.set(value, (themes.get(value) || 0) + 1);
    }
    return { counts, matches:matchData?.suggestions || [], matchTotal:matchData?.total ?? null,
      signalCount:signals?.length ?? null, themes:[...themes].filter(([,count]) => count > 1).sort((a,b) => b[1]-a[1]).slice(0,3), errors, updatedAt:new Date().toISOString() };
  } });
}