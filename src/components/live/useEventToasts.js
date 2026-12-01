import { useEffect, useRef, useState } from 'react';
import { activityToastInterval, localRead, localWrite, toastEligible } from '@/components/live/activity';

const freshSignIn = event => event.category === 'sign_ins' && Date.now() - Date.parse(event.created_date) < 120000;
const personalSignIn = event => event.category === 'sign_ins' && event.audience === 'personal';

const freshActivity = event => (!event.source_key && event.category !== 'new_members') || Date.now() - Date.parse(event.created_date) < 600000;

export default function useEventToasts(user, events, ready, config, silenced, demo, prefs) {
  const key = `live-toast-history:${user.id}`;
  const tracker = useRef(localRead(key, { seen: [] }));
  const cutoff = useRef(tracker.current.last);
  const interval = Math.max(config.stagger_ms, activityToastInterval(prefs.toastFrequency));
  const queue = useRef([]);
  const initialized = useRef(false);
  const known = useRef(new Set());
  const [visible, setVisible] = useState([]);
  const active = visible.filter(event => event.category === 'sign_ins' ? events.some(item => item.id === event.id) : !demo);
  const blocked = silenced || !config.enabled;
  const joined = Date.parse(user.created_date);
  const [clock, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const isNew = Number.isFinite(joined) && clock < joined + (config.quiet_minutes ?? 30) * 60000;
  useEffect(() => {
    if (!ready) return;
    const fresh = events.filter(event => !known.current.has(event.id));
    fresh.forEach(event => known.current.add(event.id));
    if (known.current.size > 250) known.current = new Set(events.map(event => event.id));
    const unseen = fresh.filter(event => !tracker.current.seen.includes(event.id));
    if (!blocked) {
      const signIns = unseen.filter(freshSignIn);
      const personal = signIns.find(personalSignIn);
      if (personal) queue.current.unshift(personal);
      queue.current.push(...signIns.filter(event => !personalSignIn(event)).slice(0, 3));
      const eligible = unseen.filter(event => event.category !== 'sign_ins' && freshActivity(event) && toastEligible(event, config) && (initialized.current || !cutoff.current || Date.parse(event.created_date) > cutoff.current));
      if (!isNew) queue.current.push(...eligible.slice(0, initialized.current || cutoff.current ? 6 : 2).reverse());
    }
    queue.current = queue.current.slice(0, 12);
    initialized.current = true;
  }, [events, ready, config, blocked, isNew]);
  useEffect(() => {
    if (blocked) { queue.current = []; setVisible(previous => previous.length ? [] : previous); return; }
    if (!ready || active.length >= config.max_visible) return;
    const activeIds = new Set(events.filter(event => event.category === 'sign_ins' ? freshSignIn(event) : !isNew && freshActivity(event) && toastEligible(event, config)).map(event => event.id));
    queue.current = queue.current.filter(event => activeIds.has(event.id));
    const welcome = prefs.welcomeToast && !demo && !queue.current.some(personalSignIn) && config.welcome_enabled && !tracker.current.welcome && Number.isFinite(joined) && clock >= joined + 900000 && clock < joined + 86400000;
    if (!welcome && !queue.current.length) return;
    const timer = setTimeout(() => {
      const next = welcome ? { id:'welcome', headline:'Welcome to SaintAgent', description:'Live activity will help you keep up with what’s happening.' } : queue.current.shift();
      if (!next || (next.category === 'sign_ins' ? !freshSignIn(next) : !freshActivity(next))) return;
      const state = tracker.current;
      tracker.current = { shownAt: Date.now(), last: Math.max(state.last || 0, Date.parse(next.created_date) || 0), seen: [next.id, ...state.seen].slice(0, 250), welcome: state.welcome || welcome };
      localWrite(key, tracker.current);
      setVisible(list => [...list, next]);
    }, Math.max(0, interval - (Date.now() - (tracker.current.shownAt || 0))));
    return () => clearTimeout(timer);
  }, [blocked, ready, active.length, config, events, key, joined, clock, isNew, demo, interval, prefs.welcomeToast]);
  return { visible: blocked ? [] : active.slice(0, config.max_visible), dismiss: id => setVisible(list => list.filter(event => event.id !== id)) };
}