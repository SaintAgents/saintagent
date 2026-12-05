import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function CanopyHint({ label, children }) {
  return <TooltipProvider delayDuration={120} disableHoverableContent>
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" collisionPadding={12} className="z-[10010] text-center max-md:max-w-[min(18rem,var(--radix-tooltip-content-available-width))] max-md:break-words">{label}</TooltipContent>
    </Tooltip>
  </TooltipProvider>;
}