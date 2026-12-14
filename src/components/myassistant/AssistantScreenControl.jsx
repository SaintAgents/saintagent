import { useState } from 'react';
import { CircleHelp, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const explanation = 'Say or type “List page controls”, “Click Next”, “Fill Project Name with Community Garden”, or “Submit for Review”. Take Control matches supported controls on the current page and asks you to approve each action. Hidden, sensitive, and unsupported controls need to be handled manually.';

export default function AssistantScreenControl({ enabled, onToggle }) {
  const [helpOpen, setHelpOpen] = useState(false);
  return <div className="inline-flex items-center gap-1">
    <Button type="button" size="sm" variant={enabled ? 'secondary' : 'outline'} aria-pressed={enabled} onClick={onToggle}>
      <Compass aria-hidden="true" />Take Control: {enabled ? 'On' : 'Off'}
    </Button>
    <Popover open={helpOpen} onOpenChange={setHelpOpen}>
      <TooltipProvider delayDuration={250}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button type="button" size="icon" variant="ghost" className="size-8" aria-label="What does screen control do?"><CircleHelp aria-hidden="true" /></Button>
            </PopoverTrigger>
          </TooltipTrigger>
          {!helpOpen && <TooltipContent className="z-[10003] max-w-[min(17rem,calc(100vw-2rem))]" side="top">{explanation}</TooltipContent>}
        </Tooltip>
      </TooltipProvider>
      <PopoverContent align="end" side="top" className="z-[10003] max-w-[calc(100vw-2rem)] text-sm" data-readable-surface>{explanation}</PopoverContent>
    </Popover>
  </div>;
}