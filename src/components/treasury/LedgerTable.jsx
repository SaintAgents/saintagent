import React from 'react';

export default function LedgerTable({ headers, rows, totals, empty = 'No records yet.' }) {
  return <div className="overflow-x-auto border border-border bg-card">
    <table className="w-full border-collapse text-left text-sm">
      <thead className="border-b border-border bg-muted">
        <tr>{headers.map(label => <th key={label} scope="col" className="px-3 py-3 font-semibold">{label}</th>)}</tr>
      </thead>
      <tbody>{rows.length ? rows.map(({ id, cells }) => <tr key={id} className="border-b border-border last:border-b-0 even:bg-muted/40">
        {cells.map((cell, i) => <td key={i} className="px-3 py-2 align-top tabular-nums">{cell ?? '—'}</td>)}
      </tr>) : <tr><td colSpan={headers.length} className="px-3 py-6 text-muted-foreground">{empty}</td></tr>}</tbody>
      {totals && <tfoot className="border-t-2 border-border bg-muted font-semibold"><tr>{totals.map((cell, i) => <td key={i} className="px-3 py-3 tabular-nums">{cell}</td>)}</tr></tfoot>}
    </table>
  </div>;
}