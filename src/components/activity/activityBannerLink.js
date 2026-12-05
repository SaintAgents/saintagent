export function getActivityBannerLink(value) {
  const input = typeof value === 'string' ? value.trim() : '';
  if (!input || /[\\\s\u0000-\u001f\u007f]/.test(input)) return null;
  if (/^\/(?!\/)/.test(input)) return { href: input, external: false };

  const explicit = /^https?:\/\//i.test(input);
  if (!explicit && !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#]|$)/i.test(input)) return null;
  try {
    const url = new URL(explicit ? input : `https://${input}`);
    if (!url.hostname || url.username || url.password) return null;
    return { href: url.href, external: true };
  } catch {
    return null;
  }
}