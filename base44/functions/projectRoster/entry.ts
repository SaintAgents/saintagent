import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { activeProjectMember, canManageProject, errorResponse, findRecord, isIdentity, validId } from '../../shared/ledgerTeamAccess.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return errorResponse('Sign in to continue.', 401);
    const { action, projectId, memberId, profileId, role, note } = await req.json().catch(() => ({})) ?? {};
    if (!validId(projectId) || !['list', 'invite', 'accept', 'remove', 'role'].includes(action)) return errorResponse('Invalid request.', 400);
    const entities = client.asServiceRole.entities;
    const [project] = await client.entities.Project.filter({ id: projectId }, '-created_date', 1);
    if (!project) return errorResponse('Project not found.', 404);
    const roster = entities.ProjectTeamMember;
    const manage = canManageProject(project, user);
    if (action === 'list') {
      const active = await activeProjectMember(entities, project, user);
      const identity = { user_id: { $in: [user.id, user.email].filter(Boolean) } };
      const filter = manage ? {} : active ? { $or: [identity, { status: 'active' }] } : identity;
      const members = await roster.filter({ project_id: projectId, ...filter }, '-created_date', 100);
      return Response.json({ members: manage ? members : members.map(({ id, user_id, role, status, display_name, avatar_url }) => ({ id, user_id, role, status, display_name, avatar_url })), manage });
    }
    const roles = ['owner', 'lead', 'contributor', 'advisor', 'observer'];
    if (action === 'invite') {
      if (!manage) return errorResponse('Only the project owner can invite teammates.', 403);
      if (!validId(profileId) || !roles.includes(role) || typeof note !== 'string' || note.length > 1000) return errorResponse('Invalid invitation.', 400);
      const profile = await findRecord(entities.UserProfile, profileId);
      if (!profile?.user_id || profile.profile_visibility === 'private') return errorResponse('Member is unavailable.', 404);
      const userId = profile.user_id;
      const [duplicate] = await roster.filter({ project_id: projectId, user_id: userId }, '-created_date', 1);
      if (duplicate) return errorResponse('This teammate is already on the roster.', 409);
      await roster.create({ project_id: projectId, user_id: userId, display_name: profile.display_name, avatar_url: profile.avatar_url, role, status: 'invited', contribution_notes: note, joined_at: new Date().toISOString() });
      await entities.Notification.create({ user_id: userId, type: 'collaboration', title: 'Team Invitation', message: 'You have been invited to join a project team.', action_url: `/Projects?id=${projectId}` }).catch(() => console.warn('Project invitation notification not created'));
      return Response.json({ ok: true });
    }
    if (!validId(memberId)) return errorResponse('Invalid teammate.', 400);
    const member = await findRecord(roster, memberId);
    if (!member || member.project_id !== projectId) return errorResponse('Teammate not found.', 404);
    const invitedSelf = member.status === 'invited' && isIdentity(member.user_id, user);
    if (action === 'accept' ? !invitedSelf : !manage && !(action === 'remove' && invitedSelf)) return errorResponse('Not authorized.', 403);
    if (action === 'accept') await roster.update(memberId, { status: 'active', joined_at: new Date().toISOString() });
    if (action === 'remove') await roster.delete(memberId);
    if (action === 'role') {
      if (!roles.includes(role)) return errorResponse('Invalid team role.', 400);
      await roster.update(memberId, { role });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Project team operation failed', error.status);
    return errorResponse('Could not complete the team action.', 500);
  }
}