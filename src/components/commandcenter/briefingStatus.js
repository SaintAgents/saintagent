export function briefingRecovery(statuses, isOffline) {
  if (isOffline) return 'You’re offline. Reconnect to load your briefing.';
  if (statuses.includes(401)) return 'Your session needs to be refreshed. Sign in again to load your briefing.';
  if (statuses.includes(403)) return 'Your account doesn’t have access to some briefing records.';
  if (statuses.includes(429)) return 'The briefing hit a request limit. Wait a minute, then select Update & refresh.';
  return 'Some briefing records couldn’t load. Select Update & refresh to try again.';
}

export const briefingErrorStatus = error => Number(error?.status ?? error?.response?.status) || 0;

export function retryBriefingRead(attempt, error) {
  const status = briefingErrorStatus(error);
  return attempt === 0 && (status === 0 || status >= 500);
}