export const assistantDefaults = { name: 'My Assistant', icon: 'sparkles', accent: 'primary', greeting: '', voice: '', greetingVoice: 'river', speechRate: 1, dailyGreeting: false, autoOpen: false, briefing: false, spokenReplies: true, opacity: 100, fullToolbar: false, frameless: false, pinned: false };
export const assistantPreferenceKey = userId => `sa-my-assistant:${userId}:preferences`;
export function readAssistantPreferences(userId) {
  try { return { ...assistantDefaults, ...JSON.parse(localStorage.getItem(assistantPreferenceKey(userId))) }; }
  catch { return { ...assistantDefaults }; }
}
export function writeAssistantPreferences(userId, patch) {
  const next = { ...readAssistantPreferences(userId), ...patch };
  localStorage.setItem(assistantPreferenceKey(userId), JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('assistantPreferencesChanged', { detail: { userId, settings: next } }));
}