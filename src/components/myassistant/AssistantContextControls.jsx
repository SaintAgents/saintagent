import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';

export default function AssistantContextControls({ page, recordHint, selection, setSelection, file, setFile, disabled }) {
  const picker = useRef(null);
  const addSelection = () => {
    const selected = window.getSelection();
    if (selected?.anchorNode?.parentElement?.closest('main') && selected.focusNode?.parentElement?.closest('main')) setSelection(selected.toString().trim().slice(0, 3000));
  };
  return <div className="shrink-0 space-y-1 border-t px-3 py-2 text-xs">
    <div className="flex flex-wrap items-center gap-2">
      <span title="Each message includes the current page, visible interface labels, and available member context such as rank, GGG balance, profile and tour progress, active missions, and recent notification titles. No screenshots or form values are sent.">Page awareness: {page}{recordHint ? ' · record reference' : ''}</span>
      <Button type="button" size="sm" variant="ghost" disabled={disabled} onPointerDown={e => e.preventDefault()} onClick={addSelection}>Use selected page text</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={() => picker.current?.click()}>Attach private file</Button>
      <input hidden ref={picker} type="file" accept=".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp" onChange={e => { setFile(e.target.files?.[0] || null); e.target.value = ''; }} />
    </div>
    {selection && <div className="flex items-center gap-2"><details className="min-w-0 flex-1"><summary>Selected page text</summary><p className="max-h-20 overflow-auto whitespace-pre-wrap break-words">{selection}</p></details><Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={() => setSelection('')}>Remove</Button></div>}
    {file && <div className="flex items-center gap-2"><span className="min-w-0 truncate">{file.name} · analyzed when you send</span><Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={() => setFile(null)}>Remove</Button></div>}
  </div>;
}