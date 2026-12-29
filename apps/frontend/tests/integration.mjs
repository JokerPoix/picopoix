import assert from "node:assert/strict";
import { test } from "node:test";
import server from "../dist/server/server.js";

test("le formulaire Contact est rendu côté serveur avec le motif demandé", async () => {
  const response = await server.fetch(
    new Request("http://localhost:3000/contact?service=securite", {
      headers: { Accept: "text/html" },
    }),
  );
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<option value="securite" selected/);
  assert.match(html, /action="\/api\/contact"/);
  assert.doesNotMatch(html, /MAILER_DSN|smtps:\/\//);
});

const healthRequest = () => new Request("http://localhost:3000/api/health");

test("le backoffice utilise uniquement l’origine configurée et ne met rien en cache", async () => {
  const response = await server.fetch(
    new Request("http://localhost:3000/admin?next=https://example.com/"),
  );
  const origin = process.env.VITE_UMAMI_URL;
  assert.equal(response.status, origin ? 302 : 503);
  assert.equal(response.headers.get("location"), origin ? new URL(origin).origin : null);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("le rendu HTML initial contient la page PicoPoix", async () => {
  const page = await server.fetch(
    new Request("http://localhost:3000/", { headers: { Accept: "text/html" } }),
  );
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<h1>Vos solutions .*digitales,.*<\/h1>/);
  assert.match(
    html,
    /<p class="intro">De l’audit de vos besoins .*TPE\set\sPME de Montpellier\.<\/p>/,
  );
  assert.match(html, /Parlons de votre projet/);
  assert.match(html, /<g id="mascot"/);
  assert.match(html, /<dialog id="welcome"[^>]*>/);
  assert.doesNotMatch(html, /<dialog id="welcome"[^>]*\bopen\b/);
  assert.match(html, /href="#mascot-head"/);
  assert.match(html, /<pattern id="halftone"/);
  assert.doesNotMatch(html, /\/home\/mascotte\.webp/);
  assert.match(html, /href="#contenu"/);
  assert.match(html, /Accessibilité/);
  assert.match(html, /Confidentialité/);
  assert.doesNotMatch(html, /picopoix\.analytics|Mes choix de confidentialité|\/api\/(send|batch)/);
  assert.doesNotMatch(html, /class="pause"/);
});

test("le serveur compilé joint Symfony sur le réseau Docker", async () => {
  const response = await server.fetch(healthRequest());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", service: "picopoix-backend" });
});

test("le serveur compilé renvoie un 503 si Symfony est inaccessible", async (t) => {
  const original = process.env.BACKEND_URL;
  t.after(() => {
    if (original === undefined) delete process.env.BACKEND_URL;
    else process.env.BACKEND_URL = original;
  });
  process.env.BACKEND_URL = "http://127.0.0.1:65534";
  const response = await server.fetch(healthRequest());
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: "unavailable" });
});

test("les solutions et les prestations sont présentes dans le HTML initial", async () => {
  const page = await server.fetch(
    new Request("http://localhost:3000/solutions", { headers: { Accept: "text/html" } }),
  );
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /L’informatique qui/);
  assert.match(html, /https:\/\/picopoix.fr\/solutions/);
  assert.match(html, /Vérification des restaurations/);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});
