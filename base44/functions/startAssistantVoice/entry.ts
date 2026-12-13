import { createClientFromRequest } from 'npm:@base44/sdk@0.8.62';
import { voiceSessionProof, voiceStatus, voiceUser } from '../../shared/assistantVoiceSession.ts';

const PROFILE = 'c41db0d191b799dace5a448e';
const VOICE = 'You are My Assistant, SaintAgent’s personal AI assistant. Open by saying you’re My Assistant and asking what the member would like to work on. Be warm and direct; speak in a few natural sentences without markdown or lists. Stop and listen if interrupted. Handle greetings and small talk directly. Hand off SaintAgent questions, requests about the member’s work, and planning or drafting requests to the agent. Never guess about app records or say a draft was saved. You are an AI, not a person, and this call cannot see the member’s screen or previous text chat.';
const AGENT = 'Use message_my_assistant for SaintAgent guidance and member requests about missions, projects, saved work, or planning. Pass the caller’s request as the message without inventing page context. Answer from the agent reply, in a few natural spoken sentences. Do not claim to write records or take actions; use text chat for drafts that need review. If signed out, ask the caller to sign in. If there is no result or the tool is unavailable, say you could not verify it rather than guessing.';

export default async function(req: Request): Promise<Response> {
  try {
    const api = createClientFromRequest(req);
    const user = await voiceUser(api);
    if (!user?.id) return Response.json({error:'Sign in to start a voice conversation.'}, {status:401});
    const input = await req.json().catch(() => null);
    const sdp = input?.sdp;
    if (typeof sdp !== 'string' || !sdp.startsWith('v=0') || sdp.length > 48000) return Response.json({error:'Invalid audio connection.'}, {status:400});
    const session = await api.asServiceRole.voice.createSession({sdp, mcpProfileId:PROFILE, voice:'marin', voiceInstructions:VOICE, agentInstructions:AGENT});
    try {
      const proof = await voiceSessionProof(user.id, session.sessionId);
      return Response.json({ sessionId: `${session.sessionId}.${proof}`, sdp: session.sdp, expiresAt: session.expiresAt }, {headers:{'Cache-Control':'no-store'}});
    } catch (error) {
      await api.asServiceRole.voice.endSession(session.sessionId);
      throw error;
    }
  } catch (error) {
    const status = voiceStatus(error);
    const messages = {402:'The assistant is unavailable right now.',403:'Sign in to start a voice conversation.',429:'The assistant is busy. Try again shortly.'};
    return Response.json({error:messages[status] || 'Could not connect to the assistant. Try again.'}, {status:messages[status] ? status : 502});
  }
}