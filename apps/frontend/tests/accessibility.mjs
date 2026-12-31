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
async function checkLayout() {
  const initial = page.viewportSize();
  const solutions = await browser.newPage();
  const profile = await browser.newPage();
  await Promise.all([
    solutions.goto(new URL("/solutions", page.url()).href),
    profile.goto(new URL("/a-propos", page.url()).href),
  ]);
  for (const tab of [solutions, profile]) await tab.evaluate(() => document.fonts.ready);
  const headerBoxes = (tab) =>
    tab.locator("header, header > *, nav > *").evaluateAll((elements) =>
      elements.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x, y, width, height];
      }),
    );
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [800, 480],
    [915, 412],
    [1891, 897],
    [2384, 1110],
    [3440, 1440],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [1280, 575],
    [1366, 625],
    [1536, 730],
    [1920, 920],
  ]) {
    await page.setViewportSize({ width, height });
    await solutions.setViewportSize({ width, height });
    assert.deepEqual(await headerBoxes(solutions), await headerBoxes(page), `En-tête à ${width}px`);
    const homeArt = await page.locator(".orbit").boundingBox();
    await profile.setViewportSize({ width, height });
    for (const tab of [solutions, profile]) {
      const art = await tab.locator(".overview .orbit").boundingBox();
      for (const axis of ["x", "y", "width", "height"]) {
        assert.ok(
          Math.abs(homeArt[axis] - art[axis]) < 1,
          `Orbite ${tab.url()} ${axis} à ${width} × ${height}`,
        );
      }
    }
    const excess = await page.evaluate(() => {
      const root = document.documentElement;
      return Math.max(
        root.scrollHeight - innerHeight,
        root.scrollWidth - document.body.clientWidth,
      );
    });
    assert.equal(excess, 0, `Débordement à ${width} × ${height}`);
    const bounds = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      const title = rect("h1"),
        orbit = rect(".orbit"),
        text = rect(".intro"),
        action = rect(".project");
      return (
        (innerWidth < 800 ||
          (rect("header").top === 0 &&
            Math.abs(rect("main").width - Math.min(document.body.clientWidth * 0.9, 2560)) < 1)) &&
        rect(".logo").width >= 89 &&
        title.bottom <= text.top &&
        text.bottom <= action.top &&
        (innerWidth < 800
          ? title.bottom <= orbit.top && orbit.bottom <= text.top
          : Math.max(title.right, text.right, action.right) <= orbit.left) &&
        [...document.querySelectorAll("header button, .project, .privacy")].every(
          (el) => el.clientHeight >= 44,
        )
      );
    });
    assert.ok(bounds, `Alignement ou cible interactive à ${width} px`);
  }
  await Promise.all([solutions.close(), profile.close()]);
  await page.setViewportSize(initial);
}
async function focused(locator) {
  await locator.and(page.locator(":focus")).waitFor();
}
try {
  await page.goto("/");
  await page.locator("#welcome[open]").waitFor({ state: "detached" });
  await page.locator('[data-paused="false"]').waitFor();
  await audit("Accueil");
  await page.locator("h1").dispatchEvent("click");
  await page.locator(".orbit .burst").waitFor({ state: "attached" });
  await page.locator(".logo").hover();
  assert.equal(
    await page.locator(".sprout").evaluate((el) => getComputedStyle(el).animationName),
    "sprout",
  );
  const wake = page.locator(".wake");
  await wake.waitFor();
  await page.mouse.move(150, 200);
  await page.mouse.move(550, 300, { steps: 20 });
  const gaze = await page.locator(".pupils").evaluate(async (eyes) => {
    const read = () => parseFloat(getComputedStyle(eyes).translate);
    const left = read();
    for (const x of [0, innerWidth]) {
      window.dispatchEvent(
        new PointerEvent("pointermove", { pointerType: "mouse", clientX: x, clientY: 300 }),
      );
    }
    await new Promise(requestAnimationFrame);
    return [left, read()];
  });
  assert.ok(
    gaze[0] < 0 && gaze[1] > 0,
    "Les yeux suivent la dernière position dès la prochaine image",
  );
  for (const visible of [true, false]) {
    await page.waitForFunction((expected) => {
      const canvas = document.querySelector(".wake");
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      return pixels.data.some(Boolean) === expected;
    }, visible);
  }
  await checkLayout();
  await key("Tab");
  await focused(page.locator(".skip"));
  await key("Enter");
  await focused(page.locator("main"));
  await key("Tab");
  await focused(page.locator(".project"));
  await key("Enter");
  await page.waitForURL("**/contact");
  await focused(page.locator("main"));
  await audit("Contact");
  await button("Envoyer").click();
  await focused(page.locator("#service"));
  await audit("Contact en erreur");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.selectOption("#service", "developpement");
  await button("Accessibilité").click();
  await page.locator("#size").press("End");
  await key("Escape");
  await audit("Contact à 200 %");
  await button("Accessibilité").click();
  await button("Réinitialiser").click();
  await key("Escape");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goBack();
  await page.locator(".project").waitFor();
  await button("Accessibilité").click();
  await button("Fermer").waitFor();
  await audit("Accessibilité");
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
  await page.getByRole("link", { name: "Confidentialité" }).click();
  await page.locator(".judge-transition .burst").waitFor();
  await page.waitForURL("**/confidentialite");
  await page.locator(".policy").waitFor();
  const judgeBurst = page.locator(".judge .burst");
  await page.locator(".judge image").click();
  await judgeBurst.waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await judgeBurst.waitFor({ state: "detached" });
  await page.locator(".judge image").click();
  assert.equal(await judgeBurst.count(), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const backToTop = page.locator('footer a[href="#top"]');
  await backToTop.waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await backToTop.waitFor({ state: "hidden" });
  assert.equal(await page.locator(".policy details[open]").count(), 0);
  await page.locator(".policy summary").first().click();
  assert.equal(await page.locator(".policy details[open]").count(), 1);
  await button("Tout déplier").click();
  await button("Tout replier").waitFor();
  assert.equal(await page.locator("details[open]").count(), 4);
  await backToTop.waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  await audit("Confidentialité");
  await button("Tout replier").click();
  await button("Tout déplier").waitFor();
  assert.equal(await page.locator("details[open]").count(), 0);
  await page.locator(".back-home").click();
  await page.locator(".pitch").waitFor();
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
  await page.getByRole("link", { name: "Les coulisses" }).click();
  await focused(page.locator("main"));
  assert.equal(await page.locator("nav [aria-current]").innerText(), "Les coulisses");
  await audit("Les coulisses");
  const download = page.waitForEvent("download");
  const cvLinks = page.locator("a[download]");
  assert.equal(await cvLinks.count(), 2);
  assert.equal(
    await cvLinks.first().getAttribute("href"),
    await cvLinks.last().getAttribute("href"),
  );
  await cvLinks.first().click();
  const cv = await download;
  assert.equal(cv.suggestedFilename(), "CV-Raphael-Hauteville.pdf");
  assert.equal(await cv.failure(), null);
  await page.getByText("Mon parcours ↓").click();
  await page.waitForURL("**/a-propos#parcours");
  assert.equal(await page.locator(".timeline details[open]").count(), 0);
  await page.locator(".timeline summary").first().click();
  assert.equal(await page.locator(".timeline details[open]").count(), 1);
  await page.locator(".timeline summary").nth(1).press("Enter");
  assert.equal(await page.locator(".timeline details[open]").count(), 2);
  assert.equal(await page.locator(".profile-contact a").getAttribute("href"), "/contact");
  await button("Accessibilité").click();
  await page.locator("#size").press("End");
  await key("Escape");
  await audit("Les coulisses à 200 %");
  await button("Accessibilité").click();
  await button("Réinitialiser").click();
  await key("Escape");
  await page.goto("/solutions#audit");
  await page.locator("#detail-audit").waitFor();
  await focused(page.locator("#audit"));
  await page.locator('nav a[href="/"]').click();
  await page.locator(".intro").waitFor();
  await page.locator('nav a[href="/solutions"]').click();
  await page.locator(".offers").waitFor();
  await focused(page.locator("main"));
  assert.equal(await page.locator("nav [aria-current]").innerText(), "Solutions");
  await audit("Solutions mobile");
  const discover = page.locator('.choices a[href="#prestations"]');
  for (let click = 0; click < 2; click++) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await discover.click();
    await page.waitForFunction(() => {
      const top = document.getElementById("prestations").getBoundingClientRect().top;
      return (
        top >= document.querySelector("header").getBoundingClientRect().bottom &&
        top < innerHeight / 2
      );
    });
  }
  await page.locator("#audit").click();
  await page.locator("#detail-audit").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await discover.click();
  await page.waitForURL("**/solutions#prestations");
  await page.goBack();
  await page.waitForFunction(
    () =>
      document.activeElement?.id === "audit" &&
      document.activeElement.getBoundingClientRect().top < innerHeight,
  );
  await page.locator("#audit").click();
  await page.locator("#detail-audit").waitFor({ state: "hidden" });
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.body.clientWidth),
    );
    if (width <= 390) {
      const offset = await page.locator(".choices").evaluate((group) => {
        const center = (el) => {
          const box = el.getBoundingClientRect();
          return box.left + box.width / 2;
        };
        return center(group.querySelector(".cta")) - center(group.querySelector("a:not(.cta)"));
      });
      assert.ok(Math.abs(offset) < 1, `Centrage des actions à ${width}px`);
    }
    if (width >= 1024) {
      const intro = await page.locator(".overview").evaluate((section) => {
        const rect = section.getBoundingClientRect();
        return {
          width: rect.width / innerWidth,
          end: rect.bottom + scrollY,
          actions: section.querySelector(".choices").getBoundingClientRect().bottom + scrollY,
        };
      });
      assert.ok(
        intro.width >= 0.85 && intro.end >= 899 && intro.actions <= 900,
        `Intro à ${width}px`,
      );
    }
    if (width >= 1024) {
      const mascot = page.locator(".offer-mascot");
      await mascot.waitFor();
      await mascot.scrollIntoViewIfNeeded();
      await mascot.evaluate((img) => img.decode());
      const right = await mascot.boundingBox();
      const rows = await page
        .locator(".offer")
        .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()));
      assert.equal(rows.length, 6);
      for (const [index, row] of rows.entries()) {
        assert.ok(row.right < right.x && row.x === rows[0].x);
        if (index) assert.ok(Math.abs(row.top - rows[index - 1].bottom - 13) < 1);
      }
      continue;
    }
    const columns = width >= 768 ? 2 : 1;
    const boxes = await page.locator(".offer").evaluateAll((cards) =>
      cards.map((card) => {
        const rect = card.getBoundingClientRect();
        return {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          description: card.querySelector("p").getBoundingClientRect().top,
        };
      }),
    );
    assert.equal(boxes.length, 6);
    for (const [i, box] of boxes.entries()) {
      const first = boxes[i - (i % columns)];
      assert.ok(
        Math.abs(box.width - boxes[0].width) < 1 &&
          box.y === first.y &&
          box.description === first.description,
      );
      const above = boxes[i - columns];
      if (above) assert.ok(Math.abs(box.y - above.y - above.height - 21) < 1);
    }
  }
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [390, 844],
    [768, 1024],
    [847, 900],
    [848, 900],
    [1024, 680],
    [1366, 625],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const trigger of await page.locator(".offer button").all()) {
      const id = await trigger.getAttribute("id");
      const panel = page.locator(`#detail-${id}`);
      const sign = trigger.locator("span");
      assert.equal(await sign.textContent(), "+");
      const before = await trigger.evaluate((el) => {
        el.scrollIntoView({ block: "center" });
        return scrollY;
      });
      await trigger.click();
      await panel.waitFor();
      assert.equal(await sign.textContent(), "−");
      if (width >= 848) {
        await panel.locator(".close").waitFor();
        assert.equal(await page.locator(".offer-mascot").count(), 0);
        const box = await panel.boundingBox();
        const row = await trigger.boundingBox();
        assert.ok(box.x >= row.x + row.width && box.x + box.width <= width);
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page.evaluate(() => scrollY),
          before,
          `Défilement à l’ouverture de ${id} (${width} × ${height})`,
        );
        await key("Escape");
        await page.waitForFunction((id) => {
          const button = document.getElementById(id);
          return (
            !location.hash &&
            button.getAttribute("aria-expanded") === "false" &&
            document.activeElement === button
          );
        }, id);
        assert.equal(
          await page.evaluate(() => scrollY),
          before,
          `Défilement à la fermeture de ${id} (${width} × ${height})`,
        );
      } else {
        await page.waitForFunction(
          () =>
            document.querySelector("section.details:not([hidden])")?.getBoundingClientRect()
              .bottom <=
            innerHeight + 1,
        );
        assert.ok(
          await panel.evaluate((el) => {
            const box = el.getBoundingClientRect();
            return (
              box.top >= document.querySelector("header").getBoundingClientRect().bottom &&
              box.bottom <= innerHeight + 1 &&
              el.scrollWidth <= el.clientWidth + 1 &&
              el.scrollHeight <= el.clientHeight + 1
            );
          }),
          `${id} à ${width} × ${height}`,
        );
        await panel.locator("summary").click();
        await panel.locator("ul").waitFor();
        await trigger.click();
      }
      await panel.waitFor({ state: "hidden" });
    }
  }
  await page.getByText("Découvrir nos solutions").click();
  await page.waitForURL("**/solutions#prestations");
  await page.locator("#audit").press("Enter");
  await page.locator("#detail-audit").waitFor();
  await audit("Fiche audit");
  await page.locator("#detail-audit .cta").click();
  await page.waitForURL("**/contact?service=audit");
  assert.equal(await page.locator("#service").inputValue(), "audit");
  await page.goBack();
  await page.locator("#detail-audit").waitFor();
  await page.goBack();
  await page.locator("#detail-audit").waitFor({ state: "hidden" });
  await page.goForward();
  await page.locator("#detail-audit").waitFor();
  await page.locator("#materiel").click();
  await page.locator("#detail-materiel").waitFor();
  assert.equal(await page.locator("#audit").getAttribute("aria-expanded"), "false");
  await page.locator("#detail-materiel .close").click();
  await page.locator(".offer-mascot").waitFor();
  await page.locator("#detail-audit").waitFor({ state: "hidden" });
  for (const question of await page.locator(".question").all()) {
    await question.locator("button").press("Space");
    const link = question.locator("a");
    assert.match(await link.getAttribute("href"), /^\/contact\?service=/);
  }
  await audit("Accordéon");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("section#detail-materiel").waitFor({ state: "attached" });
  await page.locator("#materiel").click();
  await page.locator("section#detail-materiel").waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#detail-materiel .close").waitFor();
  await key("Escape");
  await page.waitForFunction(
    () =>
      !location.hash &&
      document.activeElement?.id === "materiel" &&
      document.activeElement.getBoundingClientRect().bottom > 0,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator('[data-paused="false"]').waitFor();
  const method = page.locator(".method ol");
  const first = method.locator("img").first();
  const original = "/mascottes/01-comprendre.webp";
  const animated = "/mascottes/PicoPoix-Eclosion.webp";
  await page.mouse.move(1, 1);
  const reveal = (ratio) =>
    page.locator(".method").evaluate((section, fraction) => {
      const box = section.getBoundingClientRect();
      window.scrollBy(0, box.top - innerHeight + box.height * fraction);
    }, ratio);
  await reveal(0.35);
  await first.evaluate((img) => img.decode());
  assert.equal(await first.getAttribute("src"), original);
  const size = await first.evaluate((img) => [img.offsetWidth, img.offsetHeight]);
  await reveal(0.45);
  await page.waitForFunction(
    (src) => document.querySelector(".method img").getAttribute("src") === src,
    animated,
  );
  await first.evaluate((img) => img.decode());
  assert.deepEqual(await first.evaluate((img) => [img.offsetWidth, img.offsetHeight]), size);
  for (const step of [0, 1, 2, 3, 4]) {
    await method.evaluate((list, i) => {
      const box = list.getBoundingClientRect();
      scrollBy(0, box.top - innerHeight + (box.height + innerHeight) * (0.03 + i * 0.09));
    }, step);
    await page.waitForFunction((i) => {
      const list = document.querySelector(".method ol");
      const line = new DOMMatrix(getComputedStyle(list, "::before").transform).a;
      const art = list.querySelectorAll(".step-art")[i];
      return (
        Math.abs(line - (i + 0.33) / 5) < 0.05 && Number.parseFloat(getComputedStyle(art).scale) > 1
      );
    }, step);
  }
  await page.waitForTimeout(1500);
  const finalFrame = await first.screenshot();
  const framePosition = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForFunction(
    () => document.querySelector(".method").getBoundingClientRect().top > innerHeight,
  );
  await page.evaluate((y) => window.scrollTo(0, y), framePosition);
  await page.waitForTimeout(120);
  assert.ok(finalFrame.equals(await first.screenshot()), "L’éclosion se rejoue au défilement");
  await first.hover();
  await page.waitForTimeout(120);
  assert.ok(!finalFrame.equals(await first.screenshot()), "L’éclosion ne se relance pas au survol");
  for (const [index, name] of [
    [3, "skip-up"],
    [4, "stride"],
  ]) {
    const image = method.locator("img").nth(index - 1);
    await image.hover();
    assert.equal(await image.evaluate((el) => getComputedStyle(el).animationName), name);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-paused="true"]').waitFor();
  assert.equal(
    await method
      .locator("img")
      .nth(3)
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await first.hover();
  assert.equal(await first.getAttribute("src"), original);
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "no-preference",
  });
  await phone.goto(new URL("/", page.url()).href);
  const disc = phone.locator('.orbit circle[r="244"]');
  const homeDisc = await disc.boundingBox();
  await phone.goto(new URL("/solutions", page.url()).href);
  await phone.locator('[data-paused="false"]').waitFor();
  assert.equal((await disc.boundingBox()).width, homeDisc.width);
  assert.equal(await disc.evaluate((el) => getComputedStyle(el).fill), "rgb(255, 255, 255)");
  const question = phone.locator(".question button").first();
  assert.equal(
    await question.evaluate((el) => getComputedStyle(el).webkitTapHighlightColor),
    "rgba(0, 0, 0, 0)",
  );
  await question.tap();
  assert.equal(await question.getAttribute("aria-expanded"), "true");
  await question.tap();
  const portraits = phone.locator(".step-art");
  for (const portrait of await portraits.all()) {
    await portrait.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await phone.waitForFunction(
      (el) => el.dataset.played === "true",
      await portrait.elementHandle(),
    );
    await portrait.evaluate((el) => el.removeAttribute("data-played"));
    await portrait.tap();
    assert.equal(await portrait.getAttribute("data-played"), "true");
  }
  await phone.goto(new URL("/a-propos", page.url()).href);
  const orbit = await phone.locator(".portrait .orbit").boundingBox();
  const photo = await phone.locator(".portrait img").boundingBox();
  assert.ok(Math.abs(homeDisc.width - photo.width) < 1);
  assert.ok(Math.abs(orbit.x + orbit.width / 2 - photo.x - photo.width / 2) < 1);
  assert.ok(Math.abs(orbit.y + orbit.height / 2 - photo.y - photo.height / 2) < 1);
  await phone.close();
  await page.goto("/solutions#infrastructure");
  await page.locator("#detail-infrastructure").waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  await button("Accessibilité").click();
  await page.locator("#size").press("End");
  for (const box of await page.getByRole("checkbox").all())
    if (await box.isEnabled()) await box.check();
  await key("Escape");
  await audit("Solutions à 200 %");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const card = page.locator(width === 320 ? "#audit" : "#automatisation");
    await card.press("Enter");
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("aria-expanded") === "true",
    );
    const visible = await card.evaluate((el) => {
      const sign = el.querySelector("span").getBoundingClientRect();
      return (
        sign.top >= Math.max(0, document.querySelector("header").getBoundingClientRect().bottom) &&
        sign.bottom <= innerHeight
      );
    });
    assert.ok(visible, `Fermeture de la fiche à 200 % sur ${width}px`);
  }
  await button("Accessibilité").click();
  await button("Réinitialiser").click();
  await key("Escape");
  for (const path of ["/a-propos", "/contact"]) {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(path);
    await page.locator('[data-paused="false"]').waitFor();
    await page.locator("h1").click();
    await page.locator(".winking-head .burst").waitFor({ state: "attached" });
    assert.equal(
      await page
        .locator(".winking-head image")
        .evaluate((el) => getComputedStyle(el).animationName),
      "nod",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator('[data-paused="true"]').waitFor();
    await page.locator("h1").click();
    assert.equal(await page.locator(".winking-head .burst").count(), 0);
  }
  await page.goto("/introuvable");
  await page.getByText("Page introuvable").waitFor();
  assert.match(await page.title(), /Page introuvable/);
  await audit("404");
  await page.getByText("Retour à l’accueil").click();
  await page.locator(".intro").waitFor();
  await focused(page.locator("main"));
  assert.deepEqual(errors, []);
} catch (error) {
  if (process.env.GITHUB_ACTIONS) {
    const line = error.stack?.match(/accessibility\.mjs:(\d+)/)?.[1];
    if (line)
      console.error(
        `::error file=apps/frontend/tests/accessibility.mjs,line=${line}::Échec du contrôle Playwright à la ligne ${line}`,
      );
  }
  throw error;
} finally {
  await browser.close();
}
