import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import GuideResult from '@/components/guide/GuideResult';
import { runGuide } from '@/components/guide/guideEngine';
import { commandDate } from '@/components/commandcenter/useCommandOverview';

export default function GuideCommandReview({ snapshots, initialQuestion }) {
  const { user } = useAuth();
  const [question, setQuestion] = useState(initialQuestion);
  const heading = useRef(null), started = useRef(false);
  const { mutate, isPending, isError, isSuccess, submittedAt, data } = useMutation({ mutationFn: runGuide });
  const title = snapshots.length === 1 ? snapshots[0].title : 'Daily Briefing';
  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (!user?.id || started.current) return;
    started.current = true;
    mutate({ objective: initialQuestion, commandReview: snapshots });
  }, [initialQuestion, mutate, snapshots, user?.id]);
  return <section data-readable-surface className="space-y-4 rounded-2xl border p-4 sm:p-6" aria-labelledby="guide-command-review">
    <div><h2 id="guide-command-review" ref={heading} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold">Guide review: {title}</h2>
      <p className="text-sm text-muted-foreground">My Guide uses the records from your card to draft questions and next steps. Nothing is changed automatically.</p></div>
    <details className="rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Card context used</summary>
      {snapshots.map(snapshot => <div className="mt-3 space-y-1" key={snapshot.title}>
        <h3 className="font-semibold">{snapshot.title}</h3>
        <p>{snapshot.description}{snapshot.total != null && ` · ${snapshot.total} ${snapshot.metric.toLowerCase()}`}</p>
        <p>{snapshot.coverage}{snapshot.checkedAt && ` · Checked ${commandDate(snapshot.checkedAt)}`}</p>
        {snapshot.rows.length ? <ul className="list-disc space-y-1 pl-5">{snapshot.rows.map((row, i) => <li key={i}><Link className="underline underline-offset-2" to={row.link}>{row.label}</Link>{row.date && ` · ${commandDate(row.date)}`}{row.detail && ` · ${row.detail}`}</li>)}</ul> : <p>No records were included.</p>}
      </div>)}
    </details>
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (user?.id && !isPending && question.trim().length >= 3) mutate({ objective: question.trim(), commandReview: snapshots }); }}>
      <label className="text-sm font-semibold" htmlFor="command-review-question">What should My Guide focus on?</label>
      <Textarea id="command-review-question" value={question} maxLength={400} rows={2} onChange={e => setQuestion(e.target.value)} disabled={isPending} />
      <Button type="submit" disabled={isPending || !user?.id || question.trim().length < 3}>{isPending ? 'Reviewing card…' : isError ? 'Retry review' : 'Run review'}</Button>
    </form>
    {isPending && <p role="status" className="text-sm">Looking for priorities, trade-offs, and questions worth asking…</p>}
    {isError && <p role="alert" className="text-sm">My Guide couldn’t complete the review. Your card context is still loaded; try again.</p>}
    {isSuccess && <GuideResult key={submittedAt} result={data} userId={user.id} />}
    <Link className="inline-block text-sm underline underline-offset-2" to="/MyCommandCenter">Back to My Command Center</Link>
  </section>;
}