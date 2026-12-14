import { useEffect, useState } from 'react';
import { systemConfirm } from '@/components/system/systemDialogs.js';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SurfaceMedia } from '@/components/hero/SurfaceHeroLayer';
import SurfaceHeroLibrary from '@/components/hero/SurfaceHeroLibrary';
import CommandDeckHeroLibrary from '@/components/hero/CommandDeckHeroLibrary';
import SurfaceHeroOptions from '@/components/hero/SurfaceHeroOptions';
import SurfaceHeroQueue from '@/components/hero/SurfaceHeroQueue';
import SurfaceHeroImageUpload from '@/components/hero/SurfaceHeroImageUpload';
import { getSavedHeroes, heroDefaults, heroMedia, previewSurfaceHero, saveSurfaceHero } from '@/components/hero/surfaceHeroSettings';

const initial = surface => getSavedHeroes().surfaces?.[surface] || heroDefaults(surface);
export default function SurfaceHeroEditor({ request, targets, theme, close }) {
  const [start] = useState(() => {
    const config = initial(request.surface);
    if (!request.preset) return { config };
    const remaining = (config.images || []).filter(item => item.url !== request.preset.url);
    if (remaining.length >= 4) return { config: { ...config, mode: 'image' }, notice: 'The image carousel is full. Remove an item before adding another.' };
    return { config: { ...config, mode: 'image', enabled: true, images: [request.preset, ...remaining] }, preview: true };
  });
  const [surface, setSurface] = useState(request.surface), [draft, setDraft] = useState(start.config);
  const [dirty, setDirty] = useState(Boolean(start.preview)), [release, setRelease] = useState(Boolean(start.preview)), [confirm, setConfirm] = useState(false), [notice, setNotice] = useState(start.notice || '');
  const [uploading, setUploading] = useState(false);
  const media = heroMedia(draft), field = draft.mode === 'image' ? 'images' : 'videos';
  useEffect(() => {
    if (start.preview) previewSurfaceHero({ surfaces: { [request.surface]: start.config }, hidden: false });
    return () => previewSurfaceHero(null);
  }, [request.surface, start]);
  const change = (patch, show = false) => {
    const next = { ...draft, ...patch }; setDraft(next); setDirty(true); setNotice(''); setRelease(release || show);
    previewSurfaceHero({ surfaces: { [surface]: next }, ...((release || show) && { hidden: false }) });
  };
  function add(item, toggle = false, mode = draft.mode) {
    const targetField = mode === 'image' ? 'images' : 'videos';
    const queue = draft[targetField] || [];
    const matches = entry => (entry.file_uri || entry.url) === (item.file_uri || item.url);
    if (queue.some(matches)) {
      if (toggle) change({ mode, [targetField]: queue.filter(entry => !matches(entry)) });
      else setNotice('This item is already in the carousel.');
      return false;
    }
    if (queue.length >= 4) { setNotice(`The ${mode} carousel is full. Remove an item before adding another.`); return false; }
    change({ mode, [targetField]: [...queue, item], enabled: true }, true); return true;
  }
  const tryClose = () => { if (!uploading) { if (dirty) setConfirm(true); else close(); } };
  function save(clear = false) {
    try { saveSurfaceHero(surface, clear ? null : draft, !clear && release); close(); }
    catch { setConfirm(false); setNotice('Could not save your background. Check browser storage and try again.'); }
  }
  return <Dialog open onOpenChange={open => { if (!open) tryClose(); }}><DialogContent data-readable-surface overlayClassName="z-[10015] bg-black/25" onCloseAutoFocus={event => { if (request.trigger?.isConnected) { event.preventDefault(); request.trigger.focus(); } }} className="surface-hero-editor z-[10016] max-h-[88dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto p-4 sm:p-6">
    <div className="pr-8"><DialogTitle>Hero / Video Background</DialogTitle><DialogDescription>Choose a background for a page or workspace. Changes preview live and save in this browser.</DialogDescription></div>
    <fieldset disabled={uploading} className="min-w-0 space-y-3">
    <div className="grid gap-1 text-sm">
      <span>Surface</span>
      <Select value={surface} onValueChange={async next => {
        if (next === surface || (dirty && !await systemConfirm('Discard unsaved changes to this surface?'))) return;
        previewSurfaceHero(null); setSurface(next); setDraft(initial(next)); setDirty(false); setRelease(false); setConfirm(false); setNotice('');
      }}>
        <SelectTrigger aria-label="Surface"><SelectValue /></SelectTrigger>
        <SelectContent>{targets.map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
      </Select>
    </div>
    <div className="surface-hero-preview relative isolate aspect-[3/1] overflow-hidden rounded border bg-muted" aria-label="Background preview">{media.length ? <SurfaceMedia config={{ ...draft, muted: true }} className="absolute inset-0" theme={theme} /> : <p className="p-3 text-sm">No media selected</p>}</div>
    {surface === 'page:CommandDeck' && <CommandDeckHeroLibrary selected={draft.images || []} onSelect={item => add(item, true, 'image')} />}
    <SurfaceHeroOptions config={draft} update={change} page={surface !== 'dock' && surface !== 'sidebar'} />
    <SurfaceHeroQueue key={`${surface}:${field}`} config={draft} update={change} notice={setNotice} add={add} />
    <SurfaceHeroImageUpload full={(draft.images?.length || 0) >= 4} {...{ uploading, setUploading, add }} notice={setNotice} />
    {draft.mode === 'video' && <SurfaceHeroLibrary selected={media} toggle={item => add(item, true)} />}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    {confirm && <p role="alert" className="text-sm">Save or discard your changes before closing.</p>}
    <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
      {media[0]?.url && <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(media[0].url); setNotice('First media link copied.'); } catch { setNotice('Could not copy the link.'); } }}>Copy first media link</Button>}
      {getSavedHeroes().surfaces?.[surface] && <Button variant="outline" onClick={async () => { if (await systemConfirm('Remove this saved background configuration?')) save(true); }}>Clear configuration</Button>}
      <Button variant="outline" onClick={confirm ? close : tryClose}>{confirm ? 'Discard and close' : 'Cancel'}</Button><Button disabled={!dirty} onClick={() => save()}>Save</Button>
    </div>
    </fieldset>
  </DialogContent></Dialog>;
}