import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import { isSharedCirclePost, safeReturnTo } from '@/lib/authReturnTo';
import { useAuth } from '@/lib/AuthContext';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ChevronRight, ChevronLeft, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

import Step0Welcome from '@/components/onboarding/Step0Welcome';
import Step1Identity from '@/components/onboarding/Step1Identity';
import StepMystical from '@/components/onboarding/StepMystical';
import Step2Region from '@/components/onboarding/Step2Region';
import StepValues from '@/components/onboarding/StepValues';
import Step3SkillAssessment from '@/components/onboarding/Step3SkillAssessment';
import StepSkillResults from '@/components/onboarding/StepSkillResults';
import Step4Desires from '@/components/onboarding/Step4Desires';
import Step5Hopes from '@/components/onboarding/Step5Hopes';
import Step6Actions from '@/components/onboarding/Step6Actions';
import Step7Dating from '@/components/onboarding/Step7Dating';
import StepDatingIntro from '@/components/onboarding/StepDatingIntro';
import StepAttachmentStyle from '@/components/onboarding/StepAttachmentStyle';
import StepConflictStyle from '@/components/onboarding/StepConflictStyle';
import StepRelationshipValues from '@/components/onboarding/StepRelationshipValues';
import StepCompatibilityTutorial from '@/components/onboarding/StepCompatibilityTutorial';
import StepPartnerPreferences from '@/components/onboarding/StepPartnerPreferences';
import { attachAffiliateToUser, activateReferral } from '@/components/affiliate/AffiliateTracker';
import AIOnboardingAssistant from '@/components/ai/AIOnboardingAssistant';
import OnboardingRewardsBar from '@/components/onboarding/OnboardingRewardsBar';
import OnboardingTrackSelector from '@/components/onboarding/OnboardingTrackSelector';
import EmailConfirmationBanner from '@/components/onboarding/EmailConfirmationBanner';

// Step for selecting onboarding track
const StepTrackSelector = ({ data, onComplete }) => {
  const [selectedTrack, setSelectedTrack] = React.useState(data?.track || null);
  return (
    <OnboardingTrackSelector 
      selectedTrack={selectedTrack}
      onSelectTrack={setSelectedTrack}
      onContinue={() => onComplete({ track: selectedTrack })}
    />
  );
};

const STEPS = [
  { id: 0, title: "Welcome", component: Step0Welcome, skippable: false },
  { id: 1, title: "Your Path", component: StepTrackSelector, skippable: false },
  { id: 2, title: "Identity", component: Step1Identity, skippable: false },
  { id: 3, title: "Mystical", component: StepMystical, skippable: true },
  { id: 4, title: "Region", component: Step2Region, skippable: true },
  { id: 5, title: "Values", component: StepValues, skippable: false },
  { id: 6, title: "Skills", component: Step3SkillAssessment, skippable: false },
  { id: 7, title: "Skill Matches", component: StepSkillResults, skippable: true },
  { id: 8, title: "Desires", component: Step4Desires, skippable: false },
  { id: 9, title: "Hopes", component: Step5Hopes, skippable: true },
  // Dating onboarding flow with explanations
  { id: 10, title: "Dating Intro", component: StepDatingIntro, skippable: true },
  { id: 11, title: "Attachment", component: StepAttachmentStyle, skippable: true },
  { id: 12, title: "Conflict Style", component: StepConflictStyle, skippable: true },
  { id: 13, title: "Relationship Values", component: StepRelationshipValues, skippable: true },
  { id: 14, title: "Connection", component: Step7Dating, skippable: true },
  { id: 15, title: "Partner Preferences", component: StepPartnerPreferences, skippable: true },
  { id: 16, title: "Match Tutorial", component: StepCompatibilityTutorial, skippable: true },
  { id: 17, title: "Actions", component: Step6Actions, skippable: false }
];

const DATING_INTRO_STEP = STEPS.findIndex(step => step.component === StepDatingIntro);
const AFTER_DATING_STEP = STEPS.findIndex(step => step.component === Step6Actions);

export default function Onboarding() {
  const returnTo = safeReturnTo();
  const nextPage = isSharedCirclePost(returnTo) ? returnTo : createPageUrl('CommandDeck');
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [stepData, setStepData] = useState({});
  const [hydrated, setHydrated] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const finishingOnboarding = useRef(false);
  const { user, isLoadingAuth, authError } = useAuth();
  const resumeRequested = new URLSearchParams(window.location.search).get('resume') === '1';
  const progressKey = ['onboardingProgress', user?.email];
  const { data: progressRecords, isError: progressError, refetch: retryProgress } = useQuery({
    queryKey: progressKey,
    queryFn: () => base44.entities.OnboardingProgress.filter({ user_id: user.email }),
    enabled: !!user?.email
  });
  const progress = progressRecords?.[0];
  const shouldRedirect = progress?.status === 'complete' || (progress?.status === 'skipped' && !resumeRequested);

  useEffect(() => {
    if (hydrated || !progressRecords || shouldRedirect) return;
    const savedStep = progress?.current_step ?? 0;
    // Older Finish Later records stored the end of the wizard rather than the paused step.
    const firstUnfinished = STEPS.findIndex(step => !progress?.completed_steps?.includes(step.id));
    setCurrentStep(STEPS[savedStep] ? savedStep : (firstUnfinished < 0 ? STEPS.length - 1 : firstUnfinished));
    setStepData(progress?.step_data || {});
    setHydrated(true);
  }, [hydrated, progress, progressRecords, shouldRedirect]);

  useEffect(() => {
    if (!finishingOnboarding.current && shouldRedirect) {
      try { localStorage.setItem('onboardingComplete', '1'); } catch {}
      window.location.href = nextPage;
    }
  }, [shouldRedirect, nextPage]);

  // Save progress mutation
  const saveProgressMutation = useMutation({
    mutationFn: async ({ optOutDating, ...data }) => {
      if (optOutDating) {
        await base44.entities.DatingProfile.updateMany({ user_id: { $in: [user.email, user.id].filter(Boolean) }, opt_in: true }, { $set: { opt_in: false } });
        queryClient.invalidateQueries({ queryKey: ['myDatingProfile'] });
        queryClient.invalidateQueries({ queryKey: ['myDatingProfilePopup'] });
      }
      if (progress) {
        return base44.entities.OnboardingProgress.update(progress.id, data);
      } else {
        return base44.entities.OnboardingProgress.create({
          user_id: user.email,
          ...data
        });
      }
    },
    onSuccess: (record, data) => {
      if (data.status === 'complete') finishingOnboarding.current = true;
      queryClient.setQueryData(progressKey, [record]);
    }
  });

  const handleStepComplete = async (data) => {
    if (saveProgressMutation.isPending || leaving) return;
    const inDating = currentStep >= DATING_INTRO_STEP && currentStep < AFTER_DATING_STEP;
    const optOutDating = inDating && data.dating_opt_out === true;
    const bypassDating = optOutDating || (inDating && data.dating_do_later === true);
    const nextStep = bypassDating ? AFTER_DATING_STEP : currentStep + 1;
    const newStepData = { ...stepData, [currentStep]: data };
    if (bypassDating) newStepData.dating_exit_step = currentStep;
    else if (inDating) delete newStepData.dating_exit_step;

    const completedSteps = [...new Set([...(progress?.completed_steps || []), currentStep])];
    
    const isLastStep = currentStep === STEPS.length - 1;
    if (isLastStep) setLeaving(true);
    try {
      await saveProgressMutation.mutateAsync({
        current_step: nextStep,
        optOutDating,
        completed_steps: completedSteps,
        step_data: newStepData,
        status: isLastStep ? 'complete' : (progress?.status === 'skipped' ? 'skipped' : 'in_progress'),
        ...(isLastStep && { welcome_overview_pending: progress?.status !== 'skipped' || progress.welcome_overview_pending === true })
      });
    } catch {
      setLeaving(false);
      return;
    }

    setStepData(newStepData);
    if (currentStep === STEPS.length - 1) {
              // Onboarding complete: process affiliate referral first
              try {
                await attachAffiliateToUser(user.email, base44);
                await activateReferral(user.email, base44);
              } catch (e) {
                console.error('Affiliate processing failed:', e);
              }

              // Set up the member's profile and welcome notification.
              try {
            const subject = 'Welcome to Saint Agents – Your Mission Just Went Live';
            const existingProfiles = await base44.entities.UserProfile.filter({ user_id: user.email });
            if (!existingProfiles?.length) {
              const baseHandle = (user.full_name?.split(' ')?.[0] || user.email.split('@')[0] || 'agent').toLowerCase().replace(/[^a-z0-9_]/g, '');
              let handle = baseHandle || 'agent';
              // Check for handle collision and keep adding random suffix until unique
              let collision = await base44.entities.UserProfile.filter({ handle });
              while (collision?.length) {
                handle = `${baseHandle}${Math.floor(Math.random() * 10000)}`;
                collision = await base44.entities.UserProfile.filter({ handle });
              }
              // Create profile WITHOUT sa_number - let assignSaNumber handle it
              await base44.entities.UserProfile.create({
                user_id: user.email,
                display_name: user.full_name || handle,
                handle
              });
            }

            // Use the proper incremental SA# assignment function
            try {
              const saResult = await base44.functions.invoke('assignSaNumber', {});
              if (saResult?.data?.sa_number && saResult?.data?.assigned) {
                await base44.entities.Notification.create({
                  user_id: user.email,
                  type: 'system',
                  title: 'Saint Agent ID Assigned',
                  message: `Your Saint Agent number is SA#${saResult.data.sa_number}.`,
                  priority: 'normal'
                });
              }
            } catch (saErr) {
              console.error('SA# assignment failed:', saErr);
            }

            // Clear any existing notifications for this brand-new user
            const existingNotifs = await base44.entities.Notification.filter({ user_id: user.email });
            await Promise.all((existingNotifs || []).map(n => base44.entities.Notification.delete(n.id)));

            // Add welcome notification
            await base44.entities.Notification.create({
              user_id: user.email,
              type: 'system',
              title: subject,
              message: 'Welcome aboard! Your account is active. Open your Command Deck to begin your first actions.',
              action_url: createPageUrl('CommandDeck'),
              action_label: 'Open Command Deck',
              priority: 'normal'
            });
          } catch (e) {
            // Let errors bubble to console but still proceed with redirect
            console.error('Post-onboarding welcome flow failed', e);
          }

          // Gamification: award points and badge for profile completion
          // NOTE: GGG reward is handled automatically by the entity automation on OnboardingProgress update
          try {
            const profiles = await base44.entities.UserProfile.filter({ user_id: user.email });
            const profileToUpdate = profiles?.[0];
            if (profileToUpdate) {
              // Award engagement points
              await base44.entities.UserProfile.update(profileToUpdate.id, {
                engagement_points: (profileToUpdate.engagement_points || 0) + 100
              });
              
              // Award profile complete badge
              const existing = await base44.entities.Badge.filter({ user_id: user.email, code: 'profile_complete' });
              if (!(existing && existing.length)) {
                await base44.entities.Badge.create({ user_id: user.email, code: 'profile_complete', status: 'active' });
              }

              // Create Starter Mission Quest for new users
              try {
                const existingStarterQuest = await base44.entities.Quest.filter({ 
                  user_id: user.email, 
                  quest_template_id: 'starter_mission' 
                });
                if (!existingStarterQuest?.length) {
                  await base44.entities.Quest.create({
                    user_id: user.email,
                    quest_template_id: 'starter_mission',
                    title: 'Your First Mission',
                    description: 'Complete these starter tasks to learn the platform and earn your first rewards!',
                    quest_type: 'pathway',
                    category: 'onboarding',
                    rarity: 'uncommon',
                    status: 'active',
                    reward_rp: 50,
                    reward_ggg: 25,
                    reward_badge: 'starter_complete',
                    target_count: 3,
                    current_count: 0,
                    pathway_data: {
                      pathway_id: 'starter',
                      pathway_name: 'Starter Mission',
                      current_stage: 1,
                      total_stages: 3,
                      stages: [
                        { stage_num: 1, title: 'Follow 3 People', target_action: 'follow_user', target_count: 3, current_count: 0, completed: false },
                        { stage_num: 2, title: 'Create Your First Post', target_action: 'create_post', target_count: 1, current_count: 0, completed: false },
                        { stage_num: 3, title: 'Join 1 Mission', target_action: 'join_mission', target_count: 1, current_count: 0, completed: false }
                      ]
                    },
                    started_at: new Date().toISOString()
                  });

                  // Add notification about the starter quest
                  await base44.entities.Notification.create({
                    user_id: user.email,
                    type: 'system',
                    title: '🚀 Your First Mission Awaits!',
                    message: 'Complete your Starter Mission: Follow 3 people, create a post, and join a mission to earn 25 GGG and 50 RP!',
                    action_url: createPageUrl('Quests'),
                    action_label: 'View Quest',
                    priority: 'high'
                  });
                }
              } catch (questErr) {
                console.error('Starter quest creation failed:', questErr);
              }
            }
          } catch (e) {
            console.error('Gamification award failed', e);
          }

          // Mark local completion to avoid race redirection and go to Command Deck
          try { localStorage.setItem('onboardingComplete', '1'); } catch {}
          window.location.href = nextPage;
        } else {
          setCurrentStep(nextStep);
        }
  };

  const handleBack = () => {
    if (currentStep === AFTER_DATING_STEP && Number.isInteger(stepData.dating_exit_step)) {
      setCurrentStep(stepData.dating_exit_step);
    } else if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    handleStepComplete({});
  };

  const CurrentStepComponent = STEPS[currentStep]?.component;
  const progressPercent = ((currentStep + 1) / STEPS.length) * 100;

  // Safety check: if currentStep is out of bounds, clamp to last step
  useEffect(() => {
    if (currentStep >= STEPS.length) {
      setCurrentStep(STEPS.length - 1);
    }
  }, [currentStep]);

  if (!isLoadingAuth && !user) {
    return <div className="p-8 text-center" role="status">
      <p>{authError?.type === 'transient' ? 'Could not confirm your session.' : 'Sign in to continue onboarding.'}</p>
      {authError?.type === 'transient'
        ? <Button className="mt-3" onClick={() => window.location.reload()}>Retry</Button>
        : <Button className="mt-3" asChild><Link to={`/login?${new URLSearchParams({ returnTo: window.location.pathname + window.location.search })}`}>Sign in</Link></Button>}
    </div>;
  }
  if (progressError && !progressRecords) {
    return <div className="p-8 text-center" role="status">
      <p>Could not load your onboarding progress.</p>
      <Button className="mt-3" onClick={() => retryProgress()}>Retry</Button>
    </div>;
  }
  if (!hydrated || shouldRedirect) return <p className="p-8 text-center" role="status">Loading onboarding…</p>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        {/* Email Confirmation Banner */}
        {user && <EmailConfirmationBanner user={user} />}
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 mb-4 shadow-lg shadow-violet-200">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Welcome to SaintAgent</h1>
          <p className="text-slate-600">Complete your profile to unlock powerful matches</p>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700">
              Step {Math.min(currentStep + 1, STEPS.length)} of {STEPS.length}: {STEPS[currentStep]?.title || ''}
            </span>
            <span className="text-sm text-violet-600 font-medium">{Math.round(progressPercent)}%</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        {saveProgressMutation.isError && <p role="alert" className="mb-4 text-sm text-destructive">Could not save your progress. Please try again.</p>}
        <fieldset disabled={saveProgressMutation.isPending || leaving} className="min-w-0">
        {/* Step Content */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-8 mb-6">
          {CurrentStepComponent && (
            <CurrentStepComponent
              data={STEPS[currentStep]?.title === 'Skill Matches' ? (stepData[currentStep - 1] || {}) : (stepData[currentStep] || {})}
              onComplete={handleStepComplete}
              inOnboarding
              onNext={() => handleStepComplete(stepData[currentStep] || {})}
              onUpdate={async (data) => {
                const newStepData = { ...stepData, [currentStep]: data };
                setStepData(newStepData);
              }}
              onChange={(data) => {
                const newStepData = { ...stepData, [currentStep]: data };
                setStepData(newStepData);
              }}
              profile={stepData[currentStep]}
              user={user}
              allStepData={stepData}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            onClick={handleBack}
            disabled={currentStep === 0}
            className="gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </Button>

          <div className="flex items-center gap-2">
            {currentStep !== DATING_INTRO_STEP && <Button
              variant="ghost"
              onClick={handleSkip}
              className="text-slate-500"
            >
              Skip
            </Button>}
            <Button
              variant="ghost"
              onClick={async () => {
                setLeaving(true);
                finishingOnboarding.current = true;
                try {
                  await saveProgressMutation.mutateAsync({
                    current_step: currentStep,
                    completed_steps: progress?.completed_steps || [],
                    step_data: stepData,
                    status: 'skipped',
                    welcome_overview_pending: progress?.status !== 'skipped' || progress.welcome_overview_pending === true
                  });
                } catch {
                  finishingOnboarding.current = false;
                  setLeaving(false);
                  return;
                }

                // Ensure basic profile exists
                try {
                  const existingProfiles = await base44.entities.UserProfile.filter({ user_id: user.email });
                  if (!existingProfiles?.length) {
                    const baseHandle = (user.full_name?.split(' ')?.[0] || user.email.split('@')[0] || 'agent').toLowerCase().replace(/[^a-z0-9_]/g, '');
                    let handle = baseHandle || 'agent';
                    let collision = await base44.entities.UserProfile.filter({ handle });
                    while (collision?.length) {
                      handle = `${baseHandle}${Math.floor(Math.random() * 10000)}`;
                      collision = await base44.entities.UserProfile.filter({ handle });
                    }
                    await base44.entities.UserProfile.create({
                      user_id: user.email,
                      display_name: user.full_name || handle,
                      handle
                    });
                  }
                } catch (e) {
                  console.error('Profile creation on skip-all failed:', e);
                }

                // Assign SA number
                try {
                  await base44.functions.invoke('assignSaNumber', {});
                } catch (e) {
                  console.error('SA# assignment on skip-all failed:', e);
                }

                try { localStorage.setItem('onboardingComplete', '1'); } catch {}
                window.location.href = nextPage;
              }}
              className="text-amber-600 hover:text-amber-700"
            >
              {leaving ? 'Saving…' : 'Finish later'}
            </Button>
          </div>
        </div>

        {/* GGG Rewards Progress */}
        <div className="mt-6">
          <OnboardingRewardsBar 
            currentStep={currentStep} 
            completedSteps={progress?.completed_steps || []} 
          />
        </div>

        {/* Section Navigator */}
        <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wide">Jump to Section</p>
          <div className="flex flex-wrap gap-2">
            {STEPS.slice(currentStep + 1, currentStep + 6).map((step) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(step.id)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 hover:border-violet-300 hover:bg-violet-50 text-slate-700 transition-colors"
              >
                {step.title}
              </button>
            ))}
            {currentStep + 6 < STEPS.length && (
              <span className="px-3 py-1.5 text-xs text-slate-400">+{STEPS.length - currentStep - 6} more</span>
            )}
          </div>
        </div>
        </fieldset>
      </div>

      {/* AI Onboarding Assistant */}
      <AIOnboardingAssistant 
        currentStep={currentStep}
        stepTitle={STEPS[currentStep]?.title}
        userGoals={stepData[6]?.desires || stepData[4]?.values || []}
      />
    </div>
  );
}