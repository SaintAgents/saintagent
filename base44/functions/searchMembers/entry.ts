import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { memberSearchQuery, memberSearchSort, memberSummary } from './memberSearchFilters.ts';

export default async function(req: Request): Promise<Response> {
  try {
    const api = createClientFromRequest(req);
    const user = await api.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: 'Sign-in required' }, { status: 401 });
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return Response.json({ error: 'Invalid search' }, { status: 400 });
    const profiles = api.asServiceRole.entities.UserProfile;
    const fields = ['id', 'display_name', 'handle', 'avatar_url', 'location', 'visibility_settings', 'rank_code', 'follower_count', 'sa_number'];
    if (body.memberId !== undefined) {
      if (typeof body.memberId !== 'string' || !/^[a-f0-9]{24}$/i.test(body.memberId)) return Response.json({ error: 'Invalid member' }, { status: 400 });
      const { items } = await profiles.filter(memberSearchQuery({ id: body.memberId }), { limit: 1, fields });
      return items[0] ? Response.json(memberSummary(items[0])) : Response.json({ error: 'Member not found' }, { status: 404 });
    }
    const query = memberSearchQuery(body);
    const cursor = typeof body.cursor === 'string' ? body.cursor.slice(0, 2048) : undefined;
    const [page, total] = await Promise.all([
      profiles.filter(query, { fields, sort: memberSearchSort(body), cursor, limit: 20 }),
      cursor ? undefined : profiles.count(query),
    ]);
    return Response.json({ items: page.items.map(memberSummary), total, nextCursor: page.has_more ? page.next_cursor : null });
  } catch (error) {
    console.error('Member search failed', error?.status ?? error?.name);
    return Response.json({ error: 'Could not load people' }, { status: 500 });
  }
}