const bytes = text => new TextEncoder().encode(text);
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2,'0')).join('');
export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async text => hex(await crypto.subtle.digest('SHA-256', bytes(text)));
export async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', bytes(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2', salt:bytes(salt), iterations:210000, hash:'SHA-256'}, key, 256));
}
export async function allows(invite, token) {
  return !!invite && invite.expires > Date.now() && typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) && invite.hash === await digest(token);
}