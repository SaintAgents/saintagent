import { PAGES } from '@/pages.config';

const additional = 'BudgetForecast MissionGantt ResourceScheduler TeamWorkload MyDashboard ClientPortal ImpactDashboard OutreachSequences DailyPlanner Analytics BookCall WhatsAppDashboard BusinessEntities BusinessEntityProfile Glossary Milestones CacheAdmin MissionManage MissionTimeline MissionGrid Learn ReviewerWorkflow ReviewManagerDashboard CelestialInsights BusinessPlanBuilder LinkTree LinkTreeEditor Login Register ForgotPassword ResetPassword Mfa TimeBank AssistantSetup TreasuryLedger AccountingLedger ObservationDeck MyCommandCenter Watchlist SavedItems Intelligence WisdomExchange ConferencePortal MyGuide GlobalImpactDashboard WorldPulse SharedSearch IntelligenceDashboard DocumentVault'.split(' ');
const paths = { Login: '/login', Register: '/register', ForgotPassword: '/forgot-password', ResetPassword: '/reset-password', Mfa: '/mfa' };
const children = {
  Home: 'Join Landing WelcomeScreen DemoPreview DemoLogin FAQ Terms Onboarding Login Register ForgotPassword ResetPassword Mfa',
  Profile: 'Profiles PublicMember VCard VCardShort LinkTree LinkTreeMember LinkTreeEditor DatingMatches MatchSettings',
  Projects: 'ProjectCreate ProjectOnboard ProjectTrack FindCollaborators Milestones ReviewerWorkflow ReviewManagerDashboard EvaluationDocs EvaluationSpec',
  Missions: 'MissionDetail MissionManage MissionCollaboration MissionTimeline MissionGrid MissionGantt TopGGGMission',
  Meetings: 'Schedule BookCall ConferencePortal JoinCall', Events: 'EventDetail', Marketplace: 'ListingDetail',
  BusinessEntities: 'BusinessEntityProfile BusinessPlanBuilder', Advice: 'AdviceDetail', LearningHub: 'CourseDetail Learn',
  Studio: 'ContentStudio ContentEditor PressAnalytics', TreasuryLedger: 'AccountingLedger BudgetForecast',
  CRM: 'OutreachSequences WhatsAppDashboard ClientPortal', MyDashboard: 'Analytics DailyPlanner ResourceScheduler TeamWorkload',
  GlobalImpactDashboard: 'ImpactDashboard WorldPulse SharedSearch IntelligenceDashboard', Admin: 'CacheAdmin',
};
const special = {
  WelcomeScreen: ['Home (root address)', '/', ''], PublicMember: ['Public member profile', '/Profiles', 'Open a member’s public profile link.'],
  VCard: ['Public business card', '/Profile', 'Open the full business-card link from Profile.'], VCardShort: ['Short business-card link', '/Profile', 'Use a member’s short business-card link.'],
  LinkTreeMember: ['Member LinkTree', '/Profile', 'Open a member’s shared LinkTree.'], JoinCall: ['Guest call join', '/ConferencePortal', 'Use a meeting invitation with a valid call code.'],
  ResetPassword: ['Reset Password', '/forgot-password', 'Request a reset email and open its link with a test account.'],
  MissionDetail: ['Mission Detail', '/Missions', 'Open a mission.'], EventDetail: ['Event Detail', '/Events', 'Open an event.'], ListingDetail: ['Listing Detail', '/Marketplace', 'Open a listing.'],
  BusinessEntityProfile: ['Business Entity Profile', '/BusinessEntities', 'Open a business.'], CourseDetail: ['Course Detail', '/LearningHub', 'Open a course.'], AdviceDetail: ['Advice Detail', '/Advice', 'Open an advice post.'],
  MissionManage: ['Mission Manage', '/Missions', 'Open the management view for a mission you manage.'], MissionCollaboration: ['Mission Collaboration', '/Missions', 'Open the collaboration view from a mission.'],
  ProjectTrack: ['Project Track', '/Projects', 'Open tracking for a project you can access.'],
  ContentEditor: ['Content Editor', '/ContentStudio', 'Open an existing content project in the editor.'],
};
const tabs = {
  Settings: 'account bank privacy notifications live-activity preferences deck',
  Profile: 'basic showcase onboarding spiritual metrics stats linktree digital-card trust-network roles friends monetization privacy dating journal bank deals projects analytics 144k crm missions mission-grid impact booking',
  CRM: 'my-contacts network requests pipeline analytics ai-assistant synchronicity automations agent pitches google-sync',
  Meetings: 'pending upcoming events completed', MissionDetail: 'overview advisor copilot ai-brief team-builder discussion',
  MissionManage: 'overview team deadlines controls notifications', BusinessEntityProfile: 'dashboard analytics reviews projects deals team services about ledger',
  ActivityFeed: 'me friends everyone', Advice: 'open resolved', AffiliateCenter: 'links analytics referrals pending paid', AffiliateDashboard: 'overview payouts',
  Analytics: 'ggg rp growth breakdown', Broadcast: 'upcoming live past', BusinessEntities: 'all featured mine admin', CelestialInsights: 'consult history',
  Circles: 'all my_circles owned featured', CommandDeck: 'people offers missions events teachers requests browse', CommunityFeed: 'all following me',
  ContentEditor: 'ai comments team history', ContentStudio: 'my-projects library shared', Deals: 'pipeline analytics projects', DemoPreview: 'people offers missions',
  DigitalRightsExchange: 'overview assets granted incoming analytics earnings', EvaluationSpec: 'overview phase1 phase2 phase3 phase4 taxonomy antigaming examples',
  Events: 'upcoming today this_week my_events past', FindCollaborators: 'finder ai', Forum: 'all', Gamification: 'overview quests challenges achievements leaderboard',
  Initiations: 'initiations progress guidance transmissions badges source ultranet', LeaderChannel: 'nominations broadcast missions governance', Leaderboards: 'rp ggg engagement',
  LearningHub: 'discover my-learning achievements', Marketplace: 'digital browse offers requests recurring', Matches: 'all person offer mission event teacher dating recommendations',
  Mentorship: 'mentors mentees all sessions', Messages: 'doc whiteboard cowatch', MissionCollaboration: 'brief team discussion', Missions: 'active past platform circle region leader all',
  NeoNFTProvenance: 'timeline documents audit', News: 'all article video link', Notes: 'active archived', Quests: 'overview manage timeline discovery lore suggestions',
  ResourceHub: 'browse contribute moderate', ReviewManagerDashboard: 'overview unassigned reviewers consistency', ReviewerWorkflow: 'checklist scoring flags recommendation',
  SavedItems: 'saved research', Schedule: 'all meeting event broadcast mission', SovereignAlliance: 'internal external books downloads', SpiritTube: 'all trending spiritual educational community my-videos',
  Studio: 'overview tiers offers bookings audience boosts', Teams: 'all my discover', Terms: 'terms privacy', Testimonials: 'all received given featured',
  Videos: 'recent popular trending', Watchlist: 'list timeline', WhatsAppDashboard: 'inbox rules analytics settings', BetaFeedback: 'checklist my-feedback community-feedback',
};
const humanize = value => value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function entry(id) {
  const [label = humanize(id), path = paths[id] || `/${id}`, hint] = special[id] || [];
  return { id, label, path, hint };
}
function nested(id) {
  const parent = entry(id);
  return (tabs[id]?.split(' ') || []).map(tab => ({ id: `${id}:${tab}`, label: humanize(tab), reportLabel: `${parent.label} / ${humanize(tab)}`, path: id === 'Settings' || (id === 'CRM' && tab === 'network') ? `${parent.path}?tab=${tab}` : parent.path, hint: parent.hint ? `${parent.hint} Then select ${humanize(tab)}.` : `Check the ${humanize(tab)} section.` }));
}
const routes = [...new Set([...Object.keys(PAGES), ...additional])];
const assigned = new Set(Object.values(children).flatMap(group => group.split(' ')));
export const betaTestGroups = routes.filter(id => !assigned.has(id)).map(id => ({ ...entry(id), children: [...nested(id), ...(children[id]?.split(' ') || []).flatMap(child => [entry(child), ...nested(child).map(item => ({ ...item, depth: 2 }))])] })).sort((a, b) => a.label.localeCompare(b.label));
export const betaTestItems = betaTestGroups.flatMap(group => [group, ...group.children]);