// Rive journey: the progress medallion (rive/progress/) on the ACCESS Practice Lab Journey Map and Passport.
// Run by tools/verify-rive-browser.mjs. Seeds the lab's REAL saved records (the same keys the views read), then
// checks the host's numbers and words, the session stamp, the fallback, ?rive=off, reduced motion, 390px and axe.
import { readFileSync } from "node:fs";

const LAB = "/access-practice-lab";
const MAP = `${LAB}/journey/map?grades=3-5`;
const PASSPORT = `${LAB}/passport?grades=3-5`;
const HOST = "[data-progress-rive]";

const published = () => {
  try {
    const m = JSON.parse(
      readFileSync(new URL("../../assets/rive/manifest.json", import.meta.url), "utf8"),
    );
    return Boolean(m.assets?.progress);
  } catch {
    return false;
  }
};

/** Write a finished Learning Journey (`missions` whole missions + `extra` steps) with the lab's own state module. */
async function seedJourney(page, missions, extra) {
  await page.evaluate(
    async ([missions, extra]) => {
      const st = await import("/access-practice-lab/src/journey/state.js");
      const cur = await import("/access-practice-lab/src/journey/curriculum.js");
      let s = st.emptyState();
      const now = "2026-12-08T12:00:00.000Z";
      const finish = (m, n) => {
        for (const step of cur.STEP_IDS.slice(0, n)) {
          s = st.startStep(s, "3-5", m, step, now);
          s = st.completeStep(s, "3-5", m, step, { now });
        }
      };
      cur.MISSION_IDS.slice(0, missions).forEach((m) => finish(m, cur.STEP_IDS.length));
      if (extra) finish(cur.MISSION_IDS[missions], extra);
      localStorage.setItem(st.KEY, JSON.stringify(s));
    },
    [missions, extra],
  );
}

const hostState = (page) =>
  page.evaluate((sel) => {
    const h = document.querySelector(sel);
    if (!h) return null;
    const svg = h.querySelector("svg");
    return {
      label: h.getAttribute("aria-label"),
      role: h.getAttribute("role"),
      progress: Number(h.dataset.progress),
      level: Number(h.dataset.level),
      milestones: Number(h.dataset.milestones),
      stamp: h.dataset.stamp || "",
      rive: h.dataset.rive || "",
      reason: h.dataset.riveReason || "",
      canvas: Boolean(h.querySelector("canvas")),
      svgVisible: Boolean(
        svg && getComputedStyle(svg).opacity !== "0" && svg.getBoundingClientRect().width > 0,
      ),
      focusable: h.querySelectorAll(
        "a,button,input,select,textarea,[tabindex]:not([tabindex='-1'])",
      ).length,
      caption: h.closest("figure")?.querySelector("figcaption")?.textContent.trim(),
    };
  }, HOST);

async function settle(page) {
  await page.waitForSelector(HOST, { timeout: 15000 });
  await page.locator(HOST).first().scrollIntoViewIfNeeded();
  await page
    .waitForFunction(
      (sel) => ["on", "fallback"].includes(document.querySelector(sel)?.dataset.rive),
      HOST,
      { timeout: 8000 },
    )
    .catch(() => {});
}

export default async function ({ browser, base, check, axeScan, sleep }) {
  const isPublished = published();
  if (!isPublished) check("progress: not published yet (mount checks deferred)", true);

  // 1. Journey Map: host state follows the saved journey; the stamp fires in-session when a mission completes.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${base}${MAP}`);
    await page.waitForSelector(HOST, { timeout: 15000 });
    const empty = await hostState(page);
    check(
      "progress: empty journey reads 0 in words and numbers",
      empty?.role === "img" &&
        empty.progress === 0 &&
        empty.level === 0 &&
        /^Journey progress: 0 of 72 steps finished, 0 of 12 missions complete\.$/.test(empty.label),
      JSON.stringify(empty),
    );
    await seedJourney(page, 1, 2); // 6 + 2 = 8 of 72 steps, 1 mission complete
    await page.reload();
    await settle(page);
    const one = await hostState(page);
    check(
      "progress: Journey Map host follows the saved journey (8 of 72 steps, 1 mission, level 1)",
      one?.milestones === 1 &&
        Math.abs(one.progress - 8 / 72) < 1e-9 &&
        one.level === 1 &&
        /8 of 72 steps finished, 1 of 12 missions complete/.test(one.label) &&
        one.caption === "8 of 72 steps" &&
        one.stamp === "",
      JSON.stringify(one),
    );
    if (isPublished)
      check(
        "progress: Journey Map medallion mounts",
        one?.rive === "on" && one.canvas,
        JSON.stringify(one),
      );
    else
      check(
        "progress: Journey Map host asks the adapter and keeps the SVG (no manifest entry)",
        one?.rive === "fallback" && one.reason === "no-asset" && one.svgVisible && !one.canvas,
        JSON.stringify(one),
      );
    // Finish a second mission without reloading, leave the map and come back inside the app: the stamp fires.
    await seedJourney(page, 2, 0);
    await page.getByRole("link", { name: "My Journey" }).first().click();
    await page.waitForFunction(() => !location.pathname.endsWith("/map"), null, { timeout: 8000 });
    await page.goBack();
    await page
      .waitForFunction(
        (sel) => Number(document.querySelector(sel)?.dataset.milestones) === 2,
        HOST,
        { timeout: 10000 },
      )
      .catch(() => {});
    await settle(page); // the medallion hydrates on the next frame after the re-render
    const two = await hostState(page);
    check(
      "progress: a newly completed mission (1 -> 2) earns the stamp in the same session",
      two?.milestones === 2 && two.stamp === "earned" && two.level === 1,
      JSON.stringify(two),
    );
    // Keyboard: the medallion holds no focusable control; Tab reaches the map's own controls.
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(() =>
        Boolean(document.activeElement?.closest(".jr-map-tools")),
      );
    }
    check(
      "progress: keyboard path skips the medallion and reaches the map controls",
      two?.focusable === 0 && reached,
    );
    await axeScan(page, ".jr-map-head", "progress medallion, Journey Map");
    // Spanish: the words follow the lab's language setting.
    await page.evaluate(() => {
      const k = "accessPracticeLab:v1:prefs";
      const p = JSON.parse(localStorage.getItem(k) || "{}");
      localStorage.setItem(k, JSON.stringify({ ...p, lang: "es" }));
    });
    await page.reload();
    await page.waitForSelector(HOST, { timeout: 15000 });
    const es = await hostState(page);
    check(
      "progress: Spanish mode states the progress in Spanish",
      /^Progreso del viaje: 12 de 72 pasos terminados, 2 de 12 misiones completas\.$/.test(
        es?.label || "",
      ),
      es?.label,
    );
    await ctx.close();
  }

  // 2. Passport: host state follows the saved activity records.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${base}${PASSPORT}`);
    await page.waitForSelector(HOST, { timeout: 15000 });
    const before = await hostState(page);
    const seeded = await page.evaluate(async () => {
      const content = await import("/access-practice-lab/src/content.js");
      const store = await import("/access-practice-lab/src/store.js");
      const domains = await content.bandDomains("3-5");
      const d = Object.keys(domains)[0];
      const lv = Object.keys(domains[d].levels)[0];
      const ids = domains[d].levels[lv].activities.slice(0, 2).map((r) => r[0]);
      localStorage.setItem(
        store.progressKey("3-5", d, lv),
        JSON.stringify({ complete: ids, results: {} }),
      );
      return ids.length;
    });
    await page.reload();
    await settle(page);
    const after = await hostState(page);
    const total = Number(/of (\d+) activities/.exec(after?.label || "")?.[1]);
    check(
      "progress: Passport host follows the saved records (0 -> 2 stamps, words and numbers agree)",
      before?.progress === 0 &&
        seeded === 2 &&
        after?.milestones === 2 &&
        total > 2 &&
        Math.abs(after.progress - 2 / total) < 1e-9 &&
        after.level === 1 &&
        /^Passport stamps: 2 of \d+ activities finished\.$/.test(after.label),
      JSON.stringify({ before, after }),
    );
    if (isPublished)
      check("progress: Passport medallion mounts", after?.rive === "on" && after.canvas);
    await axeScan(page, ".pass-hero", "progress medallion, Passport");
    await ctx.close();
  }

  // 3. ?rive=off and reduced motion: no canvas, the SVG medallion carries it.
  for (const [label, opts, query] of [
    ["?rive=off", {}, "&rive=off"],
    ["reduced motion", { reducedMotion: "reduce" }, ""],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
    const page = await ctx.newPage();
    await page.goto(`${base}${MAP}${query}`);
    await settle(page);
    await sleep(300);
    const r = await hostState(page);
    check(
      `progress: ${label} keeps the SVG medallion and its words, no canvas`,
      r?.rive === "fallback" &&
        r.reason === "not-allowed" &&
        !r.canvas &&
        r.svgVisible &&
        /Journey progress/.test(r.label),
      JSON.stringify(r),
    );
    await ctx.close();
  }

  // 4. 390px: no horizontal overflow on either page.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    for (const [name, path] of [
      ["Journey Map", MAP],
      ["Passport", PASSPORT],
    ]) {
      await page.goto(`${base}${path}`);
      await settle(page);
      const r = await page.evaluate((sel) => {
        const h = document.querySelector(sel)?.closest("figure")?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          inside: Boolean(h && h.left >= 0 && h.right <= document.documentElement.clientWidth),
        };
      }, HOST);
      check(
        `progress: ${name} at 390px has no horizontal overflow`,
        r.overflow <= 1 && r.inside,
        JSON.stringify(r),
      );
    }
    await ctx.close();
  }
}
