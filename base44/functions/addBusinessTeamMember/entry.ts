import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse, findRecord, isIdentity, validId } from '../../shared/ledgerTeamAccess.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return errorResponse('Sign in to continue.', 401);
    const { businessId, profileId, role, title } = await req.json().catch(() => ({})) ?? {};
    if (!validId(businessId) || !validId(profileId) || !['admin', 'member'].includes(role) || typeof title !== 'string' || title.length > 160) return errorResponse('Invalid team member.', 400);
    const business = await findRecord(client.entities.BusinessEntity5D, businessId);
    if (!business) return errorResponse('Business not found.', 404);
    if (user.role !== 'admin' && !isIdentity(business.owner_id, user)) return errorResponse('Only the business owner can add team members.', 403);
    const entities = client.asServiceRole.entities;
    const profile = await findRecord(entities.UserProfile, profileId);
    if (!profile?.user_id || profile.profile_visibility === 'private') return errorResponse('Member is unavailable.', 404);
    const ids = business.team_member_ids ?? [];
    if (ids.includes(profile.user_id)) return errorResponse('This member is already on the team.', 409);
    const member = { user_id: profile.user_id, name: profile.display_name, avatar: profile.avatar_url || '', role, title: title.trim() || (role === 'admin' ? 'Administrator' : 'Team Member') };
    await entities.BusinessEntity5D.update(businessId, { team_member_ids: [...ids, member.user_id], team_roles: [...(business.team_roles ?? []), member] });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Business team change failed', error.status);
    return errorResponse('Could not add the team member.', 500);
  }
}