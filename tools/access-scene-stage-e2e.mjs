#!/usr/bin/env node
/**
 * The Scene Stage (access-practice-lab/src/scene-stage) on every activity that has one, in a real browser:
 *   supported, 1280 wide  a wrong move first (it must go back with a hint and mark help as used), then the whole scene
 *                         by keyboard only, then "Show as text" brings the original page back
 *   on my own, 390 wide   no hint, no verdict, no printed names, no sentence replay, no Spanish for the words practiced
 * plus axe (WCAG 2.2 AA), 44px targets that do not overlap, no sideways scroll, reduced motion, a 4x slower CPU run,
 * the fallback when the scene file cannot load, and no console or network errors.
 * SHOTS=<dir> saves pictures. ONLY=<id,id> narrows the run. A missing browser is a SKIP locally and a FAIL in CI.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { allActivities, CONTENT_DIR, REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn(
    "access-scene-stage-e2e: SKIP — playwright / @axe-core/playwright is not installed.",
  );
  process.exit(process.env.CI ? 1 : 0);
}
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p);
  if (!existsSync(file) && existsSync(join(REPO_ROOT, "public", p)))
    file = join(REPO_ROOT, "public", p);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (/^\/access-practice-lab\//.test(p) && !/\.[a-z0-9]+$/i.test(p))
      file = join(REPO_ROOT, "access-practice-lab/index.html");
    else return res.writeHead(404), res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
} catch (e) {
  console.warn(`access-scene-stage-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const check = (ok, msg) => {
  if (!ok) {
    failures.push(msg);
    console.log(`FAIL ${msg}`);
  }
};
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const scenes = JSON.parse(readFileSync(join(CONTENT_DIR, "scene-stages.json"), "utf8"));
const where = new Map(allActivities().map((a) => [a.activity.id, a]));
const only = process.env.ONLY?.split(",");
const ids = Object.keys(scenes).filter((id) => !only || only.includes(id));
const first = (x) => [x].flat()[0];

/** The moves that finish a scene: [{ piece?, spot }]. */
function solution(d) {
  if (d.type === "scenePlace") return d.pieces.map((p) => ({ piece: p.id, spot: first(p.answer) }));
  if (d.type === "sceneFollow") return d.steps.map((s) => ({ spot: s.answer }));
  if (d.route) return ["oak", "houses", "pine", "fire"].map((spot) => ({ spot }));
  if (d.stack) return ["bread", "cheese", "lettuce", "top", "knife"].map((piece) => ({ piece }));
  return d.pieces.map((p, i) => ({ piece: p.id, spot: d.spots[i % d.spots.length].id }));
}
function wrongMove(d) {
  if (d.type === "scenePlace")
    return {
      piece: d.pieces[0].id,
      spot: d.spots.find((s) => ![d.pieces[0].answer].flat().includes(s.id)).id,
    };
  if (d.type === "sceneFollow") return { spot: d.spots.find((s) => s.id !== d.steps[0].answer).id };
  return d.route ? { spot: "fire" } : null;
}

async function open(
  id,
  { width, mode, motion = "no-preference", prefs = {}, throttle = 0, block = null },
) {
  const a = where.get(id);
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: motion,
    hasTouch: width < 500,
  });
  await ctx.addInitScript((p) => {
    try {
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ langChosen: true, ...p }),
      );
    } catch {}
    window.__said = [];
    if (window.speechSynthesis)
      window.speechSynthesis.speak = (u) => (
        window.__said.push(u.text), setTimeout(() => u.onend?.({}), 5)
      );
  }, prefs);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && errors.push(e.message));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/web-vitals|Failed to load resource/.test(m.text()) &&
      errors.push(m.text()),
  );
  page.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      /scene|content|pictures|\.css/.test(r.url()) &&
      errors.push(`${r.status()} ${r.url()}`),
  );
  if (block) await page.route(block, (r) => r.abort());
  if (throttle)
    await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", {
      rate: throttle,
    });
  await page.goto(
    `${base}/access-practice-lab/${a.domain}/${a.level}/${id}?grades=${a.band}&mode=${mode}`,
    { waitUntil: "load" },
  );
  await page.waitForSelector(".activity", { timeout: 30000 });
  return { page, ctx, errors, a };
}
const key = async (page, sel) => {
  await page.focus(sel);
  await page.keyboard.press("Enter");
};
async function play(page, move) {
  // A piece stays in hand after a wrong place, so a second press would put it down.
  if (
    move.piece &&
    (await page.getAttribute(`[data-stg-piece="${move.piece}"]`, "aria-pressed")) !== "true"
  )
    await key(page, `[data-stg-piece="${move.piece}"]`);
  if (move.spot) await key(page, `[data-stg-spot="${move.spot}"]`);
}
const axe = async (page, label) => {
  const r = await new AxeBuilder({ page })
    .include(".stg-slot")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  for (const v of r.violations)
    check(
      false,
      `${label}: axe ${v.id} ${v.nodes[0].target} ${v.nodes[0].failureSummary?.slice(0, 160)}`,
    );
};
async function geometry(page, label) {
  const g = await page.evaluate(() => {
    const r = (n) => n.getBoundingClientRect();
    const spots = [...document.querySelectorAll("[data-stg-spot]")].map((n) => ({
      id: n.dataset.stgSpot,
      b: r(n),
    }));
    const small = [...document.querySelectorAll(".stg-slot button")]
      .filter((n) => n.offsetParent && (r(n).width < 43.5 || r(n).height < 43.5))
      .map((n) => `${n.className} ${Math.round(r(n).width)}x${Math.round(r(n).height)}`);
    const over = [];
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i + 1)) {
        const w = Math.min(a.b.right, b.b.right) - Math.max(a.b.left, b.b.left);
        const h = Math.min(a.b.bottom, b.b.bottom) - Math.max(a.b.top, b.b.top);
        if (w > 6 && h > 6) over.push(`${a.id}/${b.id} ${Math.round(w)}x${Math.round(h)}`);
      }
    return { small, over, wide: document.documentElement.scrollWidth - innerWidth };
  });
  check(!g.small.length, `${label}: targets under 44px: ${g.small.join(", ")}`);
  check(!g.over.length, `${label}: places overlap: ${g.over.join(", ")}`);
  check(g.wide <= 1, `${label}: page scrolls sideways by ${g.wide}px`);
}
const shot = (page, name) =>
  SHOTS && page.locator(".stg-slot").screenshot({ path: join(SHOTS, `${name}.png`) });
const msg = (page) => page.textContent("[data-stg-msg]");

for (const id of ids) {
  const d = scenes[id];
  // ---- supported, desktop, keyboard ----
  {
    const { page, ctx, errors, a } = await open(id, { width: 1280, mode: "supported" });
    await page
      .waitForSelector(".stg-view", { timeout: 15000 })
      .catch(() => check(false, `${id}: stage did not mount`));
    await shot(page, `${id}-1-start`);
    await geometry(page, `${id} 1280`);
    const bad = wrongMove(d);
    if (bad) {
      const before = await page.evaluate(() => document.querySelectorAll(".stg-piece").length);
      await play(page, bad);
      check(
        (await page.getAttribute("[data-stg-stage]", "data-tone")) === "encourage",
        `${id}: a wrong move gave no hint`,
      );
      check(
        (await page.evaluate(() => document.querySelectorAll(".stg-piece").length)) === before,
        `${id}: a wrong move stayed in the picture`,
      );
      await shot(page, `${id}-2-hint`);
      if (d.type !== "sceneBuild") {
        const used = await page.evaluate(
          (id) =>
            Object.entries(localStorage).some(
              ([k, v]) =>
                k.startsWith("accessPracticeLab:v1:") &&
                v.includes("supportUsed") &&
                JSON.parse(v).supportUsed?.[id] === true,
            ),
          id,
        );
        check(used, `${id}: the hint was not recorded as help`);
      }
    }
    for (const m of solution(d)) await play(page, m);
    await page.waitForTimeout(1900);
    check(
      await page.evaluate(() => document.querySelector(".stg").classList.contains("is-full")),
      `${id}: keyboard run did not finish the scene (${await msg(page)})`,
    );
    const live = await page.textContent("#labLive");
    check(
      live && (await msg(page)).includes(live.slice(0, 20)),
      `${id}: the last move was not announced`,
    );
    await shot(page, `${id}-3-done`);
    await axe(page, `${id} 1280`);
    await page.click("[data-stg-go]");
    check(
      await page.evaluate(() => Boolean(document.activeElement?.closest(".answer-zone"))),
      `${id}: "go" did not move focus to the answer`,
    );
    if (a.activity.type !== "constructed")
      check(
        await page.evaluate(
          () =>
            !document.querySelector(
              ".answer-zone input:checked, .answer-zone [aria-pressed=true]:not([data-sure])",
            ),
        ),
        `${id}: the scene answered the question`,
      );
    await page.click("[data-stg-text]");
    const back = await page.evaluate(() => ({
      stage: document.querySelector("[data-stg-stage]").hidden,
      pic: [
        ...document.querySelectorAll("#activity-source .lab-pictures, #activity-source .ss"),
      ].every((n) => n.offsetHeight > 0),
    }));
    check(back.stage && back.pic, `${id}: "Show as text" did not bring the original back`);
    check(!errors.length, `${id} 1280: ${errors.join(" | ")}`);
    await ctx.close();
  }
  // ---- on my own, phone, reduced motion, Spanish interface: nothing may help ----
  {
    const { page, ctx, errors } = await open(id, {
      width: 390,
      mode: "independent",
      motion: "reduce",
      prefs: { lang: "es" },
    });
    await page
      .waitForSelector(".stg-view", { timeout: 15000 })
      .catch(() => check(false, `${id}: stage did not mount on my own`));
    await geometry(page, `${id} 390`);
    const bad = wrongMove(d);
    const moves =
      bad && d.type === "sceneFollow"
        ? [bad, ...solution(d).slice(1)]
        : bad && d.type === "scenePlace"
          ? [
              bad,
              ...solution(d)
                .slice(1)
                .filter((m) => m.spot !== bad.spot),
            ]
          : solution(d);
    const seen = [];
    for (const m of moves) {
      if (m.piece) await page.tap(`[data-stg-piece="${m.piece}"]`);
      if (m.spot) await page.tap(`[data-stg-spot="${m.spot}"]`);
      seen.push(await msg(page));
    }
    const helpText = [
      d.hint,
      d.done,
      ...(d.steps || []).flatMap((s) => [s.see, s.hint]),
      ...(d.pieces || []).flatMap((p) => [
        p.see,
        ...Object.values(p.notes || {}),
        ...Object.values(p.at || {}),
      ]),
    ]
      .filter(Boolean)
      .flatMap((x) => [x.en, x.es]);
    const page0 = await page.evaluate(() => ({
      text: document.querySelector(".stg-slot").textContent,
      hear: Boolean(document.querySelector("[data-stg-hear]")),
      names: [...document.querySelectorAll(".stg-name, .stg-take span")]
        .map((n) => n.textContent.trim())
        .filter(Boolean),
    }));
    for (const x of [...d.spots, ...(d.pieces || [])])
      check(
        !seen.some((t) => t.toLowerCase().includes(x.en.toLowerCase())),
        `${id}: on my own prints the words "${x.en}"`,
      );
    if (!d.route)
      for (const h of helpText)
        check(
          !seen.some((s) => s.includes(h)) && !page0.text.includes(h),
          `${id}: on my own shows help: "${h}"`,
        );
    check(!page0.hear, `${id}: on my own offers sentence replay`);
    check(!page0.names.length, `${id}: on my own prints names: ${page0.names}`);
    for (const x of [...d.spots, ...(d.pieces || [])])
      if (x.es !== x.en)
        check(
          !seen.some((s) => s.toLowerCase().includes(x.es.toLowerCase())),
          `${id}: on my own gives the Spanish "${x.es}"`,
        );
    check(
      (await page.getAttribute("[data-stg-stage]", "data-tone")) !== "cheer" ||
        d.type === "sceneBuild",
      `${id}: on my own gave a verdict`,
    );
    const used = await page.evaluate(
      (id) =>
        Object.entries(localStorage).some(
          ([k, v]) =>
            k.startsWith("accessPracticeLab:v1:") &&
            v.includes("supportUsed") &&
            JSON.parse(v).supportUsed?.[id] === true,
        ),
      id,
    );
    check(!used, `${id}: on my own was marked as helped`);
    await shot(page, `${id}-4-phone-own`);
    await axe(page, `${id} 390`);
    check(!errors.length, `${id} 390: ${errors.join(" | ")}`);
    await ctx.close();
  }
  console.log(`done ${id}`);
}

if (!only) {
  // ---- the scene file cannot load: the original page is untouched ----
  const { page, ctx } = await open(ids[0], {
    width: 1280,
    mode: "supported",
    block: "**/scene-stages.json",
  });
  await page.waitForTimeout(1200);
  check(
    await page.evaluate(
      () =>
        !document.querySelector(".stg-slot") &&
        document.querySelector("#activity-source .lab-pictures").offsetHeight > 100,
    ),
    "fallback: the original picture is not shown",
  );
  await ctx.close();
  // ---- a slow Chromebook: 4x CPU ----
  for (const id of ["g35-l2-b-map-directions", "g35-r-a-park"]) {
    const s = await open(id, { width: 1366, mode: "supported", throttle: 4 });
    await s.page.waitForSelector(".stg-view", { timeout: 30000 });
    await s.page.waitForTimeout(500);
    const m = solution(scenes[id])[0];
    const ms = await s.page.evaluate(async (m) => {
      const t = performance.now();
      if (m.piece) document.querySelector(`[data-stg-piece="${m.piece}"]`).click();
      document.querySelector(`[data-stg-spot="${m.spot}"]`).click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return Math.round(performance.now() - t);
    }, m);
    console.log(`4x slower CPU: ${id} move to next paint ${ms} ms`);
    check(ms <= 250, `${id}: a move took ${ms} ms on a 4x slower CPU`);
    await s.ctx.close();
  }
  // ---- drag with a pointer ----
  const drag = await open("g35-l-a-classroom-place", { width: 1280, mode: "supported" });
  await drag.page.waitForSelector(".stg-view");
  await drag.page.locator(".stg-slot").scrollIntoViewIfNeeded();
  await drag.page.locator("[data-stg-piece=book]").scrollIntoViewIfNeeded();
  const box = async (s) => {
    const b = await drag.page.locator(s).boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  await drag.page.mouse.move(...(await box("[data-stg-piece=book]")));
  await drag.page.mouse.down();
  await drag.page.mouse.move(...(await box("[data-stg-spot=shelf]")), { steps: 8 });
  await drag.page.mouse.up();
  await drag.page.waitForTimeout(700);
  check(
    await drag.page.evaluate(() => document.querySelector(".stg").classList.contains("is-full")),
    "drag: the book did not land on the shelf",
  );
  await drag.ctx.close();
}
// ---- /tour: "See it in action" ----
if (!only || only.includes("tour"))
  for (const width of [1280, 390])
    for (const motion of ["no-preference", "reduce"]) {
      const label = `tour ${width} ${motion}`;
      const ctx = await browser.newContext({
        viewport: { width, height: width > 500 ? 800 : 844 },
        reducedMotion: motion,
      });
      await ctx.addInitScript(() => {
        window.__said = [];
        // speech.js warms the voice with one silent "." on the first press; only real speech counts here.
        window.speechSynthesis.speak = (u) => (
          u.volume > 0 && window.__said.push(u.text), setTimeout(() => u.onend?.({}), 5)
        );
        HTMLMediaElement.prototype.play = function () {
          window.__said.push("clip");
          return Promise.resolve();
        };
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
      page.on(
        "request",
        (r) =>
          !r.url().startsWith(base) &&
          !/^(data|blob):/.test(r.url()) &&
          errors.push(`outside request ${r.url()}`),
      );
      await page.goto(`${base}/tour/`, { waitUntil: "load" });
      await page.waitForTimeout(4500);
      if (SHOTS)
        await page.screenshot({ path: join(SHOTS, `tour-${width}-${motion}-0-title.png`) });
      await page.focus("#b-see");
      await page.keyboard.press("Enter");
      await page.waitForSelector("#see .stg-view");
      await page.waitForTimeout(400);
      const at = () => page.textContent("[data-see-n]");
      const size = await page.evaluate(() => ({
        wide: document.querySelector("#see").scrollWidth - innerWidth,
        small: [...document.querySelectorAll("#see button, #see a")].filter(
          (n) => !n.closest("[inert]") && n.offsetParent && n.getBoundingClientRect().height < 44,
        ).length,
      }));
      check(size.wide <= 1 && !size.small, `${label}: ${JSON.stringify(size)}`);
      const axeTour = async (when) => {
        const r = await new AxeBuilder({ page })
          .include("#see")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        for (const v of r.violations)
          check(
            false,
            `${label} ${when}: axe ${v.id} ${v.nodes[0].target} ${v.nodes[0].failureSummary?.slice(0, 160)}`,
          );
      };
      if (motion === "reduce") {
        await page.waitForTimeout(7000);
        check((await at()).startsWith("1 of"), `${label}: started by itself`);
        check(
          (await page.textContent("[data-see-play]")) === "Play",
          `${label}: should wait on Play`,
        );
      } else {
        check((await page.textContent("[data-see-play]")) === "Pause", `${label}: did not start`);
        await page.waitForFunction(
          () => document.querySelector("[data-see-n]").textContent.startsWith("2 of"),
          null,
          { timeout: 9000 },
        );
        await page.focus("[data-see-play]");
        await page.keyboard.press("Space");
        const here = await at();
        await page.waitForTimeout(7500);
        check((await at()) === here, `${label}: Pause did not hold (${here} to ${await at()})`);
        check(
          (await page.evaluate(() => document.querySelector("#now-title").textContent)) !==
            "Why it exists",
          `${label}: Space moved the deck`,
        );
      }
      check(
        (await page.evaluate(() => window.__said.length)) === 0,
        `${label}: made a sound before it was asked: ${await page.evaluate(() => window.__said.join())}`,
      );
      await page.click("[data-see-again]");
      if (motion !== "reduce") await page.click("[data-see-play]");
      const total = Number((await at()).split(" of ")[1]);
      for (let i = 1; i <= total; i++) {
        await page.waitForFunction(
          (i) => document.querySelector("[data-see-n]").textContent.startsWith(`${i} of`),
          i,
        );
        await page.waitForTimeout(motion === "reduce" ? 250 : 1300);
        if (SHOTS)
          await page.screenshot({
            path: join(SHOTS, `tour-${width}-${motion}-${String(i).padStart(2, "0")}.png`),
          });
        const cut = await page.evaluate(
          () => document.querySelector("#see [data-see-live]").textContent.trim().length,
        );
        check(cut > 20, `${label}: step ${i} has no spoken text for a screen reader`);
        if (i < total) await page.click("[data-see-next]");
      }
      check(
        await page.evaluate(
          () =>
            !document.querySelector("#see [data-stg-hear]") &&
            document.querySelector("#see .stg").classList.contains("is-solo"),
        ),
        `${label}: the last step is not the on-my-own stage`,
      );
      await axeTour("end");
      await page.click("[data-see-back]");
      for (let i = 0; i < 9; i++) await page.click("[data-see-back]");
      await page.click("[data-see-sound]");
      await page.waitForTimeout(600);
      check(
        (await page.evaluate(() => window.__said.length)) > 0,
        `${label}: Sound on said nothing`,
      );
      const href = await page.getAttribute("[data-see-try]", "href");
      check(
        /Listening\/B\/g35-l2-b-map-directions\?grades=3-5&mode=supported/.test(href),
        `${label}: try link ${href}`,
      );
      await page.keyboard.press("Escape");
      check(
        await page.evaluate(
          () => document.querySelector("#see").hidden && document.activeElement.id === "b-see",
        ),
        `${label}: Escape did not close and return focus`,
      );
      check(!errors.length, `${label}: ${errors.join(" | ")}`);
      if (width === 1280 && motion !== "reduce") {
        await page.goto(`${base}/tour/#see-it`, { waitUntil: "load" });
        await page.reload();
        const t = Date.now();
        await page.waitForFunction(
          () =>
            document.querySelector("[data-see-n]").textContent.startsWith("13 of") &&
            document.querySelector("[data-see-play]").textContent === "Play",
          null,
          { timeout: 90000 },
        );
        console.log(`tour: plays through by itself in ${Math.round((Date.now() - t) / 1000)} s`);
      }
      await ctx.close();
    }

await browser.close();
server.close();
if (failures.length) {
  console.error(`access-scene-stage-e2e: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(`access-scene-stage-e2e: PASS · ${ids.length} scenes`);
