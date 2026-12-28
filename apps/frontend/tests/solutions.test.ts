import assert from "node:assert/strict";
import { test } from "node:test";
import { solutionEvent, createViewCounter } from "../src/lib/views.server.ts";

test("les événements Solutions ne contiennent que des choix autorisés et respectent les oppositions", async () => {
  const headers = new Headers({
    "sec-fetch-site": "same-origin",
    "x-solution": "solutions_service_open",
    "x-choice": "audit",
  });
  const event = solutionEvent(headers);
  assert.deepEqual(event, { name: "solutions_service_open", data: { id: "audit" } });
  for (const [name, value] of Object.entries({
    "x-choice": "libre",
    "x-solution": "inconnu",
    dnt: "1",
    "sec-gpc": "1",
    "sec-fetch-site": "cross-site",
  })) {
    const invalid = new Headers(headers);
    invalid.set(name, value);
    assert.equal(solutionEvent(invalid), undefined);
  }
  let payload = "";
  const counter = createViewCounter(
    { url: "https://example.org", website: "test" },
    async (_, init) => {
      payload = String(init?.body);
      return Response.json({ processed: 3 });
    },
  );
  counter.count(event);
  counter.count();
  counter.count(event);
  await counter.flush();
  const batch = JSON.parse(payload);
  assert.equal(batch.length, 3);
  assert.equal(batch[0].payload.name, event.name);
  assert.deepEqual(batch[0], batch[1]);
  assert.equal(batch[2].payload.url, "/");
});
