export function printAssistantReply(text) {
  const frame = document.createElement('iframe');
  frame.title = 'Assistant reply print view';
  frame.className = 'fixed bottom-0 right-0 size-0 border-0';
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc?.body) { frame.remove(); return false; }
  doc.title = 'SaintAgent Assistant Reply';
  const body = doc.createElement('pre');
  body.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;font:11pt/1.55 system-ui,sans-serif';
  body.textContent = text;
  doc.body.append(body);
  try {
    frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
    frame.contentWindow.focus();
    frame.contentWindow.print();
    return true;
  } catch { frame.remove(); return false; }
}