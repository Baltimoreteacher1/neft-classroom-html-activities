#!/usr/bin/env node
// WorldQuest in Chromium: the map front page, one whole mission, and every mission's map step, at 1100 and 390, with
// axe, no sideways scroll, nothing under 16px, and no request to another site. A missing browser is a SKIP, never a pass.
//   node tools/worldquest-e2e.mjs [--shots=<dir>]
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
const { chromium } = await import("playwright").catch(() => ({}));
if (!chromium) {
  console.log("SKIP: playwright missing");
  process.exit(process.env.CI ? 1 : 3);
}
const AxeBuilder = (await import("@axe-core/playwright")).default;
const local = process.env.WQ_BASE ? null : await serveAccess();
const base = process.env.WQ_BASE || local.base;
const WQ = `${base}/access-practice-lab/future-language/worldquest/`;
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
let passed = 0;
let failed = 0;
const check = (name, ok, detail = "") => {
  ok ? passed++ : failed++;
  if (!ok) console.log(`  FAIL ${name}${detail ? `: ${detail}` : ""}`);
};

for (const width of [1100, 390])
  for (const reducedMotion of ["reduce", "no-preference"]) {
    const label = `${width} ${reducedMotion}`;
    const ctx = await browser.newContext({
      viewport: { width, height: 820 },
      reducedMotion,
      hasTouch: width < 800,
      serviceWorkers: "block",
    });
    const page = await ctx.newPage();
    const errors = [];
    const outside = new Set();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on(
      "console",
      (m) =>
        m.type() === "error" &&
        !/api\/worldquest|Failed to load resource/.test(m.text()) &&
        errors.push(m.text()),
    );
    page.on(
      "request",
      (r) =>
        /^https?:/.test(r.url()) && !r.url().startsWith(base) && outside.add(new URL(r.url()).host),
    );

    const inspect = async (name) => {
      await page.waitForTimeout(350);
      const look = await page.evaluate(() => {
        const small = [...document.querySelectorAll("#root *")].filter(
          (e) =>
            [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) &&
            e.getClientRects().length &&
            parseFloat(getComputedStyle(e).fontSize) < 16,
        );
        const broken = [...document.images].filter(
          (i) => i.complete && !i.naturalWidth && i.getClientRects().length,
        );
        return {
          wide: document.documentElement.scrollWidth - innerWidth,
          small: small.map((e) => e.textContent.slice(0, 30)),
          broken: broken.map((i) => i.src),
        };
      });
      check(`${label} ${name}: no sideways scroll`, look.wide <= 0, `${look.wide}px`);
      check(
        `${label} ${name}: nothing under 16px`,
        !look.small.length,
        look.small.slice(0, 3).join(" | "),
      );
      check(`${label} ${name}: pictures load`, !look.broken.length, look.broken.join(" "));
      if (reducedMotion === "reduce") {
        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        check(
          `${label} ${name}: axe`,
          !axe.violations.length,
          axe.violations
            .map((v) => `${v.id} ${v.nodes.map((n) => n.target).slice(0, 2)}`)
            .join(" | "),
        );
        if (shots) {
          await page.evaluate(() =>
            document.querySelectorAll("img[loading=lazy]").forEach((i) => (i.loading = "eager")),
          );
          await page.waitForTimeout(400);
        }
        if (shots)
          await page.screenshot({ path: join(shots, `wq-${name}-${width}.png`), fullPage: true });
      }
    };

    await page.goto(WQ);
    await page.waitForSelector(".wq-pin");
    await inspect("home");
    for (const grades of ["K-2", "3-5", "6-8", "9-12"]) {
      await page.getByRole("button", { name: `Grades ${grades}` }).click();
      const pins = await page.locator(".wq-pin").count();
      check(
        `${label} ${grades}: a pin for each place card`,
        pins >= 6 && pins === (await page.locator(".wq-place-card").count()),
        `${pins}`,
      );
    }
    await page.getByRole("button", { name: "Grades 3-5" }).click();
    // Keyboard works too, and two pins can sit close together on a phone.
    await page.locator(".wq-pin[aria-label^='Rio']").press("Enter");
    check(
      `${label}: a pin shows its place`,
      /Missing World Cup/.test(await page.locator(".wq-picked").innerText()),
    );
    await page.getByRole("button", { name: "Start this mission" }).click();
    await page.waitForSelector(".wq-fly");
    if (reducedMotion === "no-preference") await page.waitForTimeout(2800);
    check(
      `${label}: the photo is uncovered`,
      await page.evaluate(() => {
        const w = getComputedStyle(document.querySelector(".wq-fly-world"));
        return w.display === "none" || w.visibility === "hidden";
      }),
    );
    await inspect("1-arrive");
    const next = () => page.locator(".wq-next .is-main").click();
    await next();
    for (const tool of ["Show the route", "How far?", "Which way?"])
      await page.getByRole("button", { name: tool }).click();
    check(
      `${label}: the direction is a sentence`,
      /go southeast/.test(await page.locator(".wq-say").innerText()),
    );
    await page.getByRole("button", { name: /5 minutes/ }).click();
    check(
      `${label}: a wrong answer does not give the answer away`,
      !/30 minutes/.test(await page.locator(".wq-reply").innerText()),
    );
    await page.getByRole("button", { name: /30 minutes/ }).click();
    await inspect("2-map");
    await next();
    await page.locator(".wq-option", { hasText: "A luggage tag that says to go 11 k" }).click();
    await inspect("3-listen");
    await next();
    await page.locator(".wq-option", { hasText: "Nobody stole it. It went to Copaca" }).click();
    await inspect("4-read");
    await next();
    check(
      `${label}: three clues are ready`,
      /3 of 3/.test(await page.locator(".wq-clues").innerText()),
    );
    await page.locator(".wq-option").first().click();
    await inspect("5-decide");
    await next();
    await page.getByLabel("I used a clue.").check();
    await inspect("6-speak");
    await next();
    await page.fill(
      "#wq-report",
      "The cup moved because it needed engraving, but nobody told the coach, so he followed the courier southeast.",
    );
    check(
      `${label}: the checks notice the writing`,
      /You used because, but and so/.test(await page.locator(".wq-notes").innerText()),
    );
    await page.getByRole("button", { name: "Help me write" }).click();
    await inspect("7-write");
    await page.getByRole("button", { name: "Get my stamp" }).click();
    await inspect("8-finish");
    await page.getByRole("button", { name: "Back to the map" }).click();
    check(
      `${label}: the pin keeps its stamp`,
      (await page.locator(".wq-pin.is-done").count()) === 1,
    );
    for (const tab of ["All places", "Passport", "Teachers", "Families"]) {
      const adult = { Teachers: "For teachers", Families: "For families" }[tab];
      if (adult) await page.locator("footer nav button", { hasText: adult }).click();
      else await page.locator("header nav:visible button", { hasText: tab }).click();
      await inspect(tab.toLowerCase().replace(" ", "-"));
      if (tab === "Passport")
        check(
          `${label}: the report is in the Passport`,
          /followed the courier southeast/.test(await page.locator("#root").innerText()),
        );
    }
    // Every mission opens at its own address with its photo, its map step and a reachable right answer.
    await page.locator("header nav:visible button", { hasText: "All places" }).click();
    const count = await page.locator(".wq-place-card").count();
    check(`${label}: 40 places`, count === 40, `${count}`);
    for (let i = 0; i < count; i++) {
      await page.locator(".wq-place-card").nth(i).click();
      const id = new URL(page.url()).searchParams.get("mission");
      await page.locator(".wq-next .is-main").click();
      const tools = await page.locator(".wq-tool").count();
      const mapOk = await page.evaluate(async () => {
        const img = document.querySelector(".wq-route img");
        if (!img) return document.querySelector(".wq-route.is-drawn") !== null;
        await img.decode().catch(() => {});
        return img.naturalWidth > 0;
      });
      for (const o of await page.locator(".wq-option").all()) {
        await o.click();
        if (await page.locator(".wq-reply.is-right").count()) break;
      }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(
        `${label} ${id}: map step`,
        mapOk &&
          tools >= 2 &&
          wide <= 0 &&
          (await page.locator(".wq-reply.is-right").count()) === 1,
        JSON.stringify({ mapOk, tools, wide }),
      );
      await page.goBack();
      await page.waitForSelector(".wq-place-card");
    }
    check(`${label}: no errors`, !errors.length, errors.slice(0, 3).join(" | "));
    check(`${label}: nothing is asked of another site`, !outside.size, [...outside].join(" "));
    await ctx.close();
  }
// From the lab's Make and play menu the card must leave the lab app and open WorldQuest (the app once swallowed the click),
// and a code file that a deploy removed must bring the new version, not "We could not load this page".
{
  const page = await browser.newPage({ serviceWorkers: "block" });
  await page.goto(`${base}/access-practice-lab/future-language?door=play&grades=3-5`);
  await page.locator("a[href*='/future-language/worldquest']").first().click();
  check(
    "the Make and play menu opens WorldQuest",
    await page.waitForSelector(".wq-pin", { timeout: 15000 }).then(
      () => true,
      () => false,
    ),
  );
  await page.goto(`${base}/access-practice-lab/future-language?door=museums&grades=3-5`);
  await page.waitForSelector("a[href*='/art-museum']");
  let gone = true;
  await page.route(/views\/art-museum\.js/, (r) =>
    gone ? r.fulfill({ status: 404, body: "" }) : r.continue(),
  );
  page.on("framenavigated", () => {
    gone = false;
  });
  await page.evaluate(() => {
    window.beforeReload = true;
  });
  gone = true;
  await page.locator("a[href*='/art-museum']").first().click();
  await page
    .waitForFunction(() => !window.beforeReload && document.querySelector(".am"), null, {
      timeout: 15000,
    })
    .catch(() => {});
  check(
    "a tab from before a deploy reloads and opens the activity",
    (await page.locator(".am").count()) === 1,
  );
}
await browser.close();
local?.server.close();
console.log(`worldquest-e2e: ${failed ? "FAIL" : "PASS"} (${passed} ok, ${failed} failed)`);
process.exit(failed ? 1 : 0);
