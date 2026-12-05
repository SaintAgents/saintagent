import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import AvatarUploader from '@/components/profile/AvatarUploader';
import { isProfileList, normalizeProfileField } from '@/components/ai/profileCompletionFields';
import AIFieldAssistant from './AIFieldAssistant';

const SUGGESTED_VALUES = [
  'compassion', 'integrity', 'authenticity', 'growth', 'service', 'community',
  'creativity', 'wisdom', 'love', 'freedom', 'joy', 'peace', 'harmony', 'purpose'
];

const SUGGESTED_PRACTICES = [
  'meditation', 'yoga', 'breathwork', 'prayer', 'journaling', 'mindfulness',
  'energy_work', 'sound_healing', 'tarot', 'astrology', 'qigong', 'tai_chi'
];

const SUGGESTED_SKILLS = [
  'coaching', 'writing', 'design', 'programming', 'marketing', 'teaching',
  'healing', 'consulting', 'facilitation', 'speaking', 'art', 'music'
];

export default function ProfileFieldEditDialog({
  activeField,
  onClose,
  fieldConfig,
  profile,
  formData,
  setFormData,
  toggleArrayItem,
  onSave,
  onAvatarUpdate,
  isDraft,
  canSave,
  hasSaveError,
  isSaving
}) {
  if (!activeField || !fieldConfig) return null;

  const config = fieldConfig[activeField];
  if (!config) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent data-dark-contrast className="sm:max-w-md max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {React.createElement(config.icon, { className: cn("w-5 h-5", config.color) })}
            {isDraft ? 'Edit draft:' : 'Edit'} {config.label}
          </DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Bio field */}
          {activeField === 'bio' && (
            <div className="space-y-3">
              <Textarea
                placeholder="Tell others about yourself, your journey, and what you're passionate about..."
                value={formData.bio || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                className="min-h-[120px]"
              />

            </div>
          )}

          {/* Location field */}
          {activeField === 'location' && (
            <div className="space-y-3">
              <Input
                placeholder="City, Country"
                value={formData.location || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              />

            </div>
          )}

          {/* Skills field */}
          {activeField === 'skills' && (
            <ArrayFieldEditor
              field="skills"
              profile={profile}
              formData={formData}
              setFormData={setFormData}
              toggleArrayItem={toggleArrayItem}
              suggestions={SUGGESTED_SKILLS}
              hoverColor="hover:bg-amber-50"
              label="Select or add your skills:"
            />
          )}

          {/* Core Values field */}
          {activeField === 'core_values' && (
            <ArrayFieldEditor
              field="core_values"
              profile={profile}
              formData={formData}
              setFormData={setFormData}
              toggleArrayItem={toggleArrayItem}
              suggestions={SUGGESTED_VALUES}
              hoverColor="hover:bg-emerald-50"
              label="What principles guide your life?"
            />
          )}

          {/* Spiritual Practices field */}
          {activeField === 'spiritual_practices' && (
            <ArrayFieldEditor
              field="spiritual_practices"
              profile={profile}
              formData={formData}
              setFormData={setFormData}
              toggleArrayItem={toggleArrayItem}
              suggestions={SUGGESTED_PRACTICES}
              hoverColor="hover:bg-violet-50"
              label="Select your practices:"
              formatLabel={(s) => s.replace(/_/g, ' ')}
            />
          )}

          {/* Interests field */}
          {activeField === 'interests' && (
            <div className="space-y-3">
              <Textarea
                placeholder="What topics excite you? (comma separated)"
                value={Array.isArray(formData.interests) ? formData.interests.join(', ') : formData.interests || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, interests: e.target.value }))}
              />

            </div>
          )}

          {activeField === 'avatar_url' && <AvatarUploader currentAvatar={profile.avatar_url} displayName={profile.display_name} onAvatarUpdate={onAvatarUpdate} />}
          <AIFieldAssistant field={activeField} profile={profile} currentValue={formData[activeField]}
            onApplySuggestion={value => setFormData(prev => ({
              ...prev,
              [activeField]: isProfileList(activeField)
                ? normalizeProfileField(activeField, [...normalizeProfileField(activeField, prev[activeField]), value])
                : value,
            }))} />
        </div>
        {hasSaveError && activeField !== 'avatar_url' && <p role="alert" className="text-sm text-destructive">Could not save this field. Your edits are still here; please try again.</p>}

        {activeField !== 'avatar_url' && (
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
            <Button onClick={onSave} disabled={isSaving || !canSave} className="gap-2">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {isDraft ? 'Save draft' : 'Save'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ArrayFieldEditor({ field, profile, formData, setFormData, toggleArrayItem, suggestions, hoverColor, label, formatLabel }) {
  const [custom, setCustom] = React.useState('');
  const selected = formData[field] || profile?.[field] || [];
  const fmt = formatLabel || ((s) => s);
  const addCustom = () => {
    if (!custom.trim()) return;
    const additions = normalizeProfileField(field, custom);
    setFormData(prev => ({ ...prev, [field]: normalizeProfileField(field, [...normalizeProfileField(field, prev[field]), ...additions]) }));
    setCustom('');
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">{label}</p>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((item) => (
            <button type="button" key={item} className="rounded-full border bg-secondary px-2.5 py-1 text-xs font-medium capitalize text-secondary-foreground" aria-label={`Remove ${fmt(item)}`} onClick={() => toggleArrayItem(field, item)}>
              {fmt(item)} ×
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {suggestions.filter(s => !selected.includes(s)).map((item) => (
          <Badge
            key={item}
            variant="outline"
            className={cn("cursor-pointer capitalize", hoverColor)}
            onClick={() => toggleArrayItem(field, item)}
          >
            + {fmt(item)}
          </Badge>
        ))}
      </div>
      <div className="flex gap-2">
        <Input aria-label="Custom item" placeholder="Add a custom item" value={custom}
          onChange={event => setCustom(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); addCustom(); } }} />
        <Button type="button" variant="outline" onClick={addCustom} disabled={!custom.trim()}>Add</Button>
      </div>
    </div>
  );
}