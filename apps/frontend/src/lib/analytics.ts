export const preferenceKey = "picopoix.analytics.v1";
export type Preference = "accepted" | "declined";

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

export function readPreference(value: string | null, now = Date.now()): Preference | null {
  if (!value) return null;
  try {
    const { choice, expires } = JSON.parse(value);
    return (choice === "accepted" || choice === "declined") &&
      typeof expires === "number" &&
      expires > now
      ? choice
      : null;
  } catch {
    return null;
  }
}

export function getAnalyticsConfig(origin?: string, website?: string) {
  const url = analyticsOrigin(origin);
  if (!url || !website || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(website)) return null;
  return { url, website };
}

export async function recordVisit(
  config: ReturnType<typeof getAnalyticsConfig>,
  preference: Preference | null,
  page: URL,
  referrer: string,
  request: typeof fetch = fetch,
) {
  // Seul l’accueil est public pour le moment. Ne pas transmettre les paramètres d’URL.
  if (!config || preference !== "accepted" || page.pathname !== "/") return;
  const source = URL.canParse(referrer) ? new URL(referrer) : null;
  const external = source && /^https?:$/.test(source.protocol) && source.origin !== page.origin;
  await request(`${config.url}/api/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    keepalive: true,
    body: JSON.stringify({
      type: "event",
      payload: {
        website: config.website,
        hostname: page.hostname,
        url: page.pathname,
        title: "Accueil PicoPoix",
        referrer: external ? source.origin : "",
      },
    }),
  });
}
