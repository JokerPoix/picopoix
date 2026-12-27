import assert from "node:assert/strict";
import { test } from "node:test";
import { analyticsOrigin, getAnalyticsConfig } from "../src/lib/analytics.ts";

import { createViewCounter, isHomeView } from "../src/lib/views.server.ts";

const origin = "http://127.0.0.1:3001";
const website = "c50abb39-5c53-4b79-b403-4eb568e7b6aa";
const config = getAnalyticsConfig(origin, website);
const home = new URL("https://picopoix.example/?email=confidentiel#prive");

test("configuration absente ou invalide : pas de suivi", () => {
  assert.equal(getAnalyticsConfig(undefined, website), null);
  assert.equal(getAnalyticsConfig(origin, "invalide"), null);
  assert.equal(analyticsOrigin("http://stats.example"), null);
  assert.equal(analyticsOrigin("https://anonymous@stats.example/"), null);
  assert.equal(analyticsOrigin("https://stats.example/"), "https://stats.example");
});

const html = new Response(null, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const headers = {
  accept: "text/html",
  cookie: "private=1",
  referer: "https://source.example",
  "user-agent": "private",
  "x-forwarded-for": "192.0.2.1",
};

test("seuls les chargements HTML de l’accueil sont éligibles", () => {
  assert.ok(isHomeView(new Request(home, { headers }), html));
  for (const path of ["/admin", "/api/health", "/autre"]) {
    assert.ok(!isHomeView(new Request(new URL(path, home), { headers }), html));
  }
  assert.ok(!isHomeView(new Request(home, { headers, method: "HEAD" }), html));
  assert.ok(!isHomeView(new Request(home, { headers }), new Response(null, { status: 500 })));
  for (const [key, value] of [
    ["accept", "application/json"],
    ["purpose", "prefetch"],
    ["sec-purpose", "prefetch"],
    ["sec-fetch-dest", "iframe"],
    ["dnt", "1"],
    ["sec-gpc", "1"],
  ] as const) {
    assert.ok(!isHomeView(new Request(home, { headers: { ...headers, [key]: value } }), html), key);
  }
});

test("lot identique sans URL privée, en-têtes ou identifiant du visiteur", async () => {
  const calls: Request[] = [];
  const views = createViewCounter(config, async (input, init) => {
    calls.push(new Request(input, init));
    return Response.json({ processed: 2 });
  });
  views.count();
  views.count();
  assert.equal(calls.length, 0);
  await views.flush();
  await views.flush();
  assert.equal(calls.length, 1);
  const request = calls[0];
  assert.ok(request);
  assert.equal(request.url, "http://umami:3000/api/batch");
  assert.equal(request.redirect, "error");
  assert.equal(request.credentials, "omit");
  assert.deepEqual(Object.fromEntries(request.headers), {
    "content-type": "application/json",
    "user-agent": "Mozilla/5.0 PicoPoix/1.0",
  });
  const view = {
    type: "event",
    payload: { website, hostname: "picopoix.fr", url: "/", title: "Accueil PicoPoix" },
  };
  assert.deepEqual(await request.json(), [view, view]);
});

test("sans configuration aucun appel, en cas de panne aucun renvoi", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  let calls = 0;
  const fail = async () => {
    calls++;
    throw new Error("offline");
  };
  for (const setting of [null, config]) {
    const views = createViewCounter(setting, fail);
    views.count();
    await views.flush();
    await views.flush();
  }
  assert.equal(calls, 1);
  assert.equal(warn.mock.callCount(), 1);
});

test("en production la cible HTTPS provient uniquement de la configuration", async () => {
  const calls: Request[] = [];
  const views = createViewCounter(
    getAnalyticsConfig("https://stats.example.org", website),
    async (input, init) => {
      calls.push(new Request(input, init));
      return Response.json({ processed: 1 });
    },
  );
  views.count();
  await views.flush();
  assert.equal(calls[0]?.url, "https://stats.example.org/api/batch");
  assert.equal(calls[0]?.headers.has("x-forwarded-for"), false);
});
