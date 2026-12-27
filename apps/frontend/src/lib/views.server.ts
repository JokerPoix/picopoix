import type { getAnalyticsConfig } from "./analytics.ts";

type Config = ReturnType<typeof getAnalyticsConfig>;

export function isHomeView(request: Request, response: Response) {
  const headers = request.headers;
  return (
    request.method === "GET" &&
    new URL(request.url).pathname === "/" &&
    response.status === 200 &&
    response.headers.get("content-type")?.startsWith("text/html") &&
    headers.get("accept")?.includes("text/html") &&
    (headers.get("sec-fetch-dest") ?? "document") === "document" &&
    !headers.has("purpose") &&
    !headers.has("sec-purpose") &&
    headers.get("dnt") !== "1" &&
    headers.get("sec-gpc") !== "1"
  );
}

// Seul un total est conservé entre deux envois. Aucune requête visiteur n’est mise en file.
export function createViewCounter(config: Config, send: typeof fetch = fetch) {
  // En développement, localhost désigne le conteneur frontend, pas Umami.
  const origin = config?.url.startsWith("http://") ? "http://umami:3000" : config?.url;
  let total = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!config || !total) return;
    const event = {
      type: "event",
      payload: {
        website: config.website,
        hostname: "picopoix.fr",
        url: "/",
        title: "Accueil PicoPoix",
      },
    };
    const count = total;
    total = 0;
    try {
      const result = await send(`${origin}/api/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 PicoPoix/1.0" },
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify(Array(count).fill(event)),
      });
      if (!result.ok || (await result.json()).processed !== count) throw new Error();
    } catch {
      console.warn("Umami indisponible ou lot incomplet.");
    }
  }

  function count() {
    if (!config) return;
    total++;
    // Umami 3.5.1 accepte au maximum 500 événements par lot.
    if (total === 500) void flush();
    else if (!timer) {
      timer = setTimeout(flush, 60000 - (Date.now() % 60000));
      timer.unref();
    }
  }
  return { count, flush };
}
