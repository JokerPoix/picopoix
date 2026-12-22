import assert from "node:assert/strict";
import { test } from "node:test";
import {
  analyticsOrigin,
  getAnalyticsConfig,
  readPreference,
  recordVisit,
} from "../src/lib/analytics.ts";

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

test("une préférence corrompue ou expirée ne vaut pas accord", () => {
  assert.equal(readPreference(null), null);
  assert.equal(readPreference("invalide"), null);
  const preference = JSON.stringify({ choice: "accepted", expires: 10 });
  assert.equal(readPreference(preference, 9), "accepted");
  assert.equal(readPreference(preference, 10), null);
  assert.equal(readPreference('{"choice":"declined","expires":20}', 10), "declined");
});

test("aucun envoi sans accord, sans site ou hors de la page publique", async () => {
  const unexpected = async () => assert.fail("Appel réseau inattendu");
  await recordVisit(null, "accepted", home, "", unexpected);
  await recordVisit(config, null, home, "", unexpected);
  await recordVisit(config, "declined", home, "", unexpected);
  for (const path of ["/admin", "/admin/", "/api/health"]) {
    await recordVisit(config, "accepted", new URL(path, home), "", unexpected);
  }
});

test("une visite consentie exclut les cookies, fragments et paramètres", async () => {
  let calls = 0;
  await recordVisit(
    config,
    "accepted",
    home,
    "https://source.example/prive?q=abc",
    async (url, init) => {
      calls++;
      assert.equal(url, `${origin}/api/send`);
      assert.equal(init?.credentials, "omit");
      assert.equal(init?.referrerPolicy, "no-referrer");
      assert.deepEqual(JSON.parse(String(init?.body)), {
        type: "event",
        payload: {
          website,
          hostname: home.hostname,
          url: "/",
          title: "Accueil PicoPoix",
          referrer: "https://source.example",
        },
      });
      return new Response();
    },
  );
  assert.equal(calls, 1);
});
