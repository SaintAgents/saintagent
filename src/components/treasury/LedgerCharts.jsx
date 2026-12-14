import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { money } from '@/components/treasury/ledgerData';

const fills = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--primary)', 'var(--muted-foreground)', 'var(--sidebar-accent)'].map(token => `hsl(${token})`);
const formatValue = dollars => money(dollars * 100);

export default function LedgerCharts({ projects }) {
  if (!projects.length) return null;
  const data = projects.map(p => ({ code: p.code, name: p.name, allocated: p.budget_cents / 100, actual: p.spend / 100 }));
  return <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
    <section className="border bg-card p-5">
      <h2 className="mb-4 font-semibold">Allocated budget vs. actual expenses</h2>
      <div className="h-72 min-w-0" role="img" aria-label="Budget and expense comparison; values are also in the summary table.">
        <ResponsiveContainer><BarChart data={data} margin={{ right: 12 }}>
          <CartesianGrid stroke="hsl(var(--border))" vertical={false} /><XAxis dataKey="code" tick={{ fill: 'hsl(var(--foreground))', fontSize: 11 }} />
          <YAxis width={56} tick={{ fill: 'hsl(var(--foreground))', fontSize: 11 }} tickFormatter={n => `$${new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n)}`} />
          <Tooltip labelFormatter={code => data.find(p => p.code === code)?.name ?? code} formatter={formatValue} contentStyle={{ background: 'hsl(var(--popover))', color: 'hsl(var(--popover-foreground))' }} />
          <Legend /><Bar dataKey="allocated" name="Allocated budget" fill={fills[0]} /><Bar dataKey="actual" name="Actual expenses" fill={fills[3]} />
        </BarChart></ResponsiveContainer>
      </div>
    </section>
    <section className="border bg-card p-5">
      <h2 className="mb-4 font-semibold">Operating budget allocation share</h2>
      {data.some(p => p.allocated > 0) ? <div className="h-72 min-w-0" role="img" aria-label="Budget allocation share; values are also in the summary table.">
        <ResponsiveContainer><PieChart><Pie data={data.filter(p => p.allocated > 0)} nameKey="name" dataKey="allocated" innerRadius="42%" outerRadius="76%">
          {data.filter(p => p.allocated > 0).map(p => <Cell key={p.code} fill={fills[data.indexOf(p) % fills.length]} />)}
        </Pie><Tooltip formatter={formatValue} contentStyle={{ background: 'hsl(var(--popover))' }} /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer>
      </div> : <p className="text-sm text-muted-foreground">No funds allocated yet.</p>}
    </section>
  </div>;
}