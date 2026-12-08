// Rive journeys: the lesson-specific math companions (assets/rive/rive-map.mjs), one per asset, driven on a real
// Practice Studio the way a student drives it, plus the Family Practice "See it move" card.
// Run by tools/verify-rive-browser.mjs. For each asset: mounted with a live canvas (aria-hidden, untabbable, no pointer
// events); the view-model values follow the host model when a control is changed from the keyboard; a deliberate wrong
// check shows this lesson's own miss text (rive-map.mjs) and no other topic's words; ?rive=off keeps the fallback;
// reduced motion keeps the fallback; no horizontal overflow at 390px; axe on the companion.
import { readFileSync } from "node:fs";
import { coachText, TOPIC_WORDS } from "../../assets/rive/rive-map.mjs";
import { PROBE, settle, wrongCheck } from "../lib/rive-lesson-probe.mjs";

const CASES = [
  ["long-division", "2-6"],
  ["fraction-groups", "6-1"],
  ["decimal-place", "2-12"],
  ["exponent-grow", "6-3"],
  ["factor-multiple", "6-12"],
  ["data-shape", "2-4"],
];

const manifest = () => {
  try {
    return JSON.parse(
      readFileSync(new URL("../../assets/rive/manifest.json", import.meta.url), "utf8"),
    );
  } catch {
    return { assets: {} };
  }
};
const benchOf = (id) =>
  JSON.parse(
    readFileSync(new URL(`../../data/practice-studio/${id}.json`, import.meta.url), "utf8"),
  ).bench;

// the companion's own host, inside the studio's shadow root
const COMPANION = () => {
  for (const el of document.querySelectorAll("*")) {
    const h = el.shadowRoot?.querySelector("[data-rive-asset]");
    if (!h) continue;
    const stage = h.querySelector(".ewl-rive-math__stage");
    const c = stage?.querySelector("canvas");
    return {
      values: h.dataset.riveValues || "",
      canvas: !!c,
      ariaHidden: c?.getAttribute("aria-hidden"),
      tabindex: c?.getAttribute("tabindex"),
      pointer: c ? getComputedStyle(c).pointerEvents : null,
      rive: stage?.dataset.rive || null,
    };
  }
  return null;
};
const firstLabItem = (page) =>
  page.evaluate(() => {
    const rt = window.StudioRT?.api;
    if (rt?.sections)
      for (const sec of rt.sections)
        for (const it of sec.items) if (/^lab-/.test(it.id || "")) return it;
    return null;
  });

export default async function ({ browser, base, check, axeScan }) {
  const m = manifest();
  for (const [asset, lesson] of CASES) {
    if (!m.assets?.[asset]) {
      check(`${asset}: not published yet (journey deferred)`, false, "run npm run build:rive");
      continue;
    }
    const url = `${base}/math/practice-studio/${lesson}/`;
    const bench = benchOf(lesson);
    // 1. mounted, follows the host model by keyboard, and the miss speaks this lesson's mathematics
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(url);
      const item = await firstLabItem(page);
      const res = item ? await wrongCheck(page, item) : { checked: false };
      await settle(page, 600);
      const seen = await page.evaluate(PROBE);
      const comp = await page.evaluate(COMPANION);
      check(
        `${asset} (${lesson}): mounted with a live canvas that is decoration only`,
        seen?.asset === asset &&
          comp?.canvas &&
          comp.ariaHidden === "true" &&
          comp.tabindex === "-1" &&
          comp.pointer === "none",
        JSON.stringify({ asset: seen?.asset, ...comp }),
      );
      const want = coachText(asset, bench.model, "miss", "en")?.prompt;
      const foreign = Object.entries(TOPIC_WORDS).filter(
        ([, t]) => !t.assets.includes(asset) && t.re.test(seen?.prompt || ""),
      );
      check(
        `${asset} (${lesson}): a wrong check shows this lesson's own miss text`,
        res.checked && seen?.prompt === want && !foreign.length,
        (seen?.prompt || "").slice(0, 100),
      );
      // keyboard: type a new value into the model's first editable control and watch the view-model values move
      const before = comp?.values;
      const moved = await page.evaluate(() => {
        for (const el of document.querySelectorAll("*")) {
          const input = el.shadowRoot?.querySelector("[data-control]:not([readonly])");
          if (input) {
            input.focus();
            return true;
          }
        }
        return false;
      });
      if (moved) {
        // far enough to cross a whole group / bin / place on every model
        for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(300);
      }
      const after = (await page.evaluate(COMPANION))?.values;
      check(
        `${asset} (${lesson}): view-model values follow the host model (keyboard)`,
        moved && after && after !== before,
        `${before} -> ${after}`,
      );
      await axeScan(page, ".lab-model", `${asset} companion`).catch((e) =>
        check(`${asset}: axe ran`, false, e.message),
      );
      await ctx.close();
    }
    // 2. ?rive=off and reduced motion keep the fallback; 390px does not overflow
    for (const [label, opts, suffix] of [
      ["?rive=off", {}, "?rive=off"],
      ["reduced motion", { reducedMotion: "reduce" }, ""],
    ]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
      const page = await ctx.newPage();
      await page.goto(url + suffix);
      const item = await firstLabItem(page);
      if (item) await wrongCheck(page, item);
      await settle(page, 600);
      const seen = await page.evaluate(PROBE);
      check(
        `${asset} (${lesson}): ${label} keeps the fallback and the words`,
        seen?.rive === "fallback" &&
          !seen.canvas &&
          seen.fallbackVisible &&
          seen.prompt.length > 10,
        JSON.stringify({ rive: seen?.rive, canvas: seen?.canvas }),
      );
      await ctx.close();
    }
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(url);
      const item = await firstLabItem(page);
      if (item) await wrongCheck(page, item);
      await settle(page, 600);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(`${asset} (${lesson}): 390px, no horizontal overflow`, over <= 1, `${over}px`);
      await ctx.close();
    }
  }

  // Family Practice: the companion arrives only when Try Together opens "See it move", never on first view
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${base}/lessons/2-6/homework`);
    await page.waitForTimeout(1500);
    const early = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((n) => /rive-math-engine|\.riv$|rive\.wasm/.test(n)),
    );
    check("family 2-6: first view downloads nothing of Rive", !early.length, early.join(" "));
    await page.locator('[data-tab="explore"]').first().click();
    await page.waitForTimeout(800);
    await page.locator("#hw_motion summary").first().click();
    await settle(page, 1500);
    const seen = await page.evaluate(PROBE);
    const figure = await page.evaluate(
      () => !!document.querySelector("#hw_motion [data-motion-stage] svg"),
    );
    check(
      "family 2-6: See it move keeps the lesson's figure and adds the long-division companion",
      figure && seen?.asset === "long-division" && seen.canvas,
      JSON.stringify(seen),
    );
    check(
      "family 2-6: ungraded; the coach explores and does not print the answer",
      seen?.prompt ===
        coachText("long-division", { kind: "division", mode: "shipments" }, "exploring", "en")
          .prompt && !/\b14\b/.test(seen?.prompt || ""),
      seen?.prompt,
    );
    // follows the family's own number changes
    const before = await page.evaluate(
      () => document.querySelector(".hw-motion-rive")?.dataset.riveValues,
    );
    const input = page.locator("#hw_motion [data-motion-stage] input[type=number]").first();
    if (await input.count()) {
      await input.focus();
      await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(400);
    }
    const after = await page.evaluate(
      () => document.querySelector(".hw-motion-rive")?.dataset.riveValues,
    );
    check(
      "family 2-6: the companion follows the figure's numbers",
      before && after && before !== after,
      `${before} -> ${after}`,
    );
    await axeScan(page, "#hw_motion", "family See it move").catch((e) =>
      check("family axe ran", false, e.message),
    );
    await page.evaluate(() => document.body.classList.add("lang-mode-es"));
    await page.waitForTimeout(300);
    const es = await page.evaluate(PROBE);
    check(
      "family 2-6: Spanish mode speaks Spanish",
      es?.prompt ===
        coachText("long-division", { kind: "division", mode: "shipments" }, "exploring", "es")
          .prompt,
      es?.prompt,
    );
    await ctx.close();
  }
}
