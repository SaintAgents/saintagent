import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RecentPageSearches({ suggestions, onSelect, inline = false }) {
  if (!suggestions.length) return null;
  return <div aria-label="Recent searches" role="group" data-readable-surface
    className={cn('border bg-popover p-1 text-popover-foreground', inline ? 'border-x-0 border-t-0' : 'absolute inset-x-0 top-full z-30 mt-1 rounded-md shadow-lg')}>
    <p className="px-2 py-1 text-xs font-semibold text-muted-foreground">Recent searches</p>
    {suggestions.map(term => <button key={term} type="button" onClick={() => onSelect(term)}
      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
      <Clock aria-hidden="true" className="size-4 shrink-0" /><span className="min-w-0 break-words">{term}</span>
    </button>)}
  </div>;
}