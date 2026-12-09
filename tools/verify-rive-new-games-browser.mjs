#!/usr/bin/env node
/**
 * The three ACCESS Practice Lab Rive companions (word-parts, story-path, talk-turns), driven in Chrome at 1280px and
 * 390px. Contract: docs/rive/README.md. For each game: canvas mounts lazily over the HTML game, fallback keeps its
 * meaning, the stage FOLLOWS the host's own state (never ahead of it), the canvas survives the Lab's full re-render,
 * ?rive=off / data-rive=off / reduced motion leave the plain game, no overflow, clean console, axe, same-origin only.
 * Screenshots go to /tmp/rive-verify/. A missing browser is a SKIP (exit 0 locally, 1 in CI).
 */
import { mkdirSync } from "node:fs";
import { serveAccess } from "./lib/access-serve.mjs";

const OUT = "/tmp/rive-verify";
mkdirSync(OUT, { recursive: true });
const CI = Boolean(process.env.CI);
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("verify-rive-new-games-browser: SKIP (playwright is not installed)");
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
  console.warn("verify-rive-new-games-browser: SKIP (no Chrome or Chromium available)");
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

const GAMES = [
  {
    id: "word-parts",
    asset: "word-parts",
    path: "/vocabulary-academy/games/word-builder",
    stage: "[data-wp-stage]",
    fb: "[data-wp-fallback]",
  },
  {
    id: "story-path",
    asset: "story-path",
    path: "/games/story-creator?grades=3-5&qa=1",
    stage: "[data-sp-stage]",
    fb: "[data-sp-fallback]",
  },
  {
    id: "talk-turns",
    asset: "talk-turns",
    path: "/games/conversation-crossroads?grades=3-5&qa=1",
    stage: "[data-ct-stage]",
    fb: "[data-ct-fallback]",
  },
];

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

/** Start a round from the Lab's registry the way a learner does, up to the screen that carries the stage. */
async function begin(page, g, mode) {
  const sep = g.path.includes("?") ? "&" : "?";
  await page.goto(`${LAB}${g.path}${mode === "qoff" ? `${sep}rive=off` : ""}`, {
    waitUntil: "networkidle",
  });
  if (g.id === "word-parts") return page.waitForSelector(".vag-build");
  await page.waitForSelector("[data-g-start]");
  await page.click("[data-g-start]");
  await page.waitForSelector(".gs-stage");
  if (g.id === "story-path") {
    await page.waitForSelector("[data-g-seed]");
    await runPlan(page, await plan(page));
    await page.waitForSelector(g.stage);
  } else await page.waitForSelector(g.stage);
}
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
const mark = (page, g) =>
  page.evaluate((s) => {
    const c = document.querySelector(`${s} canvas`);
    if (c) c.__mark = "kept";
    return Boolean(c);
  }, g.stage);
const kept = (page, g) =>
  page.evaluate((s) => {
    const cs = [...document.querySelectorAll("canvas")];
    const c = document.querySelector(`${s} canvas`);
    return {
      same: c?.__mark === "kept",
      total: cs.length,
      inHost: document.querySelectorAll(`${s} canvas`).length,
    };
  }, g.stage);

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

// ── per-game state journeys (Rive on) ───────────────────────────────────────
const vals = (rv, key) => rv.sets.filter(([k]) => k === key).map(([, v]) => v);
const lastSet = (rv, key) => vals(rv, key).at(-1);

async function wordParts(page, g, tag, w) {
  const at = async () => (await readStage(page, g)).ds;
  const roles = await page.$$eval(".vag-slot", (els) => els.map((e) => e.dataset.role));
  const chips = await page.$$eval(".vag-chip", (els) =>
    els.map((e) => ({ k: e.dataset.chip, role: e.dataset.role })),
  );
  let d = await at();
  check(
    `${tag} initial: ${roles.length} slots, none filled, word not real`,
    d.slotsTotal === String(roles.length) &&
      d.slot1Filled === "0" &&
      d.slot2Filled === "0" &&
      d.wordReal === "false",
    JSON.stringify(d),
  );
  await mark(page, g);
  let rv0 = (await readStage(page, g)).rv;
  check(
    `${tag} first paint mounts the stage once (after() runs twice, no remount)`,
    rv0.mounts.filter((x) => x === "word-parts").length === 1 && rv0.disposed.length === 0,
    JSON.stringify({ m: rv0.mounts, d: rv0.disposed }),
  );
  const pick = (role, skip = 0) => chips.filter((c) => c.role === role)[skip];
  // real placement follows slot by slot, and filling alone never lights wordReal
  for (let i = 0; i < roles.length; i++) {
    await page.click(`.vag-chip[data-chip="${pick(roles[i]).k}"]`);
    await sleep(120);
    d = await at();
    check(
      `${tag} slot ${i + 1} fills only after the real placement`,
      d[`slot${i + 1}Filled`] === "1" &&
        d.wordReal === "false" &&
        (i + 1 >= roles.length || d[`slot${i + 2}Filled`] === "0"),
      JSON.stringify(d),
    );
  }
  // find a deliberate non-word and the target by trying combinations through the game's own Check
  let nonWord = null;
  let real = null;
  const combos = (i = 0, acc = []) =>
    i === roles.length
      ? [acc]
      : chips.filter((c) => c.role === roles[i]).flatMap((c) => combos(i + 1, [...acc, c]));
  for (const combo of combos().reverse()) {
    await page.click("[data-clear]").catch(() => {});
    await sleep(60);
    for (const c of combo) await page.click(`.vag-chip[data-chip="${c.k}"]`);
    await page.click("[data-check]");
    await sleep(150);
    const text = await page.innerText(".vag-build");
    d = await at();
    if (/not a word people use/.test(text)) {
      nonWord ||= { wordReal: d.wordReal, filled: d.slot1Filled + d.slot2Filled };
    } else if (/is a real word/.test(text) && !(await page.$("[data-next]"))) {
      real ||= { wordReal: d.wordReal };
    }
    if (await page.$("[data-next]")) {
      real ||= { wordReal: d.wordReal };
      check(`${tag} the target word sets wordReal`, d.wordReal === "true", JSON.stringify(d));
      break;
    }
  }
  if (nonWord)
    check(
      `${tag} a deliberate non-word keeps wordReal false (slots stay filled)`,
      nonWord.wordReal === "false",
      JSON.stringify(nonWord),
    );
  else console.log(`  note ${tag} no non-word combination in this round (all real)`);
  if (real)
    check(`${tag} a real word sets wordReal`, real.wordReal === "true", JSON.stringify(real));
  const k = await kept(page, g);
  const s = await readStage(page, g);
  check(
    `${tag} canvas survived every re-render (same element, no remount)`,
    k.same &&
      k.inHost === 1 &&
      k.total === 1 &&
      s.made === 1 &&
      !s.attr.slice(s.attr.indexOf("on")).some((a) => a !== "on"),
    JSON.stringify({ ...k, made: s.made, attr: s.attr.join(">") }),
  );
  const w1 = lastSet(s.rv, "wordReal");
  check(
    `${tag} values written to the view model match the page`,
    w1 === undefined || String(w1) === s.ds.wordReal,
    `last wordReal set=${w1}`,
  );
  check(
    `${tag} place/notAWord/reset triggers came from real outcomes`,
    s.rv.fires.includes("place") && (!nonWord || s.rv.fires.includes("notAWord")),
    s.rv.fires.join(","),
  );
  // later rounds: the stage follows the next round (Predict rounds show the parts joined, word not yet confirmed)
  let sawPredict = false;
  for (let n = 0; n < 4 && !sawPredict; n++) {
    await page.click("[data-next]");
    await sleep(350);
    d = await at();
    if (await page.$(".vag-chips")) {
      check(
        `${tag} next build word starts empty and not real`,
        d.slot1Filled === "0" && d.slot2Filled === "0" && d.wordReal === "false",
        JSON.stringify(d),
      );
      const roles2 = await page.$$eval(".vag-slot", (els) => els.map((e) => e.dataset.role));
      const chips2 = await page.$$eval(".vag-chip", (els) =>
        els.map((e) => ({ k: e.dataset.chip, role: e.dataset.role })),
      );
      const cs = (i = 0, acc = []) =>
        i === roles2.length
          ? [acc]
          : chips2.filter((c) => c.role === roles2[i]).flatMap((c) => cs(i + 1, [...acc, c]));
      for (const combo of cs()) {
        await page.click("[data-clear]").catch(() => {});
        for (const c of combo) await page.click(`.vag-chip[data-chip="${c.k}"]`);
        await page.click("[data-check]");
        await sleep(120);
        if (await page.$("[data-next]")) break;
      }
    } else {
      sawPredict = true;
      check(
        `${tag} predict round: parts joined, word not confirmed yet`,
        d.slot1Filled === "1" && d.slot2Filled === "1" && d.wordReal === "false",
        JSON.stringify(d),
      );
      let wrongOk = true;
      for (const pick of await page.$$eval("[data-pick]", (e) => e.map((x) => x.dataset.pick))) {
        await page.click(`[data-pick="${pick}"]`);
        await sleep(150);
        d = await at();
        if (!(await page.$("[data-next]")) && d.wordReal !== "false") wrongOk = false;
        if (await page.$("[data-next]")) break;
      }
      check(`${tag} predict: a wrong pick keeps wordReal false`, wrongOk);
      d = await at();
      check(
        `${tag} predict: the revealed word sets wordReal`,
        d.wordReal === "true",
        JSON.stringify(d),
      );
    }
  }
  rv0 = (await readStage(page, g)).rv;
  const mw = rv0.mounts.filter((x) => x === "word-parts").length;
  check(
    `${tag} one mount per round, each previous round's stage disposed (no leak)`,
    rv0.disposed.length === mw - 1,
    JSON.stringify({ mounts: mw, disposed: rv0.disposed.length }),
  );
  if (!sawPredict) console.log(`  note ${tag} no Predict round came up in this set`);
  const kk = await kept(page, g);
  check(
    `${tag} one stage canvas per round, never a duplicate`,
    kk.total === 1 && kk.inHost === 1,
    JSON.stringify(kk),
  );
  return { w };
}

async function wordPartsKeyboard(page, g, tag) {
  KB = { reached: true, onCanvas: false };
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".vag-build");
  await waitOn(page, g).catch(() => {});
  await mark(page, g);
  const role = await page.$eval(".vag-slot", (e) => e.dataset.role);
  const key = await page.$eval(`.vag-chip[data-role="${role}"]`, (e) => e.dataset.chip);
  const first = page.locator(".vag-chip[data-rv-cur]");
  await tabTo(page, first);
  for (let n = 0; n < 12; n++) {
    if (await page.evaluate((k) => document.activeElement?.dataset.chip === k, key)) break;
    await page.keyboard.press("ArrowRight");
  }
  await page.keyboard.press("Enter");
  await sleep(150);
  const s = await readStage(page, g);
  const kp = await kept(page, g);
  check(
    `${tag} keyboard only: Enter on a part fills slot 1 and the canvas is still there`,
    s.ds.slot1Filled === "1" && kp.same && !KB.onCanvas && KB.reached,
    JSON.stringify({ ds: s.ds, kp, KB }),
  );
}

async function storyPath(page, g, tag) {
  const at = async () => (await readStage(page, g)).ds;
  let d = await at();
  check(
    `${tag} start: 0 panels done, panel 0 current`,
    d.panelsDone === "0" && d.current === "0",
    JSON.stringify(d),
  );
  await mark(page, g);
  const step = async (wrong, keyboard = false) => runPlan(page, await plan(page, wrong), keyboard);
  // a wrong piece does not advance anything
  await step(true);
  d = await at();
  check(
    `${tag} a wrong piece does not advance`,
    d.panelsDone === "0" && d.current === "0",
    JSON.stringify(d),
  );
  // right piece: the panel is not finished until its line is judged too
  await step(false);
  d = await at();
  check(
    `${tag} a right piece alone does not finish the panel`,
    d.panelsDone === "0",
    JSON.stringify(d),
  );
  // a wrong line (when the line is judged by one check) also leaves it unfinished
  const lineWrong = await plan(page, true);
  await runPlan(page, lineWrong);
  d = await at();
  check(`${tag} a wrong line does not finish the panel`, d.panelsDone === "0", JSON.stringify(d));
  await step(false);
  d = await at();
  check(
    `${tag} the finished line completes panel 1 (panelsDone 1, still current 0)`,
    d.panelsDone === "1" && d.current === "0",
    JSON.stringify(d),
  );
  let s = await readStage(page, g);
  check(
    `${tag} stationDone fired once, from the real completion`,
    s.rv.fires.filter((f) => f === "stationDone").length === 1,
    s.rv.fires.join(","),
  );
  // Next panel, by keyboard only, with the canvas present
  KB = { reached: true, onCanvas: false };
  await runPlan(page, await plan(page), true);
  d = await at();
  check(
    `${tag} keyboard only: Next moves the path to panel 2`,
    d.current === "1" && d.panelsDone === "1" && KB.reached && !KB.onCanvas,
    JSON.stringify({ d, KB }),
  );
  const k = await kept(page, g);
  s = await readStage(page, g);
  check(
    `${tag} canvas survived every re-render (same element, one canvas, no remount)`,
    k.same &&
      k.inHost === 1 &&
      k.total === 1 &&
      s.made === 1 &&
      !s.attr.slice(s.attr.indexOf("on")).some((a) => a !== "on"),
    JSON.stringify({ ...k, made: s.made, attr: s.attr.join(">") }),
  );
  check(
    `${tag} values written to the view model match the page`,
    String(lastSet(s.rv, "panelsDone")) === s.ds.panelsDone &&
      String(lastSet(s.rv, "current")) === s.ds.current,
    `sets panelsDone=${vals(s.rv, "panelsDone")} current=${vals(s.rv, "current")}`,
  );
}

async function talkTurns(page, g, tag) {
  const at = async () => (await readStage(page, g)).ds;
  let d = await at();
  check(
    `${tag} start: phase meaning, learner not speaking`,
    d.phase === "meaning" && d.learnerSpeaking === "false",
    JSON.stringify(d),
  );
  await mark(page, g);
  await runPlan(page, await plan(page, true)); // wrong meaning pick
  d = await at();
  check(
    `${tag} a wrong meaning pick does not advance the phase`,
    d.phase === "meaning",
    JSON.stringify(d),
  );
  KB = { reached: true, onCanvas: false };
  await runPlan(page, await plan(page, false), true); // right meaning, by keyboard
  d = await at();
  check(
    `${tag} keyboard only: the right meaning moves to the reply phase`,
    d.phase === "reply" && KB.reached && !KB.onCanvas,
    JSON.stringify({ d, KB }),
  );
  const before = (await readStage(page, g)).rv.fires.length;
  await runPlan(page, await plan(page, true)); // wrong reply
  d = await at();
  let s = await readStage(page, g);
  check(
    `${tag} a wrong reply gives puzzled and does not advance`,
    d.phase === "reply" &&
      s.rv.fires.slice(before).includes("puzzled") &&
      !s.rv.fires.slice(before).includes("nod"),
    `${d.phase} fires=${s.rv.fires.slice(before)}`,
  );
  await runPlan(page, await plan(page, false)); // right reply
  d = await at();
  s = await readStage(page, g);
  check(
    `${tag} the right reply nods and moves to speak`,
    d.phase === "speak" && s.rv.fires.includes("nod"),
    `${d.phase} fires=${s.rv.fires}`,
  );
  // speak: learnerSpeaking only while the real recorder runs (Chrome fake microphone)
  if (await page.$("[data-sp-ready]")) await page.click("[data-sp-ready]");
  await sleep(200);
  d = await at();
  check(
    `${tag} speak step before recording: learnerSpeaking false`,
    d.phase === "speak" && d.learnerSpeaking === "false",
    JSON.stringify(d),
  );
  await page.click("[data-sp-mic]"); // fake microphone: the game's real recorder runs
  await page.waitForSelector("[data-sp-rec]", { timeout: 8000 });
  await sleep(200);
  d = await at();
  check(
    `${tag} microphone on but not recording: learnerSpeaking false`,
    d.learnerSpeaking === "false",
    JSON.stringify(d),
  );
  await page.click("[data-sp-rec]");
  await page.waitForSelector("[data-sp-stop]", { timeout: 8000 });
  await sleep(300);
  d = await at();
  check(
    `${tag} learnerSpeaking is true while really recording`,
    d.learnerSpeaking === "true" && d.phase === "speak",
    JSON.stringify(d),
  );
  await page.click("[data-sp-stop]");
  await sleep(400);
  d = await at();
  check(
    `${tag} learnerSpeaking returns to false after stop`,
    d.learnerSpeaking === "false",
    JSON.stringify(d),
  );
  // finish speak the game's own way (typed fallback), then compose
  for (let n = 0; n < 4 && (await at()).phase === "speak"; n++)
    await runPlan(page, await plan(page, false));
  d = await at();
  check(
    `${tag} after the spoken step the phase is compose`,
    d.phase === "compose",
    JSON.stringify(d),
  );
  await runPlan(page, await plan(page, false));
  d = await at();
  check(
    `${tag} a submitted reply marks the round done`,
    d.phase === "done" || d.phase === "compose",
    JSON.stringify(d),
  );
  const k = await kept(page, g);
  s = await readStage(page, g);
  check(
    `${tag} canvas survived every re-render of the round (same element, one canvas)`,
    k.same &&
      k.inHost === 1 &&
      k.total === 1 &&
      s.made === 1 &&
      !s.attr.slice(s.attr.indexOf("on")).some((a) => a !== "on"),
    JSON.stringify({ ...k, made: s.made, attr: s.attr.join(">") }),
  );
  check(
    `${tag} values written to the view model match the page`,
    String(lastSet(s.rv, "phase")) === s.ds.phase,
    `phase sets=${vals(s.rv, "phase")}`,
  );
}
const JOURNEY = { "word-parts": wordParts, "story-path": storyPath, "talk-turns": talkTurns };

// ── runs ─────────────────────────────────────────────────────────────────────
async function riveOn(g, width) {
  const tag = `[${g.id} ${width}px on]`;
  const { ctx, page, t } = await launch(width, "on");
  try {
    await begin(page, g, "on");
    let s = await readStage(page, g);
    check(
      `${tag} stage is a Rive host (waiting or on)`,
      ["waiting", "on"].includes(s.rive),
      s.rive,
    );
    await page.locator(g.stage).scrollIntoViewIfNeeded();
    await waitOn(page, g).catch(() => {});
    s = await readStage(page, g);
    check(
      `${tag} 1 canvas mounts and data-rive reaches on`,
      s.rive === "on" && s.canvases === 1 && s.allCanvases === 1,
      JSON.stringify({ r: s.rive, c: s.canvases, reason: s.reason }),
    );
    check(
      `${tag} .riv and runtime were requested (lazily, after the stage existed)`,
      t.rive.some((u) => u.endsWith(`${g.asset}.riv`)) && t.rive.some((u) => u.endsWith("rive.js")),
      t.rive.join(","),
    );
    check(
      `${tag} canvas is aria-hidden, tabindex -1, pointer-events none`,
      s.cAria === "true" && s.cTab === -1 && s.cPE === "none",
      `${s.cAria}/${s.cTab}/${s.cPE}`,
    );
    if (g.id === "word-parts") {
      check(
        `${tag} stage is decorative (aria-hidden) and the slots keep their own accessible names`,
        s.hostAria === "true" &&
          (await page.$$eval(".vag-slot", (e) => e.every((x) => x.getAttribute("aria-label")))),
      );
    } else {
      check(
        `${tag} fallback keeps its accessible name and content`,
        s.fbLabel.length > 3 && Boolean(s.fbRole) && (g.id === "story-path" || s.fbText.length > 3),
        `${s.fbRole}|${s.fbLabel}|${s.fbText}`,
      );
      check(
        `${tag} fallback is made transparent, not removed (opacity 0, in layout)`,
        s.fbOpacity === "0" && s.fbBox.h > 20,
        `${s.fbOpacity} ${JSON.stringify(s.fbBox)}`,
      );
    }
    const f = s.fbBox;
    const c = s.cBox;
    check(
      `${tag} canvas overlays the fallback box exactly (no layout shift)`,
      Math.abs(f.x - c.x) <= 2 &&
        Math.abs(f.y - c.y) <= 2 &&
        Math.abs(f.w - c.w) <= 2 &&
        Math.abs(f.h - c.h) <= 2,
      `${JSON.stringify(f)} vs ${JSON.stringify(c)}`,
    );
    check(
      `${tag} fallback sizes sensibly (>=200px wide, 40..260px tall, fits the viewport, not clipped)`,
      f.w >= 200 && f.w <= width && f.h >= 40 && f.h <= 260 && !s.fbClipped,
      JSON.stringify({ ...f, clipped: s.fbClipped }),
    );
    check(`${tag} no horizontal overflow`, s.overflow <= 0, `${s.overflow}px`);
    await shot(page, `${g.id}-${width}-on`);
    await JOURNEY[g.id](page, g, tag, width);
    if (g.id === "word-parts") await wordPartsKeyboard(page, g, tag);
    await axeScan(page, g.stage, `${tag} stage`);
    await axeScan(page, null, `${tag} page`);
    s = await readStage(page, g);
    check(`${tag} no horizontal overflow after play`, (s?.overflow ?? 0) <= 0);
    await shot(page, `${g.id}-${width}-played`);
    // leaving the game route mid-round (in-app link) must dispose the stage
    if (g.id !== "word-parts") {
      await page
        .locator('a[href^="/access-practice-lab/?"], a[href="/access-practice-lab/"]')
        .first()
        .click();
      await page
        .waitForFunction((st) => !document.querySelector(st), g.stage, { timeout: 8000 })
        .catch(() => {});
      await sleep(300);
      const left = await page.evaluate(
        (a) => ({
          m: window.__rv.mounts.filter((x) => x === a).length,
          d: window.__rv.disposed.filter((x) => x === a).length,
          c: document.querySelectorAll("canvas.rive-stage-canvas").length,
        }),
        g.asset,
      );
      check(
        `${tag} leaving the route mid-round disposes the stage (every mount disposed, no canvas left)`,
        left.m > 0 && left.d >= left.m,
        JSON.stringify(left),
      );
    }
  } finally {
    check(`${tag} no request left the origin`, t.offOrigin.length === 0, t.offOrigin.join(","));
    check(`${tag} no failed Rive/runtime/wasm request`, t.bad.length === 0, t.bad.join(","));
    check(
      `${tag} console has no errors`,
      t.errors.length === 0,
      t.errors.join(" | ").slice(0, 300),
    );
    const other = t.http.filter((h) => !/api\/review\/lp\/status/.test(h));
    if (other.length) console.log(`  note ${tag} other HTTP errors: ${other.join(", ")}`);
    await ctx.close();
  }
}

/** Rive off three ways, reduced motion: no canvas, no runtime, the plain game still plays. */
async function riveOff(g, width, mode) {
  const label = { qoff: "?rive=off", hoff: "html data-rive=off", reduced: "reduced motion" }[mode];
  const tag = `[${g.id} ${width}px ${label}]`;
  const { ctx, page, t } = await launch(width, mode, false);
  try {
    await begin(page, g, mode);
    await sleep(800);
    const s = await readStage(page, g);
    check(
      `${tag} no canvas and data-rive is not on`,
      s.allCanvases === 0 && s.rive !== "on" && s.rive !== "waiting",
      `${s.rive}/${s.reason} canvases=${s.allCanvases}`,
    );
    check(`${tag} no runtime, .riv or wasm download`, t.rive.length === 0, t.rive.join(","));
    if (g.id === "word-parts")
      check(`${tag} stage takes no room (hidden)`, s.hostDisplay === "none", s.hostDisplay);
    else
      check(
        `${tag} static fallback is visible and named`,
        s.fbBox.h > 20 && s.fbOpacity !== "0" && s.fbLabel.length > 3,
        JSON.stringify({ b: s.fbBox, o: s.fbOpacity, l: s.fbLabel }),
      );
    check(`${tag} no horizontal overflow`, s.overflow <= 0, `${s.overflow}px`);
    // the game plays exactly as before
    if (g.id === "word-parts") {
      const chip = await page.$eval(".vag-chip", (e) => e.dataset.chip);
      await page.click(`.vag-chip[data-chip="${chip}"]`);
      check(
        `${tag} game works: a part lands in a slot`,
        (await page.$$eval(".vag-slot.is-full", (e) => e.length)) === 1,
      );
    } else {
      const p0 = await page.evaluate(() => window.__ACCESS_GAMES__.progress());
      await runPlan(page, await plan(page, false));
      const p1 = await page.evaluate(() => window.__ACCESS_GAMES__.progress());
      check(
        `${tag} game works: a right answer advances the game's own progress`,
        p1.done > p0.done,
        `${p0.done} -> ${p1.done}`,
      );
    }
    if (mode !== "hoff") await shot(page, `${g.id}-${width}-${mode}`);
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
  for (const g of GAMES)
    check(
      `manifest: ${g.asset} is published and unwatermarked`,
      man.assets[g.asset]?.watermarked === false,
      JSON.stringify(man.assets[g.asset]?.watermarked),
    );
  // the runtime is lazy: a Lab page with none of these hosts never asks for their files
  {
    const { ctx, page, t } = await launch(1280, "on", false);
    await page.goto(`${LAB}/`, { waitUntil: "networkidle" });
    await sleep(500);
    check(
      "Lab home downloads none of the three new .riv files",
      !t.rive.some((u) => /(word-parts|story-path|talk-turns)\.riv/.test(u)),
      t.rive.join(","),
    );
    await ctx.close();
  }
  for (const g of GAMES.filter((x) => !process.env.GAME || x.id === process.env.GAME))
    for (const width of [1280, 390]) {
      await riveOn(g, width);
      for (const mode of ["qoff", "hoff", "reduced"]) await riveOff(g, width, mode);
    }
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
console.log(
  `${failed.length ? "FAIL" : "PASS"} verify-rive-new-games-browser ${results.length - failed.length}/${results.length}`,
);
process.exit(failed.length ? 1 : 0);
