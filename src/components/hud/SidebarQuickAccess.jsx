import { useState, useSyncExternalStore } from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowUp, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import { useLanguage } from '@/components/language/LanguageProvider';
import { cn } from '@/lib/utils';
import { isTourPreview } from '@/components/tour/tourPreviewTargets';
import QuickAccessSettings from '@/components/hud/QuickAccessSettings';
import SidebarSectionSizer from '@/components/hud/SidebarSectionSizer';
import QuickAccessVisibility from '@/components/hud/QuickAccessVisibility';
import SidebarOrientationShortcut from '@/components/hud/SidebarOrientationShortcut';
import QuickScreenshotButton from '@/components/hud/QuickScreenshotButton';

import FastAccessPinGroup from '@/components/hud/FastAccessPinGroup';
import { displayIds, fastAccessGroups, readFastAccess } from '@/components/hud/fastAccessCatalog';

const changeEvent = 'sa-nav-shortcuts-change';
function subscribe(notify) {
  window.addEventListener(changeEvent, notify);
  window.addEventListener('storage', notify);
  return () => { window.removeEventListener(changeEvent, notify); window.removeEventListener('storage', notify); };
}

export default function SidebarQuickAccess({ catalog, leaderTier, compact, onNavigate, profile, onStatusChange, theme, onThemeToggle, notifications = [], unreadCount = 0, sizing, maxSize }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const key = `sa-nav-shortcuts:${user?.id}`;
  const stored = useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(key); } catch { return null; } });
  const tourKey = `${key}:orientation`;
  const showPulse = useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(tourKey) !== 'off'; } catch { return true; } });
  if (!user?.id || isTourPreview()) return null;
  const listed = fastAccessGroups.flatMap(group => group.items);
  const extra = Object.values(catalog || {}).filter(item => !item.action && !item.locked && !listed.some(entry => entry.id === item.page) &&
    (!item.adminOnly || user.role === 'admin') && (item.id !== 'leader' || leaderTier === 'verified144k')).map(item => ({ id: item.page, to: `/${item.page}`, label: item.label, Icon: item.Icon }));
  const groups = [...fastAccessGroups, ...(extra.length ? [{ label: 'Other pages', items: extra }] : [])];
  const items = new Map([...listed, ...extra].map(item => [item.id, item]));
  const config = readFastAccess(stored);
  const pinned = config.ids.flatMap(id => items.has(id) ? [items.get(id)] : []);
  const visible = pinned.filter(item => !config.folded.includes(item.id));
  const save = (storageKey, value) => {
    try { localStorage.setItem(storageKey, value); }
    catch { setError(true); return; }
    setError(false);
    window.dispatchEvent(new Event(changeEvent));
  };
  const quickControls = <div className={cn('flex justify-start gap-0.5', compact && 'max-h-[min(44dvh,12rem)] flex-wrap justify-center overflow-y-auto')}>
      <SidebarOrientationShortcut pulse={showPulse} />
      <Button type="button" variant="ghost" size="icon" className="shrink-0" title={t('Back to Top')} aria-label={t('Back to Top')} onClick={() => { onNavigate?.(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }}><ArrowUp aria-hidden="true" /></Button>
      <FastAccessPinGroup userId={user.id} onNavigate={onNavigate} />
      <QuickScreenshotButton />
      <Button type="button" variant="outline" size="icon" className="shrink-0" title={t('Customize Quick Access')} aria-label={t('Customize Quick Access')} aria-haspopup="dialog" onClick={() => { setError(false); setOpen(true); }}><SlidersHorizontal aria-hidden="true" /></Button>
    </div>;
  return <div data-sidebar-quick-access role="group" aria-label={t('Icon Fast Access')} className="relative shrink-0 border-t bg-background p-1 text-foreground">
    <SidebarSectionSizer label={t('Icon Fast Access')} open topHandle fixedContent={quickControls} maxSize={maxSize} {...sizing}
      defaultSizeClass={compact ? '[--section-default-size:112px]' : '[--section-default-size:90px] md:[--section-default-size:74px] [@media(pointer:coarse)]:[--section-default-size:90px]'}>
    <div className={cn('flex min-w-0 gap-0.5', compact ? 'flex-col items-center' : 'flex-wrap content-start')}>
      {visible.map(item => {
        const label = config.labels[item.id] || t(item.label);
        const count = item.id === 'Messages' ? unreadCount : 0;
        return item.to ? <Button key={item.id} asChild variant="ghost" size="icon" className="relative shrink-0 aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground">
          <NavLink to={item.to} end aria-label={count ? `${label}, ${count} unread` : label} title={label} onClick={onNavigate}><item.Icon aria-hidden="true" />{count > 0 && <span className="absolute right-0 top-0 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">{count > 9 ? '9+' : count}</span>}</NavLink>
        </Button> : <QuickAccessVisibility key={item.id} {...{ item, label, profile, onStatusChange, theme, onThemeToggle, notifications, onNavigate }} />;
      })}
    </div>
    </SidebarSectionSizer>
    {open && <QuickAccessSettings {...{ groups, pinned, config, error, showPulse, displayIds }} onSave={next => save(key, JSON.stringify(next))}
      onToggleTour={value => save(tourKey, value ? 'on' : 'off')} onReset={() => { save(tourKey, 'on'); save(key, 'null'); }} onClose={() => setOpen(false)} />}
  </div>;
}