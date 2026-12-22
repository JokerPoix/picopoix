import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBackend } from "../src/lib/health.server.ts";

const origin = "http://backend:8000";

test("interroge Symfony et ne transmet que les champs publics", async () => {
  const response = await checkBackend(origin, async (url, init) => {
    assert.equal(String(url), `${origin}/api/health`);
    assert.ok(init?.signal);
    return Response.json({ status: "ok", service: "picopoix-backend", debug: "interne" });
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { status: "ok", service: "picopoix-backend" });
});

const failures: Record<string, typeof fetch> = {
  "erreur réseau": async () => {
    throw new Error("backend:8000");
  },
  "délai dépassé": async () => {
    throw new DOMException("timeout", "TimeoutError");
  },
  "erreur HTTP": async () =>
    Response.json({ status: "ok", service: "picopoix-backend" }, { status: 500 }),
  "réponse non JSON": async () => new Response("<html>debug</html>"),
  "autre service": async () => Response.json({ status: "ok", service: "autre" }),
  "état dégradé": async () => Response.json({ status: "error", service: "picopoix-backend" }),
};

for (const [label, request] of Object.entries(failures)) {
  test(`${label} — renvoie un 503 sans détails internes`, async () => {
    const response = await checkBackend(origin, request);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await response.json(), { status: "unavailable" });
  });
}
