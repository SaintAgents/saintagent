import { ImageOff, VideoOff, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import NotificationBell from '@/components/hud/NotificationBell';
import { useActivity } from '@/components/live/useActivity';
import { isBackgroundVideoHidden, isConfiguredHeroImageHidden, toggleHeroMedia, useSurfaceHeroes } from '@/components/hero/surfaceHeroSettings';

export default function QuickAccessVisibility({ item, label, profile, onStatusChange, theme, onThemeToggle, notifications, onNavigate }) {
  const state = useSurfaceHeroes();
  const activity = useActivity();
  const { id } = item;
  const pressed = { image: !isConfiguredHeroImageHidden(state), video: !isBackgroundVideoHidden(state), mute: state.videoMuted ?? state.videoDefaultMuted ?? true, toolbar: !state.toolbarHidden, dnd: profile?.status === 'dnd', tickers: activity?.prefs.enabled, matrix: theme === 'hacker' }[id];
  const Icon = ({ image: !pressed && ImageOff, video: !pressed && VideoOff, mute: pressed && VolumeX })[id] || item.Icon;
  const count = id === 'inbox' ? notifications.filter(n => !n.is_read).length : 0;
  const activate = async () => {
    try {
      if (['image', 'video', 'mute', 'toolbar'].includes(id)) toggleHeroMedia(({ mute: 'videoMuted', toolbar: 'toolbarHidden' })[id] || id);
      else if (id === 'dnd') await onStatusChange(pressed ? 'online' : 'dnd');
      else if (id === 'tickers') await activity.preferences.mutateAsync({ ...activity.prefs, enabled: !pressed, revision: Date.now() });
      else if (id === 'matrix') onThemeToggle(pressed ? 'dark' : 'hacker');
      else if (id === 'activity') { onNavigate?.(); activity?.setDialog('all'); }
      else if (id === 'help' || id === 'tours') { onNavigate?.(); setTimeout(() => id === 'help' ? document.dispatchEvent(new Event('openMyAssistant')) : window.dispatchEvent(new Event('open-welcome-course')), 0); }
    } catch { toast.error(`Couldn’t update ${label}.`); }
  };
  const disabled = (id === 'dnd' && (!profile || !onStatusChange)) || (id === 'tickers' && (!activity || activity.preferences.isPending)) || (id === 'matrix' && !onThemeToggle);
  const button = <Button type="button" size="icon" variant="ghost" className="relative shrink-0" aria-label={count ? `${label}, ${count} unread` : label} aria-pressed={pressed} title={label} disabled={disabled} onClick={activate}>
    <Icon aria-hidden="true" />{count > 0 && <span className="absolute right-0 top-0 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">{count > 9 ? '9+' : count}</span>}
  </Button>;
  return id === 'notifications' || id === 'inbox' ? <NotificationBell notifications={notifications} side="top" trigger={button} /> : button;
}