#!/usr/bin/env node
// Browser gate for the WIDA Data Studio's Rive graphics (docs/rive-pipeline.md). Every check first proves its
// detector fires on a seeded defect, then judges the real page. A missing browser is a SKIP (exit 3, 1 in CI).
//
//   node tools/verify-rive-studio.mjs [--only=contract,blank,...] [--shots=<dir>]
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./rive-studio-probe.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PAGE = "/access-teacher/predictive/?demo=1";
const TABS = [
  "today",
  "glance",
  "overview",
  "students",
  "growth",
  "forecasts",
  "documents",
  "data",
];
const only = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
const manifest = JSON.parse(readFileSync(join(ROOT, "assets/rive/manifest.json"), "utf8"));
const studio = Object.entries(manifest.assets).filter(([, a]) => a.studio);
const EXPECTED = [
  "states",
  "hero-board",
  "uncertainty-explorer",
  "evidence-key",
  "level-ladder",
  "import-dropzone",
];

let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.log(`SKIP verify:rive-studio (no browser: ${e.message.split("\n")[0]})`);
  process.exit(process.env.CI ? 1 : 3);
}
const { server, url } = await serve();
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const control = (name, fired) =>
  check(`negative control: ${name}`, fired, fired ? "" : "detector did not fire");

async function open({ tab = "today", width = 1366, reducedMotion = "no-preference", block } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
  const page = await context.newPage();
  const seen = { requests: [], errors: [] };
  page.on("request", (r) => seen.requests.push(r.url()));
  page.on("pageerror", (e) => seen.errors.push(e.message));
  if (block) await page.route(block, (route) => route.abort());
  await page.goto(`${url}${PAGE}&tab=${tab}`);
  await page.waitForSelector(".pi-tabs");
  await page.waitForTimeout(800);
  return { page, context, seen };
}

/** Bring every Rive host on screen once so lazy mounting happens. */
async function visit(page) {
  for (const el of await page.$$(".pi-rive, .pi-hero")) {
    await el.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {});
    await page.waitForTimeout(500);
  }
}

// ---- detectors -------------------------------------------------------------------------------------------
const offOrigin = (urls) => urls.filter((u) => /^https?:/.test(u) && new URL(u).origin !== url);
/** Purple = hue 250-320 with real saturation (250 so violets like #8B5CF6, hue 258, are caught). */
const isPurple = (r, g, b) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 25 || (max - min) / max < 0.18) return false;
  const d = max - min;
  const h =
    (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return h >= 250 && h <= 320;
};
const hexPurple = (text) =>
  [...text.matchAll(/#([0-9a-f]{6})\b|colorValue="[0-9A-F]{2}([0-9A-F]{6})"/gi)]
    .map((m) => m[1] || m[2])
    .filter((h) => isPurple(...[0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16))));
const offTokens = (rml, tokens) => {
  const allowed = new Set(
    Object.values(tokens)
      .filter((v) => v.startsWith("#"))
      .map((v) => v.slice(1).toUpperCase()),
  );
  return [...rml.matchAll(/(?:colorValue|value)="([0-9A-F]{8})"/gi)]
    .map((m) => m[1].toUpperCase())
    .filter((v) => !v.startsWith("00") && !allowed.has(v.slice(2)));
};

/** Per-canvas pixel facts: distinct colours and purple pixels. */
const canvasFacts = (page, selector = ".pi-rive-canvas") =>
  page.evaluate(
    ([selector, purpleSrc]) => {
      const isPurple = new Function(`return ${purpleSrc}`)();
      return [...document.querySelectorAll(selector)].map((c) => {
        const colours = new Set();
        let purple = 0;
        if (c.width && c.height) {
          const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 200) {
              colours.add("clear");
              continue;
            }
            if (colours.size < 64) colours.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
            if (isPurple(d[i], d[i + 1], d[i + 2])) purple++;
          }
        }
        return { host: c.parentElement.className, width: c.width, colours: colours.size, purple };
      });
    },
    [selector, isPurple.toString()],
  );
const blank = (f) => f.colours < 2;

/** Mount one asset in a bare host with given values; returns after it has drawn and settled. */
async function mountTest(page, id, { artboard, bind = {}, key = "a", w = 480, h = 260, fit } = {}) {
  return page.evaluate(
    async ([id, artboard, bind, key, w, h, fit]) => {
      const { mountRive } = await import("/access-teacher/predictive/rive/bridge.js");
      const host = document.createElement("div");
      host.className = `pi-rive test-${key}`;
      Object.assign(host.style, {
        position: "fixed",
        left: "0",
        top: "0",
        width: `${w}px`,
        height: `${h}px`,
        zIndex: "9999",
        background: "#fffdf8",
      });
      document.body.append(host);
      const handle = mountRive(host, { id, artboard, bind, fit: fit || "layout" });
      (globalThis.riveTests ||= {})[key] = handle;
      return handle.ready;
    },
    [id, artboard, bind, key, w, h, fit],
  );
}
const frames = (page, key) => page.evaluate((key) => globalThis.riveTests[key].stats.frames, key);
async function stillAdvancing(page, key) {
  const a = await frames(page, key);
  await page.waitForTimeout(1200);
  return (await frames(page, key)) - a;
}
const pixels = (page, key) =>
  page.evaluate((key) => document.querySelector(`.test-${key} canvas`).toDataURL(), key);

// ---- checks ----------------------------------------------------------------------------------------------
const checks = {
  async assets() {
    const have = studio.map(([id]) => id);
    const unpublished = (ids) => EXPECTED.filter((id) => !ids.includes(id));
    control(
      "a missing graphic is noticed",
      unpublished(have.filter((id) => id !== EXPECTED[0])).includes(EXPECTED[0]),
    );
    const missing = unpublished(have);
    check("every studio graphic is published", !missing.length, missing.join(", "));
  },

  async contract() {
    const { page, context } = await open();
    const run = (id, props) =>
      page.evaluate(
        async ([id, props]) => {
          const { loadRuntime, manifest, missingProperties } = await import(
            "/access-teacher/predictive/rive/bridge.js"
          );
          const rive = await loadRuntime();
          const m = await manifest();
          const file = new rive.RiveFile({
            src: `/assets/rive/${m.assets[id].file}`,
            enableRiveAssetCDN: false,
          });
          await new Promise((res, rej) => {
            file.on(rive.EventType.Load, res);
            file.on(rive.EventType.LoadError, rej);
            file.init().catch(rej);
          });
          const canvas = document.createElement("canvas");
          const r = await new Promise((res) => {
            const inst = new rive.Rive({
              riveFile: file,
              canvas,
              autoplay: false,
              autoBind: true,
              artboard: m.assets[id].artboard,
              stateMachine: m.assets[id].stateMachine,
              onLoad: () => res(inst),
            });
          });
          const vmi = r.viewModelInstance;
          const out = missingProperties(vmi, props || m.assets[id].properties);
          for (const [name, spec] of Object.entries(m.assets[id].properties)) {
            if (spec.type !== "list" || !file.viewModelByName(spec.item)) continue;
            const row = file.viewModelByName(spec.item).instance();
            out.push(...missingProperties(row, spec.fields).map((x) => `${name}[].${x}`));
          }
          for (const a of m.assets[id].artboards || [])
            if (!r.contents.artboards.some((b) => b.name === a)) out.push(`artboard ${a}`);
          r.cleanup();
          return out;
        },
        [id, props],
      );
    control(
      "a property the file lacks is reported",
      (await run("states", { nothingHere: { type: "number" } })).length === 1,
    );
    control(
      "a wrong type is reported",
      (await run("states", { kind: { type: "number" } })).length === 1,
    );
    for (const [id] of studio) {
      const missing = await run(id);
      check(`contract ${id}`, !missing.length, missing.join(", "));
    }
    await context.close();
  },

  async blank() {
    const { page, context } = await open();
    await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.className = "blank-control";
      c.width = c.height = 20;
      c.getContext("2d");
      document.body.append(c);
    });
    control(
      "an empty canvas counts as blank",
      (await canvasFacts(page, ".blank-control")).every(blank),
    );
    await page.evaluate(() => {
      const x = document.querySelector(".blank-control").getContext("2d");
      x.fillStyle = "#7c3aed";
      x.fillRect(0, 0, 20, 20);
    });
    control(
      "purple pixels on a canvas are counted",
      (await canvasFacts(page, ".blank-control"))[0].purple > 5,
    );
    const seenModules = new Set();
    for (const tab of TABS) {
      await page.goto(`${url}${PAGE}&tab=${tab}`);
      await page.waitForSelector(".pi-tabs");
      await page.waitForTimeout(800);
      await visit(page);
      for (const f of await canvasFacts(page)) {
        if (!f.width) continue; // collapsed or hidden hosts draw nothing and are covered by their own tab
        seenModules.add(f.host);
        if (blank(f)) check(`not blank: ${f.host} on ${tab}`, false);
        if (f.purple > 5) check(`no purple pixels: ${f.host} on ${tab}`, false, `${f.purple} px`);
      }
      if (shots) {
        mkdirSync(shots, { recursive: true });
        await page.screenshot({ path: join(shots, `${tab}.png`), fullPage: true });
      }
    }
    check(
      "every mounted canvas has content",
      seenModules.size >= 4,
      `${seenModules.size} host kinds: ${[...seenModules].join(" | ")}`,
    );
    await context.close();
  },

  async purple() {
    control(
      "a purple hex is caught",
      hexPurple("a{color:#7c3aed}").length === 1 && hexPurple('colorValue="FF8B5CF6"').length === 1,
    );
    control(
      "navy, teal and coral are not purple",
      !hexPurple("#17324d #1fa6a2 #f2765a #2b5f9e #101c2c").length,
    );
    const tokens = JSON.parse(readFileSync(join(ROOT, "rive/tokens.json"), "utf8"));
    control(
      "an off-token colour is caught",
      offTokens('colorValue="FF123456"', tokens).length === 1,
    );
    for (const [id] of studio) {
      const rml = readFileSync(join(ROOT, "rive", id, `${id}.rml`), "utf8");
      check(
        `colours ${id}`,
        !hexPurple(rml).length && !offTokens(rml, tokens).length,
        [...hexPurple(rml), ...offTokens(rml, tokens)].join(" "),
      );
    }
    const dir = join(ROOT, "access-teacher/predictive");
    const css = [
      ...readdirSync(dir),
      ...readdirSync(join(dir, "rive")).map((f) => `rive/${f}`),
    ].filter((f) => f.endsWith(".css"));
    const hits = css.flatMap((f) =>
      hexPurple(readFileSync(join(dir, f), "utf8")).map((h) => `${f} #${h}`),
    );
    check("no purple in studio CSS", !hits.length, hits.join(", "));
  },

  async origin() {
    control(
      "an off-origin request is caught",
      offOrigin(["https://cdn.rive.app/x.wasm", `${url}/a`]).length === 1,
    );
    const all = [];
    const { page, context, seen } = await open();
    for (const tab of TABS) {
      await page.goto(`${url}${PAGE}&tab=${tab}`);
      await page.waitForTimeout(900);
      await visit(page);
    }
    all.push(...seen.requests);
    await context.close();
    check(
      "every request is same-origin",
      !offOrigin(all).length,
      offOrigin(all).slice(0, 4).join(" "),
    );
    check(
      "the studio runtime was really requested",
      all.some((u) => u.includes("rive-canvas-2.58.0/rive.wasm")),
    );
  },

  async degrade() {
    const usable = async (page) => ({
      app: await page
        .locator("#piPanel, #pi-panel")
        .first()
        .innerText()
        .then((t) => t.length > 100),
      canvases: await page.locator(".pi-rive-canvas:visible").count(),
      hero: await page.locator(".pi-hero-scene").isVisible(),
    });
    {
      const { page, context } = await open();
      await visit(page);
      await page.waitForTimeout(1500);
      control("a working page has visible graphics", (await usable(page)).canvases > 0);
      await context.close();
    }
    for (const [label, block] of [
      ["wasm blocked", "**/*.wasm"],
      ["runtime blocked", "**/rive-canvas-2.58.0/rive.js"],
      ["files blocked", "**/*.riv"],
    ]) {
      const { page, context, seen } = await open({ block });
      for (const tab of ["today", "growth", "students", "data"]) {
        await page.goto(`${url}${PAGE}&tab=${tab}`);
        await page.waitForTimeout(900);
        await visit(page);
        if (label === "wasm blocked") await page.waitForTimeout(8200);
        const u = await usable(page);
        check(
          `${label}: ${tab} works with page versions`,
          u.app && u.canvases === 0 && u.hero,
          JSON.stringify(u),
        );
      }
      check(`${label}: no page errors`, !seen.errors.length, seen.errors.join(" | "));
      await context.close();
    }
  },

  async motion() {
    {
      const { page, context } = await open();
      await mountTest(page, "states", { artboard: "Loading", key: "loop", fit: "contain" });
      await page.waitForTimeout(1500);
      control("a looping graphic is seen advancing", (await stillAdvancing(page, "loop")) > 10);
      await context.close();
    }
    const { page, context } = await open({ reducedMotion: "reduce" });
    for (const [id, a] of studio) {
      for (const artboard of id === "states" ? a.artboards : [a.artboard]) {
        const key = `${id}-${artboard}`;
        const ready = await mountTest(page, id, {
          artboard,
          key,
          bind: id === "evidence-key" ? { step: 2 } : { status: "validated" },
        });
        await page.waitForTimeout(2500);
        const moved = ready ? await stillAdvancing(page, key) : -1;
        check(
          `reduced motion settles: ${key}`,
          moved >= 0 && moved <= 3,
          `${moved} frames in 1.2s`,
        );
        await page.evaluate((key) => {
          globalThis.riveTests[key].destroy();
          document.querySelector(`.test-${key}`).remove();
        }, key);
      }
    }
    await context.close();
  },

  async settling() {
    const { page, context } = await open();
    await mountTest(page, "states", { artboard: "Loading", key: "loop", fit: "contain" });
    await page.waitForTimeout(1500);
    await page.evaluate(() => (document.querySelector(".test-loop").style.top = "-2000px"));
    await page.waitForTimeout(500);
    check("an off-screen graphic stops advancing", (await stillAdvancing(page, "loop")) <= 1);
    await page.evaluate(
      () => (globalThis.riveTests.loop.destroy(), document.querySelector(".test-loop").remove()),
    );
    for (const [id, a] of studio) {
      const key = `idle-${id}`;
      await mountTest(page, id, {
        artboard: a.artboard === "Loading" ? "EmptyDocuments" : a.artboard,
        key,
      });
      await page.waitForTimeout(4000);
      const moved = await stillAdvancing(page, key);
      check(`idle settles: ${id}`, moved <= 3, `${moved} frames in 1.2s`);
      await page.evaluate(
        (key) => (
          globalThis.riveTests[key].destroy(), document.querySelector(`.test-${key}`).remove()
        ),
        key,
      );
    }
    // 20 section switches: nothing may outlive its panel.
    const count = () =>
      page.evaluate(() => ({
        instances: globalThis.lpRiveDebug.liveInstances().length,
        orphans: globalThis.lpRiveDebug.liveInstances().filter((i) => !i.connected).length,
        canvases: document.querySelectorAll(".pi-rive-canvas").length,
      }));
    // A host removed without a re-render is an orphan until the next sweep: the counter must see it.
    await mountTest(page, "states", { artboard: "NoData", key: "orphan", fit: "contain" });
    await page.evaluate(() => document.querySelector(".test-orphan").remove());
    control("an orphaned instance is counted", (await count()).orphans === 1);
    await page.evaluate(() => globalThis.riveTests.orphan.destroy());
    const dests = ["growth", "students", "documents", "overview"];
    for (let i = 0; i < 4; i++) await page.click(`#pi-dest-${dests[i % 4]}`);
    await page.waitForTimeout(1500);
    const early = await count();
    for (let i = 0; i < 20; i++) {
      await page.click(`#pi-dest-${dests[i % 4]}`);
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(1500);
    const late = await count();
    check(
      "no leaked instances after 20 switches",
      late.orphans === 0 &&
        late.instances <= early.instances + 1 &&
        late.canvases <= early.canvases + 1,
      `${JSON.stringify(early)} -> ${JSON.stringify(late)}`,
    );
    await context.close();
  },

  async honesty() {
    const { page, context } = await open();
    const series = [
      { x: 0, y: 2.1 },
      { x: 1, y: 2.8 },
      { x: 2, y: 3.4 },
    ];
    const cases = {
      "uncertainty-explorer": (status, e, lo, hi) => ({
        observed: series,
        scaleMin: 1,
        scaleMax: 6,
        status,
        hasForecast: status === "validated",
        showRange: true,
        estimate: e,
        low: lo,
        high: hi,
        hasTarget: false,
        target: 0,
        domain: "reading",
        outcome: "notApplicable",
      }),
      "level-ladder": (status, e, lo, hi) => ({
        history: [
          { year: 2022, level: 2.1 },
          { year: 2023, level: 2.8 },
        ],
        current: 3.4,
        status,
        hasForecast: status === "validated",
        estimate: e,
        low: lo,
        high: hi,
        target: 0,
        domain: "reading",
      }),
    };
    let n = 0;
    const render = async (id, bind) => {
      const key = `h${n++}`;
      await mountTest(page, id, { key, bind: { ...bind, prefersReducedMotion: true } });
      // The device preference is written after bind; force the still path for comparable frames.
      await page.evaluate(
        (key) => globalThis.riveTests[key].update({ prefersReducedMotion: true }),
        key,
      );
      await page.waitForTimeout(2200);
      const out = await pixels(page, key);
      const back = await page.evaluate(
        (key) => ["estimate", "low", "high"].map((p) => globalThis.riveTests[key].value(p)),
        key,
      );
      await page.evaluate(
        (key) => (
          globalThis.riveTests[key].destroy(), document.querySelector(`.test-${key}`).remove()
        ),
        key,
      );
      return { out, back };
    };
    for (const [id, make] of Object.entries(cases)) {
      if (!manifest.assets[id]) continue;
      const shown = await render(id, make("validated", 4.2, 3.6, 4.8));
      const moved = await render(id, make("validated", 2.0, 1.5, 2.5));
      control(`${id}: a visible forecast changes the picture`, shown.out !== moved.out);
      check(
        `${id}: numbers are not altered`,
        shown.back.every((v, i) => Math.abs(v - [4.2, 3.6, 4.8][i]) < 1e-5),
        shown.back.join(","),
      );
      for (const status of ["descriptive", "none"]) {
        const a = await render(id, make(status, 4.2, 3.6, 4.8));
        const b = await render(id, make(status, 2.0, 1.5, 2.5));
        check(`${id}: status ${status} draws no forecast`, a.out === b.out && a.out !== shown.out);
        // Even if the host wrongly says hasForecast, a non-validated status shows nothing.
        const c = await render(id, { ...make(status, 4.2, 3.6, 4.8), hasForecast: true });
        check(`${id}: status ${status} wins over hasForecast`, c.out === a.out);
      }
    }
    await context.close();
  },

  // The page itself (not hand-built props): a student the engine will not forecast gets no forecast anywhere.
  async page_honesty() {
    const { page, context } = await open({ tab: "growth" });
    const pick = (validated) =>
      page.evaluate((validated) => {
        const { ws } = globalThis.lpState;
        const st = ws.students.find(
          (s) => (ws.forecast(s, "Listening", null).status === "validated") === validated,
        );
        if (!st) return null;
        ws.selected = st.id;
        ws.rerender();
        return st.id;
      }, validated);
    const ladders = async () => {
      await visit(page);
      await page.waitForTimeout(1200);
      return page.evaluate(() => {
        const { ws } = globalThis.lpState;
        const st = ws.student();
        const expected = ["Listening", "Speaking", "Reading", "Writing"].filter(
          (k) => ws.forecast(st, k, ws.state.targets[k] ?? null).status === "validated",
        ).length;
        const box = document.querySelector(".pi-rive-ladder")?.closest("section");
        const text = box?.textContent || "";
        return {
          expected,
          found: Boolean(box),
          validated: (text.match(/Validated/g) || []).length,
          estimate: /estimate [0-9]/i.test(text),
        };
      });
    };
    const yes = await pick(true);
    const withForecast = await ladders();
    control(
      "a forecast student is seen to have forecast words",
      Boolean(yes) && withForecast.found && withForecast.validated > 0,
    );
    const no = await pick(false);
    if (!no) check("a non-validated demo student exists", false);
    else {
      const w = await ladders();
      check(
        "ladders match ws.forecast for a student without a forecast",
        w.found && w.validated === w.expected && (w.expected > 0 || !w.estimate),
        JSON.stringify(w),
      );
    }
    await context.close();
  },

  // axe on the states that only exist after a person opens something.
  async a11y_open() {
    const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
    const scan = async (page, label) => {
      await visit(page);
      await page.waitForTimeout(1000);
      await page.addScriptTag({ path: axe });
      const found = await page.evaluate(async () =>
        (
          await globalThis.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
          })
        ).violations.map((v) => `${v.id} ${v.nodes[0].target.join(" ")}`),
      );
      check(`axe ${label}`, !found.length, found.join(" | "));
    };
    const focusable = async (page, selector, label) => {
      const target = page.locator(selector).first();
      await target.focus();
      const ok = await target.evaluate((el) => {
        const s = getComputedStyle(el);
        return (
          document.activeElement === el && (s.outlineStyle !== "none" || s.boxShadow !== "none")
        );
      });
      check(`keyboard focus is visible: ${label}`, ok);
    };
    {
      const { page, context } = await open({ tab: "growth" });
      await page.locator("details.pi-evkey-wrap > summary").click();
      await page.getByRole("button", { name: /Watch how each is drawn/ }).click();
      await scan(page, "evidence walk-through");
      await page.keyboard.press("Tab");
      await focusable(page, 'button:has-text("Replay")', "walk-through Replay");
      await context.close();
    }
    {
      const { page, context } = await open({ tab: "today" });
      await visit(page);
      await page.waitForTimeout(1500);
      await scan(page, "uncertainty explorer");
      await page.keyboard.press("Tab");
      await focusable(page, '.pi-q-sure input[type="range"]', "target slider");
      const before = await page.evaluate(() => JSON.stringify(globalThis.lpState.ws.state.targets));
      await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(600);
      const after = await page.evaluate(() => JSON.stringify(globalThis.lpState.ws.state.targets));
      check(
        "arrow key writes the target into the app state",
        before !== after,
        `${before} -> ${after}`,
      );
      await context.close();
    }
    {
      const { page, context } = await open({ tab: "students" });
      await page.locator("summary", { hasText: "level ladders" }).first().click();
      await scan(page, "class ladders");
      await context.close();
    }
    {
      const { page, context } = await open({ tab: "data" });
      await page.getByRole("button", { name: "Manual or bulk entry" }).click();
      await scan(page, "import wizard step 2");
      await context.close();
    }
  },

  async a11y() {
    const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
    const scan = async (page) => {
      await page.addScriptTag({ path: axe });
      return page.evaluate(async () =>
        (
          await globalThis.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          })
        ).violations.map((v) => `${v.id} ${v.nodes[0].target.join(" ")}`),
      );
    };
    {
      const { page, context } = await open();
      await page.evaluate(() =>
        document.querySelector("#pi-panel").append(document.createElement("img")),
      );
      control(
        "axe catches an image with no alt",
        (await scan(page)).some((v) => v.startsWith("image-alt")),
      );
      await context.close();
    }
    for (const width of [1366, 390]) {
      for (const tab of TABS) {
        const { page, context } = await open({ tab, width });
        await visit(page);
        await page.waitForTimeout(800);
        const found = await scan(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        check(
          `axe + overflow ${tab} @${width}`,
          !found.length && overflow <= 1,
          `${found.join(" | ")} ${overflow > 1 ? `overflow ${overflow}px` : ""}`,
        );
        const labels = await page.$$eval(".pi-rive-canvas", (cs) =>
          cs.map((c) => ({
            hidden: c.getAttribute("aria-hidden") === "true",
            label: c.getAttribute("aria-label"),
          })),
        );
        check(
          `canvases are named or hidden ${tab} @${width}`,
          labels.every((l) => l.hidden !== Boolean(l.label)),
        );
        await context.close();
      }
    }
  },
};

try {
  for (const [name, fn] of Object.entries(checks)) {
    if (only && !only.includes(name)) continue;
    console.log(`# ${name}`);
    try {
      await fn();
    } catch (e) {
      check(`${name} ran`, false, e.message.split("\n")[0]);
    }
  }
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
console.log(
  `${failed.length ? "FAIL" : "PASS"} verify:rive-studio ${results.length - failed.length}/${results.length}`,
);
process.exit(failed.length || !results.length ? 1 : 0);
