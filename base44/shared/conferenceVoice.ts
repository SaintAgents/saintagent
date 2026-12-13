export const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

export async function conferenceVoiceContext(api, req) {
  const user = await api.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
  if (!user) return { response: Response.json({error:'Sign in first.'}, {status:401}) };
  const input = await req.json().catch(() => null);
  if (!uuid(input?.code) || !uuid(input?.id)) return { response: Response.json({error:'Invalid brainstorming round.'}, {status:400}) };
  const [room] = await api.entities.ConferenceRoom.filter({code:input.code, host_id:user.id}, '-created_date', 1);
  if (!room) return { response: Response.json({error:'Only the call host can connect the AI.'}, {status:403}) };
  return { input, user, room, actor:api.asServiceRole.actors.ConferenceSignal(room.code) };
}