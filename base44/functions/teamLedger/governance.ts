import { errorResponse, findRecord, validId } from '../../shared/ledgerTeamAccess.ts';

export async function governancePolicy(entities, scope) {
  const { items } = await entities.TeamLedgerGovernance.filter({ scope }, { sort: 'created_date', limit: 2 });
  if (items.length > 1) throw new Error('Duplicate governance policy');
  return items[0];
}

async function roster(entities, scope) {
  const { items } = await entities.TeamLedgerAccess.filter({ scope, status: 'confirmed', owner_grant: false }, { limit: 100, sort: 'display_name' });
  return items.map(row => ({ id: row.member_key, name: row.display_name }));
}

export async function governanceAction(entities, scope, user, access, fields) {
  const policy = await governancePolicy(entities, scope);
  if (fields.action === 'governance') {
    const candidates = access.mine.canManage || policy ? await roster(entities, scope) : [];
    if (access.mine.canManage) candidates.unshift({ id: user.id, name: 'Workspace owner (me)' });
    const signers = (policy?.signer_ids || []).map(id => ({ id, name: candidates.find(m => m.id === id)?.name || 'Workspace owner or former member' }));
    return Response.json({ policy: policy || null, candidates: access.mine.canManage ? candidates : [], signers, canManage: access.mine.canManage, canSign: policy?.signer_ids?.includes(user.id) && (access.mine.canManage || (access.row?.status === 'confirmed' && !access.row.owner_grant)) });
  }
  if (fields.action === 'save_governance') {
    if (!access.mine.canManage) return errorResponse('Only the workspace owner can change the signatory matrix.', 403);
    const { threshold_cents, signer1, signer2, ein_status } = fields.values || {};
    if (!Number.isSafeInteger(threshold_cents) || threshold_cents < 0 || threshold_cents > 100000000000000 || !['Pending', 'Issued', 'Verified'].includes(ein_status)) return errorResponse('Check the threshold and EIN status.', 400);
    const incoming = { scope, threshold_cents, ein_status, signer_ids: threshold_cents ? [signer1, signer2] : [] };
    for (const [key, max] of Object.entries({ entity_name: 160, jurisdiction: 120, filings: 1500, registered_agent: 200, ownership: 1500, doc_refs: 1000 })) {
      const value = fields.values[key] ?? '';
      if (typeof value !== 'string' || value.length > max || (['entity_name', 'jurisdiction'].includes(key) && !value.trim())) return errorResponse('Check the governance fields.', 400);
      incoming[key] = value.trim();
    }
    if (threshold_cents) {
      const choices = new Set([user.id, ...(await roster(entities, scope)).map(m => m.id)]);
      if (signer1 === signer2 || !choices.has(signer1) || !choices.has(signer2)) return errorResponse('Choose two different confirmed signatories.', 400);
    }
    const pending = await entities.TeamLedgerEntry.count({ scope, dual_sign: true, approval: 'Pending Dual-Sign' });
    if (pending && JSON.stringify([policy?.threshold_cents, ...(policy?.signer_ids || [])]) !== JSON.stringify([threshold_cents, ...incoming.signer_ids])) return errorResponse('Resolve pending dual-sign entries before changing the matrix.', 409);
    if (policy) await entities.TeamLedgerGovernance.update(policy.id, incoming);
    else await entities.TeamLedgerGovernance.create(incoming);
    return Response.json({ ok: true });
  }
  const entry = validId(fields.recordId) ? await findRecord(entities.TeamLedgerEntry, fields.recordId) : null;
  if (entry?.scope !== scope || !entry.dual_sign || entry.approval !== 'Pending Dual-Sign') return errorResponse('No pending dual-sign entry found.', 404);
  const reject = fields.action === 'reject_dual';
  const isSigner = entry.required_signers?.includes(user.id) && (access.mine.canManage || (access.row?.status === 'confirmed' && !access.row.owner_grant));
  if (!isSigner && !(reject && access.mine.canManage)) return errorResponse('Only an authorized signatory can sign; the owner can reject a pending entry.', 403);
  const signed = entry.signatures || [];
  if (!reject && signed.includes(user.id)) return errorResponse('You already signed this entry.', 409);
  const signatures = [...signed, user.id];
  const write = reject ? { approval: 'Rejected' } : { signatures, approval: signatures.length === 2 ? 'Approved' : 'Pending Dual-Sign' };
  const result = await entities.TeamLedgerEntry.updateMany({ id: entry.id, scope, approval: 'Pending Dual-Sign', review_revision: entry.review_revision }, { $set: { ...write, review_revision: crypto.randomUUID() } });
  if (result.updated !== 1) return errorResponse('This entry changed. Refresh before reviewing it again.', 409);
  return Response.json({ ok: true });
}