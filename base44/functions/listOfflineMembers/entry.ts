import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const text = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 100) : '';
const regex = (value: string, prefix = '') => ({ $regex: `(?i)${prefix}${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` });

export default async function(req: Request): Promise<Response> {
  try {
    const api = createClientFromRequest(req);
    const user = await api.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: 'Sign-in required' }, { status: 401 });
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return Response.json({ error: 'Invalid request' }, { status: 400 });
    const db = api.asServiceRole.entities;
    const cutoff = new Date(Date.now() - 10 * 60_000).toISOString();
    const active = new Set([user.email, user.id]);
    let presenceCursor;
    do {
      const page = await db.LiveStatus.filter({ last_heartbeat: { $gt: cutoff }, status: { $ne: 'offline' } }, { limit: 200, cursor: presenceCursor, fields: ['user_id'] });
      for (const row of page.items) if (row.user_id && !/demo|saintagents\.app/i.test(row.user_id)) active.add(row.user_id);
      presenceCursor = page.has_more ? page.next_cursor : undefined;
    } while (presenceCursor);

    const clauses: object[] = [
      { $or: [{ profile_visibility: { $in: ['public', 'members_only'] } }, { profile_visibility: { $exists: false } }] },
      { 'visibility_settings.show_in_search': { $ne: false } },
      { user_id: body.presence === 'online' ? { $in: [...active] } : { $exists: true, $nin: [...active, ''] } },
    ];
    const rawSearch = text(body.search);
    const search = rawSearch.replace(/^@/, '');
    if (search) {
      const matches: object[] = rawSearch.startsWith('@') ? [{ handle: regex(search, '^') }] : [
        { display_name: regex(search, '(?:^|[\\s-])') }, { alias: regex(search, '(?:^|[\\s-])') },
        { handle: regex(search, '^') },
      ];
      const number = search.replace(/^sa#\s*/i, '');
      if (!rawSearch.startsWith('@') && /^\d+$/.test(number)) matches.push({ sa_number: regex(number, '^') });
      if (!rawSearch.startsWith('@') && search.length >= 2) matches.push(
        { rank_code: regex(search, '^') },
        { $and: [{ 'visibility_settings.show_skills': { $ne: false } }, { skills: regex(search, '(?:^|[\\s-])') }] },
      );
      clauses.push({ $or: matches });
    }
    const rank = text(body.rank_code);
    if (rank && rank !== 'all') clauses.push(rank === 'seeker'
      ? { $or: [{ rank_code: 'seeker' }, { rank_code: { $exists: false } }] }
      : { rank_code: rank });
    for (const field of ['region', 'human_design_type', 'enneagram_type', 'spiritual_practices']) {
      const value = text(body[field]);
      if (value && value !== 'all') clauses.push({ [field]: value });
    }
    for (const field of ['astrological_sign', 'mbti_type', 'skills', 'location']) {
      const value = text(body[field]);
      if (value && value !== 'all') clauses.push({ [field]: regex(value) });
      if (field === 'location' && value && value !== 'all') clauses.push({ 'visibility_settings.show_location': { $ne: false } });
    }
    const { minRP, maxRP } = body;
    if (Number.isFinite(minRP) && minRP > 0) clauses.push({ rank_points: { $gte: minRP } });
    if (Number.isFinite(maxRP) && maxRP < 10000) clauses.push({ $or: [{ rank_points: { $lte: maxRP } }, { rank_points: { $exists: false } }] });
    const query = { $and: clauses };
    const cursor = typeof body.cursor === 'string' ? body.cursor.slice(0, 2048) : undefined;
    const sorts: Record<string, string> = { name: 'display_name', recent: '-updated_date', influence: '-influence_score' };
    const sort = Object.hasOwn(sorts, body.sort) ? sorts[body.sort] : '-rank_points';
    const [page, totals] = await Promise.all([
      db.UserProfile.filter(query, { sort, cursor, limit: 24, fields: ['id', 'user_id', 'display_name', 'handle', 'avatar_url', 'rank_code', 'profile_visibility', 'sa_number'] }),
      cursor ? null : db.UserProfile.aggregate({ query, countDistinct: 'user_id' }),
    ]);
    const total = totals?.rows?.[0]?.count_distinct_user_id ?? (cursor ? undefined : 0);
    const items = page.items.map(row => ({ id: row.id, name: row.display_name, handle: row.handle, avatar: row.avatar_url, isSelf: row.user_id === user.email || row.user_id === user.id, rank: row.rank_code || 'seeker', publicCard: row.profile_visibility !== 'members_only' && /^[a-z0-9_-]+$/i.test(row.sa_number || '') ? String(row.sa_number) : undefined }));
    return Response.json({ items, total, nextCursor: page.has_more ? page.next_cursor : null });
  } catch (error) {
    console.error('Offline directory unavailable', error?.status ?? error?.name);
    return Response.json({ error: 'Could not load offline members' }, { status: 500 });
  }
}