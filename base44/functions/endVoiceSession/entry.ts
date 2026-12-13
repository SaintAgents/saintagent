import { createClientFromRequest } from 'npm:@base44/sdk@0.8.62';
import { conferenceVoiceContext } from '../../shared/conferenceVoice.ts';

export default async function(req) {
  try {
    const api = createClientFromRequest(req);
    const {response,input,user,actor} = await conferenceVoiceContext(api, req);
    if (response) return response;
    if (typeof input.sessionId !== 'string' || !input.sessionId || input.sessionId.length > 256) return Response.json({error:'Invalid session.'}, {status:400});
    const session = await actor.brainstormVoice({userId:user.id,id:input.id,action:'end',sessionId:input.sessionId});
    if (session) await api.asServiceRole.voice.endSession(session);
    return Response.json({ok:true});
  } catch {
    return Response.json({error:'Could not end the assistant session.'}, {status:502});
  }
}