import { base44 } from '@/api/base44Client';

const profileKeys = { interests: 'interest_tags', core_values: 'values_tags' };
const lists = new Set(['skills', 'interests', 'spiritual_practices', 'core_values']);

export const isProfileList = field => lists.has(field);
export const normalizeProfileField = (field, value) => {
  if (!lists.has(field)) return typeof value === 'string' ? value.trim() : '';
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return [...new Set(items.filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean))];
};

export async function saveCompletionFields(profile, { skills, ...fields }) {
  if (Object.keys(fields).length) {
    const updates = Object.fromEntries(Object.entries(fields).map(([key, value]) => [profileKeys[key] || key, value]));
    await base44.entities.UserProfile.update(profile.id, updates);
  }
  if (!skills?.length) return;
  const existing = await base44.entities.Skill.filter({ user_id: profile.user_id });
  const seen = new Set(existing.filter(item => item.type !== 'seek').map(item => item.skill_name.trim().toLowerCase()));
  const rows = skills.flatMap(skill_name => {
    const key = skill_name.toLowerCase();
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ user_id: profile.user_id, skill_name, type: 'offer' }];
  });
  if (rows.length) await base44.entities.Skill.bulkCreate(rows);
}