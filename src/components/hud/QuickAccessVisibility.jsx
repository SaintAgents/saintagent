import { Image, ImageOff, Video, VideoOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';
import { isBackgroundVideoHidden, isConfiguredHeroImageHidden, toggleHeroMedia, useSurfaceHeroes } from '@/components/hero/surfaceHeroSettings';

const controls = [
  { mode: 'image', label: 'Hero images', on: Image, off: ImageOff },
  { mode: 'video', label: 'Background video', on: Video, off: VideoOff },
];

export default function QuickAccessVisibility() {
  const state = useSurfaceHeroes();
  const { t } = useLanguage();
  return controls.map(({ mode, label, on, off }) => {
    const enabled = mode === 'image' ? !isConfiguredHeroImageHidden(state) : !isBackgroundVideoHidden(state);
    const Icon = enabled ? on : off;
    const title = mode === 'image' ? (enabled ? 'Hide hero images' : 'Show hero images') : (enabled ? 'Turn off background video' : 'Turn on background video');
    return <Button key={mode} type="button" size="icon" variant="ghost" className="shrink-0" aria-label={t(label)} aria-pressed={enabled} title={t(title)} onClick={() => {
      try { toggleHeroMedia(mode); } catch { toast.error(t('Could not save background visibility.')); }
    }}><Icon aria-hidden="true" /></Button>;
  });
}