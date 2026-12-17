#!/usr/bin/env node
/**
 * Bridge City class film + print kit in a real browser (moments G4).
 *   node tools/access-bridge-city-kit-e2e.mjs [--out <dir>]     ~2.5 minutes: it really records two 90-second films
 * Rules: a real MediaRecorder blob of about 90 seconds with captions, with and without audio; the same scenes as a captioned
 * slideshow when MediaRecorder is missing; every printed sheet fits one page on A4 and on Letter, with all its text; the
 * handouts come in English and Spanish; keyboard only; axe WCAG 2.2 AA; 390px; no console errors; nothing leaves the device.
 * A missing browser is a SKIP (exit 0 locally, 1 in CI), never a pass.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { serveAccess } from "./lib/access-serve.mjs";

const args = process.argv.slice(2);
const OUT = args.includes("--out")
  ? args[args.indexOf("--out") + 1]
  : join(process.env.TMPDIR || "/tmp", "bridge-city-kit-e2e");
mkdirSync(OUT, { recursive: true });
let browser;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch();
} catch (e) {
  console.warn(`access-bridge-city-kit-e2e: SKIP — no browser (${e.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}
const local = await serveAccess();
const origin = new URL(local.base).origin;
const LAB = `${origin}/access-practice-lab`;
const PILOT = "?pilot=pilot-path";
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");
const kit = JSON.parse(
  readFileSync(new URL("../access-practice-lab/content/city/kit.json", import.meta.url), "utf8"),
);
const SEEN = {
  v: 1,
  seen: {
    "city:k-1": true,
    "city:2-3": true,
    "city:4-5": true,
    "city:6-8": true,
    teacher: true,
    family: true,
  },
  found: {},
  side: {},
};

const failures = [];
let passes = 0;
const ok = (cond, msg) => {
  cond ? passes++ : failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
  return cond;
};
const logs = [];
async function session({ width = 1280, reducedMotion = "no-preference", init } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion,
    acceptDownloads: true,
  });
  await context.addInitScript(
    (v) =>
      localStorage.getItem("accessPracticeLab:v1:bcMoments") ||
      localStorage.setItem("accessPracticeLab:v1:bcMoments", JSON.stringify(v)),
    SEEN,
  );
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const log = { errors: [], requests: [] };
  logs.push(log);
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/Failed to load resource/.test(m.text()) &&
      log.errors.push(m.text()),
  );
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      /\/city\/|bridge-city/.test(r.url()) &&
      log.errors.push(`${r.status()} ${r.url()}`),
  );
  page.on("request", (r) =>
    log.requests.push({ method: r.method(), url: r.url(), body: r.postData() || "" }),
  );
  return { context, page, log };
}
const go = async (page, rest, h = "#app h1") => {
  await page.goto(`${LAB}/path/4-5/${rest}${PILOT}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(h, { timeout: 30000, state: "attached" });
};
async function axe(page, name) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.addScriptTag({ content: axeSource });
  const found = await page.evaluate(async () => {
    const r = await window.axe.run(document.getElementById("app"), {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    });
    return r.violations.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    );
  });
  ok(!found.length, `axe ${name}${found.length ? ` → ${found.join("; ")}` : ""}`);
}
const fits = async (page, name) =>
  ok(
    (await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1,
    `no sideways scroll: ${name}`,
  );

// ── 1. two real films, recorded at the same time in two browsers ─────────────────────────────────────────────────
async function film(sound) {
  const s = await session();
  await go(s.page, "film");
  await s.page.click(`[data-bc="film-make-${sound ? "sound" : "silent"}"]`);
  const shots = [];
  const t0 = Date.now();
  for (const at of [4, 18, 32, 52, 62, 75, 86]) {
    await s.page.waitForTimeout(Math.max(0, at * 1000 - (Date.now() - t0)));
    const data = await s.page.evaluate(() =>
      document.querySelector("[data-film-canvas]").toDataURL("image/png"),
    );
    const file = join(OUT, `film-${sound ? "sound" : "silent"}-${at}s.png`);
    writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
    shots.push(file);
  }
  await s.page.waitForSelector("[data-film-result] video", { timeout: 60000 });
  const info = await s.page.evaluate(async () => {
    const box = document.querySelector("[data-film-result]");
    const v = box.querySelector("video");
    await new Promise((r) =>
      v.readyState ? r() : v.addEventListener("loadedmetadata", r, { once: true }),
    );
    if (!Number.isFinite(v.duration)) {
      v.currentTime = 1e9;
      await new Promise((r) => v.addEventListener("seeked", r, { once: true }));
    }
    return {
      ...box.dataset,
      duration: v.duration,
      videoWidth: v.videoWidth,
      videoHeight: v.videoHeight,
      href: box.querySelector("[data-film-download]")?.download,
    };
  });
  const [dl] = await Promise.all([
    s.page.waitForEvent("download"),
    s.page.click("[data-film-download]"),
  ]);
  const file = join(OUT, dl.suggestedFilename());
  await dl.saveAs(file);
  return { s, info, shots, file, transcript: await s.page.innerText(".bc-film-list") };
}
const FILMS = !args.includes("--no-film"); // a quick run for the print kit and the slideshow only
const filmsDone = FILMS ? Promise.all([film(true), film(false)]) : Promise.resolve([]);

// ── 2. the print kit, A4 and Letter ─────────────────────────────────────────────────────────────────────────────
const pageText = (pdf, n) =>
  execFileSync("pdftotext", ["-f", String(n), "-l", String(n), pdf, "-"], { encoding: "utf8" });
const pdfPages = (pdf) =>
  Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [pdf], { encoding: "utf8" }))[1]);
const words = (s) =>
  s
    .toLowerCase()
    .replace(/[“”«»"']/g, "")
    .replace(/\s+/g, " ");
async function print() {
  const s = await session();
  await go(s.page, "print-kit");
  ok((await s.page.locator(".bc-sheet").count()) >= 9, "print kit: every sheet is on the page");
  const expect = { map: 1, bridge: 1, cards: 2, night: 6 };
  const shots = {};
  for (const [format, name] of [
    ["A4", "a4"],
    ["Letter", "letter"],
  ]) {
    for (const [only, lang] of [
      ["", "both"],
      ["map", "both"],
      ["bridge", "both"],
      ["cards", "both"],
      ["night", "both"],
      ["night", "en"],
      ["night", "es"],
      ["", "en"],
    ]) {
      await s.page.evaluate(
        ([only, lang]) => {
          const box = document.querySelector(".bc-kit");
          only ? (box.dataset.print = only) : delete box.dataset.print;
          box.dataset.langPrint = lang;
        },
        [only, lang],
      );
      await s.page.emulateMedia({ media: "print" });
      const pdf = join(OUT, `kit-${name}-${only || "all"}-${lang}.pdf`);
      await s.page.pdf({ path: pdf, format, printBackground: true });
      await s.page.emulateMedia({ media: "screen" });
      const n = pdfPages(pdf);
      const want = only
        ? expect[only] - (only === "night" && lang !== "both" ? 2 : 0)
        : lang === "both"
          ? 10
          : 8;
      ok(
        n === want,
        `print ${format} ${only || "everything"} (${lang}): ${n} pages, wanted ${want}`,
      );
      if (!only && lang === "both") shots[name] = pdf;
      const all = words(
        pageText(pdf, 1) + Array.from({ length: n - 1 }, (_, i) => pageText(pdf, i + 2)).join(" "),
      );
      // nothing clipped: the last words of every line of copy in the printed sections are in the PDF text
      const need = [];
      const want1 = (p) => need.push(words(p).split(" ").slice(-2).join(" "));
      const sec = (k) => !only || only === k;
      if (sec("map"))
        [kit.map.sub, kit.map.do, ...Object.values(kit.map.what)].forEach((p) => p.forEach(want1));
      if (sec("bridge"))
        [kit.bridge.do, kit.bridge.stone, ...kit.bridge.stage].forEach((p) => p.forEach(want1));
      if (sec("cards"))
        Object.values(kit.cards.people).forEach((p) =>
          [p.who, p.says].forEach((q) => q.forEach(want1)),
        );
      if (sec("night")) {
        const n2 = kit.night;
        [
          ...n2.agenda.items.map((a) => a.d),
          ...n2.script.steps.map((x) => x.say),
          ...n2.letter.body,
          ...n2.home.asks,
        ].forEach((p) =>
          p.forEach((t, i) => (lang === "both" || (lang === "en") === (i === 0)) && want1(t)),
        );
      }
      const missing = [...new Set(need)].filter((t) => t && !all.includes(t));
      ok(
        !missing.length,
        `print ${format} ${only || "everything"} (${lang}): no clipped or missing text${missing.length ? ` → ${missing.slice(0, 5).join(" | ")}` : ""}`,
      );
      ok(
        !/skip to|accessibility menu/i.test(all),
        `print ${format} ${only || "everything"} (${lang}): no site chrome`,
      );
    }
  }
  // the pictures: one PNG per page of the full A4 and Letter prints, for the eye
  for (const [name, pdf] of Object.entries(shots))
    execFileSync("pdftoppm", ["-r", "55", "-png", pdf, join(OUT, `page-${name}`)]);
  // handouts come as an English page and a Spanish page of the same text
  const es = words(pageText(join(OUT, "kit-a4-night-es.pdf"), 3));
  ok(
    /estimadas familias/.test(es) && !/dear families/.test(es),
    "the Spanish handout is Spanish only when asked",
  );
  // ink-light prints without colour fill on the map
  await s.page.check("[data-bc-ink]");
  await s.page.waitForSelector(".bc-kit.is-ink-light");
  ok(
    (await s.page.evaluate(
      () => getComputedStyle(document.querySelector(".bc-poster-art svg rect")).fill,
    )) === "rgb(255, 255, 255)",
    "ink-light: filled shapes turn white, outlines stay",
  );
  await s.page.uncheck("[data-bc-ink]");
  await s.page.waitForSelector(".bc-kit:not(.is-ink-light)");
  ok(
    (await s.page.evaluate(
      () => getComputedStyle(document.querySelector(".bc-sheet-bridge svg rect")).fill,
    )) === "rgb(255, 255, 255)",
    "the bridge poster is always outline-only, to colour in",
  );
  ok(
    (await s.page.evaluate(
      () => getComputedStyle(document.querySelector(".bc-sheet-map svg rect")).fill,
    )) !== "rgb(255, 255, 255)",
    "the map poster keeps its colour unless ink-light is on",
  );
  await axe(s.page, "print kit");
  // keyboard only: reach the print buttons and the options by Tab
  await s.page.focus("h1");
  const reached = new Set();
  for (let i = 0; i < 24; i++) {
    await s.page.keyboard.press("Tab");
    reached.add(
      await s.page.evaluate(
        () =>
          document.activeElement?.dataset?.fk ||
          document.activeElement?.name ||
          document.activeElement?.tagName,
      ),
    );
  }
  ok(
    ["print-map", "print-bridge", "print-cards", "print-night", "print-all", "bcLang"].every((k) =>
      reached.has(k),
    ),
    `print kit: every control reachable by keyboard (${[...reached].join(",")})`,
  );
  await s.page.screenshot({ path: join(OUT, "kit-screen-1280.png"), fullPage: true });
  await s.context.close();
  const small = await session({ width: 390 });
  await go(small.page, "print-kit");
  await fits(small.page, "print kit at 390");
  await axe(small.page, "print kit at 390");
  await small.page.screenshot({ path: join(OUT, "kit-screen-390.png"), fullPage: true });
  await small.context.close();
}
await print();

// ── 3. no MediaRecorder: the same scenes as a captioned slideshow, by keyboard ──────────────────────────────────
async function slideshow() {
  const s = await session({
    init: () => {
      delete window.MediaRecorder;
    },
  });
  await go(s.page, "film");
  ok(
    (await s.page.locator('[data-bc^="film-make"]').count()) === 0,
    "no recorder: no record buttons",
  );
  ok(
    await s.page.locator(".bc-film-slides").isVisible(),
    "no recorder: the slideshow opens by itself",
  );
  ok(/cannot record video/i.test(await s.page.innerText("#app")), "no recorder: the page says why");
  const seen = [];
  for (let i = 0; i < 20; i++) {
    seen.push(await s.page.innerText(".bc-film-slides figcaption"));
    const next = s.page.locator('[data-fk="film-next"]');
    if (!(await next.count())) break;
    await next.focus();
    await s.page.keyboard.press("Enter");
    await s.page.waitForTimeout(80);
  }
  ok(
    seen.length >= 10 && new Set(seen).size === seen.length,
    `no recorder: ${seen.length} different scenes by keyboard`,
  );
  ok(
    seen.some((t) => /Sentences|oraciones/i.test(t)),
    "no recorder: the sentences are in the slideshow",
  );
  ok(
    seen.every((t) => /[¿¡áéíóúñ]|\b(el|la|de|los|una|nuestra)\b/i.test(t)),
    "no recorder: every scene has Spanish captions",
  );
  await s.page.screenshot({ path: join(OUT, "slideshow-last.png") });
  await axe(s.page, "slideshow");
  await s.context.close();
  const small = await session({
    width: 390,
    init: () => {
      delete window.MediaRecorder;
    },
  });
  await go(small.page, "film");
  await fits(small.page, "film slideshow at 390");
  await small.context.close();
}
await slideshow();

// ── 4. the film page itself: axe, 390px, calm motion, stop button ───────────────────────────────────────────────
{
  const s = await session({ reducedMotion: "reduce" });
  await go(s.page, "film");
  await axe(s.page, "film page");
  await s.page.click('[data-bc="film-make-silent"]');
  await s.page.waitForTimeout(2500);
  ok(
    await s.page.evaluate(() => {
      const r = document.querySelector("[data-film-canvas]").getBoundingClientRect();
      return r.width <= 8 && r.height <= 8;
    }),
    "calm motion: the film is not played on screen while it records",
  );
  ok(await s.page.locator("[data-film-bar]").isVisible(), "calm motion: progress is still shown");
  await s.page.click('[data-bc="film-cancel"]');
  await s.page.waitForFunction(
    () => /Stopped/i.test(document.querySelector("[data-film-status]").textContent),
    null,
    { timeout: 15000 },
  );
  ok(!(await s.page.locator("[data-film-result] video").count()), "stopping saves nothing");
  await s.context.close();
  const small = await session({ width: 390 });
  await go(small.page, "film");
  await fits(small.page, "film page at 390");
  await axe(small.page, "film page at 390");
  await small.context.close();
  // the week page links to both, and a switched-off flag shows the city as before
  const wk = await session();
  await go(wk.page, "week/1");
  await wk.page.waitForSelector("[data-bc-kit-links]", { timeout: 15000 });
  ok(
    (await wk.page.locator("[data-bc-kit-links] a").count()) === 2,
    "the week page links to the film and the print kit",
  );
  await wk.context.close();
  const off = await session();
  await off.page.goto(`${LAB}/path/4-5/film`, { waitUntil: "domcontentloaded" });
  await off.page.waitForSelector("#app h1", { timeout: 30000, state: "attached" });
  ok(
    !(await off.page.locator("[data-film-canvas]").count()),
    "without the pilot link the film page is not there",
  );
  await off.context.close();
}

// ── 5. the films ────────────────────────────────────────────────────────────────────────────────────────────────
const [withSound, silent] = await filmsDone;
for (const [name, r] of FILMS
  ? [
      ["with sound", withSound],
      ["no audio", silent],
    ]
  : []) {
  const { info } = r;
  const sec = info.duration;
  ok(Number(info.bytes) > 100_000, `film ${name}: a real file (${info.bytes} bytes, ${info.mime})`);
  ok(
    sec > 84 && sec < 100,
    `film ${name}: ${sec.toFixed(1)} s long (wall ${(Number(info.ms) / 1000).toFixed(1)} s)`,
  );
  ok(info.videoWidth === 1280 && info.videoHeight === 720, `film ${name}: 1280x720`);
  ok(
    /\.(webm|mp4)$/.test(info.href) && (name === "with sound") !== /no-audio/.test(info.href),
    `film ${name}: file name says which one it is (${info.href})`,
  );
  ok(info.audio === String(name === "with sound"), `film ${name}: audio track ${info.audio}`);
  ok(
    /Sentences|Oraciones/i.test(r.transcript) && /Our season/i.test(r.transcript),
    `film ${name}: the transcript lists the captions`,
  );
}
console.log(`frames and pages for the eye are in ${OUT}`);
// ── 6. nothing left the device, nothing broke ───────────────────────────────────────────────────────────────────
const sent = logs.flatMap((l) => l.requests);
ok(!sent.some((r) => r.method !== "GET" && r.method !== "HEAD"), "no request carried a body");
ok(
  !sent.some((r) => !r.url.startsWith(origin) && !/^(data|blob):/.test(r.url)),
  "nothing was requested outside this site",
);
ok(
  logs.every((l) => !l.errors.length),
  `no console or page errors${
    logs.flatMap((l) => l.errors).length
      ? ` → ${logs
          .flatMap((l) => l.errors)
          .slice(0, 4)
          .join(" | ")}`
      : ""
  }`,
);
await browser.close();
local.server.close();
console.log(`\naccess-bridge-city-kit-e2e: ${passes} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
