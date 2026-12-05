import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

const fail = (error, status) => Response.json({ error }, { status });
export default async function(req: Request): Promise<Response> {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me().catch(e => (e.status ?? e.response?.status) === 401 ? null : Promise.reject(e));
    if (!user?.id || !user.email) return fail('Sign in to continue.', 401);
    const { id, action, confirmed } = await req.json().catch(() => ({}));
    if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id) || !['claim', 'join', 'leave'].includes(action)) return fail('Invalid group request.', 400);
    if (action === 'claim' && confirmed !== true) return fail('Confirm the claim first.', 400);
    const [circle] = await app.entities.Circle.filter({ id }, '-updated_date', 1);
    if (!circle) return fail('This group is no longer available.', 404);
    const members = [...new Set(circle.member_ids || [])];
    const member = members.includes(user.email);
    const owner = circle.owner_id === user.email;
    const claim = action === 'claim';
    if (claim && (circle.is_demo !== true || circle.visibility !== 'public')) return fail('This group is no longer available to claim.', 409);
    if (action === 'join' && !owner && !member && circle.visibility !== 'public') return fail('Ask the group owner for an invitation.', 403);
    if ((action === 'join' && (owner || member)) || (action === 'leave' && !member)) return Response.json({ success: true });
    const next = action === 'leave' ? members.filter(email => email !== user.email) : [...new Set([...members, user.email])];
    const criteria = { id, owner_id: circle.owner_id, updated_date: circle.updated_date, ...(claim ? { is_demo: true, visibility: 'public' } : {}) };
    const result = await app.asServiceRole.entities.Circle.updateMany(criteria, { $set: {
      member_ids: next, member_count: next.length,
      ...(claim ? { is_demo: false, owner_id: user.email, owner_name: user.full_name || 'Group owner' } : {}),
    } });
    if (result.updated !== 1) return fail('This group changed. Refresh and try again.', 409);
    return Response.json({ success: true });
  } catch {
    return fail('Could not confirm the group change. Refresh before trying again.', 500);
  }
}