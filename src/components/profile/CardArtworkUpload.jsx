import { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const formats = ['image/png', 'image/jpeg', 'image/webp'];
export default function CardArtworkUpload({ onSave, scan = false, hasScan = false }) {
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  async function upload(event) {
    event.preventDefault();
    if (!file || busy) return;
    if (!formats.includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
      setStatus('Choose a PNG, JPEG, or WebP image up to 10 MB.'); return;
    }
    setBusy(true); setStatus('');
    try {
      const result = await (share ? base44.integrations.Core.UploadPublicFile({ file }) : base44.integrations.Core.UploadPrivateFile({ file }));
      const reference = share ? result.file_url : result.file_uri;
      if (!reference) throw new Error('Upload failed');
      const fields = scan ? ['card_scan_url', 'card_scan_uri'] : ['digital_art_url', 'digital_art_uri'];
      await onSave({ [fields[0]]: share ? reference : '', [fields[1]]: share ? '' : reference });
      input.current.value = ''; setFile(null); setStatus(scan ? 'Your scanned card is now in use.' : 'Artwork saved to your digital card.');
    } catch { setStatus(scan ? 'Could not save the scan. Please try again.' : 'Could not save the artwork. Please try again.'); }
    finally { setBusy(false); }
  }
  async function restore() {
    setBusy(true); setStatus('');
    try { await onSave({ card_scan_url: '', card_scan_uri: '' }); setStatus('Standard digital card restored.'); }
    catch { setStatus('Could not restore the standard card. Please try again.'); }
    finally { setBusy(false); }
  }
  return <form onSubmit={upload} className="space-y-3 rounded-xl border bg-card p-4 text-card-foreground">
    <h2 className="font-semibold">{scan ? 'Use a scanned business card' : 'Upload your own artwork'}</h2>
    <p className="text-sm text-muted-foreground">{scan ? 'Replace the standard card with an image of your printed card. Your existing card design is kept so you can switch back.' : 'Private artwork appears on your own preview and downloads, not on your public card.'} PNG, JPEG, or WebP up to 10 MB.</p>
    <label className="block text-sm">{scan ? 'Scanned card image' : 'Artwork image'}<Input ref={input} type="file" accept={formats.join(',')} disabled={busy} onChange={event => { setFile(event.target.files?.[0] || null); setStatus(''); }} /></label>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={share} disabled={busy} onChange={event => setShare(event.target.checked)} />{scan ? 'Show this scan on my public card (anyone with the permanent image link can see everything printed on it)' : 'Share artwork on my public card (anyone with the image link can open it)'}</label>
    <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || !file}>{busy ? 'Saving…' : scan ? (hasScan ? 'Replace scan' : 'Use scanned card') : 'Upload and use on card'}</Button>{scan && hasScan && <Button type="button" variant="outline" disabled={busy} onClick={restore}>Use standard card</Button>}</div>
    {status && <p className="text-sm" role="status">{status}</p>}
  </form>;
}