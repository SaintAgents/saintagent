import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

async function keysMatch(expected: string, supplied: string) {
  const encoder = new TextEncoder();
  const [first, second] = await Promise.all([expected, supplied].map(async (value) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))
  ));
  let difference = 0;
  for (let i = 0; i < first.length; i++) difference |= first[i] ^ second[i];
  return difference === 0;
}

export default async function(req: Request): Promise<Response> {
  const reply = (verified: boolean, status = 200) => Response.json({ verified }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
  if (req.method !== 'POST') return reply(false, 405);

  try {
    const expected = secrets.get('SAINTAGENT_MEMBERSHIP_LOOKUP_KEY');
    if (!expected) return reply(false, 503);
    const supplied = req.headers.get('X-Membership-Lookup-Key');
    if (!supplied || !(await keysMatch(expected, supplied))) return reply(false, 401);
    const base44 = createClientFromRequest(req);

    const body = await req.json().catch(() => null);
    const raw = body?.sa_number;
    const number = (typeof raw === 'string' || Number.isSafeInteger(raw)) ? String(raw).trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (!/^\d{1,6}$/.test(number) || Number(number) === 0 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return reply(false, 400);
    }

    const canonical = number.padStart(6, '0');
    const count = await base44.asServiceRole.entities.UserProfile.count({
      sa_number: canonical,
      user_id: { $in: [email, email.toLowerCase()] },
    });
    return reply(count > 0);
  } catch {
    return reply(false, 500);
  }
}