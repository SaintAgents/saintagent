import { projectAssistantFields } from './areas.ts';

export async function readAssistantSession(api, user) {
  const entities = api.entities;
  const identity = { $in: [user.email, user.id] };
  const latest = { sort: '-updated_date', limit: 1 };
  const ownMission = { $or: [{ creator_id: identity }, { participant_ids: identity }] };
  const results = await Promise.allSettled([
    entities.UserProfile.filter({ user_id: user.email }, latest),
    entities.Skill.filter({ user_id: user.email, type: { $ne: 'seek' }, skill_name: { $ne: '' } }, { limit: 1 }),
    entities.OnboardingProgress.filter({ user_id: user.email }, latest),
    entities.DailyTourProgress.filter({ created_by_id: user.id }, { sort: 'created_date', limit: 1 }),
    entities.Mission.filter({ $and: [{ status: 'active' }, ownMission] }, { sort: '-updated_date', limit: 5 }),
    entities.Notification.filter({ user_id: identity }, { sort: '-created_date', limit: 3 }),
  ]);
  const keys = ['profile', 'skills', 'onboarding', 'tours', 'active_missions', 'recent_activity'];
  const unavailable = keys.filter((_, index) => results[index].status === 'rejected');
  const [profiles, skills, onboarding, tours, missions, activity] = results.map(result => result.status === 'fulfilled' ? result.value.items : null);
  const profile = profiles?.[0];
  const weights = { bio: 15, skills: 20, interest_tags: 15, spiritual_practices: 15, values_tags: 15, location: 10, avatar_url: 10 };
  const completion = profile && skills ? Object.entries(weights).reduce((total, [key, weight]) => {
    const value = key === 'skills' ? skills : profile[key];
    return total + ((Array.isArray(value) && value.length > 0) || (typeof value === 'string' && !!value.trim()) ? weight : 0);
  }, 0) : null;
  const tour = tours?.[0];
  return {
    as_of: new Date().toISOString(), unavailable,
    profile: profile ? {
      ...projectAssistantFields(profile, 'display_name trust_score interest_tags values_tags ggg_balance'),
      rank: profile.rp_rank_code || profile.rank_code, rank_points: profile.rp_points || profile.rank_points,
      profile_completion: completion,
    } : null,
    onboarding: onboarding?.[0] ? projectAssistantFields(onboarding[0], 'status current_step tour_completed') : null,
    tours: tours ? { sections_completed: Array.isArray(tour?.sections_completed) ? tour.sections_completed.slice(0, 40) : [], site_skills_completed: tour?.site_skills_completed ?? 0 } : null,
    active_missions: missions?.map(row => ({ ...projectAssistantFields(row, 'title objective status end_time'), source_url: `/MissionDetail?id=${encodeURIComponent(row.id)}` })) ?? null,
    active_missions_more: results[4].status === 'fulfilled' ? results[4].value.has_more : null,
    recent_activity: activity?.map(row => projectAssistantFields(row, 'title is_read created_date')) ?? null,
  };
}