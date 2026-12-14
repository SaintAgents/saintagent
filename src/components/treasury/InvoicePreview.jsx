import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { money } from '@/components/treasury/ledgerData';

export default function InvoicePreview({ invoice, demo, printable = true }) {
  const content = useRef(null);
  const [printError, setPrintError] = React.useState(false);
  const print = () => {
    const frame = document.createElement('iframe');
    frame.title = 'Invoice print document';
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
    document.body.append(frame);
    const doc = frame.contentDocument;
    if (!doc?.body || !frame.contentWindow) { frame.remove(); setPrintError(true); return; }
    doc.title = invoice.invoice_number || 'Invoice preview';
    const style = doc.createElement('style');
    style.textContent = 'body{font:14px system-ui,sans-serif;color:#202530;margin:36px}h2{margin:0}p{margin:6px 0}table{width:100%;border-collapse:collapse;margin:20px 0}td,th{padding:8px;border-bottom:1px solid #aaa;text-align:left;overflow-wrap:anywhere}dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 12px}dd{margin:0}tr{break-inside:avoid} .whitespace-pre-wrap{white-space:pre-wrap}';
    doc.head.append(style);
    doc.body.append(content.current.cloneNode(true));
    try { frame.contentWindow.focus(); frame.contentWindow.print(); setPrintError(false); }
    catch { setPrintError(true); }
    finally { setTimeout(() => frame.remove(), 60000); }
  };
  return <div className="space-y-3">
    <article ref={content} className="space-y-3 border border-border bg-card px-4 py-4 text-sm break-words">
      <h2 className="font-heading text-xl font-semibold">{invoice.issuer}</h2>
      <p>{demo ? 'DEMO · Not a real invoice' : invoice.invoice_number ? 'Invoice' : 'DRAFT · Not issued'} · {invoice.invoice_number || 'Preview'}</p>
      <p><strong>Bill to:</strong> {invoice.client_name}{invoice.client_email && ` · ${invoice.client_email}`}</p>
      <p><strong>Issued:</strong> {invoice.issue_date} · <strong>Due:</strong> {invoice.due_date} · {invoice.terms}</p>
      <table className="w-full border-collapse text-left"><thead><tr>{['Description', 'Qty', 'Unit price', 'Total'].map(label => <th key={label} className="border-b py-2">{label}</th>)}</tr></thead>
        <tbody>{invoice.line_items.map((line, i) => <tr key={i}>{[line.description, line.quantity, money(line.unit_cents), money(line.line_cents)].map((value, j) => <td key={j} className="border-b py-2 align-top">{value}</td>)}</tr>)}</tbody></table>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4"><dt>Total (USD)</dt><dd>{money(invoice.total_cents)}</dd><dt>Paid</dt><dd>{money(invoice.total_cents - invoice.balance_cents)}</dd><dt className="font-semibold">Balance due</dt><dd className="font-semibold">{money(invoice.balance_cents)}</dd></dl>
      {invoice.notes && <p className="whitespace-pre-wrap">{invoice.notes}</p>}
    </article>
    {printable && <Button type="button" variant="outline" onClick={print}>Print / Save as PDF</Button>}
    {printError && <p role="alert">Printing is unavailable in this browser.</p>}
  </div>;
}