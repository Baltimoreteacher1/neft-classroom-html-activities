#!/usr/bin/env node
/**
 * The ACCESS Practice Lab Escape Room gate machine (rive/gate-machine/), driven in Chrome at 1280px and 390px. Contract: docs/rive/README.md. For each game: canvas mounts lazily over the HTML game, fallback keeps its
 * meaning, the stage FOLLOWS the host's own state (never ahead of it), the canvas survives the Lab's full re-render,
 * ?rive=off / data-rive=off / reduced motion leave the plain game, no overflow, clean console, axe, same-origin only.
 * Screenshots go to /tmp/rive-verify-escape/. A missing browser is a SKIP (exit 0 locally, 1 in CI).
 */
import { mkdirSync } from "node:fs";
import { serveAccess } from "./lib/access-serve.mjs";

const OUT = "/tmp/rive-verify-escape";
mkdirSync(OUT, { recursive: true });
const CI = Boolean(process.env.CI);
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("verify-rive-escape-room-browser: SKIP (playwright is not installed)");
  process.exit(CI ? 1 : 0);
}
const ARGS = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"];
let browser;
for (const opts of [{ channel: "chrome" }, {}]) {
  try {
    browser = await chromium.launch({ ...opts, args: ARGS });
    break;
  } catch {}
}
if (!browser) {
  console.warn("verify-rive-escape-room-browser: SKIP (no Chrome or Chromium available)");
  process.exit(CI ? 1 : 0);
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const { server, base } = await serveAccess();
const LAB = `${base}/access-practice-lab`;
let AxeBuilder = null;

// Observes what the host really asks of the adapter (module patched in flight, nothing in the repo changes).
const INSTRUMENT = `
const __orig = mountRiveAsset;
mountRiveAsset = function (host, id, opts) {
  const c = __orig(host, id, opts);
  const log = (window.__rv ||= { fires: [], sets: [], mounts: [], disposed: [] });
  log.mounts.push(id);
  const f = c.fire, s = c.set, d = c.dispose;
  c.fire = (n) => { log.fires.push(n); return f.call(c, n); };
  c.set = (k, v) => { log.sets.push([k, v]); return s.call(c, k, v); };
  c.dispose = () => { log.disposed.push(id); return d.call(c); };
  return c;
};
`;
const INIT = () => {
  // distinct stage canvases ever attached (the runtime makes its own scratch canvas; that is not counted)
  const seen = new Set();
  window.__canvasMade = 0;
  new MutationObserver((ms) => {
    for (const m of ms)
      for (const n of m.addedNodes) {
        const cs =
          n.nodeType === 1
            ? n.matches?.("canvas.rive-stage-canvas")
              ? [n]
              : [...n.querySelectorAll("canvas.rive-stage-canvas")]
            : [];
        for (const c of cs) if (!seen.has(c)) seen.add(c), window.__canvasMade++;
      }
  }).observe(document, { subtree: true, childList: true });
  window.__riveAttr = [];
  new MutationObserver((ms) => {
    for (const m of ms) if (m.target.dataset) window.__riveAttr.push(m.target.dataset.rive || "");
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-rive"] });
};
const SET_OFF = () => {
  const go = () => document.documentElement.setAttribute("data-rive", "off");
  if (document.documentElement) go();
  else document.addEventListener("DOMContentLoaded", go);
};

const G = {
  id: "escape-room",
  asset: "gate-machine",
  stage: "[data-er-stage]",
  fb: "[data-er-fallback]",
};
const PATH = "/games/escape-room?grades=3-5&qa=1";

// ── page plumbing ────────────────────────────────────────────────────────────
async function launch(width, mode, instrument = true) {
  const ctx = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    serviceWorkers: "block",
    permissions: ["microphone"],
    reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
  });
  await ctx.addInitScript(INIT);
  if (mode === "hoff") await ctx.addInitScript(SET_OFF);
  if (instrument)
    await ctx.route("**/assets/rive/rive-stage.js", async (route) => {
      const r = await route.fetch();
      await route.fulfill({ response: r, body: `${await r.text()}\n${INSTRUMENT}` });
    });
  const page = await ctx.newPage();
  const t = { errors: [], bad: [], offOrigin: [], rive: [], http: [] };
  page.on("pageerror", (e) => {
    if (!/web-vitals/.test(e.message)) t.errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error" && !/web-vitals|favicon|Failed to load resource/.test(m.text()))
      t.errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) t.http.push(`${r.status()} ${new URL(r.url()).pathname}`);
    if (r.status() >= 400 && /rive|\.riv|\.wasm/.test(r.url())) t.bad.push(r.url());
  });
  page.on("request", (r) => {
    const u = r.url();
    if (!u.startsWith(base) && !/^(data|blob):/.test(u)) t.offOrigin.push(u);
    if (/rive-canvas-lite|\.riv(\?|$)|\.wasm/.test(u)) t.rive.push(new URL(u).pathname);
  });
  return { ctx, page, t };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function begin(page, mode) {
  await page.goto(`${LAB}${PATH}${mode === "qoff" ? "&rive=off" : ""}`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector("[data-g-start]");
  await page.click("[data-g-start]");
  await page.waitForSelector(G.stage);
}
const prog = (page) => page.evaluate(() => window.__ACCESS_GAMES__.progress());
const ds = (page) => page.evaluate((st) => ({ ...document.querySelector(st).dataset }), G.stage);
const text = (page, sel) =>
  page.$eval(sel, (e) => e.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const onSets = (page) =>
  page.evaluate(() => (window.__rv?.sets || []).map(([k, v]) => `${k}=${v}`));
const plan = (page, wrong = false) =>
  page.evaluate((w) => window.__ACCESS_GAMES__.plan({ wrong: w }), wrong);

let KB = { reached: true, onCanvas: false };
async function tabTo(page, loc) {
  await loc.evaluate((el) => el.setAttribute("data-kb-target", "1"));
  try {
    for (let n = 0; n < 150; n++) {
      const s = await page.evaluate(() => ({
        hit: document.activeElement?.hasAttribute("data-kb-target"),
        canvas: document.activeElement?.tagName === "CANVAS",
      }));
      if (s.canvas) KB.onCanvas = true;
      if (s.hit) return true;
      await page.keyboard.press("Tab");
    }
    KB.reached = false;
    return false;
  } finally {
    await loc.evaluate((el) => el.removeAttribute("data-kb-target")).catch(() => {});
  }
}
async function runPlan(page, actions, keyboard = false) {
  for (const a of actions) {
    if (a.click) {
      if (keyboard) {
        if (await tabTo(page, page.locator(a.click).first())) await page.keyboard.press("Enter");
      } else await page.click(a.click);
    } else if (a.fill) {
      if (keyboard) await tabTo(page, page.locator(a.fill[0]).first());
      await page.fill(a.fill[0], a.fill[1]);
    }
    await sleep(120);
  }
}

const readStage = (page, g) =>
  page.evaluate(
    ({ st, fb }) => {
      const h = document.querySelector(st);
      if (!h) return null;
      const f = h.querySelector(fb);
      const c = h.querySelector("canvas");
      const box = (e) => {
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return {
          x: Math.round(r.x),
          y: Math.round(r.y),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      };
      return {
        rive: h.dataset.rive || "",
        reason: h.dataset.riveReason || "",
        ds: { ...h.dataset },
        canvases: h.querySelectorAll("canvas").length,
        allCanvases: document.querySelectorAll("canvas").length,
        hostAria: h.getAttribute("aria-hidden"),
        hostDisplay: getComputedStyle(h).display,
        fbRole: f?.getAttribute("role"),
        fbLabel: f?.getAttribute("aria-label") || "",
        fbText: (f?.textContent || "").trim(),
        fbBox: box(f),
        fbOpacity: f ? getComputedStyle(f).opacity : "",
        fbClipped: f
          ? f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1
          : false,
        cBox: box(c),
        cAria: c?.getAttribute("aria-hidden"),
        cTab: c?.tabIndex,
        cPE: c ? getComputedStyle(c).pointerEvents : "",
        made: window.__canvasMade || 0,
        rv: window.__rv || { fires: [], sets: [], mounts: [], disposed: [] },
        attr: window.__riveAttr || [],
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    },
    { st: g.stage, fb: g.fb },
  );
const waitOn = (page, g) =>
  page.waitForFunction((s) => document.querySelector(s)?.dataset.rive === "on", g.stage, {
    timeout: 20000,
  });
async function axeScan(page, include, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const b = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]);
  if (include) b.include(include);
  const r = await b.analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}: no serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}(${v.nodes.length}) ${v.nodes[0].target.join(" ")}`).join(", "),
  );
}
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });

async function journey(page, tag, width) {
  const s0 = await ds(page);
  check(
    `${tag} round starts locked at progress 0`,
    s0.status === "locked" && Number(s0.progress) === 0,
    JSON.stringify(s0),
  );
  const noHint0 = await page.$$("[data-g-hint]").then((e) => e.length);
  await page.evaluate((st) => {
    window.__cv = document.querySelector(`${st} canvas`);
  }, G.stage);
  const made0 = (await readStage(page, G)).made;
  // a deliberate wrong key: the real feedback and hint still appear, the machine jams, nothing advances
  const p0 = await prog(page);
  await runPlan(page, await plan(page, true));
  const s1 = await ds(page);
  check(`${tag} wrong key jams the machine`, s1.status === "jammed", JSON.stringify(s1));
  check(
    `${tag} the game's own feedback appears (Access Denied)`,
    /Access Denied|Acceso denegado/.test(await text(page, ".er-station")),
    await text(page, ".gs-feedback, .er-station [role=status]"),
  );
  check(
    `${tag} a wrong key never advances progress or the round`,
    (await prog(page)).done === p0.done && (await page.$$("[data-g-check]")).length === 1,
    JSON.stringify(await prog(page)),
  );
  check(
    `${tag} the fallback names the jam in words`,
    /Jammed|Atascada/.test(await text(page, G.fb)),
    await text(page, G.fb),
  );
  if (noHint0) {
    await page.click("[data-g-hint]");
    await sleep(150);
    check(
      `${tag} the hint ladder still works while jammed`,
      (await page.$$(".gs-hint, [data-hint-text], .gs-hintbox").then((e) => e.length)) > 0 ||
        /Re-examine|hint/i.test(await text(page, ".er-station")),
    );
  }
  const kept = await page.evaluate(
    (st) => ({
      same: window.__cv === document.querySelector(`${st} canvas`),
      n: document.querySelectorAll("canvas.rive-stage-canvas").length,
    }),
    G.stage,
  );
  const made1 = (await readStage(page, G)).made;
  check(
    `${tag} the canvas survived the Lab's re-render (same element, no remount)`,
    kept.same && kept.n === 1 && made1 === made0,
    JSON.stringify({ ...kept, made0, made1 }),
  );
  await shot(page, `escape-${width}-jammed`);
  // recover: the right key unlocks (the recoverable path)
  await runPlan(page, await plan(page, false));
  const s2 = await ds(page);
  check(
    `${tag} the right key unlocks`,
    s2.status === "unlocked" && Number(s2.progress) > 0,
    JSON.stringify(s2),
  );
  check(
    `${tag} progress is the game's own chambers cleared`,
    (await prog(page)).done === 1 && Number(s2.progress) === 1 / (await prog(page)).total,
  );
  check(
    `${tag} the lock dial reads disengaged and the door-unlocked words show`,
    /Door unlocked|Puerta abierta/.test(await text(page, G.fb)),
  );
  await shot(page, `escape-${width}-unlocked`);
  // next chamber: a new round resets to locked
  await runPlan(page, await plan(page));
  await sleep(200);
  const s3 = await ds(page);
  check(
    `${tag} a new chamber resets the machine to locked`,
    s3.status === "locked",
    JSON.stringify(s3),
  );
  check(
    `${tag} progress carries the chambers already cleared`,
    Number(s3.progress) === 1 / (await prog(page)).total,
    s3.progress,
  );
  check(`${tag} still exactly one canvas`, (await readStage(page, G)).allCanvases === 1);
  // two wrong keys: the answer is revealed, the door is NOT unlocked
  await runPlan(page, await plan(page, true));
  await runPlan(page, await plan(page, true));
  const s4 = await ds(page);
  check(
    `${tag} a revealed round stays jammed, never unlocked`,
    s4.status === "jammed",
    JSON.stringify(s4),
  );
}

async function keyboardRun(page, tag) {
  const wrong = await plan(page, true);
  await runPlan(page, wrong, true);
  check(`${tag} keyboard-only: wrong key jams`, (await ds(page)).status === "jammed");
  await runPlan(page, await plan(page, false), true);
  check(`${tag} keyboard-only: right key unlocks`, (await ds(page)).status === "unlocked");
  check(`${tag} keyboard never needed to land on the canvas`, !KB.onCanvas && KB.reached);
}

async function riveOn(width) {
  const tag = `[escape ${width}px on]`;
  const { ctx, page, t } = await launch(width, "on");
  try {
    await begin(page, "on");
    await page
      .waitForFunction((st) => document.querySelector(st)?.dataset.rive, G.stage, {
        timeout: 10000,
      })
      .catch(() => {});
    let s = await readStage(page, G);
    check(
      `${tag} stage is a Rive host (waiting or on)`,
      ["waiting", "on"].includes(s.rive),
      s.rive,
    );
    await page.locator(G.stage).scrollIntoViewIfNeeded();
    await waitOn(page, G).catch(() => {});
    s = await readStage(page, G);
    check(
      `${tag} 1 canvas mounts and data-rive reaches on`,
      s.rive === "on" && s.canvases === 1 && s.allCanvases === 1,
      JSON.stringify({ r: s.rive, c: s.canvases, reason: s.reason }),
    );
    check(
      `${tag} .riv and runtime were requested`,
      t.rive.some((u) => u.endsWith("gate-machine.riv")) &&
        t.rive.some((u) => u.endsWith("rive.js")),
      t.rive.join(","),
    );
    check(
      `${tag} canvas aria-hidden, tabindex -1, pointer-events none`,
      s.cAria === "true" && s.cTab === -1 && s.cPE === "none",
      `${s.cAria}/${s.cTab}/${s.cPE}`,
    );
    const lock = await page
      .$eval(`${G.fb} svg`, (e) => ({
        role: e.getAttribute("role"),
        label: e.getAttribute("aria-label"),
      }))
      .catch(() => null);
    check(
      `${tag} the SVG lock keeps its accessible name`,
      lock && /Lock Dial/.test(lock.label || ""),
      JSON.stringify(lock),
    );
    const f = s.fbBox,
      c = s.cBox;
    check(
      `${tag} canvas overlays the fallback box exactly`,
      Math.abs(f.x - c.x) <= 2 &&
        Math.abs(f.y - c.y) <= 2 &&
        Math.abs(f.w - c.w) <= 2 &&
        Math.abs(f.h - c.h) <= 2,
      `${JSON.stringify(f)} vs ${JSON.stringify(c)}`,
    );
    check(
      `${tag} 2:1 stage fits the viewport, not clipped`,
      f.w >= 120 && f.w <= width && !s.fbClipped && Math.abs(f.w / f.h - 2) < 0.15,
      JSON.stringify({ ...f, clipped: s.fbClipped }),
    );
    check(`${tag} no horizontal overflow`, s.overflow <= 0, `${s.overflow}px`);
    await shot(page, `escape-${width}-on`);
    await axeScan(page, null, `${tag} initial page`);
    await journey(page, tag, width);
    s = await readStage(page, G);
    check(`${tag} no horizontal overflow after play`, (s?.overflow ?? 0) <= 0);
    await axeScan(page, null, `${tag} played page`);
    const v = await onSets(page);
    check(
      `${tag} the adapter was driven with status values only from the game`,
      ["status=locked", "status=jammed", "status=unlocked"].every((x) => v.includes(x)),
      v.slice(0, 12).join(","),
    );
    await page
      .locator('a[href^="/access-practice-lab/?"], a[href="/access-practice-lab/"]')
      .first()
      .click();
    await page
      .waitForFunction((st) => !document.querySelector(st), G.stage, { timeout: 8000 })
      .catch(() => {});
    await sleep(300);
    const left = await page.evaluate(() => ({
      m: window.__rv.mounts.filter((x) => x === "gate-machine").length,
      d: window.__rv.disposed.filter((x) => x === "gate-machine").length,
      c: document.querySelectorAll(
        "[data-er-stage] canvas, canvas.rive-stage-canvas:not(.lpa-stage canvas)",
      ).length,
    }));
    check(
      `${tag} leaving the route disposes every mount, no canvas left`,
      left.m > 0 && left.d >= left.m && left.c === 0,
      JSON.stringify(left),
    );
  } finally {
    check(`${tag} no request left the origin`, t.offOrigin.length === 0, t.offOrigin.join(","));
    check(`${tag} no failed Rive/runtime/wasm request`, t.bad.length === 0, t.bad.join(","));
    check(
      `${tag} console has no errors`,
      t.errors.length === 0,
      t.errors.join(" | ").slice(0, 300),
    );
    await ctx.close();
  }
}

async function keyboardOn() {
  const tag = "[escape keyboard]";
  const { ctx, page, t } = await launch(1280, "on");
  try {
    await begin(page, "on");
    await waitOn(page, G).catch(() => {});
    await keyboardRun(page, tag);
  } finally {
    check(
      `${tag} console has no errors`,
      t.errors.length === 0,
      t.errors.join(" | ").slice(0, 300),
    );
    await ctx.close();
  }
}

let baseline = null;
async function riveOff(width, mode) {
  const label = { qoff: "?rive=off", hoff: "html data-rive=off", reduced: "reduced motion" }[mode];
  const tag = `[escape ${width}px ${label}]`;
  const { ctx, page, t } = await launch(width, mode, false);
  try {
    await begin(page, mode);
    await sleep(800);
    const s = await readStage(page, G);
    check(
      `${tag} no canvas and data-rive is not on`,
      s.allCanvases === 0 && s.rive !== "on" && s.rive !== "waiting",
      `${s.rive}/${s.reason} canvases=${s.allCanvases}`,
    );
    check(`${tag} no runtime, .riv or wasm download`, t.rive.length === 0, t.rive.join(","));
    check(
      `${tag} static lock + words visible and named`,
      s.fbBox.h > 40 && s.fbOpacity !== "0" && /Lock engaged/.test(s.fbText),
      JSON.stringify({ b: s.fbBox, o: s.fbOpacity, t: s.fbText }),
    );
    check(`${tag} no horizontal overflow`, s.overflow <= 0, `${s.overflow}px`);
    const html = await page.$eval(G.fb, (e) => e.innerHTML.replace(/\s+/g, " "));
    if (mode === "qoff" && width === 1280) baseline = html;
    else if (baseline)
      check(`${tag} lock fallback markup identical to ?rive=off`, html === baseline);
    const p0 = await prog(page);
    await runPlan(page, await plan(page, true));
    check(
      `${tag} plain game: wrong key shows the real feedback`,
      /Access Denied|Acceso denegado/.test(await text(page, ".er-station")),
    );
    check(`${tag} plain game: fallback words say jammed`, /Jammed/.test(await text(page, G.fb)));
    await runPlan(page, await plan(page, false));
    const p1 = await prog(page);
    check(
      `${tag} plain game: the right key advances the game's own progress`,
      p1.done > p0.done,
      `${p0.done} -> ${p1.done}`,
    );
    check(
      `${tag} plain game: fallback says unlocked`,
      /Door unlocked/.test(await text(page, G.fb)),
    );
    await shot(page, `escape-${width}-${mode}`);
    if (mode === "reduced" || mode === "qoff") await axeScan(page, null, `${tag} page`);
  } finally {
    check(`${tag} no request left the origin`, t.offOrigin.length === 0, t.offOrigin.join(","));
    check(
      `${tag} console has no errors`,
      t.errors.length === 0,
      t.errors.join(" | ").slice(0, 300),
    );
    await ctx.close();
  }
}

try {
  const man = await (await fetch(`${base}/assets/rive/manifest.json`)).json();
  check(
    "manifest: gate-machine is published and unwatermarked",
    man.assets["gate-machine"]?.watermarked === false,
  );
  {
    const { ctx, page, t } = await launch(1280, "on", false);
    await page.goto(`${LAB}/`, { waitUntil: "networkidle" });
    await sleep(500);
    check(
      "Lab home downloads no gate-machine.riv",
      !t.rive.some((u) => /gate-machine\.riv/.test(u)),
      t.rive.join(","),
    );
    await ctx.close();
  }
  await riveOff(1280, "qoff");
  await riveOn(1280);
  await keyboardOn();
  for (const mode of ["hoff", "reduced"]) await riveOff(1280, mode);
  await riveOn(390);
  for (const mode of ["qoff", "reduced"]) await riveOff(390, mode);
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
console.log(
  `${failed.length ? "FAIL" : "PASS"} verify-rive-escape-room-browser ${results.length - failed.length}/${results.length}`,
);
process.exit(failed.length ? 1 : 0);
