import { createClientFromRequest } from 'npm:@base44/sdk@0.8.62';
import { voiceStatus, voiceUser } from '../../shared/assistantVoiceSession.ts';

export default async function(req: Request): Promise<Response> {
  try {
    const api = createClientFromRequest(req);
    const user = await voiceUser(api);
    if (!user?.id) return Response.json({error:'Sign in to manage a voice conversation.'}, {status:401});
    const input = await req.json().catch(() => null);
    const sessionId = input?.sessionId;
    if (typeof sessionId !== 'string' || !/^[\w-]{1,128}$/.test(sessionId)) return Response.json({error:'Invalid session.'}, {status:400});
    const sessions = api.asServiceRole.entities.AssistantVoiceSession;
    const [session] = await sessions.filter({ id: sessionId, owner_id: user.id }, '-created_date', 1);
    if (session) {
      await api.asServiceRole.voice.endSession(session.provider_session_id).catch(error => { if (voiceStatus(error) !== 404) throw error; });
      await sessions.delete(session.id).catch(error => { if (voiceStatus(error) !== 404) throw error; });
    }
    return Response.json({ok:true});
  } catch {
    return Response.json({error:'Could not end the assistant session.'}, {status:502});
  }
}