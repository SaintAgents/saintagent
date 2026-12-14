import { Button } from '@/components/ui/button';
import { controlExamples } from '@/components/myassistant/assistantControlCommand';

export default function AssistantControlReview({ control }) {
  const { state, decide } = control;
  if (!state) return null;
  if (state.message) return <p role="status" className="shrink-0 border-t px-3 py-2 text-sm">{state.message}</p>;
  if (state.help) return <section aria-label="Available page controls" className="max-h-40 shrink-0 space-y-1 overflow-auto border-t px-3 py-2 text-sm">
    <p>{controlExamples}</p>
    <p><strong>Buttons:</strong> {state.buttons.join(', ') || 'None available'}</p>
    <p><strong>Fields:</strong> {state.fields.join(', ') || 'None available'}</p>
  </section>;
  const fill = state.command.kind === 'fill';
  return <section aria-label="Review page action" className="shrink-0 space-y-2 border-t bg-card px-3 py-2 text-sm">
    <p>{fill ? 'Fill' : 'Activate'} <strong>{state.name}</strong>?</p>
    {fill && <p className="max-h-24 overflow-auto whitespace-pre-wrap break-words">{state.command.value}</p>}
    {state.submit && <p>This uses the page’s own {/^save/i.test(state.name) ? 'save' : 'submit'} control. Review the page before approving.</p>}
    {!!state.review?.length && <details open className="max-h-28 overflow-auto"><summary>Values to review</summary><dl>{state.review.map(([label, value], i) => <div key={i} className="break-words"><dt className="inline font-medium">{label}: </dt><dd className="inline whitespace-pre-wrap">{value || '—'}</dd></div>)}</dl></details>}
    <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => decide(false)}>Cancel</Button><Button type="button" size="sm" onClick={() => decide(true)}>{fill ? 'Approve and fill' : state.submit ? 'Approve and submit' : 'Approve and click'}</Button></div>
  </section>;
}