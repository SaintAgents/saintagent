import { errorResponse, isIdentity, isProjectOwner, validId } from '../../shared/ledgerTeamAccess.ts';

export async function searchLedgerWorkspaces(client, user, { kind, search = '', cursor }) {
  if (!['business', 'project'].includes(kind) || typeof search !== 'string' || search.length > 120 || (cursor != null && (typeof cursor !== 'object' || Array.isArray(cursor) || !['owned', 'granted'].every(key => cursor[key] === false || (typeof cursor[key] === 'string' && cursor[key].length <= 5000))))) {
    return errorResponse('Invalid workspace search.', 400);
  }
  const project = kind === 'project';
  const table = project ? client.entities.Project : client.entities.BusinessEntity5D;
  const label = project ? 'title' : 'name';
  const conditions = project ? { status: 'funded' } : {};
  const term = search.trim();
  if (term) conditions[label] = { $regex: `(?i)${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` };
  const admin = user.role === 'admin';
  const identity = { $in: [user.id, user.email].filter(Boolean) };
  const ownerQuery = project ? { $or: [
    { claim_status: 'approved', claimed_by: identity },
    { $and: [{ $or: [{ claim_status: { $ne: 'approved' } }, { claimed_by: { $in: [null, ''] } }] }, { $or: [{ owner_id: identity }, { created_by_id: user.id }, { created_by: identity }] }] },
  ] } : { owner_id: identity };
  const owner = row => project ? isProjectOwner(row, user) : isIdentity(row.owner_id, user);
  const grants = client.asServiceRole.entities.TeamLedgerAccess;
  const options = (sort, limit, after) => ({ sort, limit, ...(after ? { cursor: after } : {}) });
  const [owned, shared] = await Promise.all([
    cursor?.owned === false ? null : table.filter({ ...conditions, ...(admin ? {} : ownerQuery) }, options(label, 20, cursor?.owned)),
    admin || cursor?.granted === false ? null : grants.filter({ member_key: user.id, owner_grant: false, scope: { $regex: `^${kind}:[a-fA-F0-9]{24}$` }, status: { $in: ['confirmed', 'invited'] } }, options('scope', 40, cursor?.granted)),
  ]);
  const toItem = (row, invited = false) => ({ id: row.id, label: row[label], kind, invited });
  const items = (owned?.items || []).filter(row => admin || owner(row)).map(row => toItem(row));
  if (shared?.items.length) {
    const scopes = [...new Set(shared.items.map(row => row.scope))];
    const invitations = new Map(shared.items.map(row => [row.scope, row.status === 'invited']));
    const [workspacePage, totals] = await Promise.all([
      table.filter({ ...conditions, id: { $in: scopes.map(scope => scope.split(':')[1]).filter(validId) } }, { sort: label, limit: 40 }),
      grants.aggregate({ query: { member_key: user.id, owner_grant: false, scope: { $in: scopes } }, groupBy: 'scope' }),
    ]);
    const allowed = new Set(totals.rows.filter(row => row.count === 1).map(row => row.scope));
    for (const row of workspacePage.items) {
      const scope = `${kind}:${row.id}`;
      if (!owner(row) && allowed.has(scope)) items.push(toItem(row, invitations.get(scope)));
    }
  }
  const next = { owned: owned?.next_cursor || false, granted: shared?.next_cursor || false };
  return Response.json({ items, nextCursor: next.owned || next.granted ? next : null });
}