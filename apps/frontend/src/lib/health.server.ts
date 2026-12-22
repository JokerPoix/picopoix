import { isHealthy } from "./health.ts";

export async function checkBackend(
  origin = process.env.BACKEND_URL ?? "http://127.0.0.1:8000",
  request: typeof fetch = fetch,
): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  try {
    const response = await request(new URL("/api/health", origin), {
      signal: AbortSignal.timeout(3000),
      redirect: "error",
      headers: { Accept: "application/json" },
    });
    if (response.ok && isHealthy(await response.json())) {
      return Response.json({ status: "ok", service: "picopoix-backend" }, { headers });
    }
  } catch {
    // Ne jamais transmettre au navigateur une erreur interne de Symfony ou de Docker.
  }

  return Response.json({ status: "unavailable" }, { status: 503, headers });
}
