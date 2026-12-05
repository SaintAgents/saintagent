import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import VaultRecordPicker from '@/components/vault/VaultRecordPicker';

const selectStyle = 'block w-full rounded-md border border-input bg-background px-3 py-2 text-sm';
export const credits = cents => (cents / 100).toLocaleString(undefined, { maximumFractionDigits: 2 });
export const hours = minutes => (minutes / 60).toLocaleString(undefined, { maximumFractionDigits: 2 });
const localDate = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const initial = () => ({ direction: 'given', exchange_type: 'community', hours: '', category: '', description: '', date: localDate(), partner: '', organization: '', link_type: '', link_id: '' });

export default function TimeLogForm({ policy, balance, run, busy }) {
  const [form, setForm] = useState(initial);
  const key = useRef(null);
  const minutes = Math.round(Number(form.hours) * 60);
  const rate = form.exchange_type === 'community' ? policy.credits_per_hour : 0;
  const effect = Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes * Math.round(rate * 100) / 60) : 0;
  const deficit = form.direction === 'received' && effect > 0 ? Math.max(0, effect - balance) : 0;
  const field = name => ({ value: form[name], onChange: e => setForm(v => ({ ...v, [name]: e.target.value })) });
  const submit = async e => {
    e.preventDefault();
    key.current ||= crypto.randomUUID();
    const ok = await run({ ...form, link_id: form.link_type ? form.link_id.trim() : '', action: 'save', minutes, request_key: key.current, preview_rate: rate, accepted_deficit: deficit }, 'Time log saved.');
    if (ok) { key.current = null; setForm(initial()); }
  };
  return <form onSubmit={submit} className="rounded-xl border bg-card p-5">
    <h2 className="text-lg font-semibold">Log time</h2>
    <p className="mt-1 text-sm text-muted-foreground">Manual entries are self-reported, not verified exchanges.</p>
    <fieldset disabled={busy} className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-sm">Direction<select className={selectStyle} {...field('direction')}><option value="given">Given</option><option value="received">Received</option></select></label>
      <label className="space-y-1 text-sm">Exchange type<select className={selectStyle} {...field('exchange_type')}><option value="community">Community</option><option value="professional">Professional</option><option value="hybrid">Hybrid</option></select></label>
      <label className="space-y-1 text-sm">Hours<Input required type="number" min="0.016" max="24" step="any" {...field('hours')} /></label>
      <label className="space-y-1 text-sm">Category<select required className={selectStyle} {...field('category')}><option value="">Select a category</option>{policy.categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="space-y-1 text-sm">Date<Input required type="date" max={localDate()} {...field('date')} /></label>
      <label className="space-y-1 text-sm">Partner (optional)<Input maxLength={120} {...field('partner')} /></label>
      <label className="space-y-1 text-sm">Organization (optional, unverified)<Input maxLength={120} {...field('organization')} /></label>
      <label className="space-y-1 text-sm">Link to (optional)<select className={selectStyle} value={form.link_type} onChange={e => setForm(v => ({ ...v, link_type: e.target.value, link_id: '', link_name: '' }))}><option value="">No link</option><option value="project">Project</option><option value="mission">Mission</option></select></label>
      {form.link_type && <div className="space-y-1 sm:col-span-2">{form.link_id ? <div className="flex items-center gap-2 text-sm"><span>{form.link_name}</span><Button type="button" size="sm" variant="outline" onClick={() => setForm(v => ({ ...v, link_id: '', link_name: '' }))}>Change link</Button></div> : <VaultRecordPicker key={form.link_type} type={form.link_type === 'project' ? 'Project' : 'Mission'} onPick={row => setForm(v => ({ ...v, link_id: row.id, link_name: row.name }))} />}</div>}
      <label className="space-y-1 text-sm sm:col-span-2">Description<Textarea required maxLength={500} rows={3} {...field('description')} /></label>
      <div aria-live="polite" className="sm:col-span-2 text-sm"><p>{rate ? `${form.direction === 'given' ? 'Earn' : 'Spend'} ${credits(effect)} credits${minutes > 0 ? ` for ${hours(minutes)} logged hours` : ''}` : 'This log does not earn or spend time credits.'}</p>{deficit > 0 && <p className="mt-1 font-semibold">{policy.allow_negative ? `After saving, you’ll owe ${credits(deficit)} credits to the community.` : 'Not enough credits. A negative balance is not allowed.'}</p>}</div>
      <Button type="submit" disabled={busy || (!!form.link_type && !form.link_id) || (deficit > 0 && !policy.allow_negative)} className="sm:col-span-2">{busy ? 'Saving…' : 'Save time log'}</Button>
    </fieldset>
  </form>;
}