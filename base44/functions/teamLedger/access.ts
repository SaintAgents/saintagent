import { errorResponse, isIdentity, validId } from '../../shared/ledgerTeamAccess.ts';

const rosterFields = ({ id, display_name, status, can_update }) => ({ id, display_name, status, can_update });
export const toolkitGrant = { status: 'confirmed', can_update: true };
export const canConnectToolkit = (owner, row) => owner || (row?.owner_grant === false && row.status === toolkitGrant.status && row.can_update === toolkitGrant.can_update);

export async function ledgerAccess(entities, scope, user, owner) {
  const store = entities.TeamLedgerAccess;
  const { items } = await store.filter({ scope, member_key: user.id, owner_grant: owner }, { sort: '-created_date', limit: 2 });
  const row = owner || items.length === 1 ? items[0] : null;
  const confirmed = row?.status === 'confirmed';
  return { row, mine: { canView: owner || user.role === 'admin' || confirmed, canUpdate: confirmed && row.can_update === true, canManage: owner, invited: !owner && row?.status === 'invited' } };
}

export async function updateLedgerAccess({ entities, scope, user, access, action, fields, path }) {
  const store = entities.TeamLedgerAccess;
  const { row, mine } = access;
  const { memberId, profileId, canUpdate } = fields;
  if (action === 'accept' || action === 'decline') {
    if (!mine.invited) return errorResponse('No pending invitation.', 403);
    if (action === 'accept') await store.update(row.id, { status: 'confirmed', confirmed_at: new Date().toISOString() });
    else await store.delete(row.id);
    return Response.json({ ok: true });
  }
  if (!mine.canManage) return errorResponse('Only the workspace owner can manage ledger permissions.', 403);
  if (action === 'roster') {
    const { items } = await store.filter({ scope, owner_grant: false }, { sort: 'display_name', limit: 100 });
    return Response.json({ members: items.map(rosterFields) });
  }
  if (action === 'owner_update') {
    if (typeof canUpdate !== 'boolean') return errorResponse('Choose an update permission.', 400);
    if (row) await store.update(row.id, { can_update: canUpdate });
    else await store.create({ scope, member_key: user.id, display_name: 'Workspace owner', status: 'confirmed', can_update: canUpdate, owner_grant: true, invited_by_id: user.id, confirmed_at: new Date().toISOString() });
  } else if (action === 'invite') {
    if (!validId(profileId)) return errorResponse('Select a member to invite.', 400);
    const [profile] = await entities.UserProfile.filter({ id: profileId, profile_visibility: { $ne: 'private' } }, '-created_date', 1);
    if (!profile?.user_id || isIdentity(profile.user_id, user)) return errorResponse('Choose another available member.', 400);
    const identity = validId(profile.user_id) ? { id: profile.user_id } : { email: profile.user_id.trim().toLowerCase() };
    const [account] = await entities.User.filter(identity, '-created_date', 1);
    if (!account?.id || account.id === user.id) return errorResponse('Choose another available member.', 400);
    const [count, duplicate] = await Promise.all([store.count({ scope, owner_grant: false }), store.count({ scope, owner_grant: false, member_key: account.id })]);
    if (duplicate) return errorResponse('This person is already on the ledger roster.', 409);
    if (count >= 100) return errorResponse('This ledger already has 100 invitations or confirmed members.', 409);
    await store.create({ scope, member_key: account.id, display_name: (profile.display_name || profile.handle || 'Team member').slice(0, 160), status: 'invited', can_update: false, owner_grant: false, invited_by_id: user.id });
    await entities.Notification.create({ user_id: account.email || account.id, type: 'collaboration', title: 'Accounting Ledger invitation', message: 'A workspace owner invited you to its ledger. Open the Accounting Ledger tab to confirm your membership.', action_url: path, action_label: 'Open workspace' }).catch(() => console.warn('Ledger invitation notification not created'));
  } else {
    if (!validId(memberId)) return errorResponse('Select a roster member.', 400);
    const [member] = await store.filter({ id: memberId, scope, owner_grant: false }, '-created_date', 1);
    if (!member) return errorResponse('Ledger member not found.', 404);
    if (action === 'revoke') await store.delete(member.id);
    else {
      if (member.status !== 'confirmed' || typeof canUpdate !== 'boolean') return errorResponse('Only confirmed members can be granted update permission.', 400);
      await store.update(member.id, { can_update: canUpdate });
    }
  }
  return Response.json({ ok: true });
}