import { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import BetaTestScreenshot from '@/components/feedback/BetaTestScreenshot';

export default function BetaTestItemEditor({ item, entry, save, saving }) {
  const [notes, setNotes] = useState(entry.notes || '');
  const [file, setFile] = useState(null);
  const [remove, setRemove] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState(null);
  const input = useRef(null), request = useRef(null);
  const busy = saving || working;
  async function submit(alert) {
    setMessage(null);
    if (alert && !notes.trim()) { setMessage({ error: true, text: 'Add a note before alerting reviewers.' }); return; }
    setWorking(true);
    try {
      let screenshot_uri = remove ? '' : entry.screenshot_uri || '';
      if (file) ({ file_uri: screenshot_uri } = await base44.integrations.Core.UploadPrivateFile({ file }));
      await save(item.id, { notes: notes.trim(), screenshot_uri });
      setFile(null); setRemove(false);
      if (input.current) input.current.value = '';
      if (alert) {
        request.current ||= crypto.randomUUID();
        await base44.functions.invoke('alertBetaTestReviewers', { checkId: item.id, pageLabel: item.reportLabel || item.label, requestKey: request.current });
        request.current = null;
      }
      setMessage({ text: alert ? 'Report sent to admins and coordinators.' : 'Notes saved.' });
    } catch (error) { setMessage({ error: true, text: error?.response?.data?.error || 'Could not finish. Please try again.' }); }
    finally { setWorking(false); }
  }
  return <div className="space-y-3 border-t py-3">
    <label className="block space-y-1 text-sm font-medium">Notes for {item.label}<Textarea value={notes} maxLength={3000} rows={3} disabled={busy} onChange={event => { setNotes(event.target.value); request.current = null; }} placeholder="What did you expect, and what actually happened?" /></label>
    <label className="block space-y-1 text-sm font-medium">Screenshot <span className="text-muted-foreground">(optional, private)</span><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="block w-full text-sm" disabled={busy} onChange={event => { const selected = event.target.files?.[0]; request.current = null; setMessage(null); if (selected && (!['image/png','image/jpeg','image/webp'].includes(selected.type) || selected.size > 10 * 1024 * 1024)) { event.target.value = ''; setFile(null); setMessage({ error: true, text: 'Choose a PNG, JPEG, or WebP image up to 10 MB.' }); } else setFile(selected || null); }} /></label>
    {entry.screenshot_uri && !remove && <div className="flex flex-wrap items-start gap-2"><BetaTestScreenshot uri={entry.screenshot_uri} /><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setRemove(true); request.current = null; }}>Remove screenshot</Button></div>}
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => submit(false)}>Save notes</Button><Button type="button" disabled={busy} onClick={() => submit(true)}>Alert admin & coordinator</Button>{working && <span role="status" className="self-center text-sm">Working…</span>}</div>
    {message && <p role={message.error ? 'alert' : 'status'} className="text-sm">{message.text}</p>}
  </div>;
}