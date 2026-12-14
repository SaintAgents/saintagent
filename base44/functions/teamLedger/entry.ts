import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse, findRecord, isIdentity, isProjectOwner, validId } from '../../shared/ledgerTeamAccess.ts';
import { ledgerAccess, updateLedgerAccess } from './access.ts';
import { ledgerSummary } from './ledgerSummary.ts';
import { ledgerInput } from './ledgerInput.ts';
import { ledgerAudit, ledgerReview } from './reporting.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return errorResponse('Sign in to open this ledger.', 401);
    const fields = await req.json().catch(() => ({})) ?? {};
    const { kind, workspaceId, action, type, recordId, values, cursor } = fields;
    const report = action === 'audit' || action === 'review';
    const runReport = (store, scope) => action === 'audit' ? ledgerAudit(store, scope, fields) : ledgerReview(store, scope, client.integrations.Core);
    if (kind === 'ggt_private' && report) {
      if (user.role !== 'admin') return errorResponse('The private treasury ledger is restricted to administrators.', 403);
      const { TreasuryBudget: budget, TreasuryAccount: account, TreasuryJournal: entry } = client.entities;
      return await runReport({ budget, account, entry }, {});
    }
    const rosterActions = ['roster', 'invite', 'accept', 'decline', 'owner_update', 'permission', 'revoke'];
    if (!['business', 'project'].includes(kind) || !validId(workspaceId) || !['summary', 'entries', 'save', 'access', 'audit', 'review', ...rosterActions].includes(action)) return errorResponse('Invalid ledger request.', 400);
    const project = kind === 'project';
    const [workspace] = await (project ? client.entities.Project : client.entities.BusinessEntity5D).filter({ id: workspaceId }, '-created_date', 1);
    if (!workspace) return errorResponse('Workspace not found.', 404);
    const entities = client.asServiceRole.entities;
    const scope = `${kind}:${workspaceId}`;
    const store = { budget: entities.TeamLedgerBudget, account: entities.TeamLedgerAccount, entry: entities.TeamLedgerEntry };
    if (project && workspace.status !== 'funded') return errorResponse('Only funded projects have a ledger.', 403);
    const owner = project ? isProjectOwner(workspace, user) : isIdentity(workspace.owner_id, user);
    const access = await ledgerAccess(entities, scope, user, owner);
    if (action === 'access') return Response.json(access.mine);
    if (rosterActions.includes(action)) return await updateLedgerAccess({ entities, scope, user, access, action, fields, path: `/${project ? 'Projects' : 'BusinessEntityProfile'}?id=${workspaceId}&tab=ledger` });
    if (!access.mine.canView) return errorResponse('Confirm team membership before opening this ledger.', 403);
    if (report) return await runReport(store, { scope });
    if (action === 'summary') return Response.json(await ledgerSummary(store, scope));
    if (action === 'entries') {
      if (cursor != null && (typeof cursor !== 'string' || cursor.length > 5000)) return errorResponse('Invalid page.', 400);
      const result = await store.entry.filter({ scope }, { sort: '-transaction_date', limit: 30, ...(cursor ? { cursor } : {}) });
      const items = result.items.map(({ id, transaction_date, budget_id, account_id, direction, counterparty, memo, amount_cents, approval, receipt_ref }) => ({ id, transaction_date, budget_id, account_id, direction, counterparty, memo, amount_cents, approval, receipt_ref }));
      return Response.json({ items, has_more: result.has_more, next_cursor: result.next_cursor });
    }
    if (!access.mine.canUpdate) return errorResponse('You need update permission to change this ledger.', 403);
    if (!['budget', 'account', 'entry'].includes(type) || (recordId != null && !validId(recordId))) return errorResponse('Invalid record.', 400);
    const collection = store[type];
    if (recordId && (await findRecord(collection, recordId))?.scope !== scope) return errorResponse('Record not found in this ledger.', 404);
    const input = await ledgerInput(store, scope, type, values);
    if (!input) return errorResponse('Check the required fields and select accounts and budgets from this ledger.', 400);
    if (!recordId && type !== 'entry' && await collection.count({ scope }) >= 100) return errorResponse('This ledger can hold up to 100 cost centers and 100 accounts.', 409);
    if (recordId) await collection.update(recordId, input);
    else await collection.create({ ...input, scope });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Team ledger request failed', error.status);
    return errorResponse('Could not complete the ledger request.', 500);
  }
}