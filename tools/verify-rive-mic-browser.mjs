#!/usr/bin/env node
/**
 * The voice-mic Rive asset on every recorder (rive/voice-mic, contract rive/voice-mic/contract.json), driven in Chrome
 * at 390px and 1280px: three or more ACCESS Practice Lab recorder hosts plus the Readiness Kit mic check.
 * Per host: the mic mounts beside the recorder, is aria-hidden, follows the REAL recording (getUserMedia is a Web
 * Audio tone; the page's own Record / Stop run), ?rive=off leaves the static mic and the same recorder words,
 * reduced motion keeps the static mic and downloads no runtime, no horizontal overflow, axe 0 serious/critical, console clean.
 * A missing browser is a SKIP (exit 0 locally, 1 in CI). Not part of `validate`.
 */
import { serveAccess } from "./lib/access-serve.mjs";

const CI = Boolean(process.env.CI);
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("verify-rive-mic-browser: SKIP (playwright is not installed)");
  process.exit(CI ? 1 : 0);
}
let browser;
for (const opts of [{ channel: "chrome" }, {}]) {
  try {
    browser = await chromium.launch(opts);
    break;
  } catch {}
}
if (!browser) {
  console.warn("verify-rive-mic-browser: SKIP (no Chrome or Chromium available)");
  process.exit(CI ? 1 : 0);
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { server, base } = await serveAccess();
const LAB = `${base}/access-practice-lab`;
let AxeBuilder = null;

// Candidate Lab recorder hosts. A route only counts when it really shows a recorder in this browser.
const HOSTS = [
  { id: "tools", path: "/tools?grades=6-8" },
  { id: "conversation", path: "/conversation?grades=6-8" },
  { id: "reality", path: "/reality?grades=6-8", idleOnly: true },
];
const KIT = "/lp/tools/readiness-kit/";

// A steady tone stands in for a voice; nothing leaves the page.
const FAKE_MIC = () => {
  if (!navigator.mediaDevices) return;
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext();
    await ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    const dest = ctx.createMediaStreamDestination();
    osc.connect(gain).connect(dest);
    osc.start();
    return dest.stream;
  };
};

async function open(width, { mode = "on", record = true } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    serviceWorkers: "block",
    reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
  });
  await ctx.addInitScript(FAKE_MIC);
  const page = await ctx.newPage();
  const t = { errors: [], offOrigin: [], rive: [] };
  page.on("pageerror", (e) => /web-vitals/.test(e.message) || t.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/web-vitals|favicon|Failed to load resource/.test(m.text()))
      t.errors.push(m.text());
  });
  page.on("request", (r) => {
    const u = r.url();
    if (!u.startsWith(base) && !/^(data|blob):/.test(u)) t.offOrigin.push(u);
    if (/rive-canvas-lite|voice-mic\.riv|\.wasm/.test(u)) t.rive.push(new URL(u).pathname);
  });
  return { ctx, page, t, record };
}

const hostInfo = (page, sel) =>
  page.evaluate((s) => {
    const h = document.querySelector(s);
    if (!h) return null;
    const face = h.querySelector(".voice-mic-face");
    const fb = face && getComputedStyle(face);
    const box = face?.getBoundingClientRect();
    return {
      rive: h.dataset.rive || "",
      recording: h.dataset.recording,
      ariaHidden: h.getAttribute("aria-hidden"),
      canvas: Boolean(h.querySelector("canvas")),
      canvasHidden: h.querySelector("canvas")?.getAttribute("aria-hidden") === "true",
      faceShown: Boolean(
        box && box.width > 0 && fb.visibility !== "hidden" && fb.display !== "none",
      ),
      tabbable: [...h.querySelectorAll("canvas,a,button,[tabindex]")].some(
        (e) => e.tabIndex >= 0 && e.tagName !== "CANVAS",
      ),
    };
  }, sel);

// Rive mounts lazily when the host is on screen, so bring it into view first (as a learner scrolling does).
const openParts = (page) =>
  page.evaluate(() => {
    for (const d of document.querySelectorAll("details:not([open])"))
      if (d.querySelector(".recorder")) d.open = true;
  });
const riveOn = async (page, sel) => {
  // A recorder inside a collapsed <details> opens when the learner opens that part.
  await page.evaluate((x) => {
    for (
      let d = document.querySelector(x)?.closest("details:not([open])");
      d;
      d = d.parentElement?.closest("details:not([open])")
    )
      d.open = true;
  }, sel);
  await page
    .locator(sel)
    .first()
    .scrollIntoViewIfNeeded()
    .catch(() => {});
  return page
    .waitForFunction((s) => document.querySelector(s)?.dataset.rive === "on", sel, {
      timeout: 15000,
    })
    .catch(() => {});
};

const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function axeScan(page, include, label) {
  AxeBuilder ||= (await import("@axe-core/playwright")).default;
  const b = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]);
  if (include) b.include(include);
  const { violations } = await b.analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  check(
    `axe ${label}: no serious/critical`,
    bad.length === 0,
    bad.map((v) => `${v.id}(${v.nodes.length}) ${v.nodes[0].target.join(" ")}`).join(", "),
  );
}

// ── Lab recorder hosts ───────────────────────────────────────────────────────
const MIC = "[data-voice-mic]";
const worked = [];
for (const width of [1280, 390]) {
  for (const h of HOSTS) {
    if (width === 390 && worked.length >= 3 && !worked.includes(h.id)) continue;
    const { ctx, page, t } = await open(width);
    const tag = `${h.id}@${width}`;
    try {
      await page.goto(`${LAB}${h.path}`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-rec-start]", { timeout: 6000 }).catch(() => {});
      if (!(await page.$("[data-rec-start]"))) {
        if (width === 1280)
          console.log(`  note ${h.id}: no recorder at this route in a fresh session (skipped)`);
        continue;
      }
      if (width === 1280 && !worked.includes(h.id)) worked.push(h.id);
      await riveOn(page, `.recorder ${MIC}`);
      const sel = `.recorder ${MIC}`;
      let s = await hostInfo(page, sel);
      check(
        `${tag}: mic beside the recorder, decorative`,
        s && s.ariaHidden === "true" && !s.tabbable,
        JSON.stringify(s),
      );
      check(
        `${tag}: Rive canvas mounted, hidden from assistive tech`,
        s?.rive === "on" && s.canvas && s.canvasHidden,
        JSON.stringify(s),
      );
      check(`${tag}: no overflow`, (await overflow(page)) <= 0);
      if (!h.idleOnly && (width === 1280 || h.id === worked[0])) {
        // Real recording drives the host, by keyboard.
        await page.locator("[data-rec-start]").first().focus();
        await page.keyboard.press("Enter");
        await page
          .waitForSelector(`${MIC}[data-recording="true"]`, { state: "attached", timeout: 8000 })
          .catch(() => {});
        await openParts(page);
        await sleep(600);
        s = await hostInfo(page, sel);
        const stopVisible = await page.locator("[data-rec-stop]").count();
        check(
          `${tag}: recording state follows the real recorder`,
          s?.recording === "true" && stopVisible > 0,
          JSON.stringify(s),
        );
        await axeScan(page, ".recorder", `${tag} recording`);
        await page.locator("[data-rec-stop]").first().focus();
        await page.keyboard.press("Enter");
        await page
          .waitForSelector(`${MIC}[data-recording="false"]`, { state: "attached", timeout: 8000 })
          .catch(() => {});
        await openParts(page);
        await page.waitForSelector(".takes audio", { timeout: 8000 }).catch(() => {});
        s = await hostInfo(page, sel);
        check(
          `${tag}: Stop returns the mic to idle and the take stays`,
          s?.recording === "false" && (await page.locator(".takes audio").count()) >= 1,
          JSON.stringify(s),
        );
      } else await axeScan(page, ".recorder", `${tag} idle`);
      check(
        `${tag}: console clean, same-origin only`,
        t.errors.length === 0 && t.offOrigin.length === 0,
        [...t.errors, ...t.offOrigin].join(" | "),
      );
    } finally {
      await ctx.close();
    }
  }
}
check("three or more Lab recorder hosts exercised", worked.length >= 3, worked.join(", "));

// ?rive=off and reduced motion on the first working host.
if (worked[0]) {
  const h = HOSTS.find((x) => x.id === worked[0]);
  {
    const { ctx, page, t } = await open(1280);
    await page.goto(`${LAB}${h.path}${h.path.includes("?") ? "&" : "?"}rive=off`, {
      waitUntil: "networkidle",
    });
    await page.waitForSelector("[data-rec-start]");
    await sleep(1200);
    const s = await hostInfo(page, ".recorder [data-voice-mic]");
    check(
      `${h.id} ?rive=off: static mic stays, no canvas, no runtime`,
      s && s.faceShown && !s.canvas && t.rive.length === 0,
      `${JSON.stringify(s)} ${t.rive}`,
    );
    check(
      `${h.id} ?rive=off: recorder words intact`,
      (await page.locator("[data-rec-start]").first().innerText()).trim().length > 0,
    );
    await ctx.close();
  }
  {
    const { ctx, page, t } = await open(1280, { mode: "reduced" });
    await page.goto(`${LAB}${h.path}`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-rec-start]");
    await sleep(1200);
    const s = await hostInfo(page, ".recorder [data-voice-mic]");
    check(
      `${h.id} reduced motion: static mic, no animation runtime`,
      s && s.faceShown && !s.canvas && t.rive.length === 0,
      `${JSON.stringify(s)} ${t.rive}`,
    );
    await ctx.close();
  }
}

// ── Readiness Kit mic check ──────────────────────────────────────────────────
for (const width of [1280, 390]) {
  const { ctx, page, t } = await open(width);
  const tag = `readiness-kit@${width}`;
  await page.goto(`${base}${KIT}`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-rk-mic]");
  await riveOn(page, "[data-voice-mic='readiness-kit']");
  let s = await hostInfo(page, "[data-voice-mic='readiness-kit']");
  check(
    `${tag}: mic mounted, decorative, canvas hidden from assistive tech`,
    s && s.ariaHidden === "true" && s.rive === "on" && s.canvas && s.canvasHidden,
    JSON.stringify(s),
  );
  check(`${tag}: no overflow`, (await overflow(page)) <= 0);
  await page.locator("[data-rk-mic]").focus();
  await page.keyboard.press("Enter");
  await page
    .waitForSelector("[data-voice-mic='readiness-kit'][data-recording='true']", { timeout: 6000 })
    .catch(() => {});
  await sleep(500);
  s = await hostInfo(page, "[data-voice-mic='readiness-kit']");
  const w = await page.evaluate(
    () => Number.parseFloat(document.querySelector("[data-rk-level]").style.width) || 0,
  );
  check(
    `${tag}: recording state follows the page's recorder (level bar still drives)`,
    s?.recording === "true" && (await page.locator("[data-rk-mic]").isDisabled()),
    `${JSON.stringify(s)} level=${w}`,
  );
  await axeScan(page, "main", `${tag} recording`);
  await page
    .waitForSelector("[data-voice-mic='readiness-kit'][data-recording='false']", { timeout: 9000 })
    .catch(() => {});
  s = await hostInfo(page, "[data-voice-mic='readiness-kit']");
  const said = (await page.locator("[data-rk-mic-out]").innerText()).trim();
  check(
    `${tag}: back to idle with the page's own verdict text`,
    s?.recording === "false" && said.length > 0,
    `${JSON.stringify(s)} "${said}"`,
  );
  check(
    `${tag}: console clean, same-origin only`,
    t.errors.length === 0 && t.offOrigin.length === 0,
    [...t.errors, ...t.offOrigin].join(" | "),
  );
  await ctx.close();
}
{
  const { ctx, page, t } = await open(1280);
  await page.goto(`${base}${KIT}?rive=off`, { waitUntil: "networkidle" });
  await sleep(1200);
  const s = await hostInfo(page, "[data-voice-mic='readiness-kit']");
  check(
    "readiness-kit ?rive=off: static mic, no canvas, no runtime",
    s && s.faceShown && !s.canvas && t.rive.length === 0,
    `${JSON.stringify(s)} ${t.rive}`,
  );
  await ctx.close();
}
{
  const { ctx, page, t } = await open(1280, { mode: "reduced" });
  await page.goto(`${base}${KIT}`, { waitUntil: "networkidle" });
  await sleep(1200);
  const s = await hostInfo(page, "[data-voice-mic='readiness-kit']");
  check(
    "readiness-kit reduced motion: static mic, no runtime",
    s && s.faceShown && !s.canvas && t.rive.length === 0,
    `${JSON.stringify(s)} ${t.rive}`,
  );
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter((r) => !r.ok);
console.log(
  `\nverify-rive-mic-browser: ${results.length - failed.length}/${results.length} passed`,
);
process.exit(failed.length ? 1 : 0);
