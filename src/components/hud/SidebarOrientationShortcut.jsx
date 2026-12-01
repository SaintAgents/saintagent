import { useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';
import DeckOverviewDialog from '@/components/tour/DeckOverviewDialog';

export default function SidebarOrientationShortcut() {
  const { t } = useLanguage();
  const trigger = useRef(null);
  const [tour, setTour] = useState(null);
  const close = () => setTour(null);
  const label = t('Start orientation tour');
  return <>
    <Button ref={trigger} type="button" size="icon" variant="ghost" className="shrink-0 text-primary" title={label}
      aria-label={label} aria-haspopup="dialog" onClick={() => setTour({ index: 0, showAll: false })}>
      <Compass data-orientation-compass aria-hidden="true" />
    </Button>
    {tour && <DeckOverviewDialog firstVisit index={tour.index} showAll={tour.showAll}
      onSelect={index => setTour(current => ({ ...current, index }))}
      onToggleSections={() => setTour(current => ({ index: 0, showAll: !current.showAll }))}
      onClose={close} returnFocus={() => trigger.current?.focus({ preventScroll: true })} />}
  </>;
}