import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip } from 'lucide-react';
import { acceptedAssistantFiles } from '@/components/myassistant/assistantAttachments';

export default function AssistantContextControls({ page, recordHint, selection, setSelection, files, addFiles, removeFile, disabled }) {
  const picker = useRef(null);
  const addSelection = () => {
    const selected = window.getSelection();
    if (selected?.anchorNode?.parentElement?.closest('main') && selected.focusNode?.parentElement?.closest('main')) setSelection(selected.toString().trim().slice(0, 3000));
  };
  return <div className="shrink-0 space-y-1 border-t px-3 py-2 text-xs">
    <div className="flex flex-wrap items-center gap-2">
      <span title="Messages include the current page and visible interface labels. You can control whether a member snapshot is included in Assistant Setup. Screenshots are only shared if you attach them.">Page awareness: {page}{recordHint ? ' · record reference' : ''}</span>
      <Button type="button" size="sm" variant="ghost" disabled={disabled} onPointerDown={e => e.preventDefault()} onClick={addSelection}>Use selected page text</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={() => picker.current?.click()} title="Up to 10 files, 20 MB each"><Paperclip />Attach files</Button>
      <input hidden ref={picker} type="file" multiple accept={acceptedAssistantFiles} onChange={e => { addFiles(Array.from(e.target.files)); e.target.value = ''; }} />
    </div>
    {selection && <div className="flex items-center gap-2"><details className="min-w-0 flex-1"><summary>Selected page text</summary><p className="max-h-20 overflow-auto whitespace-pre-wrap break-words">{selection}</p></details><Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={() => setSelection('')}>Remove</Button></div>}
    {!!files.length && <ul className="max-h-20 overflow-y-auto">{files.map((file, index) => <li key={`${index}:${file.name}`} className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate">{file.name}</span><Button type="button" size="sm" variant="ghost" disabled={disabled} aria-label={`Remove ${file.name}`} onClick={() => removeFile(index)}>Remove</Button></li>)}</ul>}
  </div>;
}