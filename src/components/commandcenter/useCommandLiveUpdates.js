import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { commandSources } from '@/components/commandcenter/commandSources';

const memberFields = {
  Meeting:['host_id','guest_id','rsvp_yes'], ProjectTask:['assignee_id'], Project:['owner_id','claimed_by','team_member_ids'],
  Mission:['creator_id','participant_ids'], Contact:['owner_id'], Notification:['user_id'], Circle:['owner_id','member_ids'],
  IntelligenceStudy:['created_by_id'], WatchItem:['created_by_id'], UserProfile:['user_id'],
};

export default function useCommandLiveUpdates({ id, email }) {
  const client = useQueryClient();
  useEffect(() => {
    const members = new Set([id,email].filter(Boolean));
    const pending = new Map();
    let timer;
    const stop = Object.entries(memberFields).map(([entity,fields]) => base44.entities[entity].subscribe(event => {
      const belongs = fields.some(field => [event.data?.[field]].flat().some(value => members.has(value)));
      const keys = commandSources.filter(source => source.entity === entity).map(source => ['command-overview',id,source.id]);
      if (entity === 'UserProfile' && belongs && email) keys.push(['myProfile',email]);
      if (entity === 'Notification') keys.push(['command-unread-notifications',id]);
      let added = false;
      for (const key of keys) {
        const shown = event.id && client.getQueriesData({ queryKey:key }).some(([, value]) =>
          value?.rows?.some(row => row.id === event.id) || value?.pages?.some(page => page.items?.some(row => row.id === event.id)));

        if (belongs || shown) {
          pending.set(JSON.stringify(key), key);
          added = true;
        }
      }
      if (added && !timer) timer = setTimeout(() => {
        timer = undefined;
        pending.forEach(queryKey => client.invalidateQueries({ queryKey }));
        pending.clear();
      }, 900);
    }));
    return () => { clearTimeout(timer); stop.forEach(unsubscribe => unsubscribe()); };
  }, [client,id,email]);
}