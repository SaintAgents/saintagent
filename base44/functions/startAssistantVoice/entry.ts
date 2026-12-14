import { createClientFromRequest } from 'npm:@base44/sdk@0.8.62';
import { voiceStatus, voiceUser } from '../../shared/assistantVoiceSession.ts';

const PROFILE = 'c41db0d191b799dace5a448e';
const VOICE = 'Introduce yourself briefly as My Assistant, SaintAgent’s AI. Stop when interrupted. Handle small talk and clear page-opening commands directly, without tool calls. For “I want to start a project” or “open Projects,” say briefly that Projects is the place to start; the app handles supported navigation. For explicit page commands (list controls, click a named button, fill a named field, or submit), briefly ask the member to check the on-screen result or approval. The app handles these locally. Never claim you can see the screen or that a click, fill, or submission succeeded. Delegate other SaintAgent questions that need guidance or member data; don’t reply with a promise to help instead of the answer.';
const AGENT = 'Use message_my_assistant for SaintAgent guidance and member work. Pass the request as-is. Give a brief spoken answer based on the result. If unavailable, say you cannot verify it. If signed out, ask them to sign in. Do not claim to make changes.';

export default async function(req: Request): Promise<Response> {
  let stage = 'authentication';
  try {
    const api = createClientFromRequest(req);
    const user = await voiceUser(api);
    if (!user?.id) return Response.json({error:'Sign in to start a voice conversation.'}, {status:401});
    const input = await req.json().catch(() => null);
    const sdp = input?.sdp;
    if (typeof sdp !== 'string' || !sdp.startsWith('v=0') || sdp.length > 48000 || !/^m=audio\s/m.test(sdp) || !/^m=application\s/m.test(sdp)) return Response.json({error:'No usable audio connection was offered. Try again.'}, {status:400});
    stage = 'create voice session';
    const session = await api.asServiceRole.voice.createSession({sdp, mcpProfileId:PROFILE, voiceInstructions:VOICE, agentInstructions:AGENT});
    stage = 'register voice session owner';
    try {
      const record = await api.asServiceRole.entities.AssistantVoiceSession.create({ owner_id: user.id, provider_session_id: session.sessionId });
      return Response.json({ sessionId: record.id, sdp: session.sdp, expiresAt: session.expiresAt }, {headers:{'Cache-Control':'no-store'}});
    } catch (error) {
      await api.asServiceRole.voice.endSession(session.sessionId).catch(() => {});
      throw error;
    }
  } catch (error) {
    const status = voiceStatus(error);
    const code = error?.data?.code || error?.response?.data?.code || error?.code;
    console.warn('Assistant voice startup failed', { stage, status, code: typeof code === 'string' && /^[a-z0-9_-]{1,60}$/i.test(code) ? code : undefined, name: error?.name });
    const messages = {401:'Sign in to start a voice conversation.',402:'The assistant is unavailable right now.',403:'Sign in to start a voice conversation.',422:'The voice service rejected the call setup. You can still use text chat.',429:'The assistant is busy. Try again shortly.'};
    return Response.json({error:messages[status] || 'Could not connect to the assistant. Try again.'}, {status:messages[status] ? status : 502});
  }
}