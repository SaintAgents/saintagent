import { useCallback, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ConferenceAudioPanel from '@/components/conference/ConferenceAudioPanel';

export default function JoinCall() {
  const {code} = useParams();
  const {hash} = useLocation();
  const token = hash.slice(1);
  const valid = /^[0-9a-f-]{36}$/i.test(code || '') && /^[0-9a-f]{64}$/.test(token);
  const [name,setName] = useState(''), [password,setPassword] = useState(''), [guest,setGuest] = useState(null);
  const [notice,setNotice] = useState('');
  const info = useQuery({queryKey:['guest-conference',code,token],enabled:valid,queryFn:() => base44.actors.ConferenceSignal(code).guestInfo({token}),retry:false,refetchOnWindowFocus:false,refetchOnReconnect:false});
  const finish = useCallback(text => { setGuest(null); setPassword(''); setNotice(text || 'You left the call.'); }, []);
  return <main className="min-h-screen bg-background px-4 py-12 text-foreground">
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="font-heading text-2xl font-bold">Join a SaintAgent call</h1>
      {notice && <p role="status">{notice}</p>}
      {guest ? <ConferenceAudioPanel call={{code,title:info.data.title}} guest={guest} onEnd={finish} /> :
        valid && info.isPending ? <p role="status">Checking invitation…</p> : info.isError ? <p role="alert">Could not check this invitation. <Button variant="link" onClick={() => info.refetch()}>Retry</Button></p> :
        !valid || !info.data?.available ? <p>This guest invitation is invalid, expired, or the call has ended.</p> :
        <form className="space-y-4 rounded-xl border bg-card p-4" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; setNotice(''); setGuest({token,name:name.trim(),password}); }}>
          <h2 className="text-lg font-semibold">{info.data.title}</h2>
          <p className="text-sm text-muted-foreground">Join as a guest without creating an account.</p>
          <label className="grid gap-1 text-sm">Display name<Input required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
          {info.data.passwordRequired && <label className="grid gap-1 text-sm">Call password<Input required type="password" autoComplete="off" maxLength={128} value={password} onChange={e => setPassword(e.target.value)} /></label>}
          <Button type="submit" disabled={!name.trim()}>Join audio</Button>
        </form>}
    </div>
  </main>;
}