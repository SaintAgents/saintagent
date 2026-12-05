import { Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MagicFillFieldList({ fields, config, onEdit, disabled }) {
  return <div className="max-h-56 space-y-2 overflow-y-auto">
    {Object.entries(fields).map(([field, value]) => {
      const { label, icon: Icon, color } = config[field];
      return <button key={field} type="button" disabled={disabled} onClick={() => onEdit(field, value)}
        aria-label={`Edit ${label} draft`} className="w-full rounded-lg border bg-card p-3 text-left text-card-foreground hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        <span className="mb-1 flex items-center gap-2 text-sm font-medium">
          <Icon className={cn('size-4', color)} aria-hidden="true" />{label}
          <Pencil className="ml-auto size-3.5" aria-hidden="true" />
        </span>
        <span className="block break-words text-xs">{Array.isArray(value) ? value.join(', ') : value}</span>
      </button>;
    })}
    {!Object.keys(fields).length && <p role="status" className="text-sm">No drafts were generated. You can still edit each field individually.</p>}
  </div>;
}