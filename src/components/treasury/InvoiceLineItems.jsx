import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cents } from '@/components/treasury/invoiceData';
import { money } from '@/components/treasury/ledgerData';

export const emptyLine = () => ({ id: crypto.randomUUID(), description: '', quantity: '1', price: '' });
export default function InvoiceLineItems({ lines, setLines }) {
  const set = (id, key, value) => setLines(list => list.map(line => line.id === id ? { ...line, [key]: value } : line));
  return <fieldset className="space-y-3 border border-border px-4 py-3">
    <legend className="font-semibold">Line items</legend>
    {lines.map((line, i) => <div key={line.id} className="grid gap-2 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-end">
      <label className="space-y-1 text-sm">Description<Input aria-label={`Item ${i + 1} description`} required maxLength={200} value={line.description} onChange={e => set(line.id, 'description', e.target.value)} /></label>
      <label className="space-y-1 text-sm">Qty<Input aria-label={`Item ${i + 1} quantity`} required type="number" min="1" max="1000000" value={line.quantity} onChange={e => set(line.id, 'quantity', e.target.value)} /></label>
      <label className="space-y-1 text-sm">Unit price (USD)<Input aria-label={`Item ${i + 1} unit price`} required type="number" min="0" step="0.01" value={line.price} onChange={e => set(line.id, 'price', e.target.value)} /></label>
      <div className="flex items-center gap-2 text-sm"><span>{money((cents(line.price) || 0) * Number(line.quantity))}</span><Button type="button" size="sm" variant="outline" disabled={lines.length === 1} onClick={() => setLines(list => list.filter(item => item.id !== line.id))} aria-label={`Remove item ${i + 1}`}>Remove</Button></div>
    </div>)}
    <Button type="button" variant="outline" size="sm" disabled={lines.length >= 25} onClick={() => setLines(list => [...list, emptyLine()])}>Add line item</Button>
  </fieldset>;
}