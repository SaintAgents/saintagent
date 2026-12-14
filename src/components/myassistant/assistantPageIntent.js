const routes = { 'command deck': 'CommandDeck', 'members area': 'Profiles', members: 'Profiles', project: 'Projects', projects: 'Projects', 'project directory': 'Projects', 'submit a project': 'ProjectCreate', missions: 'Missions', circles: 'Circles', marketplace: 'Marketplace', messages: 'Messages', settings: 'Settings', 'assistant setup': 'AssistantSetup', 'daily ops': 'DailyOps', meetings: 'Meetings', notes: 'Notes', 'observation deck': 'ObservationDeck', funding: 'GaiaGlobalTreasury', news: 'News' };
const projectRequest = /^(?:(?:i want|i'd like|i would like|i need) to |let's |(?:help me|can you help me) )?(?:start|create|submit) (?:a |my |a new |my first )?project(?: please)?$/;

export function assistantPageIntent(raw) {
  const text = raw.toLowerCase().replace(/[‘’]/g, "'").trim().replace(/[.!?]+$/, '').trim();
  const drive = text.match(/^(?:please )?take (?:the wheel|control)(?:[, ]+\s*(?:and\s+)?(.+))?$/);
  if (drive && !drive[1]) return { review: true };
  const request = drive?.[1] || text;
  if (projectRequest.test(request)) return { destination: /^(?:submit|create) (?:a |a new )?project$/.test(request) ? 'ProjectCreate' : 'Projects', review: !!drive };
  const command = request.match(/^(?:please )?(?:open|show(?: me)?|display|go to|navigate to|take me to) (?:the )?(.+?)(?: page)?(?: please)?$/);
  const alias = command?.[1] || (/^projects?$/.test(request) ? request : null);
  if (alias && Object.hasOwn(routes, alias)) return { destination: routes[alias], review: !!drive };
  return null;
}

export function assistantPageLabel(destination) {
  return ({ ProjectCreate: 'Create Project', Profiles: 'Members', GaiaGlobalTreasury: 'Funding' })[destination] || destination.replace(/([a-z])([A-Z])/g, '$1 $2');
}