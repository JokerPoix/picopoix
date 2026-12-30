import assert from "node:assert/strict";
import { chromium } from "playwright";
import { problems, services } from "../src/solutions.ts";

const browser = await chromium.launch();
const page = await browser.newPage({
  baseURL: process.env.TEST_URL || "http://127.0.0.1:3000",
  reducedMotion: "reduce",
  viewport: { width: 1440, height: 900 },
});
page.setDefaultTimeout(7500);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (msg) => {
  if (/hydration|did not match|didn't match/i.test(msg.text())) errors.push(msg.text());
});
const service = page.locator("#service");
const submit = page.locator(".send");
const message = page.locator("#message");
const status = page.locator('.request [role="status"]');
const sent = [];
await page.route("**/api/contact", async (route) => {
  sent.push(route.request().postDataJSON());
  if (sent.length === 1) return route.abort();
  if (sent.length === 2)
    return route.fulfill({ status: 422, json: { sent: false, fields: ["email"] } });
  if (sent.length === 3) return route.fulfill({ status: 429, json: { sent: false } });
  return route.fulfill({ json: { sent: true } });
});
async function checkChoice(id) {
  await service.waitFor();
  assert.equal(await service.inputValue(), id);
  assert.equal(page.url().split("/contact")[1], id ? `?service=${id}` : "");
}
try {
  for (const query of [
    "",
    "?service=",
    "?service=faux",
    "?service=audit&service=materiel",
    "?service=autre",
  ]) {
    await page.goto(`/contact${query}`);
    await checkChoice(query.includes("autre") ? "autre" : "");
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.deepEqual(
    await service.locator("option").evaluateAll((options) => options.map((option) => option.value)),
    ["", ...services.map(({ id }) => id), "donnees", "autre"],
  );
  for (let index = 0; index < 3; index++) {
    await page.goto("/confidentialite");
    await page.locator('[data-paused="false"]').waitFor();
    await page.getByRole("button", { name: "Tout déplier" }).click();
    const links = page.getByRole("link", { name: "contact@picopoix.fr" });
    await links.nth(2).waitFor();
    assert.equal(await links.count(), 3);
    await links.nth(index).click();
    await checkChoice("donnees");
    assert.equal(await service.locator("option:checked").innerText(), "Mes données chez PicoPoix");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/solutions");
  await page.locator("dialog#detail-audit").waitFor({ state: "attached" });
  for (const link of await page.locator(".overview .cta,.closing .cta").all())
    assert.equal(await link.getAttribute("href"), "/contact");
  for (const { id } of services) {
    await page.locator(`#${id}`).click();
    await page.locator(`#detail-${id} .cta`).click();
    await checkChoice(id);
    await page.goBack();
    await page.locator(`#detail-${id}`).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(`#detail-${id}`).waitFor({ state: "hidden" });
  }
  for (const { id, service: choice } of problems) {
    await page.locator(`[aria-controls="${id}"]`).click();
    const link = page.locator(`#${id} a`);
    assert.equal(await link.getAttribute("href"), `/contact?service=${choice}`);
  }
  await page.locator("#visibilite a").click();
  await checkChoice("developpement");
  await page.locator('nav a[href="/contact"]').click();
  await checkChoice("");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/contact?service=audit");
  await page.locator('[data-paused="false"]').waitFor();
  await service.selectOption("securite");
  await page.fill("#name", "Camille");
  await page.fill("#email", "erreur");
  await message.fill("  ");
  await submit.click();
  await page.locator("#email:focus").waitFor();
  await page.fill("#email", "test@example.org");
  await submit.click();
  await page.locator("#message:focus").waitFor();
  assert.equal(sent.length, 0);
  await message.fill("Besoin de sauvegardes");
  assert.equal(await page.locator(".request").getByText("Confidentialité").count(), 0);
  assert.equal(await page.locator("footer .privacy").getAttribute("href"), "/confidentialite");
  assert.equal(await service.inputValue(), "securite");
  assert.equal(await page.locator(".mail-flight").count(), 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-paused="true"]').waitFor();
  await submit.click();
  await status.filter({ hasText: "non confirmé" }).waitFor();
  assert.ok(
    await status.evaluate((el) => {
      const css = getComputedStyle(el);
      return (
        css.color === "rgb(177, 25, 32)" &&
        Number(css.fontWeight) >= 700 &&
        parseFloat(css.fontSize) >= 21
      );
    }),
  );
  assert.equal(await message.inputValue(), "Besoin de sauvegardes");
  await submit.click();
  await page.locator("#email:focus").waitFor();
  await submit.click();
  await status.filter({ hasText: "15 minutes" }).waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator('[data-paused="false"]').waitFor();
  await page.locator(".request").evaluate((form) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  const flight = page.locator(".mail-flight");
  await flight.waitFor();
  const started = Date.now();
  assert.ok(await submit.isDisabled());
  const startBox = await flight.locator("image").boundingBox();
  const opening = flight.locator(".mail-opening");
  await opening.waitFor({ timeout: 11000 });
  assert.ok(Date.now() - started >= 5800);
  await opening.evaluate((image) => Promise.all(image.getAnimations().map((a) => a.finished)));
  assert.deepEqual(await opening.boundingBox(), startBox);
  await status.filter({ hasText: "bien été envoyé" }).waitFor();
  assert.ok(Date.now() - started >= 8000);
  assert.equal(await flight.count(), 0);
  assert.equal(sent.length, 4);
  for (const data of sent)
    assert.deepEqual(data, {
      service: "securite",
      name: "Camille",
      email: "test@example.org",
      website: "",
      message: "Besoin de sauvegardes",
    });
  assert.equal(await message.inputValue(), "");
  assert.equal(page.url().includes("Camille"), false);
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.body.clientWidth),
    );
    if (width >= 1024)
      assert.ok(await submit.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight));
  }
  await page.goto("/solutions");
  const soil = page.locator(".project-soil");
  const animated = soil.locator('img[src$="PicoPoix-transparent.gif"]');
  await page.locator(".closing .cta").click();
  await checkChoice("");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/solutions");
  await page.locator("dialog#detail-audit").waitFor({ state: "attached" });
  await soil.scrollIntoViewIfNeeded();
  assert.equal(await animated.count(), 0);
  await soil.click();
  assert.equal(await animated.count(), 0);
  assert.equal(await page.locator(".closing a").count(), 1);
  await page.locator(".closing .cta").press("Enter");
  await animated.evaluate((img) => img.decode());
  await page.waitForTimeout(4500);
  assert.equal(new URL(page.url()).pathname, "/solutions");
  await checkChoice("");
  await page.goBack();
  await soil.waitFor();
  assert.equal(await animated.count(), 0);
  await page.route("**/mascottes/PicoPoix-transparent.gif", (route) => route.abort());
  await page.locator(".closing .cta").click();
  await checkChoice("");
  assert.deepEqual(errors, []);
  console.log("OK Contact : navigation, motifs, validation, échec réseau, reprise et envoi simulé");
} finally {
  await browser.close();
}
