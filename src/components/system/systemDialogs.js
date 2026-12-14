let queue = [];
let returnFocus;
let sequence = 0;
const listeners = new Set();
const emit = () => listeners.forEach(listener => listener());

function ask(kind, message) {
  return new Promise(resolve => {
    if (!queue.length && !returnFocus) returnFocus = document.activeElement;
    queue = [...queue, { id: ++sequence, kind, message, resolve }];
    emit();
  });
}

export const systemNotice = message => ask('notice', message);
export const systemError = message => ask('error', message);
export const systemConfirm = message => ask('confirm', message);
export const systemPrompt = message => ask('prompt', message);

export const currentSystemDialog = () => queue[0];
export const subscribeSystemDialogs = listener => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export function finishSystemDialog(dialog, value) {
  if (queue[0] !== dialog) return;
  queue = queue.slice(1);
  emit();
  dialog.resolve(value);
}
export function restoreSystemDialogFocus(event) {
  event.preventDefault();
  if (!queue.length) {
    if (returnFocus?.isConnected) returnFocus.focus();
    returnFocus = null;
  }
}