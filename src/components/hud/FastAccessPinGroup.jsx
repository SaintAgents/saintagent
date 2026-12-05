import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Pin, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export default function FastAccessPinGroup({ userId, onNavigate }) {
  const location = useLocation();
  const path = location.pathname + location.search + location.hash;
  const key = `sa-sidebar-pin-groups:${userId}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  const [groups, setGroups] = useState(load);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState(false);
  const title = (location.pathname.split('/').filter(Boolean)[0] || 'Home').replace(/([a-z])([A-Z])/g, '$1 $2');
  function save(next) {
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { setError(true); return false; }
    setGroups(next); setError(false); return true;
  }
  return <Popover open={open} onOpenChange={next => { if (next) setGroups(load()); setOpen(next); }}>
    <PopoverTrigger asChild><Button type="button" variant="ghost" size="icon" className="shrink-0" title="Pin to Group" aria-label="Pin to Group"><Pin aria-hidden="true" /></Button></PopoverTrigger>
    <PopoverContent data-quick-access-panel side="right" collisionPadding={12} className="z-[100010] max-h-[65dvh] w-72 max-w-[85vw] overflow-y-auto bg-popover text-popover-foreground">
      <h3 className="font-semibold">Pin to Group</h3><p className="mb-3 break-words text-sm">Current page: {title}</p>
      {groups.map((group, index) => <section key={group.name} className="mb-3 border-b pb-2">
        <div className="flex items-center justify-between gap-2"><strong className="break-all text-sm">{group.name}</strong><Button type="button" variant="outline" size="sm" disabled={group.links.some(link => link.path === path)} onClick={() => save(groups.map((g, i) => i === index ? { ...g, links: [...g.links, {path, title}] } : g))}>{group.links.some(link => link.path === path) ? 'Pinned' : 'Pin here'}</Button></div>
        {group.links.map(link => <div className="flex items-center justify-between gap-2" key={link.path}><Link className="text-sm underline" to={link.path} onClick={() => { setOpen(false); onNavigate?.(); }}>{link.title}</Link><Button type="button" variant="ghost" size="sm" aria-label={`Unpin ${link.title} from ${group.name}`} onClick={() => save(groups.map((g, i) => i === index ? {...g, links:g.links.filter(entry => entry.path !== link.path)} : g))}><X /></Button></div>)}
      </section>)}
      <form className="flex gap-2" onSubmit={event => { event.preventDefault(); const value = name.trim(); if (value && !groups.some(g => g.name.toLowerCase() === value.toLowerCase()) && save([...groups, {name:value, links:[{path,title}]}])) setName(''); }}><input aria-label="New group name" placeholder="New group name" maxLength={50} className="min-w-0 flex-1 rounded border bg-background px-2 text-sm" value={name} onChange={event => setName(event.target.value)} /><Button size="sm" disabled={!name.trim() || groups.some(g => g.name.toLowerCase() === name.trim().toLowerCase())}>Create & pin</Button></form>
      {error && <p role="alert">Couldn’t save this group on this device.</p>}
    </PopoverContent>
  </Popover>;
}