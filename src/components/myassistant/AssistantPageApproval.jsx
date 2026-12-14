import { Button } from '@/components/ui/button';
import { assistantPageLabel } from '@/components/myassistant/assistantPageIntent';

export default function AssistantPageApproval({ destination, onApprove, onCancel }) {
  return <section aria-label="Confirm assistant navigation" className="shrink-0 space-y-2 border-t bg-card px-3 py-2 text-sm">
    <p>Open <strong>{assistantPageLabel(destination)}</strong>? No forms will be filled or submitted.</p>
    <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" variant="outline" onClick={onCancel}>Cancel</Button>
      <Button type="button" size="sm" onClick={onApprove}>Approve and open</Button>
    </div>
  </section>;
}