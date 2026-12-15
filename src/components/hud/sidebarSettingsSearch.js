import { Bell, Eye, Settings, Shield, User } from 'lucide-react';

export const sidebarSettingsSearch = [
  { id: 'birth-card', page: 'Profile#mystical-profile', label: 'Birth Card (Sun Card)', Icon: User,
    description: 'My Profile → Spiritual → Mystical Profile',
    aliases: ['birthcard', 'birth cards', 'sun card', 'tarot birth card', 'cards of destiny', 'destiny cards', 'planetary ruling card', 'mystical identifier', 'mystical identifiers', 'mystical id'] },
  { id: 'my-profile', page: 'Profile', label: 'My Profile', Icon: User, aliases: ['profile settings', 'edit profile', 'personal profile'] },
  { id: 'account-settings', page: 'Settings?tab=account', label: 'Account Settings', Icon: User, aliases: ['profile settings account', 'user settings', 'account preferences'] },
  { id: 'privacy-settings', page: 'Settings?tab=privacy', label: 'Privacy Settings', Icon: Shield, aliases: ['profile settings privacy', 'profile visibility', 'privacy preferences'] },
  { id: 'notification-settings', page: 'Settings?tab=notifications', label: 'Notification Settings', Icon: Bell, aliases: ['user settings notifications', 'alerts', 'notification preferences'] },
  { id: 'app-preferences', page: 'Settings?tab=preferences', label: 'App Preferences', Icon: Eye, aliases: ['app settings', 'user preferences'] },
  { id: 'deck-settings', page: 'Settings?tab=deck', label: 'Deck Settings', Icon: Settings, aliases: ['command deck preferences', 'deck layout'] },
];

export const betaFeedbackAliases = ['bug', 'debug', 'troubleshoot', 'bug report', 'report a bug', 'troubleshooting', 'beta test checklist', 'checklist'];
const betaFeedbackPage = { name: 'BetaFeedback', page: 'BetaFeedback', label: 'Beta Feedback', description: 'Report a bug or submit feedback', aliases: betaFeedbackAliases };

export function searchAppPages(pages, query) {
  const settings = sidebarSettingsSearch.map(({ page, label, aliases, description }) => ({ name: page, page, label, aliases, description }));
  const indexed = pages.filter(item => item.name !== 'Profile').map(item => ({
    ...item, page: item.name, aliases: item.name === 'Settings' ? ['profile settings', 'user settings'] : item.aliases,
  }));
  return searchSidebarPages([...settings, ...indexed.filter(item => item.page !== betaFeedbackPage.page), betaFeedbackPage], query);
}

const normalize = value => value.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';

export function searchSidebarPages(pages, query) {
  const term = normalize(query);
  if (!term) return [];
  const words = term.split(' ');
  return pages.map(item => {
    const names = (/[?#]/.test(item.page) ? [item.label] : [item.label, item.page]).map(normalize);
    const fields = [...names, ...(item.aliases ?? []).map(normalize), ...(item.description ? [normalize(item.description)] : [])];
    const score = names.includes(term) ? 4 : fields.includes(term) ? 3 : fields.some(field => field.includes(term)) ? 2 :
      words.every(word => fields.some(field => field.includes(word))) ? 1 : 0;
    return { item, score };
  }).filter(result => result.score).sort((a, b) => b.score - a.score).map(result => result.item);
}