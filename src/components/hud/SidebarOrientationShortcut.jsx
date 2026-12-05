import { lazy, Suspense, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';

// Tour content reads the sidebar catalog; defer it until the sidebar has initialized.
const DeckOverviewDialog = lazy(() => import('@/components/tour/DeckOverviewDialog'));

export default function SidebarOrientationShortcut({ pulse = true }) {
  const { t } = useLanguage();
  const trigger = useRef(null);
  const [tour, setTour] = useState(null);
  const close = () => setTour(null);
  const label = t('First Tour');
  return <>
    <Button ref={trigger} type="button" size="icon" variant="ghost" className="relative shrink-0 text-primary" title={label}
      aria-label={label} aria-haspopup="dialog" onClick={() => setTour({ index: 0, showAll: false })}>
      <Compass aria-hidden="true" />{pulse && <span data-orientation-compass aria-hidden="true" className="absolute right-0 top-0 rounded-full bg-primary px-1 text-xs leading-4 text-primary-foreground">!</span>}
    </Button>
    {tour && <Suspense fallback={<span role="status" className="sr-only">Loading orientation tour…</span>}>
      <DeckOverviewDialog firstVisit index={tour.index} showAll={tour.showAll}
        onSelect={index => setTour(current => ({ ...current, index }))}
        onToggleSections={() => setTour(current => ({ index: 0, showAll: !current.showAll }))}
        onClose={close} returnFocus={() => trigger.current?.focus({ preventScroll: true })} />
    </Suspense>}
  </>;
}