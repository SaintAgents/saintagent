import { useEffect, useMemo, useState } from 'react';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { commandSources } from '@/components/commandcenter/commandSources';
import { briefingErrorStatus, retryBriefingRead } from '@/components/commandcenter/briefingStatus';

const briefingSources = new Set(['schedule','priorities','followups','opportunities']);

export function commandDate(value) {
  const date = value && new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (!date || Number.isNaN(+date)) return '';
  return date.toLocaleString(undefined, { month:'short', day:'numeric', ...(value.length === 10 ? {} : { hour:'numeric', minute:'2-digit' }) });
}
// Keep a full dashboard load from starting every card's requests at once.
function createRequestQueue() {
  const pending = [];
  let active = 0;
  function runNext() {
    while (active < 3 && pending.length) {
      const { load, resolve, reject } = pending.shift();
      active++;
      Promise.resolve().then(load).then(resolve, reject).finally(() => { active--; runNext(); });
    }
  }
  return load => new Promise((resolve, reject) => { pending.push({ load, resolve, reject }); runNext(); });
}

export function useCommandOverview(user) {
  const client = useQueryClient();
  const enqueue = useMemo(createRequestQueue, [user.id]);
  const [now,setNow] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(timer); }, []);
  const day = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const d = { day, now:now.toISOString(), start:new Date(now.getFullYear(),now.getMonth(),now.getDate()).toISOString(), end:new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).toISOString() };
  const results = useQueries({ queries:commandSources.map(source => ({
    queryKey:['command-overview',user.id,source.id,day],
    staleTime:query => query.state.data?.failures?.length ? 0 : 60000,
    retry:briefingSources.has(source.id) ? retryBriefingRead : false,
    queryFn:({ signal }) => enqueue(async () => {
      if (signal.aborted) throw signal.reason;
      const entity = base44.entities[source.entity], filter = source.list(user,d);
      const previous = client.getQueryData(['command-overview',user.id,source.id,day]);
      const [page,count] = await Promise.allSettled([
        entity.filter(filter,{ sort:source.sort || '-created_date',limit:8 }),
        source.metric || source.id === 'priorities' || source.unreadCount ? entity.count(source.unreadCount?.(user) || source.count?.(user,d) || filter) : Promise.resolve(null),
      ]);
      const items = Array.isArray(page.value) ? page.value : page.value?.items;
      if (page.status === 'rejected' && (count.status === 'rejected' || count.value == null)) throw page.reason;
      const failures = [page,count].filter(result => result.status === 'rejected').map(result => briefingErrorStatus(result.reason));
      if (!Array.isArray(items) && page.status === 'fulfilled') failures.push(0);
      return { rows:Array.isArray(items) ? items.map(source.format) : previous?.rows ?? null,
        total:count.status === 'fulfilled' ? (Number.isFinite(count.value) ? count.value : null) : previous?.total ?? null,
        more:Array.isArray(items) ? page.value?.has_more === true : previous?.more === true, failures };
    }),
    })) });
  useEffect(() => {
    let timer;
    const stop = base44.entities.Notification.subscribe(event => {
      if (event.data?.user_id !== user.email && event.data?.user_id !== user.id && event.type !== 'delete') return;
      clearTimeout(timer);
      timer = setTimeout(() => ['activity','opportunities'].forEach(id => client.invalidateQueries({ queryKey:['command-overview',user.id,id] })), 900);
    });
    return () => { clearTimeout(timer); stop(); };
  }, [client,user.id,user.email]);
  return { now, data:Object.fromEntries(commandSources.map((source,i) => [source.id,results[i]])) };
}