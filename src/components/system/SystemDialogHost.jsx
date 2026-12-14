import React, { useRef, useSyncExternalStore } from 'react';
import { Content } from '@radix-ui/react-alert-dialog';
import { CircleAlert, Info, MessageSquare, ShieldQuestion } from 'lucide-react';
import { AlertDialog, AlertDialogCancel, AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { currentSystemDialog, finishSystemDialog, restoreSystemDialogFocus, subscribeSystemDialogs } from '@/components/system/systemDialogs.js';
import '@/components/system/systemDialogTheme.css';

const styles = {
  notice: ['Notice', Info], error: ['Something needs attention', CircleAlert],
  confirm: ['Confirm action', ShieldQuestion], prompt: ['More information needed', MessageSquare],
};

export default function SystemDialogHost() {
  const dialog = useSyncExternalStore(subscribeSystemDialogs, currentSystemDialog);
  const field = useRef(null);
  if (!dialog) return null;
  const [title, Icon] = styles[dialog.kind];
  const prompt = dialog.kind === 'prompt', confirm = dialog.kind === 'confirm';
  const cancel = () => finishSystemDialog(dialog, prompt ? null : false);
  const submit = event => {
    event.preventDefault();
    if (prompt && !field.current?.value.trim()) { field.current?.focus(); return; }
    finishSystemDialog(dialog, prompt ? field.current.value : true);
  };
  return <AlertDialog key={dialog.id} open onOpenChange={open => { if (!open) cancel(); }}><AlertDialogPortal>
    <AlertDialogOverlay data-system-overlay />
    <Content data-system-dialog data-kind={dialog.kind} data-dark-contrast onCloseAutoFocus={restoreSystemDialogFocus} onOpenAutoFocus={event => { if (prompt) { event.preventDefault(); field.current?.focus(); } }}>
      <form className="grid gap-4" onSubmit={submit}>
        <div className="flex items-start gap-3">
          <div data-system-dialog-icon className="grid size-10 shrink-0 place-items-center rounded-md" aria-hidden="true"><Icon size={20} /></div>
          <div className="min-w-0 space-y-1">
            <AlertDialogTitle className="font-heading">{title}</AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-wrap break-words leading-relaxed">{dialog.message}</AlertDialogDescription>
          </div>
        </div>
        {prompt && <Input ref={field} required aria-label={dialog.message} />}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel type="button" className="mt-0">{prompt || confirm ? 'Cancel' : 'OK'}</AlertDialogCancel>
          {(prompt || confirm) && <Button type="submit">Continue</Button>}
        </div>
      </form>
    </Content>
  </AlertDialogPortal></AlertDialog>;
}