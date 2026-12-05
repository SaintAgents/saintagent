import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req: Request): Promise<Response> {
  try {
    const api = createClientFromRequest(req);
    const viewer = await api.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!viewer) return Response.json({ error: 'Sign-in required' }, { status: 401 });
    const { User, UserProfile } = api.asServiceRole.entities;
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const accounts = (await User.filter({ created_date: { $gte: since } }, '-created_date', 50))
      .filter(account => account.email && !account.is_demo && !/^(?:demo(?:user)?[\d._+-]*@)|@demo\./i.test(account.email));
    if (!accounts.length) return Response.json({ members: [] });
    const { items } = await UserProfile.filter({ user_id: { $in: accounts.map(account => account.email) } }, {
      sort: '-updated_date', limit: 100,
      fields: ['id', 'user_id', 'display_name', 'handle', 'avatar_url', 'sa_number', 'profile_visibility', 'visibility_settings'],
    });
    const byEmail = new Map();
    for (const profile of items) if (!byEmail.has(profile.user_id)) byEmail.set(profile.user_id, profile);
    const members = accounts.flatMap(account => {
      const profile = byEmail.get(account.email);
      if (!profile || (profile.profile_visibility ?? 'public') !== 'public' || profile.visibility_settings?.show_in_search === false) return [];
      const name = [profile.display_name, profile.handle].find(value => typeof value === 'string' && value.trim() && !value.includes('@'))?.trim();
      const number = /^\d{1,16}$/.test(profile.sa_number || '') ? profile.sa_number : '';
      if (!name && !number) return [];
      return [{ id: profile.id, name: name || `SA#${number}`, avatar: profile.visibility_settings?.show_avatar === false ? '' : profile.avatar_url, joinedAt: account.created_date }];
    });
    return Response.json({ members });
  } catch (error) {
    console.error('Pulse member lookup failed', error?.status || error?.name);
    return Response.json({ error: 'Could not load new members' }, { status: 500 });
  }
}