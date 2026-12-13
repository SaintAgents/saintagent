import { createClientFromRequest } from 'npm:@base44/sdk@0.8.62';
import { voiceSessionProof, voiceStatus, voiceUser } from '../../shared/assistantVoiceSession.ts';

export default async function(req: Request): Promise<Response> {
  try {
    const api = createClientFromRequest(req);
    const user = await voiceUser(api);
    if (!user?.id) return Response.json({error:'Sign in to manage a voice conversation.'}, {status:401});
    const input = await req.json().catch(() => null);
    const match = typeof input?.sessionId === 'string' && /^([^\s]{1,256})\.([a-f0-9]{64})$/.exec(input.sessionId);
    if (!match) return Response.json({error:'Invalid session.'}, {status:400});
    const [, sessionId, proof] = match;
    const expected = await voiceSessionProof(user.id, sessionId);
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ proof.charCodeAt(i);
    if (diff !== 0) return Response.json({error:'Invalid session.'}, {status:403});
    await api.asServiceRole.voice.endSession(sessionId).catch(error => { if (voiceStatus(error) !== 404) throw error; });
    return Response.json({ok:true});
  } catch {
    return Response.json({error:'Could not end the assistant session.'}, {status:502});
  }
}