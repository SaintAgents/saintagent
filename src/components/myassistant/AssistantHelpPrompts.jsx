import React from 'react';
import { Button } from '@/components/ui/button';

const prompts = {
  'User Types': ['What can I do as a new member?', 'How do project owners, collaborators, and reviewers work together?'],
  Modules: ['How are Projects, Missions, and Circles different?', 'What is the Observation Deck for?'],
  'Common Tasks': ['How do I submit a project?', 'How do I find collaborators for a mission?'],
  'Getting Started': ['Where should I start with my profile?', 'How do I find guided tours?'],
};
export default function AssistantHelpPrompts({ onPick }) {
  return <div className="max-h-44 shrink-0 space-y-2 overflow-auto border-b p-3 text-sm">
    {Object.entries(prompts).map(([group, items]) => <details key={group}><summary className="cursor-pointer font-medium">{group}</summary>
      {items.map(prompt => <Button key={prompt} className="mt-1 h-auto whitespace-normal text-left" size="sm" variant="outline" onClick={() => onPick(prompt)}>{prompt}</Button>)}
    </details>)}
  </div>;
}