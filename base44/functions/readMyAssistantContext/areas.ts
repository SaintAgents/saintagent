export function readableAreas(user) {
  const own = { created_by_id: user.id };
  const identity = { $in: [user.id, user.email] };
  return {
    instruction: ['PersonalAssistantItem', { ...own, kind: 'instruction', status: 'active' }, 'text', null],
    memory: ['PersonalAssistantItem', { ...own, kind: 'memory', status: 'active' }, 'text', null],
    objective: ['PersonalAssistantItem', { ...own, kind: 'objective', status: 'active' }, 'text', null],
    profile: ['UserProfile', { user_id: user.email }, 'display_name handle bio location mystical_identifier birth_card birth_card_2 sun_card planetary_ruling_card astrological_sign human_design_type mbti_type interests interest_tags', '/Profile', 'display_name'],
    project: ['Project', { ...own, owner_id: identity }, 'title description status project_status progress_percent end_date', '/Projects', 'title'],
    task: ['ProjectTask', { $or: [own, { assignee_id: identity }] }, 'title description status priority due_date', '/Projects', 'title'],
    mission: ['Mission', { $or: [{ creator_id: identity }, { participant_ids: identity }] }, 'title description objective status end_time', '/Missions', 'title objective description'],
    mission_discovery: ['Mission', { $and: [{ status: 'active', is_demo: { $ne: true } }, { $or: [{ end_time: { $exists: false } }, { end_time: null }, { end_time: '' }, { end_time: { $gte: new Date().toISOString() } }] }] }, 'title description objective status end_time mission_type join_policy', '/Missions', 'title objective description'],
    note: ['Note', { ...own, is_archived: { $ne: true } }, 'title content tags', '/Notes', 'title content'],
    daily_log: ['DailyLog', { user_id: identity }, 'date overview', '/DailyOps', 'date overview'],
    meeting: ['Meeting', { $or: [{ host_id: identity }, { guest_id: identity }, { invited_ids: identity }] }, 'title scheduled_time duration_minutes status meeting_type location', '/Meetings', 'title'],
    event: ['Event', { $or: [{ host_id: identity }, { attendee_ids: identity }, { interested_ids: identity }] }, 'title description start_time end_time status location', '/Events', 'title'],
    circle: ['Circle', { $or: [{ visibility: 'public' }, { owner_id: identity }, { member_ids: identity }] }, 'name description purpose visibility category', '/Circles', 'name description'],
    listing: ['Listing', { status: 'active' }, 'title description category region listing_type payment_type price_ggg price_amount', '/Marketplace', 'title description'],
    news: ['NewsArticle', { is_published: true }, 'title summary content category published_date', '/News', 'title summary'],
    wisdom: ['WisdomCard', { $or: [own, { is_public: true }] }, 'title insight category tags', '/WisdomExchange', 'title insight'],
    watch: ['WatchItem', own, 'display_name item_type watchlist_name active', '/Watchlist', 'display_name watchlist_name'],
    saved: ['WorkspaceReference', own, 'title note kind status', '/SavedItems', 'title note'],
    research: ['IntelligenceStudy', own, 'objective summary', '/Intelligence', 'objective summary'],
    guide_plan: ['GuideActionPlan', own, 'title objective first_action milestone schedule dependencies', '/MyGuide', 'title objective'],
    document: ['HubDocument', own, 'title description folder file_type project_name', '/DocumentVault', 'title description'],
    notification: ['Notification', { user_id: identity }, 'title message is_read priority created_date', null, 'title message'],
  };
}

export function projectAssistantFields(row, fields) {
  return Object.fromEntries(fields.split(' ').flatMap(key => {
    const value = row[key];
    if (typeof value === 'string') return [[key, value.slice(0, 1600)]];
    if (typeof value === 'number' || typeof value === 'boolean') return [[key, value]];
    if (Array.isArray(value)) return [[key, value.filter(item => typeof item === 'string').slice(0, 15).map(item => item.slice(0, 120))]];
    return [];
  }));
}