import assert from "node:assert/strict";
import axe from "axe-core";
import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({
  baseURL: process.env.TEST_URL || "http://127.0.0.1:3000",
  viewport: { width: 1440, height: 900 },
});
page.setDefaultTimeout(6000);
const errors = [];
page.on("request", (request) => {
  if (["/api/send", "/api/batch"].includes(new URL(request.url()).pathname))
    errors.push("Collecte côté navigateur");
});
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (/hydration|did not match|didn't match/i.test(message.text())) errors.push(message.text());
});
const button = (name) => page.getByRole("button", { name });
const key = (value) => page.keyboard.press(value);
async function audit(state) {
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
      },
    });
    return result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]);
  });
  assert.deepEqual(violations, [], JSON.stringify({ state, violations }));
  const overflow = await page.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll("dialog[open],main,header,nav,button:not([hidden])"),
    ]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.tagName}.${el.className}`),
  );
  assert.deepEqual(overflow, [], `${state} ${overflow}`);
  console.log("OK", state);
}
async function checkDesktopFit() {
  const initial = page.viewportSize();
  for (const [width, height] of [
    [800, 480],
    [1280, 575],
    [1366, 625],
    [1536, 730],
    [1920, 920],
  ]) {
    await page.setViewportSize({ width, height });
    const excess = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.equal(excess, 0, `Défilement vertical à ${width} × ${height}`);
  }
  await page.setViewportSize(initial);
}
async function focused(locator) {
  assert.ok(await locator.evaluate((el) => el === document.activeElement), String(locator));
}
try {
  await page.goto("/");
  await page.locator("#welcome[open]").waitFor({ state: "detached" });
  await page.locator('[data-paused="false"]').waitFor();
  await audit("Accueil");
  const wake = page.locator(".wake");
  await wake.waitFor();
  await page.mouse.move(150, 200);
  await page.mouse.move(550, 300, { steps: 20 });
  for (const visible of [true, false]) {
    await page.waitForFunction((expected) => {
      const canvas = document.querySelector(".wake");
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      return pixels.data.some(Boolean) === expected;
    }, visible);
  }
  await checkDesktopFit();
  await key("Tab");
  await focused(page.locator(".skip"));
  await key("Enter");
  await focused(page.locator("main"));
  await key("Tab");
  await focused(button("Parlons"));
  await key("Enter");
  await button("Fermer").waitFor();
  await focused(button("Fermer"));
  await button("Préparer").click();
  await focused(page.locator("#brief"));
  await page.locator('[aria-invalid="true"]').waitFor();
  await audit("Projet en erreur");
  await key("Escape");
  await focused(button("Parlons"));
  for (const name of ["Services", "Studio", "Accessibilité"]) {
    await button(name).click();
    await button("Fermer").waitFor();
    await audit(name);
    if (name !== "Accessibilité") {
      await page.locator("#panel-title").click();
      assert.ok(await button("Fermer").isVisible());
      await page.mouse.click(5, 5);
      await button("Fermer").waitFor({ state: "hidden" });
      await focused(button(name));
    }
  }
  for (const [width, height] of [
    [680, 470],
    [320, 568],
    [1366, 625],
  ]) {
    await page.setViewportSize({ width, height });
    for (const selector of ["dialog[open]", ".preferences"]) {
      const overflow = await page
        .locator(selector)
        .evaluate((el) => el.scrollHeight - el.clientHeight);
      assert.equal(overflow, 0, `Panneau à ${width} × ${height} : ${selector}`);
    }
  }
  await page.locator("#size").press("End");
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await audit("Préférences à 200 % sur ordinateur");
  await page.setViewportSize({ width: 320, height: 640 });
  await audit("Panneau à 200 %");
  await button("Réinitialiser").focus();
  assert.ok(await button("Fermer").evaluate((el) => el.getBoundingClientRect().top >= 0));
  await key("Escape");
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.locator('[data-simple="true"]').waitFor();
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.equal(await page.locator(".hero").getAttribute("data-paused"), "true");
  assert.equal(await wake.count(), 0);
  await audit("Accueil à 200 %");
  await button("Accessibilité").click();
  await button("Réinitialiser").click();
  await page.locator('[data-paused="false"]').waitFor();
  await key("Escape");
  await audit("Mobile");
  assert.equal(await button("Refuser").count(), 0);
  assert.equal(await button("Accepter").count(), 0);
  await button("Confidentialité").click();
  await audit("Confidentialité");
  await page.mouse.click(5, 5);
  await button("Fermer").waitFor({ state: "hidden" });
  await focused(button("Confidentialité"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-paused="true"]').waitFor();
  await button("Accessibilité").click();
  assert.ok(await page.locator("#static").isDisabled());
  await audit("Mouvement réduit");
  await key("Escape");
  await page.reload();
  await page.locator("main").waitFor();
  assert.equal(await page.locator("#welcome[open]").count(), 0);
  await page.emulateMedia({ forcedColors: "active" });
  await audit("Couleurs forcées");
  await page.emulateMedia({ forcedColors: "none" });
  await page.goto("/introuvable");
  await page.getByText("Page introuvable").waitFor();
  assert.match(await page.title(), /Page introuvable/);
  await audit("404");
  await page.getByText("Retour à l’accueil").click();
  await page.locator(".intro").waitFor();
  await focused(page.locator("main"));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
