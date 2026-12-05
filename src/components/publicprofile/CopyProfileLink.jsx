import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { memberProfileShareUrl } from '@/components/publicprofile/publicLinks';

export default function CopyProfileLink({ memberId }) {
  const [status, setStatus] = useState('');
  const url = memberProfileShareUrl(memberId);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }
  return <div className="space-y-2 text-center">
    <Button type="button" variant="outline" onClick={copy}>Copy profile link</Button>
    {status === 'copied' && <p role="status" className="text-sm">Profile link copied.</p>}
    {status === 'manual' && <label className="block text-sm">Copy this profile link manually
      <input readOnly value={url} onFocus={event => event.target.select()} className="mt-1 w-full rounded-md border bg-background p-2 text-foreground" />
    </label>}
  </div>;
}