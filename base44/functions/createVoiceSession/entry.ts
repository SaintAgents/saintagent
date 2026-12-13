import { createClientFromRequest } from 'npm:@base44/sdk@0.8.62';
import { conferenceVoiceContext } from '../../shared/conferenceVoice.ts';

const PROFILE = 'bb1a0570a64ddc06cee21061';
const VOICE = 'You are Sage, SaintAgent’s AI brainstorming facilitator in a shared call. Open by briefly introducing yourself as the AI facilitator and asking what the group would like to explore. Wait for a clear question or invitation before contributing. Offer one or two distinct ideas, or ask one useful follow-up. Keep each reply conversational and short, without markdown or spoken lists. Stop and listen if interrupted. Do not pretend to identify individual speakers, access room history, take notes, or have app data.';
const AGENT = 'You are Sage’s backstage assistant for SaintAgent brainstorms. You have no app data tools and cannot take actions. If asked for app records or actions, say they are unavailable in this call. Keep the reply brief and suitable to speak aloud.';

export default async function(req) {
  try {
    const api = createClientFromRequest(req);
    const {response, input, user, room, actor} = await conferenceVoiceContext(api, req);
    if (response) return response;
    const {id, sdp} = input;
    if (room.status !== 'active' || typeof sdp !== 'string' || !sdp.startsWith('v=0') || sdp.length > 48000) return Response.json({error:'Invalid or unavailable call.'}, {status:400});
    await actor.brainstormVoice({userId:user.id,id,action:'claim'});
    const session = await api.asServiceRole.voice.createSession({sdp,mcpProfileId:PROFILE,voice:'sage',voiceInstructions:VOICE,agentInstructions:AGENT});
    try { await actor.brainstormVoice({userId:user.id,id,action:'activate',sessionId:session.sessionId}); }
    catch (error) { await api.asServiceRole.voice.endSession(session.sessionId); throw error; }
    return Response.json({sessionId:session.sessionId,sdp:session.sdp,expiresAt:session.expiresAt});
  } catch (error) {
    const status = error.status || error.response?.status;
    const messages = {402:'The assistant is unavailable right now.',403:'Sign in as the host first.',409:'The room changed. Ask everyone to opt in again.',429:'The assistant is busy. Try again shortly.'};
    return Response.json({error:messages[status] || 'Could not connect to the assistant. Try again.'}, {status:messages[status] ? status : 502});
  }
}