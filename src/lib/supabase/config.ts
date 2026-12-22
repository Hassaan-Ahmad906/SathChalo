export function readPublicSupabaseConfig(urlValue?: string, keyValue?: string) {
  const key = keyValue?.trim();
  if (!urlValue || !key || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return null;
  try {
    const url = new URL(urlValue.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/' || (url.port && url.port !== '443')) return null;
    return { url: url.origin, publishableKey: key };
  } catch { return null; }
}
