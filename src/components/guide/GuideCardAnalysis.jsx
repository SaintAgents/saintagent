const fields = [ ['signal','What stands out'], ['tradeoff','Trade-off to consider'], ['quick_win','Quick win'], ['checkpoint','When to reassess'] ];

export default function GuideCardAnalysis({ analysis, steps }) {
  return <div className="space-y-4">
    <div><h4 className="font-semibold">Card analysis</h4><p className="text-sm text-muted-foreground">Based on the card snapshot, not independently verified research.</p>
      <dl className="mt-2 grid gap-2 sm:grid-cols-2">{fields.filter(([key]) => analysis[key]).map(([key,label]) => <div key={key} className="rounded-lg border p-3"><dt className="text-sm font-semibold">{label}</dt><dd className="mt-1 text-sm">{analysis[key]}</dd></div>)}</dl>
    </div>
    <div><h4 className="font-semibold">Suggested next steps</h4><ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{steps.map((step,i) => <li key={i}>{step}</li>)}</ol></div>
  </div>;
}