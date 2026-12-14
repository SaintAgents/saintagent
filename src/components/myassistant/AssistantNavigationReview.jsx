import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { splitAssistantMessage } from '@/components/myassistant/assistantMessageContext';

const destinations = { CommandDeck: 'Command Deck', Profiles: 'Members', Projects: 'Projects', Missions: 'Missions', Marketplace: 'Marketplace', News: 'News' };
export const navigationSetting = 'driveNavigation';

export default function AssistantNavigationReview({ messages, requestId }) {
  const navigate = useNavigate();
  const [decision, setDecision] = useState(null);
  if (!requestId) return null;
  const index = messages.findLastIndex(message => message.role === 'user');
  const context = typeof messages[index]?.content === 'string' ? splitAssistantMessage(messages[index].content).context : null;
  if (context?.workflowHelp?.requestId !== requestId) return null;
  const calls = messages.slice(index + 1).flatMap(message => message.tool_calls || []).filter(call => call.name === 'proposeAssistantNavigation');
  const call = calls.at(-1);
  if (!call || ['pending', 'running', 'in_progress'].includes(call.status)) return null;
  let proposal = call.results;
  if (typeof proposal === 'string') { try { proposal = JSON.parse(proposal); } catch { proposal = null; } }
  proposal = proposal?.data ?? proposal;
  const destination = proposal?.destination;
  if (!['completed', 'success'].includes(call.status) || proposal?.kind !== 'assistant_navigation_proposal' || proposal.requires_confirmation !== true || !Object.hasOwn(destinations, destination)) {
    return <p role="status" className="border-t px-3 py-2 text-sm">Couldn’t prepare navigation. No page was opened; ask for steps or open the page manually.</p>;
  }
  const label = destinations[destination];
  if (decision) return <p role="status" className="border-t px-3 py-2 text-sm">{decision === 'cancelled' ? 'Navigation cancelled. No page was opened.' : `Approved navigation to ${label}.`}</p>;
  return <section aria-label="Confirm assistant navigation" className="shrink-0 space-y-2 border-t bg-card px-3 py-2 text-sm">
    <p>Open <strong>{label}</strong>? My Assistant won’t click controls or submit anything on that page.</p>
    <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => setDecision('cancelled')}>Cancel</Button>
      <Button type="button" size="sm" onClick={() => { setDecision('approved'); navigate(`/${destination}`); }}>Approve and open</Button>
    </div>
  </section>;
}