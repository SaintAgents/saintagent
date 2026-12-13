import { featureInventory } from '@/components/tour/featureInventory';

const guides = {
  CommandDeck: ['Command Deck', 'This is your home base for activity, shortcuts, and getting started.', 'Use the activity cards to jump to common areas, open Getting Started Tours for guided practice, or use Controls Deck to arrange what you see here.'],
  MyCommandCenter: ['My Command Center', 'This workspace brings your priorities, signals, and opportunities together.', 'Start with your overview, open a card to explore what needs attention, or use the guide when you want help deciding what to do next.'],
  TimeBank: ['Time Bank', 'Review your time credits and the hours you’ve given or received in Time wallet.', 'Use the time log to record help given or received, then check the history to confirm your entry. Time credits are separate from cash and GGG.'],
  ProjectTrack: ['GGT Command', 'This is where you track projects and their progress through review.', 'Open the project list and select a project to see its details and current status.'],
  MissionDetail: ['Mission details', 'This page explains a mission, its goals, and how to take part.', 'Start with Overview. Check the participation options, then use Discussion to follow the conversation when available.'],
  ListingDetail: ['Listing details', 'This is where you review a marketplace listing and the terms of the offer.', 'Read the description and reviews first, then check which contact or booking options the listing provides.'],
  EventDetail: ['Event details', 'This page shows the event description, schedule, and location or joining information.', 'Check the date and joining details before using the available RSVP controls.'],
};
const inventory = featureInventory.flatMap(group => group.features);
const clean = value => value?.replace(/\s+/g, ' ').trim();

export function buildPageWalkthrough(page) {
  const samePage = key => key?.toLowerCase() === page.toLowerCase();
  const main = Array.from(document.querySelectorAll('main[data-page]')).find(node => samePage(node.dataset.page));
  const visible = node => node.getClientRects().length && window.getComputedStyle(node).visibility === 'visible' && !node.closest('[aria-hidden="true"], [inert], [role="dialog"]');
  const heading = main && Array.from(main.querySelectorAll('h1')).find(visible);
  const guide = Object.entries(guides).find(([key]) => samePage(key))?.[1];
  const feature = inventory.find(([, , key]) => samePage(key));
  const title = guide?.[0] || clean(heading?.textContent)?.slice(0, 100) || feature?.[0] || page.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  const controls = main ? Array.from(main.querySelectorAll('[role="tab"], button, input[placeholder]')).filter(visible) : [];
  const labels = [...new Set(controls.map(node => clean(node.getAttribute('aria-label') || node.getAttribute('placeholder') || node.textContent || node.title)).filter(label => label && /\p{L}/u.test(label) && label.length <= 48))].slice(0, 5);
  const options = labels.length ? `Look for these controls on this page: ${labels.join(', ')}.` : '';
  const text = guide ? guide.slice(1).join(' ') : [feature?.[1], options].filter(Boolean).join(' ');
  return { title, text: text || 'I don’t have a walkthrough for this view yet. If the page is still loading, try again once it’s ready.' };
}