import React from 'react';

export default function LedgerDocRefs({ value, demo }) {
  const refs = String(value || '').split(/\r?\n/).map(v => v.trim()).filter(Boolean);
  if (!refs.length) return '—';
  return <>{refs.map((ref, i) => {
    let href;
    if (!demo && /^https?:\/\//i.test(ref)) {
      try {
        const url = new URL(ref);
        if (url.origin === window.location.origin && url.pathname === '/DocumentVault') href = `${url.pathname}${url.search}${url.hash}`;
        if (url.protocol === 'https:' && !url.username && !url.password && ['docs.google.com', 'drive.google.com'].includes(url.hostname) && /^\/(?:file\/d\/|drive\/folders\/|(?:document|spreadsheets|presentation)\/d\/)/.test(url.pathname)) href = url.href;
      } catch { /* Leave unrecognized references as text. */ }
    } else if (!demo && /^\/DocumentVault(?:[?#]|$)/.test(ref)) href = ref;
    return <React.Fragment key={i}>{i > 0 && <br />}{href ? <a className="underline" href={href} target="_blank" rel="noopener noreferrer">{ref}</a> : ref}</React.Fragment>;
  })}</>;
}