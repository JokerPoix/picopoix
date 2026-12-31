import { problems, services } from "../solutions.ts";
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

export function solutionEvent(headers: Headers) {
  if (
    headers.get("sec-fetch-site") !== "same-origin" ||
    headers.get("dnt") === "1" ||
    headers.get("sec-gpc") === "1"
  )
    return;
  const name = headers.get("x-solution");
  const id = headers.get("x-choice") ?? "";
  if (name === "solutions_contact_click" && !id) return { name };
  if (name === "solutions_problem_open" && problems.some((problem) => problem.id === id))
    return { name, data: { id } };
  if (
    (name === "solutions_service_open" || name === "solutions_service_contact") &&
    services.some((service) => service.id === id)
  )
    return { name, data: { id } };
}

// Seul un total par action est conservé entre deux envois. Aucune requête visiteur n’est mise en file.
export function createViewCounter(config: Config, send: typeof fetch = fetch) {
  // En développement, localhost désigne le conteneur frontend, pas Umami.
  const origin = config?.url.startsWith("http://") ? "http://umami:3000" : config?.url;
  const totals = new Map<string, number>();
  let total = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!config || !total) return;
    const batch = Array.from(totals, ([key, n]) =>
      Array(n).fill({
        type: "event",
        payload: {
          website: config.website,
          hostname: "picopoix.fr",
          ...(key
            ? { url: "/solutions", title: "Solutions PicoPoix", ...JSON.parse(key) }
            : { url: "/", title: "Accueil PicoPoix" }),
        },
      }),
    ).flat();
    // Détacher le lot avant le premier await pour conserver les visites reçues pendant l’envoi.
    totals.clear();
    const count = total;
    total = 0;
    try {
      const result = await send(`${origin}/api/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 PicoPoix/1.0" },
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify(batch),
      });
      if (!result.ok || (await result.json()).processed !== count) throw new Error();
    } catch {
      console.warn("Umami indisponible ou lot incomplet.");
    }
  }

  function count(event?: ReturnType<typeof solutionEvent>) {
    if (!config) return;
    const key = event ? JSON.stringify(event) : "";
    totals.set(key, (totals.get(key) ?? 0) + 1);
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
