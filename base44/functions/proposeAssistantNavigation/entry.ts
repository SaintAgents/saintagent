import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Sign in to request navigation.' }, { status: 401 });
    const body = await req.json().catch(() => null);
    const destination = body?.destination;
    if (!['CommandDeck', 'Profiles', 'Projects', 'Missions', 'Marketplace', 'News'].includes(destination)) {
      return Response.json({ error: 'This destination is not supported. Offer manual guidance instead.' }, { status: 400 });
    }
    return Response.json({ kind: 'assistant_navigation_proposal', destination, requires_confirmation: true });
  } catch {
    return Response.json({ error: 'Could not prepare navigation. Offer manual guidance instead.' }, { status: 500 });
  }
}