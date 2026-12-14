import { useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';
import downloadPageScreenshot from '@/components/hud/downloadPageScreenshot';

export default function QuickScreenshotButton() {
  const { t } = useLanguage();
  const [capturing, setCapturing] = useState(false);
  const label = t(capturing ? 'Capturing screenshot…' : 'Download screenshot');

  async function capture() {
    setCapturing(true);
    try {
      await downloadPageScreenshot();
    } catch {
      toast.error(t('Couldn’t capture a screenshot. Please try again.'));
    } finally {
      setCapturing(false);
    }
  }

  return <Button type="button" variant="ghost" size="icon" className="shrink-0" title={label} aria-label={label} aria-busy={capturing} disabled={capturing} onClick={capture}>
    {capturing ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Camera aria-hidden="true" />}
  </Button>;
}