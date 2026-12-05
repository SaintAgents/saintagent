import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

const fail = (error, status) => Response.json({ success: false, error }, { status });
async function digest(text) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), n => n.toString(16).padStart(2, '0')).join('');
}

export default async function(req: Request): Promise<Response> {
  let claimed;
  let audit;
  let writeStarted = false;
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me().catch(e => (e.status ?? e.response?.status) === 401 ? null : Promise.reject(e));
    if (!user?.id || !user.email) return fail('Sign in required.', 401);
    const { action, bio, approvalId } = await req.json().catch(() => ({}));
    if (!['prepare', 'approve', 'cancel'].includes(action)) return fail('Unknown action.', 400);
    if (action !== 'cancel' && (typeof bio !== 'string' || !bio.trim() || bio.length > 500)) return fail('Enter a bio of 1–500 characters.', 400);
    if (action !== 'prepare' && (typeof approvalId !== 'string' || !/^[a-f0-9]{24}$/i.test(approvalId))) return fail('Invalid approval.', 400);
    const profiles = app.entities.UserProfile;
    const scope = { user_id: user.email };
    audit = app.asServiceRole.entities.AssistantActionLog;
    if (action === 'prepare') {
      const [profile] = await profiles.filter(scope, '-updated_date', 1);
      if (!profile) return fail('Create a profile before editing your bio.', 404);
      if (profile.bio === bio) return fail('The proposed bio is already saved.', 400);
      const proposal = await audit.create({ user_id: user.id, target_id: profile.id, action: 'profile_bio', revision: profile.updated_date, digest: await digest(bio), status: 'proposed' });
      return Response.json({ success: true, approvalId: proposal.id, target: profile.display_name || 'My profile', previous: profile.bio || '', bio });
    }
    const key = { id: approvalId, user_id: user.id, action: 'profile_bio' };
    const [proposal] = await app.entities.AssistantActionLog.filter(key, '-created_date', 1);
    if (!proposal) return fail('Approval not found.', 404);
    if (action === 'cancel') {
      const result = await audit.updateMany({ ...key, status: 'proposed' }, { $set: { status: 'cancelled' } });
      return result.updated === 1 ? Response.json({ success: true }) : fail('This proposal is no longer pending.', 409);
    }
    if (proposal.digest !== await digest(bio)) return fail('The draft changed. Review it again before saving.', 409);
    if (proposal.status === 'completed') return Response.json({ success: true, changed: 'bio' });
    if (proposal.status !== 'proposed') return fail('This proposal is no longer pending. Check your profile or prepare a new proposal.', 409);
    const reservation = await audit.updateMany({ ...key, status: 'proposed' }, { $set: { status: 'applying' } });
    if (reservation.updated !== 1) return fail('This approval is already being handled.', 409);
    claimed = key;
    writeStarted = true;
    const result = await profiles.updateMany({ ...scope, id: proposal.target_id, updated_date: proposal.revision }, { $set: { bio } });
    writeStarted = result.updated !== 0;
    if (result.updated !== 1) {
      await audit.updateMany({ ...key, status: 'applying' }, { $set: { status: writeStarted ? 'unconfirmed' : 'failed' } });
      return fail(writeStarted ? 'Could not confirm the save. Check your profile before retrying.' : 'Your profile changed after review. Prepare a fresh proposal.', 409);
    }
    await audit.updateMany({ ...key, status: 'applying' }, { $set: { status: 'completed' } });
    return Response.json({ success: true, changed: 'bio' });
  } catch {
    if (claimed) await audit.updateMany({ ...claimed, status: 'applying' }, { $set: { status: writeStarted ? 'unconfirmed' : 'failed' } }).catch(() => {});
    return fail(writeStarted ? 'Could not confirm the save. Check your profile before retrying.' : 'Could not complete this request.', 500);
  }
}