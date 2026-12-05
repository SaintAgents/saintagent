import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import MagicFillFieldList from '@/components/ai/MagicFillFieldList';
import { normalizeProfileField, saveCompletionFields } from '@/components/ai/profileCompletionFields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import {
  Sparkles,
  Loader2,
  CheckCircle2,
  User,
  Heart,
  Zap,
  Target,
  MapPin,
  Star,
  X,
  Lightbulb,
  TrendingUp,
  Wand2,
  ArrowRight,
  RotateCw,
  RotateCcw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';
import ProfileFieldEditDialog from './ProfileFieldEditDialog';

const FIELD_CONFIG = {
  bio: {
    label: 'Bio',
    icon: User,
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    weight: 15,
    description: 'Tell others about yourself'
  },
  skills: {
    label: 'Skills',
    icon: Zap,
    color: 'text-amber-500',
    bg: 'bg-amber-50',
    weight: 20,
    description: 'What can you offer or teach?'
  },
  interests: {
    label: 'Interests',
    icon: Heart,
    color: 'text-rose-500',
    bg: 'bg-rose-50',
    weight: 15,
    description: 'What topics excite you?'
  },
  spiritual_practices: {
    label: 'Spiritual Practices',
    icon: Star,
    color: 'text-violet-500',
    bg: 'bg-violet-50',
    weight: 15,
    description: 'Your meditation, yoga, or other practices'
  },
  core_values: {
    label: 'Core Values',
    icon: Target,
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
    weight: 15,
    description: 'What principles guide your life?'
  },
  location: {
    label: 'Location',
    icon: MapPin,
    color: 'text-cyan-500',
    bg: 'bg-cyan-50',
    weight: 10,
    description: 'Where are you based?'
  },
  avatar_url: {
    label: 'Profile Photo',
    icon: User,
    color: 'text-pink-500',
    bg: 'bg-pink-50',
    weight: 10,
    description: 'Add a photo to connect better'
  }
};


export default function AIProfileCompletionPrompt({ profile: savedProfile, showCard = true, onComplete }) {
  const queryClient = useQueryClient();
  const { data: skills, isError: skillsError } = useQuery({
    queryKey: ['skills', savedProfile?.user_id],
    queryFn: () => base44.entities.Skill.filter({ user_id: savedProfile.user_id }),
    enabled: !!savedProfile?.user_id,
    staleTime: 30 * 60 * 1000,
  });
  const profile = savedProfile && { ...savedProfile, interests: savedProfile.interest_tags || [],
    core_values: savedProfile.values_tags || [], skills: skills?.filter(skill => skill.type !== 'seek').map(skill => skill.skill_name) || [] };
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeField, setActiveField] = useState(null);
  const [formData, setFormData] = useState({});
  const [magicFilling, setMagicFilling] = useState(false);
  const [magicResults, setMagicResults] = useState(null);
  const [magicError, setMagicError] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem('profileCompletionDismissed') === 'true';
    } catch {
      return false;
    }
  });

  // Calculate completion percentage
  const calculateCompletion = () => {
    if (!profile) return 0;
    
    let totalWeight = 0;
    let completedWeight = 0;
    
    Object.entries(FIELD_CONFIG).forEach(([field, config]) => {
      totalWeight += config.weight;
      const value = profile[field];
      if (value && (Array.isArray(value) ? value.length > 0 : value.trim?.() !== '')) {
        completedWeight += config.weight;
      }
    });
    
    return Math.round((completedWeight / totalWeight) * 100);
  };

  const completionPercent = calculateCompletion();

  // Get missing fields
  const getMissingFields = () => {
    if (!profile) return [];
    
    return Object.entries(FIELD_CONFIG)
      .filter(([field]) => {
        if (field === 'skills' && !skills && !skillsError) return false;
        const value = profile[field];
        return !value || (Array.isArray(value) && value.length === 0) || (typeof value === 'string' && !value.trim());
      })
      .map(([field, config]) => ({ field, ...config }))
      .sort((a, b) => b.weight - a.weight);
  };

  const missingFields = getMissingFields();
  const priorities = (analysis?.priority_fields || []).slice(0, 3);
  const recommendations = [...missingFields].sort((a, b) => {
    const order = field => { const index = priorities.findIndex(item => item.field === field); return index < 0 ? priorities.length : index; };
    return order(a.field) - order(b.field);
  });
  const magicFields = missingFields.map(({ field }) => field).filter(field => field !== 'avatar_url');
  const openField = (field, value = profile?.[field]) => {
    updateMutation.reset();
    setFormData({ [field]: normalizeProfileField(field, value) });
    setActiveField(field);
  };

  // AI Analysis
  const analyzeProfile = async () => {
    if (!profile) return;
    
    setIsAnalyzing(true);
    try {
      const prompt = `Analyze this user profile and provide personalized suggestions to improve it for better matching and community engagement.

PROFILE:
- Name: ${profile.display_name}
- Bio: ${profile.bio || 'Not set'}
- Location: ${profile.location || 'Not set'}
- Skills: ${profile.skills?.join(', ') || 'None listed'}
- Interests: ${profile.interests?.join(', ') || 'None listed'}
- Spiritual Practices: ${profile.spiritual_practices?.join(', ') || 'None listed'}
- Core Values: ${profile.core_values?.join(', ') || 'None listed'}
- Has Photo: ${profile.avatar_url ? 'Yes' : 'No'}

Provide:
1. An overall assessment of profile completeness
2. The TOP 3 most impactful fields to complete first
3. Personalized suggestions for each missing field based on what IS filled in
4. A motivating message about why completing the profile helps`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            completeness_assessment: { type: "string" },
            priority_fields: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  reason: { type: "string" },
                  suggestion: { type: "string" },
                  example_values: { type: "array", items: { type: "string" } }
                }
              }
            },
            motivation_message: { type: "string" },
            match_quality_boost: { type: "number" }
          }
        }
      });

      setAnalysis(response);
    } catch (error) {
      console.error('Profile analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Magic Fill All - AI generates all missing fields at once
  const handleMagicFill = async () => {
    if (!profile || !magicFields.length) return;
    setMagicError(false);
    setMagicFilling(true);
    try {
      const profileContext = `Name: ${profile.display_name}\nBio: ${profile.bio || 'Not set'}\nSkills: ${(profile.skills || []).join(', ') || 'None'}\nInterests: ${(profile.interests || []).join(', ') || 'None'}\nPractices: ${(profile.spiritual_practices || []).join(', ') || 'None'}\nValues: ${(profile.core_values || []).join(', ') || 'None'}\nLocation: ${profile.location || 'Not set'}\nMystical ID: ${profile.mystical_identifier || ''}\nSign: ${profile.astrological_sign || ''}`;
      
      const missing = magicFields;
      
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate profile content for these missing fields: ${missing.join(', ')}
        
Based on this existing profile:\n${profileContext}

For each field, generate the best possible content that feels authentic and personal.
- bio: 2-3 engaging sentences
- skills: array of 5-8 specific skills  
- interests: array of 5-8 interest topics
- spiritual_practices: array of 3-5 practices (use snake_case like "sound_healing")
- core_values: array of 4-6 values
- location: only format a location explicitly known from the profile; otherwise omit it. Never invent a location, credentials, or experiences.

Only include fields that are in the missing list: ${missing.join(', ')}`,
        response_json_schema: {
          type: "object",
          properties: {
            bio: { type: "string" },
            skills: { type: "array", items: { type: "string" } },
            interests: { type: "array", items: { type: "string" } },
            spiritual_practices: { type: "array", items: { type: "string" } },
            core_values: { type: "array", items: { type: "string" } },
            location: { type: "string" },
            summary: { type: "string" }
          }
        }
      });
      
      // Filter to only missing fields
      const filtered = {};
      missing.forEach(f => {
        const value = normalizeProfileField(f, response?.[f]);
        if (value.length) filtered[f] = value;
      });
      setMagicResults({ fields: filtered, summary: response?.summary });
    } catch {
      setMagicError(true);
    } finally {
      setMagicFilling(false);
    }
  };

  const applyMagicResults = () => {
    if (!profile?.id || !Object.keys(magicResults?.fields || {}).length) return;
    updateMutation.mutate(magicResults.fields, { onSuccess: () => setMagicResults(null) });
  };

  // Auto-analyze on mount if profile is incomplete
  useEffect(() => {
    if ((skills || skillsError) && profile && completionPercent < 80 && !analysis && !dismissed) {
      // Only auto-analyze if significantly incomplete
      if (completionPercent < 50) {
        analyzeProfile();
      }
    }
  }, [profile?.id, !!skills, skillsError]);

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: updates => saveCompletionFields(profile, updates),
    onSuccess: (_, updates) => {
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      if (updates.skills) queryClient.invalidateQueries({ queryKey: ['skills', profile.user_id] });
      if (!Object.hasOwn(updates, 'avatar_url')) {
        setActiveField(null);
        setFormData({});
      }
      onComplete?.();
    }
  });

  const fieldValue = activeField ? normalizeProfileField(activeField, formData[activeField]) : '';
  const handleSaveField = () => {
    if (!activeField || !fieldValue.length) return;
    if (magicResults) {
      setMagicResults(previous => ({ ...previous, fields: { ...previous.fields, [activeField]: fieldValue } }));
      setActiveField(null);
      return;
    }
    updateMutation.mutate({ [activeField]: fieldValue });
  };

  const toggleArrayItem = (field, item) => {
    const current = normalizeProfileField(field, formData[field]);
    const updated = current.includes(item)
      ? current.filter(i => i !== item)
      : [...current, item];
    setFormData(prev => ({ ...prev, [field]: updated }));
  };

  // Restart onboarding handler
  const handleRestartOnboarding = async () => {
    if (!profile?.user_id) return;
    try {
      const progressRecords = await base44.entities.OnboardingProgress.filter({ user_id: profile.user_id });
      if (progressRecords?.[0]) {
        await base44.entities.OnboardingProgress.update(progressRecords[0].id, {
          current_step: 0,
          status: 'in_progress',
          completed_steps: []
        });
      }
      try {
        localStorage.removeItem('onboardingComplete');
        localStorage.removeItem('onboardingJustCompleted');
      } catch {}
      window.location.href = createPageUrl('Onboarding');
    } catch (err) {
      console.error('Failed to restart onboarding:', err);
    }
  };

  if (dismissed || (completionPercent >= 95 && !activeField && !magicResults)) {
    return null;
  }

  // Compact inline prompt (for dashboard cards)
  if (!showCard) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200">
        <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center shrink-0">
          <Lightbulb className="w-5 h-5 text-violet-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900">Profile {completionPercent}% complete</p>
          <p className="text-xs text-slate-500 truncate">
            Add {missingFields[0]?.label?.toLowerCase()} to improve matches
          </p>
        </div>
        <Button 
          size="sm" 
          variant="outline"
          onClick={() => window.location.href = createPageUrl('Profile') + '?edit=true'}
        >
          Complete
        </Button>
      </div>
    );
  }

  return (
    <>
      <Card data-profile-completion className="border-violet-200 bg-gradient-to-br from-violet-50/70 to-indigo-50/70 overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-500" />
              Complete Your Profile
            </CardTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8"
              onClick={() => {
                setDismissed(true);
                try {
                  localStorage.setItem('profileCompletionDismissed', 'true');
                } catch {}
              }}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Progress bar */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-slate-600">Profile Completion</span>
              <span className={cn(
                "font-medium",
                completionPercent >= 80 ? "text-emerald-600" : 
                completionPercent >= 50 ? "text-amber-600" : "text-rose-600"
              )}>
                {completionPercent}%
              </span>
            </div>
            <Progress value={completionPercent} className="h-2" />
            {completionPercent < 80 && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 gap-1.5 text-xs text-violet-600 hover:text-violet-700 px-2 h-7"
                onClick={handleRestartOnboarding}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Redo Onboarding
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {/* Magic Fill Results Preview */}
          {magicResults ? (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-gradient-to-r from-violet-100 to-indigo-100 border border-violet-200">
                <div className="flex items-center gap-2 mb-2">
                  <Wand2 className="w-4 h-4 text-violet-600" />
                  <span className="text-sm font-semibold text-violet-800">AI-Generated Profile</span>
                </div>
                <p className="text-xs text-violet-700">{magicResults.summary}</p>
              </div>

              <p className="text-sm text-muted-foreground">Open any draft to edit it or get more suggestions before applying.</p>
              <MagicFillFieldList fields={magicResults.fields} config={FIELD_CONFIG} onEdit={openField} disabled={updateMutation.isPending} />
              {updateMutation.isError && <p role="alert" className="text-sm text-destructive">Could not apply all changes. Your drafts are still here; try again.</p>}

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" disabled={updateMutation.isPending} onClick={() => { updateMutation.reset(); setMagicResults(null); }}>
                  Discard
                </Button>
                <Button 
                  className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700" 
                  onClick={applyMagicResults}
                  disabled={updateMutation.isPending || !Object.keys(magicResults.fields).length}
                >
                  {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Apply All
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Magic Fill + Go to Profile */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-md"
                  onClick={handleMagicFill}
                  disabled={magicFilling || !magicFields.length}
                >
                  {magicFilling ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      AI is writing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Magic Fill
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => window.location.href = createPageUrl('Profile')}
                >
                  <User className="w-4 h-4" />
                  Edit Profile
                </Button>
              </div>

              {magicError && <p role="alert" className="text-sm text-destructive">Could not generate drafts. Try Magic Fill again.</p>}
              {/* AI Analysis */}
              {analysis ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-white border">
                    <p className="text-sm text-slate-700">{analysis.completeness_assessment}</p>
                    {analysis.match_quality_boost && (
                      <div className="flex items-center gap-2 mt-2">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs text-emerald-600">
                          Complete profile for up to {analysis.match_quality_boost}% better matches
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Priority fields */}
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Recommended to complete
                    </p>
                    <p className="text-xs text-violet-600 italic">{analysis.motivation_message}</p>
                    {recommendations.map(fieldConfig => {
                      const item = priorities.find(priority => priority.field === fieldConfig.field);
                      const Icon = fieldConfig.icon;
                      
                      return (
                        <button
                          key={fieldConfig.field}
                          disabled={magicFilling}
                          onClick={() => openField(fieldConfig.field)}
                          className="w-full flex items-start gap-3 p-3 rounded-lg bg-white border hover:border-violet-300 hover:shadow-sm transition-all text-left group"
                        >
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", fieldConfig.bg)}>
                            <Icon className={cn("w-4 h-4", fieldConfig.color)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900">{fieldConfig.label}</p>
                            <p className="text-xs text-slate-500 line-clamp-2">{item?.suggestion || fieldConfig.description}</p>
                            {item?.example_values?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {item.example_values.slice(0, 3).map((v, i) => (
                                  <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-violet-50 text-violet-600 border border-violet-100">{v}</span>
                                ))}
                              </div>
                            )}
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-violet-500 shrink-0 mt-1 transition-colors" />
                        </button>
                      );
                    })}
                  </div>

                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="w-full gap-2 text-violet-600"
                    onClick={analyzeProfile}
                    disabled={isAnalyzing}
                  >
                    <RotateCw className={cn("w-3.5 h-3.5", isAnalyzing && "animate-spin")} />
                    Re-analyze
                  </Button>
                </div>
              ) : (
                /* Missing fields list */
                <div className="space-y-2">
                  {missingFields.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.field}
                        disabled={magicFilling}
                        onClick={() => openField(item.field)}
                        className="w-full flex items-center gap-3 p-3 rounded-lg bg-white border hover:border-violet-300 hover:shadow-sm transition-all"
                      >
                        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", item.bg)}>
                          <Icon className={cn("w-4 h-4", item.color)} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className="text-sm font-medium text-slate-900">{item.label}</p>
                          <p className="text-xs text-slate-500">{item.description}</p>
                        </div>
                        <Badge variant="outline" className="text-xs shrink-0">
                          +{item.weight}%
                        </Badge>
                      </button>
                    );
                  })}

                  <Button 
                    variant="outline" 
                    className="w-full gap-2 mt-1"
                    onClick={analyzeProfile}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Get AI Suggestions
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Field Edit Dialog */}
      <ProfileFieldEditDialog
        key={activeField || 'closed'}
        activeField={activeField}
        onClose={() => setActiveField(null)}
        fieldConfig={FIELD_CONFIG}
        profile={profile}
        formData={formData}
        setFormData={setFormData}
        toggleArrayItem={toggleArrayItem}
        onSave={handleSaveField}
        onAvatarUpdate={url => updateMutation.mutateAsync({ avatar_url: url })}
        isDraft={!!magicResults}
        canSave={!!fieldValue.length}
        hasSaveError={updateMutation.isError}
        isSaving={updateMutation.isPending}
      />
    </>
  );
}