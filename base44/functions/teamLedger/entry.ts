import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { errorResponse, findRecord, isIdentity, isProjectOwner, validId } from '../../shared/ledgerTeamAccess.ts';
import { canConnectToolkit, ledgerAccess, updateLedgerAccess } from './access.ts';
import { ledgerSummary } from './ledgerSummary.ts';
import { ledgerInput } from './ledgerInput.ts';
import { ledgerAudit, ledgerReview } from './reporting.ts';
import { listVendors, saveVendor, submitExpense } from './vendors.ts';
import { governanceAction, governancePolicy } from './governance.ts';
import { handleInvoices, invoiceActions } from './invoiceActions.ts';
import { searchLedgerWorkspaces } from './workspaceSearch.ts';

export default async function(req) {
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user) return errorResponse('Sign in to open this ledger.', 401);
    const fields = await req.json().catch(() => ({})) ?? {};
    const { kind, workspaceId, action, type, recordId, values, cursor } = fields;
    if (action === 'search_workspaces') return await searchLedgerWorkspaces(client, user, fields);
    const report = action === 'audit' || action === 'review';
    const runReport = (store, scope) => action === 'audit' ? ledgerAudit(store, scope, fields) : ledgerReview(store, scope, client.integrations.Core);
    if (kind === 'ggt_private' && (report || invoiceActions.includes(action))) {
      if (user.role !== 'admin') return errorResponse('The private treasury ledger is restricted to administrators.', 403);
      const { TreasuryBudget: budget, TreasuryAccount: account, TreasuryJournal: entry } = client.entities;
      if (report) return await runReport({ budget, account, entry }, {});
      const entities = client.asServiceRole.entities;
      return await handleInvoices({ entities, store: { budget: entities.TreasuryBudget, account: entities.TreasuryAccount, entry: entities.TreasuryJournal }, scope: 'ggt_private', journalScope: {}, issuer: 'Gaia Global Treasury', fields, canUpdate: true });
    }
    const governanceActions = ['governance', 'save_governance', 'sign_dual', 'reject_dual', 'review_queue'];
    const rosterActions = ['roster', 'invite', 'accept', 'decline', 'owner_update', 'permission', 'revoke'];
    if (!['business', 'project'].includes(kind) || !validId(workspaceId) || !['summary', 'entries', 'save', 'access', 'audit', 'review', 'vendors', 'save_vendor', 'submit_expense', ...rosterActions, ...governanceActions, ...invoiceActions].includes(action)) return errorResponse('Invalid ledger request.', 400);
    const project = kind === 'project';
    const [workspace] = await (project ? client.entities.Project : client.entities.BusinessEntity5D).filter({ id: workspaceId }, '-created_date', 1);
    if (!workspace) return errorResponse('Workspace not found.', 404);
    const entities = client.asServiceRole.entities;
    const scope = `${kind}:${workspaceId}`;
    const store = { budget: entities.TeamLedgerBudget, account: entities.TeamLedgerAccount, entry: entities.TeamLedgerEntry, vendor: entities.TeamLedgerVendor };
    if (project && workspace.status !== 'funded') return errorResponse('Only funded projects have a ledger.', 403);
    const owner = project ? isProjectOwner(workspace, user) : isIdentity(workspace.owner_id, user);
    const access = await ledgerAccess(entities, scope, user, owner);
    if (fields.toolkit === true && !canConnectToolkit(owner, access.row)) return errorResponse('Only the workspace owner or a confirmed member with ledger update permission can connect this toolkit.', 403);
    if (action === 'access') return Response.json(fields.toolkit === true ? { ...access.mine, workspaceName: project ? workspace.title : workspace.name } : access.mine);
    if (rosterActions.includes(action)) return await updateLedgerAccess({ entities, scope, user, access, action, fields, path: `/${project ? 'Projects' : 'BusinessEntityProfile'}?id=${workspaceId}&tab=ledger` });
    if (!access.mine.canView) return errorResponse('Confirm team membership before opening this ledger.', 403);
    if (invoiceActions.includes(action)) return await handleInvoices({ entities, store, scope, journalScope: { scope }, issuer: String(project ? workspace.title : workspace.name).slice(0, 160), fields, canUpdate: access.mine.canUpdate });
    if (report) return await runReport(store, { scope });
    if (action === 'vendors') return await listVendors(store, scope);
    if (action === 'review_queue') {
      if (cursor != null && (typeof cursor !== 'string' || cursor.length > 5000)) return errorResponse('Invalid page.', 400);
      const page = await store.entry.filter({ scope, dual_sign: true, approval: 'Pending Dual-Sign' }, { sort: '-transaction_date', limit: 25, ...(cursor ? { cursor } : {}) });
      const items = page.items.map(row => ({ id: row.id, date: row.transaction_date, vendor: row.counterparty, memo: row.memo, amount: row.amount_cents, receipt: row.receipt_ref, budget: row.budget_id, account: row.account_id, signatures: row.signatures?.length || 0, canSign: row.required_signers?.includes(user.id) && !row.signatures?.includes(user.id) && (owner || (access.row?.status === 'confirmed' && !access.row.owner_grant)), canReject: owner || row.required_signers?.includes(user.id) && access.row?.status === 'confirmed' }));
      return Response.json({ items, has_more: page.has_more, next_cursor: page.next_cursor });
    }
    if (governanceActions.includes(action)) return await governanceAction(entities, scope, user, access, fields);
    if (action === 'summary') return Response.json({ ...await ledgerSummary(store, scope), issuer: project ? workspace.title : workspace.name });
    if (action === 'entries') {
      if (cursor != null && (typeof cursor !== 'string' || cursor.length > 5000)) return errorResponse('Invalid page.', 400);
      const result = await store.entry.filter({ scope, ar_staging: { $ne: true } }, { sort: '-transaction_date', limit: 30, ...(cursor ? { cursor } : {}) });
      const items = result.items.map(({ id, transaction_date, budget_id, account_id, direction, counterparty, memo, amount_cents, approval, receipt_ref, dual_sign, expense_kind, invoice_id }) => ({ id, transaction_date, budget_id, account_id, direction, counterparty, memo, amount_cents, approval, receipt_ref, dual_sign, expense_kind, invoice_id }));
      return Response.json({ items, has_more: result.has_more, next_cursor: result.next_cursor });
    }
    if (!access.mine.canUpdate) return errorResponse('You need update permission to change this ledger.', 403);
    if (action === 'save_vendor') return await saveVendor(store, scope, recordId, values);
    if (action === 'submit_expense') return await submitExpense(store, scope, values);
    if (!['budget', 'account', 'entry'].includes(type) || (recordId != null && !validId(recordId))) return errorResponse('Invalid record.', 400);
    const collection = store[type];
    const existing = recordId ? await findRecord(collection, recordId) : null;
    if (recordId && existing?.scope !== scope) return errorResponse('Record not found in this ledger.', 404);
    if (type === 'entry' && existing?.vendor_id && (values?.direction !== 'Outflow' || values?.counterparty !== existing.counterparty || !values?.receipt_ref?.trim?.())) return errorResponse('A submitted expense must stay an outflow with its original vendor and a receipt reference.', 400);
    const input = await ledgerInput(store, scope, type, values);
    if (!input) return errorResponse('Check the required fields and select accounts and budgets from this ledger.', 400);
    if (!recordId && type !== 'entry' && await collection.count({ scope }) >= 100) return errorResponse('This ledger can hold up to 100 cost centers and 100 accounts.', 409);
    if (type === 'entry') {
      if (existing?.invoice_id) return errorResponse('Invoice payments cannot be edited as manual entries.', 409);
      if (existing?.dual_sign) return errorResponse('This entry is locked by dual-sign review.', 409);
      const policy = input.direction === 'Outflow' ? await governancePolicy(entities, scope) : undefined;
      if (policy?.threshold_cents > 0 && input.amount_cents >= policy.threshold_cents && ['Pending Dual-Sign', 'Approved', 'Verified'].includes(input.approval)) {
        if (!input.receipt_ref?.trim()) return errorResponse('Add a Doc Vault receipt reference before submitting for sign-off.', 400);
        Object.assign(input, { approval: 'Pending Dual-Sign', dual_sign: true, signatures: [], required_signers: policy.signer_ids, review_revision: crypto.randomUUID() });
      }
      if (recordId) {
        const result = await collection.updateMany({ id: recordId, scope, updated_date: existing.updated_date, approval: existing.approval, dual_sign: { $ne: true } }, { $set: input });
        if (result.updated !== 1) return errorResponse('The entry changed. Refresh before saving again.', 409);
      } else await collection.create({ ...input, scope });
    } else if (recordId) await collection.update(recordId, input);
    else await collection.create({ ...input, scope });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Team ledger request failed', error.status);
    return errorResponse('Could not complete the ledger request.', 500);
  }
}