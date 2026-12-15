#!/usr/bin/env node
/**
 * The Artwork You Can't See (the Art Museum Tour's curator challenge) in a real browser, serving the source tree:
 * one continuous Grades 6-8 session by keyboard, reload and resume, a Kindergarten session by touch in Spanish with no
 * microphone, speech or WebGL, typed words, the unfamiliar artwork with supports faded and brought back, the teach and
 * at-home pages, print, the journal export with credits, the older museum routes and saved work, 320/390/768/1440
 * reflow, axe, and proof that nothing the learner wrote or recorded left the browser.
 * SHOTS=<dir> also writes screenshots. A missing browser is a SKIP locally and a FAIL in CI.
 */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn(
    "art-museum-curator-e2e: SKIP — playwright / @axe-core/playwright is not installed.",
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
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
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
  console.warn(`art-museum-curator-e2e: SKIP — no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? "  ok  " : "  FAIL"} ${msg}`);
};
const A = "/access-practice-lab/art-museum";
const SHOTS = process.env.SHOTS;
const KEY = (band) => `accessPracticeLab:v1:art-museum:${band}`;
const SECRET = "zebraquilt";
const sent = [];

async function open({
  width = 1440,
  height = 900,
  touch = false,
  reduced = true,
  spanish = false,
  init,
} = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    reducedMotion: reduced ? "reduce" : "no-preference",
    acceptDownloads: true,
  });
  if (spanish)
    await context.addInitScript(() =>
      localStorage.setItem(
        "accessPracticeLab:v1:prefs",
        JSON.stringify({ lang: "es", langChosen: true }),
      ),
    );
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  // web-vitals and @engine/ only resolve in dist/; serving source, they are harness noise.
  page.on(
    "pageerror",
    (e) => !/web-vitals|@engine\//.test(e.message) && check(false, `page error: ${e.message}`),
  );
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|404|web-vitals|@engine\//.test(m.text()) &&
      check(false, `console: ${m.text().slice(0, 200)}`),
  );
  page.on("request", (r) =>
    sent.push({ url: r.url(), method: r.method(), body: r.postData() || "" }),
  );
  return page;
}
const go = async (page, path, sel = ".am") => {
  await page.goto(base + path);
  await page.waitForSelector(sel);
  await page.evaluate(() => document.fonts.ready);
};
const shot = async (page, name, full = true) =>
  SHOTS &&
  (await page.evaluate(() => scrollTo(0, 0)), true) &&
  page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: full });
const saved = (page, band) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), KEY(band));
async function clean(page, label) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  check(over <= 0, `${label}: no sideways scroll (${over}px)`);
  const { violations } = await new AxeBuilder({ page })
    .include(".am")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .options({ rules: { "label-content-name-mismatch": { enabled: true } } })
    .analyze();
  check(
    !violations.length,
    `${label}: axe is clean${violations.map((v) => ` [${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary.slice(0, 160)}]`).join("")}`,
  );
  const small = await page.evaluate(() =>
    [...document.querySelectorAll(".cu button, .cu .btn, .cu-choice, .cu-steps a, .cu summary")]
      .filter(
        (e) =>
          e.checkVisibility() &&
          (e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5),
      )
      .map((e) => e.textContent.trim().slice(0, 30)),
  );
  check(!small.length, `${label}: targets are at least 44px ${small.join(" | ")}`);
}
/** Reach a control with Tab alone, as a keyboard user would. */
async function tabTo(page, sel, max = 90) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((s) => Boolean(document.activeElement?.matches(s)), sel)) return true;
    await page.keyboard.press("Tab");
  }
  check(false, `keyboard reaches ${sel}`);
  return false;
}
/** A radio group is one Tab stop: land in it, then use the arrow keys. */
async function arrowTo(page, slot, value) {
  await tabTo(page, `[name="cu-${slot}"]`);
  for (let i = 0; i < 9; i++) {
    const now = await page.evaluate(() => [
      document.activeElement.value,
      document.activeElement.checked,
    ]);
    if (now[0] === value && now[1]) return;
    if (now[0] === value) await page.keyboard.press("Space");
    else await page.keyboard.press("ArrowDown");
  }
  check(false, `arrow keys choose ${slot}=${value}`);
}

// ── 1. One continuous Grades 6-8 session, keyboard only ───────────────────────────────────────────────────────────
{
  const page = await open();
  await go(page, `${A}?grades=6-8`);
  check(
    (await page.locator("[data-cu-try]").count()) === 1 &&
      (await page.locator("[data-cu-browse]").count()) === 1,
    "landing offers the challenge and the galleries",
  );
  check((await page.locator("[data-cu-continue]").count()) === 0, "no Continue before any work");
  await shot(page, "lobby-1440", false);
  await tabTo(page, "[data-cu-try]");
  await page.keyboard.press("Enter");
  await page.waitForSelector('[data-cu-step="look"]');
  check(
    page.url().includes("curator/hokusai-wave") && page.url().includes("grades=6-8"),
    "one action opens the challenge with the grade kept",
  );
  check(
    (await page.locator(".cu-pin").count()) === (await page.locator(".cu-ev").count()),
    "every hotspot has an equal line in the evidence list",
  );
  await tabTo(page, '.cu-pin[data-cu-find="mountain"]');
  await page.keyboard.press("Enter");
  check(
    (await page.locator('.cu-found[data-cu-find="mountain"]').getAttribute("aria-pressed")) ===
      "true",
    "a hotspot and its evidence line stay in step",
  );
  check(
    await page.evaluate(() => document.activeElement.dataset.cuFind === "mountain"),
    "focus stays on the hotspot",
  );
  await tabTo(page, '.cu-found[data-cu-find="boats"]');
  await page.keyboard.press("Space");
  await shot(page, "look-1440");
  await clean(page, "Notice");
  await tabTo(page, '[data-key="next"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('[data-cu-step="describe"]');
  await arrowTo(page, "a", "mountain");
  await arrowTo(page, "rel", "beside");
  await arrowTo(page, "b", "boats");
  await arrowTo(page, "size", "smaller");
  await arrowTo(page, "vs", "wave");
  check(
    (await page.locator(".cu-words-en").innerText()).includes(
      "The mountain is beside the boats and looks smaller than the wave.",
    ),
    "the sentence is built from the choices",
  );
  await tabTo(page, "[data-cu-draw]");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".cu-result");
  const firstDrawing = await page.locator(".cu-result svg").first().innerHTML();
  check(
    (await page.locator(".cu-result").innerText()).includes(
      "Is the mountain behind the boats or beside them?",
    ),
    "Imani asks about the relationship that was chosen",
  );
  await shot(page, "describe-1440");
  await clean(page, "Describe");
  await tabTo(page, '[data-key="to-revise"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('[data-cu-step="revise"]');
  await arrowTo(page, "rel", "behind");
  await tabTo(page, "[data-cu-draw]");
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () => document.querySelectorAll(".cu-three .cu-film-svg").length === 2,
  );
  const [was, now] = await page
    .locator(".cu-three .cu-film-svg")
    .evaluateAll((l) => l.map((x) => x.innerHTML));
  check(was === firstDrawing && now !== was, "the first drawing stays and the revised one differs");
  check(
    (await page.locator(".cu-compare").innerText()).includes("the position"),
    "the change is named",
  );
  await shot(page, "revise-1440");
  await clean(page, "Revise");

  // Reload and resume from the landing.
  await page.reload();
  await page.waitForSelector(".cu-three");
  check(
    (await page.locator(".cu-three .cu-film-svg").count()) === 2,
    "a reload keeps both drawings",
  );
  await go(page, `${A}?grades=6-8`);
  await page.locator("[data-cu-continue]").click();
  await page.waitForSelector('[data-cu-step="revise"]');
  check(true, "Continue returns to the saved step");
  await page.locator('[data-key="to-curate"]').click();
  await page.waitForSelector('[data-cu-step="curate"]');
  check(
    page.url().includes("/art-museum/exhibit/hokusai-wave"),
    "the label is written in Curate an Exhibit",
  );
  await arrowTo(page, "pair", "monet-bridge");
  check(
    (await page.locator("#cu-observe").inputValue()).startsWith("The mountain is behind the boats"),
    "the revised words arrive in the label",
  );
  await page.locator('[data-cu-audience][value="listener"]').check({ force: true });
  await page.locator("[data-cu-finish]").click();
  check(
    (await page.locator(".cu-msg").innerText()).length > 5,
    "an empty box is pointed out in words",
  );
  await page.locator("#cu-interpret").fill(`This makes me think people are small ${SECRET}.`);
  await page.locator("#cu-link").fill("Both show water and something that crosses it.");
  await page.locator("[data-cu-finish]").click();
  await page.waitForSelector(".cu-label");
  const card = await page.locator(".cu-label").innerText();
  check(
    /What anyone can check/.test(card) && /What I think it means/.test(card),
    "observation and interpretation stay apart",
  );
  check(
    /Hokusai/.test(card) &&
      /Monet/.test(card) &&
      (await page.locator(".cu-label-credits a").count()) === 2,
    "both works are credited on the label",
  );
  check(
    !/\b(score|points|\d+ ?%|level \d)/i.test(await page.locator(".cu-main").innerText()),
    "no score anywhere",
  );
  await page.reload();
  await page.waitForSelector(".cu-label");
  await shot(page, "curate-1440");
  await clean(page, "Curate");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-cu-save]").click(),
  ]);
  const text = readFileSync(await file.path(), "utf8");
  check(
    text.includes(SECRET) && (text.match(/commons\.wikimedia\.org/g) || []).length === 2,
    "the saved label has the words and both credits",
  );
  await page.emulateMedia({ media: "print" });
  check(
    (await page.locator(".cu-label").isVisible()) &&
      (await page.locator(".cu-label-credits a").first().isVisible()) &&
      !(await page.locator("[data-cu-finish]").isVisible()) &&
      !(await page.locator(".cu-side").isVisible()),
    "print keeps the label with its credits, and only that",
  );
  await shot(page, "print-label");
  await page.emulateMedia({ media: "screen" });
  await go(page, `${A}/journal?grades=6-8`);
  check(
    (await page.locator(".am-label-card").innerText()).includes(SECRET),
    "the label is in the Visitor's Journal",
  );
  await shot(page, "journal-1440");
  const [j] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-am-export]").click(),
  ]);
  const jt = readFileSync(await j.path(), "utf8");
  check(
    jt.includes(SECRET) && jt.includes("commons.wikimedia.org"),
    "the journal export has the label and its credits",
  );

  // The unfamiliar artwork: supports start light, and come back on request.
  await go(page, `${A}/curator/homer-whip?grades=6-8&step=describe`);
  check(
    (await page.locator(".cu-kicker").innerText()).includes("On your own"),
    "independent work is labeled",
  );
  check(
    (await page.locator("[data-am-tier]").count()) === 0,
    "independent work starts without the support picker",
  );
  await shot(page, "solo-1440");
  await page.locator("[data-cu-help]").click();
  await page.waitForSelector("[data-am-tier]", { state: "attached" });
  check(
    (await page.locator(".cu-kicker").innerText()).includes("Supported practice"),
    "asking for supports relabels the work and nothing is lost",
  );
  await page.context().close();
}

// ── 2. Kindergarten by touch, in Spanish, with no microphone, speech or WebGL ─────────────────────────────────────
{
  const page = await open({
    width: 390,
    height: 844,
    touch: true,
    spanish: true,
    init: () => {
      Object.defineProperty(navigator, "mediaDevices", { value: undefined });
      delete window.speechSynthesis;
      HTMLCanvasElement.prototype.getContext = () => null;
    },
  });
  await go(page, `${A}?grades=K`);
  await shot(page, "k-lobby-390-es", false);
  await page.locator("[data-cu-try]").tap();
  await page.waitForSelector('[data-cu-step="look"]');
  check(
    (await page.locator("h1").innerText()).includes("La obra que no puedes ver"),
    "Spanish heading",
  );
  await page.locator('.cu-pin[data-cu-find="cow"]').tap();
  await shot(page, "k-look-390-es");
  await clean(page, "K Notice");
  await page.locator('[data-key="next"]').tap();
  await page.waitForSelector('[data-cu-step="describe"]');
  check(
    (await page.locator(".cu-choice.has-icon svg").count()) > 5,
    "Kindergarten chooses from pictures",
  );
  const first = await page.locator('[data-cu-pick="a"]').first().getAttribute("value");
  for (const [slot, v] of [
    ["a", "cow"],
    ["rel", "above"],
    ["b", "barn"],
  ]) {
    const el = page.locator(`[data-cu-pick="${slot}"][value="${v}"]`);
    check((await el.count()) === 1, `K has ${slot}=${v} (first is ${first})`);
    await el.tap();
  }
  await page.locator("[data-cu-draw]").tap();
  await page.waitForSelector(".cu-result");
  await shot(page, "k-describe-390-es");
  await clean(page, "K Describe");
  await page.locator('[data-key="to-revise"]').tap();
  await page.waitForSelector('[data-cu-step="revise"]');
  await page.locator('[data-cu-slot="rel"] [value="beside"]').tap();
  await page.locator("[data-cu-draw]").tap();
  await page.waitForFunction(
    () => document.querySelectorAll(".cu-three .cu-film-svg").length === 2,
  );
  await shot(page, "k-revise-390-es");
  await page.locator('[data-key="to-curate"]').tap();
  await page.waitForSelector("[data-cu-pair]", { state: "attached" });
  await page.locator("[data-cu-pair]").first().tap();
  await page.locator("[data-cu-both]").first().tap();
  check((await page.locator("textarea").count()) === 0, "Kindergarten can finish without typing");
  await page.locator("[data-cu-finish]").tap();
  await page.waitForSelector(".cu-label");
  await shot(page, "k-curate-390-es");
  await clean(page, "K Curate");
  await page.context().close();
}

// ── 3. Typed words, rehearsal, older saved work ───────────────────────────────────────────────────────────────────
{
  const page = await open({
    width: 768,
    height: 1024,
    reduced: false,
    init: () => {
      if (!localStorage.getItem("seeded")) {
        localStorage.setItem("seeded", "1");
        localStorage.setItem(
          "accessPracticeLab:v1:art-museum:3-5",
          JSON.stringify({
            tier: 1,
            tasks: {},
            lab: { exhibit: { done: { calm: { picks: [], text: "older exhibit words" } } } },
          }),
        );
      }
    },
  });
  await go(page, `${A}/curator/hokusai-wave?grades=3-5&step=describe`);
  await page.locator('[data-cu-fold="typed"] summary').click();
  await page
    .locator("[data-cu-typed]")
    .fill(`Behind the boats there is a small mountain ${SECRET}`);
  await page.locator("[data-cu-hear]").click();
  check(
    (await page.locator(".cu-slot.is-unsure").count()) > 0 &&
      (await page.locator(".cu-result").count()) === 0,
    "unclear typed words are marked for the learner, and nothing is drawn yet",
  );
  await shot(page, "typed-768");
  await page
    .locator("[data-cu-typed]")
    .fill("The mountain is behind the boats and looks smaller than the wave.");
  await page.locator("[data-cu-hear]").click();
  check(
    (await page.locator(".cu-slot.is-unsure").count()) === 0 &&
      (await page.locator(".cu-words-en").innerText()).includes("behind the boats"),
    "clear typed words fill the same choices",
  );
  await page.locator("[data-cu-draw]").click();
  await page.waitForSelector(".cu-result");
  const p = await saved(page, "3-5");
  check(
    p.tier === 1 &&
      p.lab.exhibit.done.calm.text === "older exhibit words" &&
      p.lab.curator.works["hokusai-wave"].drawn.a === "mountain",
    "older saved work is kept beside the new work",
  );
  await page.context().close();
}

// ── 4. Teach and at-home pages, shared links without a grade ──────────────────────────────────────────────────────
{
  const page = await open();
  await go(page, `${A}/teach/hokusai-wave`);
  check(
    (await page.locator("[data-ct-link]").inputValue()).endsWith(
      "/art-museum/curator/hokusai-wave?grades=6-8",
    ),
    "the student link needs no login and names the artwork and grade",
  );
  await shot(page, "teach-1440");
  await clean(page, "Teach");
  const ask = await page.locator(".cu-proj-ask").innerText();
  await page.locator('[data-ct-tier][value="1"]').check({ force: true });
  check(
    (await page.locator(".cu-proj-ask").innerText()) === ask,
    "changing the help keeps the question",
  );
  await page.locator('[data-key="next"]').click();
  await page.keyboard.press("ArrowRight");
  check(
    (await page.locator(".cu-proj .cu-kicker").innerText()).startsWith("3 / 5"),
    "the projector moves by button and arrow key",
  );
  await page.emulateMedia({ media: "print" });
  check(
    (await page.locator(".cu-card").isVisible()) &&
      !(await page.locator("[data-ct-proj]").isVisible()),
    "print keeps only the gallery card",
  );
  const pdf = await page.pdf({
    ...(SHOTS ? { path: join(SHOTS, "card.pdf") } : {}),
    format: "Letter",
    margin: { top: "0.5in", bottom: "0.5in", left: "0.5in", right: "0.5in" },
  });
  check(
    (pdf.toString("latin1").match(/\/Type \/Page\b/g) || []).length === 1,
    "the gallery card prints on one page",
  );
  await page.emulateMedia({ media: "screen" });
  await go(page, `${A}/at-home/hokusai-wave`);
  await page.locator('[data-ct-home="text"]').fill(`La ola grande ${SECRET}`);
  await page.reload();
  await page.waitForSelector("[data-ct-home]");
  check(
    (await page.locator('[data-ct-home="text"]').inputValue()).includes(SECRET),
    "family words are kept on the device",
  );
  await shot(page, "home-1440");
  await clean(page, "At home");
  await go(page, `${A}/curator/hokusai-wave`);
  check(
    (await page.locator('[data-cu-step="look"]').count()) === 1,
    "a shared link without a grade opens the challenge",
  );
  await page.context().close();
}

// ── 5. Reflow at every width, in both languages ───────────────────────────────────────────────────────────────────
for (const spanish of [false, true])
  for (const width of [320, 390, 768, 1440]) {
    const page = await open({ width, height: 900, spanish });
    const bad = [];
    for (const path of [
      "?grades=6-8",
      "/curator/hokusai-wave?grades=6-8",
      "/curator/hokusai-wave?grades=6-8&step=describe",
      "/curator/k-farm?grades=1&step=describe",
      "/exhibit?grades=6-8",
      "/teach/hokusai-wave",
      "/at-home/k-farm",
    ]) {
      await go(page, A + path);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (over > 0) bad.push(`${path} +${over}px`);
      const tag = path.replace(/[^a-z0-9]+/gi, "-");
      if ((width === 320 && spanish) || (width === 768 && !spanish))
        await shot(page, `w${width}${spanish ? "es" : "en"}${tag}`);
    }
    check(!bad.length, `${width}px ${spanish ? "ES" : "EN"}: no sideways scroll ${bad.join(", ")}`);
    await page.context().close();
  }

// ── 6. The older museum still answers ─────────────────────────────────────────────────────────────────────────────
{
  const page = await open({ width: 1024 });
  for (const path of [
    "",
    "?grades=2-3",
    "/holo?grades=6-8",
    "/draw?grades=6-8",
    "/artists?grades=6-8",
    "/artists/hokusai-wave?grades=6-8",
    "/exhibit?grades=6-8",
    "/match?grades=K",
    "/hunt?grades=3-5",
    "/chat?grades=6-8",
    "/remix?grades=6-8",
    "/journal?grades=2-3",
  ]) {
    await go(page, A + path);
    check(
      (await page.locator("h1").count()) === 1 && (await page.locator(".cu").count()) === 0,
      `older route still opens: ${path || "/"}`,
    );
  }
  await go(page, "/access-practice-lab/language-museum", "h1");
  check((await page.locator("h1").count()) > 0, "Language Museum still opens");
  await go(page, `${A}/artists/hokusai-wave?grades=6-8&step=ask`);
  check(
    (await page.locator(".mta-drama").count()) === 1,
    "first-person artist lines are labeled as a written scene",
  );
  await shot(page, "masters-ask");
  await page.context().close();
}

// ── 7. Nothing written or recorded left the browser ───────────────────────────────────────────────────────────────
const off = sent.filter((r) => !r.url.startsWith(base) && !/^(data|blob):/.test(r.url));
check(
  !off.length,
  `no request to another host ${[...new Set(off.map((r) => new URL(r.url).host))].join(", ")}`,
);
check(
  !sent.some((r) => (decodeURIComponent(r.url) + r.body).includes(SECRET)),
  `none of ${sent.length} requests carries the learner's words`,
);
check(!sent.some((r) => !["GET", "HEAD"].includes(r.method)), "no request sends anything");

await browser.close();
server.close();
console.log(
  failures.length
    ? `\nart-museum-curator-e2e: ${failures.length} FAILED\n- ${failures.join("\n- ")}`
    : "\nart-museum-curator-e2e: PASS",
);
process.exit(failures.length ? 1 : 0);
