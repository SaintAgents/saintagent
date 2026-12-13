export function voiceStatus(error) {
  return error?.status || error?.response?.status;
}

export function voiceUser(api) {
  return api.auth.me().catch(error => voiceStatus(error) === 401 ? null : Promise.reject(error));
}