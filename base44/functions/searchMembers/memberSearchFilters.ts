const text = value => typeof value === 'string' ? value.trim().slice(0, 100) : '';
const regex = value => ({ $regex: `(?i)${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` });
const discoverableLocation = { 'visibility_settings.show_location': { $ne: false } };
const dateValue = value => Number.isFinite(Date.parse(text(value))) ? new Date(value).toISOString() : '';

// Counts are nonnegative integers. Missing counters count as zero, as in the previous UI.
const maxCount = (field, max) => ({ $or: [{ [field]: { $lte: max } }, { [field]: { $exists: false } }] });
const atMost = max => ({ $or: Array.from({ length: max + 1 }, (_, n) => ({ $and: [
  n === 0 ? maxCount('follower_count', 0) : { follower_count: n }, maxCount('following_count', max - n),
] })) });

export function memberSearchQuery(body) {
  const clauses = [
    { $or: [{ profile_visibility: { $in: ['public', 'members_only'] } }, { profile_visibility: { $exists: false } }] },
    { 'visibility_settings.show_in_search': { $ne: false } },
  ];
  if (body.id) return { $and: [...clauses, { id: body.id }] };
  const term = text(body.search).replace(/^@/, '');
  if (term && !/^(members?|people)$/i.test(text(body.search))) {
    clauses.push({ $or: ['display_name', 'handle', 'alias', 'sa_number'].map(field => ({ [field]: regex(term) })) });
  }
  const f = body.filters ?? {};
  for (const key of ['location', 'region']) {
    const value = text(f[key]);
    if (value && value !== 'any' && value !== 'all') clauses.push(discoverableLocation, { $or: [{ location: regex(value) }, { region: regex(value) }] });
  }
  for (const [key, field] of [['rank', 'rank_code'], ['status', 'status']]) {
    const value = text(f[key]);
    if (value && value !== 'any') clauses.push({ [field]: value });
  }
  const skills = Array.isArray(f.skills) ? f.skills.slice(0, 20).map(text).filter(Boolean) : [];
  if (skills.length) clauses.push({ 'visibility_settings.show_skills': { $ne: false } }, { $or: skills.map(skill => ({ skills: regex(skill) })) });
  const from = dateValue(f.dateFrom), to = dateValue(f.dateTo);
  if (from || to) clauses.push({ created_date: { ...(from && { $gte: from }), ...(to && { $lte: to }) } });
  const level = text(f.engagementLevel);
  if (level === 'beginner') clauses.push(atMost(10));
  if (level === 'active') clauses.push(atMost(50), { $nor: [atMost(10)] });
  if (level === 'engaged') clauses.push(atMost(100), { $nor: [atMost(50)] });
  if (level === 'power') clauses.push({ $nor: [atMost(100)] });
  return { $and: clauses };
}

export function memberSearchSort({ sortBy, sortOrder }) {
  if (!['display_name', 'follower_count', 'rank_points', 'created_date', 'updated_date'].includes(sortBy)) return '-created_date';
  return `${sortOrder === 'asc' ? '' : '-'}${sortBy}`;
}

export function memberSummary(row) {
  return { id: row.id, display_name: row.display_name || row.handle || 'SaintAgent member', handle: row.handle, avatar_url: row.avatar_url,
    location: row.visibility_settings?.show_location !== false ? row.location : undefined, rank_code: row.rank_code,
    follower_count: row.follower_count, sa_number: row.sa_number };
}