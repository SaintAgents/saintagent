import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function ConferenceDiagnostics({audio,speaker,playback}) {
  const [report,setReport] = useState(null), [checking,setChecking] = useState(false);
  const timer = useRef(null), active = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; clearTimeout(timer.current); }; }, []);
  async function run() {
    setChecking(true); setReport(null);
    try {
      const before = new Map((await audio.stats()).map(row => [row.seat,row]));
      if (!active.current) return;
      timer.current = setTimeout(async () => {
        try {
          const after = await audio.stats();
          if (active.current) setReport(after.filter(row => before.has(row.seat)).map(row => ({...row,
            received:Math.max(0,row.received - before.get(row.seat).received), sent:Math.max(0,row.sent - before.get(row.seat).sent),
            playing:!!playback.current.get(row.seat) && !playback.current.get(row.seat).paused && !playback.current.get(row.seat).muted
          })));
        } catch { if (active.current) setReport('Could not read audio statistics. Try again.'); }
        finally { if (active.current) setChecking(false); }
      }, 5000);
    } catch { if (active.current) { setReport('Could not read audio statistics. Try again.'); setChecking(false); } }
  }
  const label = {off:'Off',pending:'Requesting permission',waiting:'Waiting for permission',ready:'Ready',denied:'Permission denied',missing:'Not found',unavailable:'Unavailable'};
  return <details className="space-y-2 border-t pt-3 text-sm">
    <summary className="cursor-pointer font-semibold">Audio diagnostics</summary>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      <dt>Microphone</dt><dd>{label[audio.micStatus]}{audio.held ? ' · on hold' : audio.muted ? ' · muted' : ''}</dd>
      <dt>Speaker</dt><dd>{speaker ? 'Selected output device' : 'System default'}</dd>
      <dt>Audio connections</dt><dd>{audio.states.length ? audio.states.map((state,i) => `${i + 1}: ${state}`).join(' · ') : 'No peers connected'}</dd>
      <dt>Incoming tracks</dt><dd>{Object.keys(audio.streams).length}</dd>
    </dl>
    <Button variant="outline" disabled={checking || !audio.states.length} onClick={run}>{checking ? 'Checking audio for 5 seconds…' : 'Run audio check'}</Button>
    {typeof report === 'string' ? <p role="status">{report}</p> : report && (report.length ? <ul aria-label="Audio check results" className="space-y-1">{report.map((row,i) => <li key={row.seat}><strong>{audio.peers.find(peer => peer.seat === row.seat)?.name || `Participant ${i + 1}`}:</strong> {row.state}, {row.path} · {row.received} packets received / {row.sent} sent · {row.playing ? 'Playback playing' : 'Playback off'}{row.level === null ? '' : ` · Mic ${row.level > 0 ? 'signal detected' : 'silent at end of check'}`}</li>)}</ul> : <p role="status">No peer stayed connected throughout the check.</p>)}
    <p className="text-muted-foreground">Direct WebRTC is used without a relay. Calls may not connect on some VPNs, corporate networks, or firewalls.</p>
  </details>;
}