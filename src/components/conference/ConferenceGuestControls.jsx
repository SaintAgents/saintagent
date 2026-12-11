import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ConferenceGuestControls({code, link, send, setNotice}) {
  const [password,setPassword] = useState('');
  const url = link?.token ? new URL(`/JoinCall/${code}#${link.token}`, window.location.origin).href : '';
  return <details className="space-y-2 border-t pt-3">
    <summary className="cursor-pointer text-sm font-semibold">Guest invitation</summary>
    <p className="text-sm">Guests don’t need an account. Links expire after one hour or when the call ends.</p>
    <form className="flex flex-wrap items-end gap-2" onSubmit={e => {e.preventDefault(); send({type:'guest-link',password}); setPassword('');}}>
      <label className="grid gap-1 text-sm">Optional call password<Input type="password" autoComplete="new-password" maxLength={128} value={password} onChange={e => setPassword(e.target.value)} /></label>
      <Button type="submit" variant="outline">{link ? 'Replace guest link' : 'Create guest link'}</Button>
    </form>
    {link && <div className="flex flex-wrap items-center gap-2">
      {url && <><Input aria-label="Guest invitation link" className="min-w-0 flex-1" readOnly value={url} onFocus={e => e.target.select()} /><Button variant="outline" onClick={async () => {try {await navigator.clipboard.writeText(url); setNotice('Guest link copied.');} catch {setNotice('Select the link field to copy it manually.');}}}>Copy guest link</Button></>}
      <Button variant="outline" onClick={() => {send({type:'guest-revoke'});}}>Revoke guest link</Button>
    </div>}
  </details>;
}