import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req: Request): Promise<Response> {
  const reply = (verified: boolean, status = 200) => Response.json({ verified }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
  if (req.method !== 'POST') return reply(false, 405);

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error) => error.status === 401 ? null : Promise.reject(error));
    if (!user) return reply(false, 401);
    if (user.role !== 'admin') return reply(false, 403);

    const body = await req.json().catch(() => null);
    const raw = body?.sa_number;
    const number = (typeof raw === 'string' || Number.isSafeInteger(raw)) ? String(raw).trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (!/^\d{1,6}$/.test(number) || Number(number) === 0 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return reply(false, 400);
    }

    const canonical = number.padStart(6, '0');
    const count = await base44.entities.UserProfile.count({
      sa_number: canonical,
      user_id: { $in: [email, email.toLowerCase()] },
    });
    return reply(count > 0);
  } catch {
    return reply(false, 500);
  }
}