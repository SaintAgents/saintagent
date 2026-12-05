import { base44 } from '@/api/base44Client';

const pendingProfiles = new Map();

export function ensureOnboardingProfile(user) {
  if (pendingProfiles.has(user.id)) return pendingProfiles.get(user.id);
  const pending = (async () => {
    const [existing] = await base44.entities.UserProfile.filter({ user_id: user.email }, '-updated_date', 1);
    if (existing) return existing;
    const base = (user.full_name?.trim().split(/\s+/)[0] || user.email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g, '');
    const handle = `${base.slice(0, 20) || 'agent'}_${user.id.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    return base44.entities.UserProfile.create({ user_id: user.email, handle, display_name: user.full_name?.trim() || handle });
  })().finally(() => pendingProfiles.delete(user.id));
  pendingProfiles.set(user.id, pending);
  return pending;
}