import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ledgerKey, tableField } from '@/components/treasury/ledgerData';

export default function LedgerEditor({ title, description, fields, record, entity, onClose, refreshKey = ledgerKey }) {
  const client = useQueryClient();
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: values => record?.id ? entity.update(record.id, values) : entity.create(values),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: refreshKey }); window.base44NativeBridge?.haptics?.notification('success'); onClose(); },
    onError: error => { setError(error?.response?.data?.error || 'Could not save. Your changes are still here; please try again.'); window.base44NativeBridge?.haptics?.notification('error'); },
  });
  function submit(event) {
    event.preventDefault();
    setError('');
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries(fields.map(({ key, amount }) => {
      const value = String(data.get(key) ?? '').trim();
      return [key, amount ? Math.round(Number(value) * 100) : value];
    }));
    if (fields.some(field => field.required && values[field.key] === '')) { setError('Complete the required fields.'); return; }
    save.mutate(values);
  }
  return <Dialog open onOpenChange={open => { if (!open && !save.isPending) onClose(); }}>
    <DialogContent data-dark-contrast className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
      <form className="grid gap-3" onSubmit={submit}>
        {fields.map(({ key, label, options, amount, type = 'text', required, maxLength, min, max, multiline }) => {
          const value = record?.[key];
          const props = { name: key, className: tableField, defaultValue: amount && value != null ? value / 100 : value ?? '', required, maxLength, disabled: save.isPending };
          return <label className="grid gap-1 text-sm font-medium" key={key}>{label}
            {options ? <select {...props}><option value="" disabled>Choose {label.toLowerCase()}</option>{options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
              : multiline ? <textarea {...props} rows={3} /> : <input {...props} type={amount ? 'number' : type} min={min} max={amount ? 1000000000000 : max} step={amount ? '.01' : undefined} />}
          </label>;
        })}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>Cancel</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}