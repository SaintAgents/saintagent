import { secrets } from 'base44:runtime';

export function voiceStatus(error) {
  return error?.status || error?.response?.status;
}

export function voiceUser(api) {
  return api.auth.me().catch(error => voiceStatus(error) === 401 ? null : Promise.reject(error));
}

export async function voiceSessionProof(userId, sessionId) {
  const encoder = new TextEncoder();
  const secret = secrets.get('ACTOR_TOKEN_SECRET');
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify(['saintagent-personal-voice-v1', userId, sessionId])));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}