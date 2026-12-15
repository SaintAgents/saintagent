import { PAGES } from '@/pages.config';

const additional = 'BudgetForecast MissionGantt ResourceScheduler TeamWorkload MyDashboard ClientPortal ImpactDashboard OutreachSequences DailyPlanner Analytics BookCall WhatsAppDashboard BusinessEntities BusinessEntityProfile Glossary Milestones CacheAdmin MissionManage MissionTimeline MissionGrid Learn ReviewerWorkflow ReviewManagerDashboard CelestialInsights BusinessPlanBuilder LinkTree LinkTreeEditor Login Register ForgotPassword ResetPassword Mfa TimeBank AssistantSetup TreasuryLedger AccountingLedger ObservationDeck MyCommandCenter Watchlist SavedItems Intelligence WisdomExchange ConferencePortal MyGuide GlobalImpactDashboard WorldPulse SharedSearch IntelligenceDashboard DocumentVault'.split(' ');
const subpages = new Set((
  'Join Landing WelcomeScreen DemoPreview DemoLogin FAQ Terms Onboarding Login Register ForgotPassword ResetPassword Mfa ' +
  'Profiles PublicMember VCard VCardShort LinkTree LinkTreeMember LinkTreeEditor DatingMatches MatchSettings ' +
  'ProjectCreate ProjectOnboard ProjectTrack FindCollaborators Milestones ReviewerWorkflow ReviewManagerDashboard EvaluationDocs EvaluationSpec ' +
  'MissionDetail MissionManage MissionCollaboration MissionTimeline MissionGrid MissionGantt TopGGGMission ' +
  'Schedule BookCall ConferencePortal JoinCall EventDetail ListingDetail BusinessEntityProfile BusinessPlanBuilder AdviceDetail CourseDetail Learn ' +
  'ContentStudio ContentEditor PressAnalytics AccountingLedger BudgetForecast OutreachSequences WhatsAppDashboard ClientPortal ' +
  'Analytics DailyPlanner ResourceScheduler TeamWorkload ImpactDashboard WorldPulse SharedSearch IntelligenceDashboard CacheAdmin'
).split(' '));
const humanize = value => value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export const betaTestItems = [...new Set([...Object.keys(PAGES), ...additional])]
  .filter(id => !subpages.has(id))
  .map(id => ({ id, label: humanize(id), path: `/${id}` }))
  .sort((a, b) => a.label.localeCompare(b.label));