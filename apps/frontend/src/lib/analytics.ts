export function analyticsOrigin(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getAnalyticsConfig(origin?: string, website?: string) {
  const url = analyticsOrigin(origin);
  if (!url || !website || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(website)) return null;
  return { url, website };
}
