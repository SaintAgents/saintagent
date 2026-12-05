import { Bell, BellOff, BookOpen, Briefcase, CalendarDays, Clock, Compass, FileText, Globe, Image, Inbox, LayoutDashboard, ListVideo, Mic, Newspaper, Radio, Settings, Sparkles, UserCircle, UserPlus, Users, Video, Volume2, Wrench } from 'lucide-react';

const item = (id, label, Icon, to) => ({ id, label, Icon, to });
const row = (id, label, Icon) => item(id, label, Icon);
export const DISPLAY = 'Display';
export const fastAccessGroups = [
  { label: DISPLAY, items: [row('image', 'Background Image', Image), row('video', 'Background Video', Video), row('mute', 'Mute Video', Volume2), row('toolbar', 'Toolbar Controls', Wrench), row('dnd', 'Do Not Disturb', BellOff), row('tickers', 'Live Tickers', Radio), row('matrix', 'Matrix Theme', Compass)] },
  { label: 'Alerts & Messaging', items: [row('inbox', 'Inbox', Inbox), row('notifications', 'Notifications', Bell), row('activity', 'Live Activity', Radio), item('Messages', 'Messages', Inbox, '/Messages'), item('Schedule', 'My Calendar', CalendarDays, '/Schedule'), item('Circles', 'My Circles', Users, '/Circles'), item('Events', 'Events', CalendarDays, '/Events'), item('Broadcast', 'Broadcast', Mic, '/Broadcast'), item('GGTV', 'GGTV', ListVideo, '/SpiritTube'), item('ConferencePortal', 'Conference Portal', Mic, '/ConferencePortal')] },
  { label: 'My Workspace', items: [item('Profiles', 'Members Area', Users, '/Profiles'), item('CRM', 'Contact CRM', Users, '/CRM'), item('crm-deals', 'CRM Deal Flow', Briefcase, '/Deals'), item('Settings', 'User Settings', Settings, '/Settings'), item('Profile', 'My Profile', UserCircle, '/Profile'), item('my-projects', 'My Projects', Briefcase, '/Profile#projects'), item('Projects', 'Network Projects', Globe, '/Projects'), item('Planner', 'Planner', CalendarDays, '/Planner'), item('CommandDeck', 'Command Deck', LayoutDashboard, '/CommandDeck'), item('Analytics', 'My Analytics', LayoutDashboard, '/Profile#analytics'), item('Watchlist', 'Watchlist', Bell, '/Watchlist'), item('DocumentVault', 'Documents', FileText, '/DocumentVault'), item('Deals', 'Deal Flow', Briefcase, '/Deals'), item('BusinessPlanBuilder', 'Business Plan Builder', BookOpen, '/BusinessPlanBuilder')] },
  { label: 'Explore the Network', items: [item('FindCollaborators', 'Network', Globe, '/FindCollaborators'), item('Matches', 'AI Matching', Sparkles, '/Matches'), item('Marketplace', 'Marketplace', Briefcase, '/Marketplace'), item('ResourceHub', 'Resource Repository', BookOpen, '/ResourceHub'), item('BusinessEntities', 'Organizations', Briefcase, '/BusinessEntities'), item('Missions', 'Missions', Compass, '/Missions'), item('Intelligence', 'Research', BookOpen, '/Intelligence'), item('TimeBank', 'Time Bank', Clock, '/TimeBank'), item('opportunities', 'My Opportunities', Compass, '/GlobalImpactDashboard?workspace=opportunities'), item('GaiaGlobalTreasury', 'GGT Ecosystem', Globe, '/GaiaGlobalTreasury'), item('DigitalRightsExchange', 'Digital Rights', FileText, '/DigitalRightsExchange')] },
  { label: 'Help & Assistant', items: [row('help', 'AI Help', Sparkles), row('tours', 'Guided Tour', Compass), item('UserGuide', 'Help Center', BookOpen, '/UserGuide'), item('News', 'Updates', Newspaper, '/News'), item('invite', 'Invite a Member', UserPlus, '/AffiliateCenter?invite=1'), item('AffiliateCenter', 'Ambassador Program', Users, '/AffiliateCenter'), item('contact-card', 'Contact Card', UserCircle, '/Profile#digital-card')] },
];
export const unavailableFastAccess = {
  'My Workspace': ['My Needs', 'Network Needs', 'Funded'],
  'Explore the Network': ['Global Registry', 'Global Needs', 'Grants', 'Sectors', 'Country Stats', 'Resource Exchange', 'Stewardship Registry', 'Crowdfunding', 'Oil & Energy Exchange', 'Mining Registry', 'Capital Match'],
  'Help & Assistant': ['Good News', 'GIA Program'],
};
export const fastAccessDefaults = [...fastAccessGroups[0].items.map(i => i.id), 'inbox', 'Messages', 'ConferencePortal', 'Profiles', 'Settings', 'help', 'tours'];
export const fastAccessLimit = 20;
export const displayIds = new Set(fastAccessGroups[0].items.map(i => i.id));
export function readFastAccess(raw) {
  let saved;
  try { saved = JSON.parse(raw); } catch { /* use defaults */ }
  const ids = Array.isArray(saved) ? [...new Set([...fastAccessDefaults, ...saved])] : saved?.ids;
  return { ids: Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === 'string'))].slice(0, fastAccessLimit) : fastAccessDefaults, labels: saved?.labels || {}, folded: Array.isArray(saved?.folded) ? saved.folded.filter(id => displayIds.has(id)) : [] };
}