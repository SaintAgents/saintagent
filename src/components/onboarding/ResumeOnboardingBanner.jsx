import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function ResumeOnboardingBanner() {
  return (
    <section data-readable-surface aria-labelledby="resume-onboarding-title" className="mx-4 my-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-card-foreground md:mx-6">
      <div>
        <h2 id="resume-onboarding-title" className="text-base font-semibold">Ready to finish onboarding?</h2>
        <p className="text-sm text-muted-foreground">Your progress is saved. Pick up where you left off whenever you’re ready.</p>
      </div>
      <Button asChild variant="outline" className="gap-2">
        <Link to="/Onboarding?resume=1">Resume onboarding <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </Button>
    </section>
  );
}