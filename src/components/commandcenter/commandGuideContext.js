const clip = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const privateSubjects = new Set(['contacts', 'followups']);
const contextualNotes = new Set(['projects','priorities','impact','circles','watch','research']);

export function commandGuideSnapshot(source, result) {
  const rows = result.data?.rows;
  const privatePeople = privateSubjects.has(source.id);
  return {
    title: source.label, description: source.source,
    metric: source.metric || (source.id === 'activity' ? 'Unread notifications' : ''),
    total: result.data?.total ?? null,
    checkedAt: result.dataUpdatedAt ? new Date(result.dataUpdatedAt).toISOString() : null,
    coverage: !rows ? 'Records unavailable' : result.data.more ? 'Partial list; more records exist' : 'Available card records',
    rows: (rows || []).slice(0, 8).map((row, i) => ({
      label: privatePeople ? `${source.id === 'followups' ? 'Follow-up' : 'Contact'} ${i + 1}` : clip(row.label, 160) || 'Untitled record',
      date: clip(row.date, 40),
      detail: contextualNotes.has(source.id) ? clip(row.note, 240) : '',
      link: row.link || source.path,
    })),
  };
}