import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function TimeBankRules({ policy, run, busy }) {
  const [rate, setRate] = useState(policy.credits_per_hour);
  const [negative, setNegative] = useState(policy.allow_negative);
  const [categories, setCategories] = useState(policy.categories.join('\n'));
  const submit = e => { e.preventDefault(); run({ action: 'configure', credits_per_hour: Number(rate), allow_negative: negative, categories: categories.split('\n').map(c => c.trim()).filter(Boolean) }, 'Time Bank rules saved.'); };
  return <details className="rounded-xl border bg-card p-5"><summary className="cursor-pointer font-semibold">Manage community-time rules</summary>
    <form onSubmit={submit} className="mt-4 space-y-3">
      <label className="block text-sm">Credits per eligible hour<Input required type="number" min="0.01" max="1000" step="0.01" value={rate} onChange={e => setRate(e.target.value)} /></label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={negative} onChange={e => setNegative(e.target.checked)} /> Allow negative balances on future logs</label>
      <label className="block text-sm">Categories (one per line)<Textarea value={categories} onChange={e => setCategories(e.target.value)} rows={5} /></label>
      <p className="text-sm text-muted-foreground">Changes apply to new entries only. Existing entries retain their original rate.</p>
      <Button type="submit" disabled={busy}>Save rules</Button>
    </form>
  </details>;
}