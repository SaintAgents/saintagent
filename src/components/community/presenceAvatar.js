export function presenceAvatar(profile, visibleTo = 'everyone') {
  if (!profile || visibleTo !== 'everyone' || profile.profile_visibility === 'private' || profile.visibility_settings?.show_online_status === false) return '';
  // Presence is broadly readable, so only copy publicly visible profile images.
  if (profile.profile_visibility && profile.profile_visibility !== 'public') return '';
  return profile.avatar_url || '';
}