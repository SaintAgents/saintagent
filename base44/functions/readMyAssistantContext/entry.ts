import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';
import { readableAreas, projectAssistantFields } from './areas.ts';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(e => {
      if ((e.status ?? e.response?.status) === 401) return null;
      throw e;
    });
    if (!user?.id || !user.email) return Response.json({ error: 'Sign in required' }, { status: 401 });
    const body = await req.json().catch(() => null);
    const { area, query, cursor, record_id } = body ?? {};
    const areas = readableAreas(user);
    if (typeof area !== 'string' || !Object.hasOwn(areas, area)) {
      return Response.json({ error: 'Unknown area', areas: Object.keys(areas) }, { status: 400 });
    }
    if ((query != null && (typeof query !== 'string' || query.length > 100)) ||
        (cursor != null && (typeof cursor !== 'string' || cursor.length > 4000))) {
      return Response.json({ error: 'Invalid search text or page cursor' }, { status: 400 });
    }
    const [entity, scope, fields, route, searchable] = areas[area];
    const term = query?.trim();
    const literal = term?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (record_id != null && (typeof record_id !== 'string' || !/^[a-f0-9]{24}$/i.test(record_id) || !['news', 'mission', 'event', 'listing', 'project'].includes(area))) {
      return Response.json({ error: 'Unsupported record reference' }, { status: 400 });
    }
    const criteria = record_id ? { $and: [scope, { id: record_id }] } : term && searchable ? { $and: [scope, { $or: searchable.split(' ').map(field => ({ [field]: { $regex: literal, $options: 'i' } })) }] } : scope;
    const page = { sort: '-updated_date', limit: area === 'profile' ? 1 : 15, ...(cursor ? { cursor } : {}) };
    const result = await base44.entities[entity].filter(criteria, page);
    const detailPages = { news: '/News', mission: '/MissionDetail', event: '/EventDetail', listing: '/ListingDetail' };
    return Response.json({ area, route, more: result.has_more, next_cursor: result.next_cursor,
      items: result.items.map(row => ({ ...projectAssistantFields(row, fields),
        ...(Object.hasOwn(detailPages, area) && row.id ? { source_url: `${detailPages[area]}?id=${encodeURIComponent(row.id)}` } : {}) })) });
  } catch (error) {
    console.error('Assistant context unavailable', error.status ?? error.response?.status ?? 'unknown');
    return Response.json({ error: 'Could not load assistant context' }, { status: 500 });
  }
}