import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, RefreshCw, Check, Wand2 } from 'lucide-react';

export default function AIFieldAssistant({ field, profile, currentValue, onApplySuggestion }) {
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [adviceOnly, setAdviceOnly] = useState(false);

  const generateSuggestions = async () => {
    setLoading(true);
    setError(false);
    const draft = Array.isArray(currentValue) ? currentValue.join(', ') : currentValue || '';
    const advice = field === 'avatar_url' || (field === 'location' && !draft.trim());
    try {
      const profileContext = `
Name: ${profile?.display_name || 'Unknown'}
Bio: ${profile?.bio || 'Not set'}
Skills: ${(profile?.skills || []).join(', ') || 'None'}
Interests: ${(profile?.interests || []).join(', ') || 'None'}
Spiritual Practices: ${(profile?.spiritual_practices || []).join(', ') || 'None'}
Core Values: ${(profile?.core_values || []).join(', ') || 'None'}
Location: ${profile?.location || 'Not set'}
Mystical ID: ${profile?.mystical_identifier || 'Not set'}
Astrological Sign: ${profile?.astrological_sign || 'Not set'}
`;

      const fieldPrompts = {
        bio: `Write 3 different engaging bio options (each 2-3 sentences) for this community member. Make them warm, authentic, and highlight their unique qualities. Base them on whatever profile data exists.`,
        skills: `Suggest 10 specific skills this person likely has based on their profile. Include both hard and soft skills. Return as a flat array of strings.`,
        interests: `Suggest 10 interest topics this person would likely resonate with based on their profile. Return as a flat array of strings.`,
        spiritual_practices: `Suggest 8 spiritual or mindfulness practices this person might enjoy based on their profile. Return as a flat array of strings using snake_case (e.g. "sound_healing").`,
        core_values: `Suggest 8 core values that align with this person's profile and spiritual orientation. Return as a flat array of strings.`,
        location: advice ? 'Give three short tips on how to enter a location at a comfortable level of precision. Do not guess where this person lives.' : 'Suggest up to three ways to format the location in the current draft. Use only the geographic facts supplied by the user.',
        avatar_url: 'Give three practical tips on choosing, lighting, or framing a recognizable community profile photo. Do not claim to have seen a photo. Return tips, not URLs.',
      };

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `${fieldPrompts[field] || 'Suggest content for this field.'}\nUse the current draft to personalize refinements. For lists, suggest new items not already in the draft. Do not invent facts, qualifications, or experiences. Bio options must be at most 500 characters.\n\nPROFILE:\n${profileContext}\nCURRENT DRAFT: ${JSON.stringify(draft)}\n${suggestions ? `Offer alternatives to these earlier suggestions: ${JSON.stringify(suggestions.suggestions)}` : ''}`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: { type: 'array', items: { type: 'string' } },
            reasoning: { type: "string" }
          }
        }
      });

      const options = (Array.isArray(response?.suggestions) ? response.suggestions : []).filter(value => typeof value === 'string' && value.trim());
      setAdviceOnly(advice);
      setSuggestions({ ...response, suggestions: options });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  if (!suggestions && !loading) {
    return (
      <div className="space-y-2">
      {error && <p role="alert" className="text-sm text-destructive">Could not load suggestions. Please try again.</p>}
      <Button
        variant="outline"
        size="sm"
        className="w-full gap-2 border-violet-200 text-violet-600 hover:bg-violet-50 hover:text-violet-700"
        onClick={generateSuggestions}
      >
        <Wand2 className="w-3.5 h-3.5" />
        {field === 'avatar_url' ? 'Get AI photo tips' : 'Get AI suggestions'}
      </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-4 rounded-lg bg-violet-50 border border-violet-200">
        <Loader2 className="w-4 h-4 animate-spin text-violet-500" />
        <span className="text-sm text-violet-600">Generating personalized suggestions...</span>
      </div>
    );
  }

  const isTextSuggestions = field === 'bio' || field === 'location';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-violet-600 flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          AI Suggestions
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs text-violet-500"
          onClick={generateSuggestions}
        >
          <RefreshCw className="w-3 h-3 mr-1" />
          More suggestions
        </Button>
      </div>

      {suggestions?.reasoning && (
        <p className="text-xs text-slate-500 italic">{suggestions.reasoning}</p>
      )}

      {error && <p role="alert" className="text-sm text-destructive">Could not load new suggestions. Please try again.</p>}
      {!suggestions.suggestions.length && <p role="status" className="text-sm text-muted-foreground">No suggestions yet. Add a detail or try again.</p>}
      {adviceOnly ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
          {suggestions.suggestions.map((tip, index) => <li key={index}>{tip}</li>)}
        </ul>
      ) : isTextSuggestions ? (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {(suggestions?.suggestions || []).map((text, idx) => (
            <button
              key={idx}
              onClick={() => onApplySuggestion(text)}
              className="w-full text-left p-3 rounded-lg border border-violet-100 bg-white hover:border-violet-300 hover:bg-violet-50 transition-all group"
            >
              <p className="text-sm text-slate-700 leading-relaxed">{text}</p>
              <span className="text-xs text-violet-500 opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex items-center gap-1">
                <Check className="w-3 h-3" /> Click to use
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {(suggestions?.suggestions || []).map((item, idx) => (
            <button type="button" key={idx} className="rounded-full border px-2.5 py-1 text-xs font-medium capitalize hover:bg-accent" onClick={() => onApplySuggestion(item)}>
              <span aria-hidden="true" className="mr-1">+</span>{item.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}