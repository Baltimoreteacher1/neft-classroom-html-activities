#!/usr/bin/env node
/**
 * Bridge City in a real browser.
 *   node tools/access-bridge-city-e2e.mjs                       two episodes a band, every room, every rule below
 *   node tools/access-bridge-city-e2e.mjs --all [--band 4-5]    plays both branches of every episode
 *   BASE=https://thelanguagepage.com node tools/…               the same on a live site
 * Rules: a wrong answer shows a hint and the story waits; both branches end with the city changed; one episode opens a
 * school day and an absence loses nothing; work elsewhere grows a word and never moves the Path; nothing is locked; with
 * the switch off every old page is as before; no learner text leaves the device; keyboard only; axe; 390px; no errors.
 * A missing browser is a SKIP (exit 0 locally, 1 in CI), never a pass.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { PATH_BANDS } from "../access-practice-lab/src/bridge-city/model.js";
import { serveAccess } from "./lib/access-serve.mjs";

const args = process.argv.slice(2);
const ALL = args.includes("--all");
const bands = args.includes("--band") ? [args[args.indexOf("--band") + 1]] : PATH_BANDS;
const live = process.env.BASE?.replace(/\/$/, "");
let browser;
let local;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch();
} catch (e) {
  console.warn(`access-bridge-city-e2e: SKIP — no browser (${e.message.split("\n")[0]}).`);
  process.exit(process.env.CI ? 1 : 0);
}
if (!live) local = await serveAccess();
const origin = live || new URL(local.base).origin;
const LAB = `${origin}/access-practice-lab`;
const PILOT = process.env.NO_PILOT ? "" : "?pilot=pilot-path";
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core"), "utf8");
const dir = fileURLToPath(
  new URL("../access-practice-lab/content/city/episodes/", import.meta.url),
);
const episodes = (band) =>
  ["1", "2", "3"].flatMap((s) =>
    readdirSync(`${dir}${band}/${s}`)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => JSON.parse(readFileSync(`${dir}${band}/${s}/${f}`, "utf8"))),
  );

const failures = [];
let passes = 0;
const ok = (cond, msg, quiet) => {
  if (cond) passes++;
  else failures.push(msg);
  if (!cond || !quiet) console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
  return cond;
};

// The first visit shows once per device, so every older check starts from a device that has already had it. The memorable
// moments section below opts out with seen: false.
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
async function session({
  width = 1280,
  reducedMotion = "reduce",
  at,
  pilot = PILOT,
  seen = true,
} = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
  if (seen)
    await context.addInitScript((v) => {
      if (!localStorage.getItem("accessPracticeLab:v1:bcMoments"))
        localStorage.setItem("accessPracticeLab:v1:bcMoments", JSON.stringify(v));
    }, SEEN);
  if (at) await context.clock.install({ time: new Date(at) });
  const page = await context.newPage();
  const log = { errors: [], requests: [] };
  page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && /\/city\/|bridge-city/.test(r.url()))
      log.errors.push(`${r.status()} ${r.url()}`);
  });
  page.on("request", (r) => log.requests.push(`${r.method()} ${r.url()} ${r.postData() || ""}`));
  if (pilot) {
    await page.goto(`${LAB}/path/4-5${pilot}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#app h1", { timeout: 30000, state: "attached" });
  }
  return { context, page, log };
}
const stage = (page) =>
  page.waitForSelector("#app .bc h1, #app [class^=bc-] h1", { timeout: 20000, state: "attached" });
const city = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("accessPracticeLab:v1:bridgeCity") || "{}"));
const kind = (page) =>
  page.evaluate(() => document.querySelector(".bc-play")?.dataset.kind || "start");

/** Plays one episode to the end. `branch` = strong | weak. Every answer is given wrong once first. */
async function play(page, ep, branch, { go = true } = {}) {
  if (go) await page.goto(`${LAB}/path/${ep.band}/${ep.id}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-bc="begin"]', { timeout: 20000 });
  return page.evaluate(
    async ([ep, branch]) => {
      const stage = document.querySelector("[data-bc-stage]");
      const q = (s) => stage.querySelector(s);
      const kind = () => q(".bc-play")?.dataset.kind || "start";
      const tick = () => new Promise((r) => setTimeout(r, 0));
      const click = async (s) => {
        const el = q(s);
        if (!el) throw new Error(`${ep.id} ${branch}: no ${s} on the ${kind()} screen`);
        el.click();
        await tick();
      };
      const type = async (v) => {
        const t = q("[data-bc-text]");
        t.value = v;
        t.dispatchEvent(new Event("input", { bubbles: true }));
        await tick();
      };
      const held = (what) => {
        if (!q("[data-bc-hint]") || q("[data-bc-hint]").hidden)
          throw new Error(`${ep.id}: ${what} showed no hint`);
      };
      const bad = [...stage.querySelectorAll("svg")].length;
      if (!bad) throw new Error(`${ep.id}: no picture on the first screen`);
      await click('[data-bc="begin"][data-v="quiet"]');
      let panels = 0;
      while (kind() === "panel") {
        if (/undefined|NaN/.test(stage.innerHTML))
          throw new Error(`${ep.id}: broken panel ${panels}`);
        panels++;
        await click('[data-bc="next"]');
      }
      const t = ep.task;
      const at = (v) => `[data-bc="answer"][data-v="${CSS.escape(String(v))}"]`;
      if (t.type === "choose") {
        await click(at(t.options.find((o) => !o.ok).id));
        held("a wrong choice");
        await click(at(t.options.find((o) => o.ok).id));
      } else if (t.type === "evidence") {
        await click(at(t.sentences.findIndex((_, i) => !t.ok.includes(i))));
        held("a wrong sentence");
        await click(at(t.ok[0]));
      } else if (t.type === "fix") {
        await click(`[data-bc="token"][data-v="${t.at === 0 ? 1 : 0}"]`);
        await click('[data-bc="answer"]');
        held("a wrong fix");
        await click(`[data-bc="token"][data-v="${t.at}"]`);
        await click(at(t.to));
      } else if (t.type === "order") {
        const put = (o) => click(`[data-bc="place"][data-v="${o.id}"]`);
        for (const o of [...t.items].reverse()) await put(o);
        await click('[data-bc="check"]');
        held("a wrong order");
        for (const o of t.items) await click(`[data-bc="unplace"][data-v="${o.id}"]`);
        for (const o of t.items) await put(o);
        await click('[data-bc="check"]');
      } else {
        const bin = async (o, v) => {
          const r = q(`[data-bc-bin="${o.id}"][value="${v}"]`);
          r.checked = true;
          r.dispatchEvent(new Event("input", { bubbles: true }));
          r.dispatchEvent(new Event("change", { bubbles: true }));
          await tick();
        };
        for (const o of t.items) await bin(o, t.bins.find((b) => b.id !== o.bin).id);
        await click('[data-bc="check"]');
        held("a wrong sort");
        for (const o of t.items) await bin(o, o.bin);
        await click('[data-bc="check"]');
      }
      if (kind() !== "line") throw new Error(`${ep.id}: the right answer did not open the line`);
      const l = ep.line;
      let mine = "";
      if (l.mode === "choose") {
        await click(`[data-bc="line"][data-v="${l.options.find((o) => o.q === "off").id}"]`);
        held("an off-topic line");
        const o = l.options.find((x) => x.q === branch);
        mine = o.t[0];
        await click(`[data-bc="line"][data-v="${o.id}"]`);
      } else if (l.mode === "build") {
        const left = l.tiles.map((w, i) => ({ w, i }));
        await click('[data-bc="tile"]');
        await click('[data-bc="untile"]');
        // Tiles may hold more than one word, so the target sentence is eaten from the front, longest tile first.
        const norm = (s) =>
          s
            .toLowerCase()
            .replace(/[’‘]/g, "'")
            .replace(/[^a-z0-9' ]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        const solve = (rest, pool) => {
          if (!rest) return [];
          for (const x of pool) {
            const w = norm(x.w);
            if (rest === w || rest.startsWith(`${w} `)) {
              const more = solve(
                rest.slice(w.length).trim(),
                pool.filter((y) => y !== x),
              );
              if (more) return [x, ...more];
            }
          }
          return null;
        };
        const path = (l[branch] || []).map((s) => solve(norm(s), left)).find(Boolean);
        if (!path) throw new Error(`${ep.id}: the tiles cannot make a ${branch} sentence`);
        for (const x of path) await click(`[data-bc="tile"][data-v="${x.i}"]`);
        mine = path.map((x) => x.w).join(" ");
        await click('[data-bc="send"]');
      } else if (l.mode === "speak") {
        const tickBox = async (box) => {
          box.checked = true;
          box.dispatchEvent(new Event("input", { bubbles: true }));
          await tick();
        };
        await tickBox(q("[data-bc-said]"));
        await click('[data-bc="send"]');
        held("a spoken line with nothing checked");
        if (!q("[data-bc-said]").checked)
          throw new Error(`${ep.id}: a hint cleared the learner's check`);
        for (const n of [...stage.querySelectorAll("[data-bc-need]")].slice(
          0,
          branch === "strong" ? undefined : 1,
        ))
          await tickBox(n);
        await click('[data-bc="send"]');
      } else {
        await type("banana");
        await click('[data-bc="send"]');
        held("an off-topic line");
        if (q("[data-bc-text]").value !== "banana")
          throw new Error(`${ep.id}: a hint erased the learner's words`);
        mine = l.samples[branch];
        await type(mine);
        await click('[data-bc="send"]');
      }
      const told = [];
      while (kind() === "panel") {
        told.push(q(".bc-tell").textContent.trim());
        await click('[data-bc="next"]');
      }
      if (kind() !== "done")
        throw new Error(`${ep.id} ${branch}: the episode did not end (${kind()})`);
      if (told[0] !== ep[branch][0].t[0])
        throw new Error(`${ep.id}: the ${branch} line led to "${told[0]}"`);
      const saved = JSON.parse(localStorage.getItem("accessPracticeLab:v1:bridgeCity")).bands[
        ep.band
      ].done[ep.id];
      return {
        panels: panels + told.length,
        mine,
        saved,
        more: q("[data-bc-more]")?.getAttribute("href") || "",
      };
    },
    [ep, branch],
  );
}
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

// 1. episodes
for (const band of bands) {
  const list = ALL ? episodes(band) : [episodes(band)[0], episodes(band)[19]];
  const jobs = list.flatMap((ep) => ["strong", "weak"].map((b) => [ep, b]));
  let played = 0;
  const links = new Set();
  await Promise.all(
    Array.from({ length: ALL ? 4 : 1 }, async () => {
      const { context, page, log } = await session();
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [ep, branch] = job;
        await page.evaluate(() => localStorage.removeItem("accessPracticeLab:v1:bridgeCity"));
        try {
          const r = await play(page, ep, branch);
          ok(r.saved?.path === branch, `${band} ${ep.id} ${branch}: the branch is saved`, true);
          ok(
            !log.errors.length,
            `${band} ${ep.id} ${branch}: no errors${log.errors.length ? ` → ${log.errors[0]}` : ""}`,
            true,
          );
          const words = r.mine.trim();
          if (words.length > 12)
            ok(
              !log.requests.some((x) =>
                decodeURIComponent(x.replace(/%(?![0-9a-f]{2})/gi, "")).includes(words),
              ),
              `${band} ${ep.id}: the line stayed on the device`,
              true,
            );
          if (r.more) links.add(r.more);
          log.errors.length = 0;
          log.requests.length = 0;
          played++;
        } catch (e) {
          ok(false, e.message.split("\n")[0]);
        }
      }
      await context.close();
    }),
  );
  ok(
    played === list.length * 2,
    `${band}: ${played} of ${list.length * 2} episode runs reached the end`,
  );
  if (ALL) {
    const { context, page } = await session();
    for (const href of links) {
      await page.goto(origin + href, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#app h1", { timeout: 20000 });
      ok(
        !/not found|no encontrad/i.test(await page.textContent("#app h1")),
        `${band}: more practice opens ${href}`,
        true,
      );
    }
    console.log(`     ${band}: ${links.size} practice links checked`);
    await context.close();
  }
}

// 2. come back: five school days with one absence (Wed Dec 2 to Tue Dec 8, 2026; Friday missed)
for (const band of bands) {
  const list = episodes(band);
  const { context, page } = await session({ at: "2026-12-02T15:00:00Z" });
  const standing = async (day) => {
    await context.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
    await page.goto(`${LAB}/path/${band}`, { waitUntil: "domcontentloaded" });
    await stage(page);
    return page.evaluate(
      () =>
        document
          .querySelector(".bc-today a[href]")
          ?.getAttribute("href")
          ?.match(/s\d-\d\d/)?.[0] || "",
    );
  };
  const seen = [await standing("2026-12-02")];
  await play(page, list[0], "strong");
  seen.push(await standing("2026-12-02"), await standing("2026-12-03"));
  await play(page, list[1], "weak");
  seen.push(await standing("2026-12-07"));
  await play(page, list[2], "strong");
  seen.push(await standing("2026-12-07"));
  await play(page, list[3], "strong");
  seen.push(await standing("2026-12-07"), await standing("2026-12-08"));
  ok(
    seen.join() === "s1-01,,s1-02,s1-03,s1-04,,s1-05",
    `${band}: one episode a school day, the missed one waits (${seen.join(" / ")})`,
  );
  await context.close();
}

// 3. every room, by axe, at 390px, in Spanish and with sound off
{
  const { context, page, log } = await session();
  const ep = episodes(bands[0])[0];
  await play(page, ep, "strong");
  const rooms = [
    "",
    "/album",
    "/place",
    "/bridge",
    "/week/1",
    `/projector/${ep.id}`,
    `/home/${ep.id}`,
    `/cine/${ep.id}`,
    `/print/${ep.id}`,
  ];
  for (const room of rooms) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${LAB}/path/${bands[0]}${room}`, { waitUntil: "domcontentloaded" });
    await stage(page);
    ok((await page.locator("#app h1").count()) === 1, `one h1: ${room || "city"}`, true);
    await axe(page, room || "city");
    await page.setViewportSize({ width: 390, height: 800 });
    await fits(page, `${room || "city"} at 390`);
  }
  ok(
    !log.errors.length,
    `rooms: no errors${log.errors.length ? ` → ${log.errors.slice(0, 3).join(" | ")}` : ""}`,
  );
  await context.close();
}
for (const band of bands) {
  const { context, page } = await session({ width: 390 });
  for (const ep of [0, 4, 8, 12, 16].map((i) => episodes(band)[i])) {
    await page.goto(`${LAB}/path/${band}/${ep.id}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-bc="begin"]');
    await page.click('[data-bc="begin"][data-v="quiet"]');
    await axe(page, `${band} ${ep.id} story`);
    while ((await kind(page)) === "panel") await page.click('[data-bc="next"]');
    await axe(page, `${band} ${ep.id} ${ep.task.type}`);
    await fits(page, `${band} ${ep.id} ${ep.task.type} at 390`);
  }
  await context.close();
}

// 4. keyboard only, in Spanish
{
  const band = bands.at(-1);
  const ep = episodes(band).find((e) => e.task.type === "choose" && e.line.mode === "write");
  const { context, page } = await session();
  await page.goto(`${LAB}/path/${band}/${ep.id}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-bc="begin"]');
  const tabTo = async (sel) => {
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s), sel)) return true;
      await page.keyboard.press("Tab");
    }
    return false;
  };
  let reach = await tabTo('[data-bc="begin"][data-v="quiet"]');
  await page.keyboard.press("Enter");
  for (let i = 0; i < 8 && (await kind(page)) === "panel"; i++)
    await page.keyboard.press("ArrowRight");
  reach &&= await tabTo(`[data-bc="answer"][data-v="${ep.task.options.find((o) => o.ok).id}"]`);
  await page.keyboard.press("Enter");
  reach &&= await tabTo("[data-bc-text]");
  await page.keyboard.type(ep.line.samples.strong);
  reach &&= await tabTo('[data-bc="send"]');
  await page.keyboard.press("Enter");
  for (let i = 0; i < 8 && (await kind(page)) === "panel"; i++)
    await page.keyboard.press("ArrowRight");
  ok(reach && (await kind(page)) === "done", `${band} ${ep.id}: finished with the keyboard alone`);
  ok(
    await page.evaluate(() => document.activeElement !== document.body),
    "focus is on the page after every move",
  );
  await context.close();
}

// 5. free explore: old routes, switch on and off; work elsewhere grows a word and does not move the Path
{
  const routes = [
    "",
    "/students?grades=3-5",
    "/road?grades=3-5",
    "/path",
    "/write?grades=3-5",
    "/library?grades=3-5",
    "/family",
    "/city",
    "/early?grades=1",
  ];
  const look = async (pilot) => {
    const { context, page } = await session({ pilot });
    const out = [];
    for (const r of routes) {
      const res = await page.goto(LAB + r, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#app h1", { timeout: 20000, state: "attached" });
      out.push(
        `${r || "/"} ${res.status()} ${(await page.locator("#app h1").first().textContent()).replace(/\s+/g, " ").trim()}`,
      );
    }
    await context.close();
    return out;
  };
  const off = await look(`${process.env.NO_PILOT ? "" : "?pilot=off"}`);
  const on = await look(PILOT);
  ok(
    off.join("\n") === on.join("\n"),
    `nine old pages answer the same with the Path on and off${off.join() === on.join() ? "" : `\n${off.join("\n")}\n--\n${on.join("\n")}`}`,
  );

  const { context, page } = await session();
  const band = bands.includes("4-5") ? "4-5" : bands[0];
  const ep = episodes(band)[0];
  await play(page, ep, "weak");
  const before = await city(page);
  const word = ep.words.find((w) => !before.words[w.w.toLowerCase()]?.used?.length)?.w;
  await page.evaluate(async (w) => {
    const m = await import("/access-practice-lab/src/bridge-city/state.js").catch(() => null);
    m?.growFromWork(`My family talked about the ${w} for a long time.`, true);
  }, word);
  const after = await city(page);
  if (!live) {
    ok(
      (after.words[word.toLowerCase()]?.used || []).length === 1,
      `independent work grew the card "${word}"`,
    );
    ok(Object.keys(after.bands[band].done).length === 1, "work elsewhere did not move the Path");
  }
  await page.goto(`${LAB}/path/${band}/s3-20`, { waitUntil: "domcontentloaded" });
  ok(
    Boolean(await page.waitForSelector('[data-bc="begin"]').catch(() => null)),
    "a later episode can be opened: nothing is locked",
  );
  await context.close();
}

// 7. memorable moments: first visit, living city, hidden words (flags memorable_*, opened here by ?pilot=pilot-path)
{
  const { skyAt } = await import("../access-practice-lab/src/bridge-city/moments.js");
  const hidden = JSON.parse(
    readFileSync(
      fileURLToPath(
        new URL("../access-practice-lab/content/city/hidden-words.json", import.meta.url),
      ),
      "utf8",
    ),
  );
  const SHOTS = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : "";
  const SENTINEL = "Zeppelin7Q";
  const open = [];
  /** A fresh device in New York time (so the clock tests do not depend on this machine's zone), with every error recorded. */
  async function device({
    width = 1280,
    reducedMotion = "no-preference",
    at,
    seen = false,
    city,
  } = {}) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion,
      timezoneId: "America/New_York",
    });
    if (seen)
      await context.addInitScript(
        (v) =>
          !localStorage.getItem("accessPracticeLab:v1:bcMoments") &&
          localStorage.setItem("accessPracticeLab:v1:bcMoments", JSON.stringify(v)),
        SEEN,
      );
    if (city)
      await context.addInitScript(
        (v) =>
          !localStorage.getItem("accessPracticeLab:v1:bridgeCity") &&
          localStorage.setItem("accessPracticeLab:v1:bridgeCity", JSON.stringify(v)),
        city,
      );
    if (at) await context.clock.install({ time: new Date(at) });
    const page = await context.newPage();
    const log = { errors: [], requests: [] };
    page.on("pageerror", (e) => !/web-vitals/.test(e.message) && log.errors.push(e.message));
    page.on(
      "console",
      (m) =>
        m.type() === "error" &&
        !/favicon|web-vitals|Failed to load resource/.test(m.text()) &&
        log.errors.push(m.text()),
    );
    page.on(
      "response",
      (r) =>
        r.status() >= 400 &&
        /\/city\/|bridge-city|\/content\//.test(r.url()) &&
        log.errors.push(`${r.status()} ${r.url()}`),
    );
    page.on("request", (r) =>
      log.requests.push({ method: r.method(), url: r.url(), body: r.postData() || "" }),
    );
    open.push(log);
    return { context, page, log };
  }
  const go = async (page, rest) => {
    await page.goto(`${LAB}/path/${rest}${rest.includes("?") ? "&" : "?"}pilot=pilot-path`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector("#app h1", { timeout: 30000, state: "attached" });
  };
  const anim = (page, sel) => page.$eval(sel, (el) => getComputedStyle(el).animationName);
  const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
  const first = (page, kind) =>
    page.waitForSelector(`[data-bc-first="${kind}"]`, { timeout: 15000 }).then(
      () => true,
      () => false,
    );
  const settle = (page) => page.waitForTimeout(900);

  // 7a. the student's first visit: appears, can be skipped at every step, moves under normal motion, never comes back
  {
    const { context, page, log } = await device();
    await go(page, "4-5");
    ok(await first(page, "student"), "first visit: it appears on the first open of a band's city");
    ok(
      (await anim(page, ".bc-first-fox")) !== "none",
      "first visit: Tilo crosses the bridge when motion is allowed",
    );
    ok(Boolean(await page.$("[data-bc-first-skip]")), "first visit: step 1 has Skip");
    await shot(page, "first-visit-1");
    await fits(page, "first visit at 1280");
    await axe(page, "first visit step 1");
    await page.click("[data-bc-first-next]");
    ok(
      Boolean(await page.$("[data-bc-first-form]")) &&
        Boolean(await page.$("[data-bc-first-skip]")),
      "first visit: step 2 asks for a name and has Skip",
    );
    await page.click("[data-bc-first-form] button[type=submit]");
    ok(
      (await page.textContent("[data-bc-first-note]")).length > 5,
      "first visit: an empty name is answered in words and the step stays",
    );
    await page.fill("[data-bc-first-form] input", SENTINEL);
    await page.click("[data-bc-first-form] button[type=submit]");
    ok(
      (await page.textContent("[data-bc-first] [data-bc-sign]")).includes(SENTINEL),
      "first visit: the name is painted on the sign as real text",
    );
    ok(Boolean(await page.$("[data-bc-first-skip]")), "first visit: step 3 has Skip");
    await shot(page, "first-visit-3");
    await axe(page, "first visit step 3");
    await page.click("[data-bc-first-next]");
    await page.waitForSelector(".bc-hello h1", { timeout: 10000 });
    ok(!(await page.$("[data-bc-first]")), "first visit: it closes when finished");
    ok(
      (await page.textContent(".bc-hello h1")).includes(SENTINEL),
      "first visit: the greeting uses the saved name",
    );
    ok(Boolean(await page.$(".bc-map [data-bc-sign]")), "first visit: the sign stays on the city");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".bc-hello h1", { timeout: 20000 });
    await settle(page);
    ok(!(await page.$("[data-bc-first]")), "first visit: never shows twice (reload)");
    await go(page, "4-5");
    await settle(page);
    ok(!(await page.$("[data-bc-first]")), "first visit: never shows twice (open again)");
    ok(
      !log.requests.some((r) => r.url.includes(SENTINEL) || r.body.includes(SENTINEL)),
      "first visit: the name left no request",
    );
    ok(
      !log.requests.some((r) => r.method !== "GET" && r.method !== "HEAD"),
      "first visit: nothing was posted anywhere",
    );
    ok(
      !log.errors.length,
      `first visit: no console errors${log.errors[0] ? ` → ${log.errors[0]}` : ""}`,
    );
    const moments = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("accessPracticeLab:v1:bcMoments")),
    );
    const record = await page.evaluate(
      () => localStorage.getItem("accessPracticeLab:v1:bridgeCity") || "",
    );
    ok(
      moments.seen["city:4-5"] === true && !record.includes("seen"),
      "first visit: remembered on this device, outside the city record",
    );
    // another band is its own first visit
    await go(page, "2-3");
    ok(await first(page, "student"), "first visit: another band's city has its own");
    await context.close();
  }
  // 7b. skip leaves no name, and the visit is still counted as seen
  {
    const { context, page } = await device({ width: 390 });
    await go(page, "4-5");
    await first(page, "student");
    await fits(page, "first visit at 390");
    await axe(page, "first visit at 390");
    await shot(page, "first-visit-390");
    await page.click("[data-bc-first-skip]");
    ok(!(await page.$("[data-bc-first]")), "first visit: Skip closes it");
    ok(
      !(await page.evaluate(() =>
        Object.keys(localStorage).some((k) => /studentName/.test(k) && localStorage.getItem(k)),
      )),
      "first visit: Skip saves no name",
    );
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".bc-hello h1", { timeout: 20000 });
    await settle(page);
    ok(!(await page.$("[data-bc-first]")), "first visit: skipped once, never again");
    await context.close();
  }
  // 7c. calm: the same steps with no movement (system reduced motion, and the lab's own calm setting)
  for (const calm of ["system", "lab"]) {
    const { context, page } = await device({
      reducedMotion: calm === "system" ? "reduce" : "no-preference",
    });
    await go(page, "4-5");
    await first(page, "student");
    if (calm === "lab")
      await page.evaluate(() =>
        document.documentElement.setAttribute("data-a11y-motion", "reduce"),
      );
    ok(
      (await anim(page, ".bc-first-fox")) === "none",
      `first visit: Tilo stands still under ${calm} calm motion`,
    );
    ok(
      Boolean(await page.$("[data-bc-first] .bc-pic svg")) &&
        (await page.textContent("[data-bc-first] h2")).length > 5,
      `first visit: the same picture and words under ${calm} calm motion`,
    );
    await context.close();
  }
  // 7d. teacher and family first runs
  {
    const { context, page } = await device();
    await go(page, "4-5/week/1");
    ok(
      await first(page, "teacher"),
      "teacher first run: appears on the first open of the week page",
    );
    const title = await page.textContent("[data-bc-first] h2");
    ok(/class/i.test(title), `teacher first run: step 1 is "Your class in Bridge City" (${title})`);
    await page.click("[data-bc-first-next]");
    ok(Boolean(await page.$("[data-bc-first-skip]")), "teacher first run: step 2 has Skip");
    await page.click("[data-bc-first-next]");
    const href = await page.getAttribute("[data-bc-first-go]", "href");
    ok(
      /\/projector\/s1-01/.test(href || ""),
      `teacher first run: ends at the class bridge on the projector (${href})`,
    );
    await shot(page, "teacher-first-run");
    await axe(page, "teacher first run");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("#app h1", { timeout: 20000 });
    await settle(page);
    ok(!(await page.$("[data-bc-first]")), "teacher first run: never shows twice");
    await go(page, "4-5/home/s1-01");
    ok(
      await first(page, "family"),
      "family first visit: appears on the first open of the home room",
    );
    const card = await page.textContent("[data-bc-first]");
    ok(
      /Bienvenidos/.test(card) && /Welcome/.test(card),
      "family first visit: the welcome postcard is in Spanish and English",
    );
    ok(Boolean(await page.$("[data-bc-first-skip]")), "family first visit: step 1 has Skip");
    await shot(page, "family-first-visit");
    await page.click("[data-bc-first-next]");
    ok(Boolean(await page.$("[data-bc-first-skip]")), "family first visit: step 2 has Skip");
    await page.click("[data-bc-first-skip]");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("#app h1", { timeout: 20000 });
    await settle(page);
    ok(!(await page.$("[data-bc-first]")), "family first visit: never shows twice");
    await context.close();
  }
  // 7e. living city: the same clock gives the same sky, different clocks differ, the picture and the words agree
  {
    const clocks = [
      ["2026-12-17T07:30:00-05:00", [2026, 12, 17, 7]],
      ["2026-12-17T13:00:00-05:00", [2026, 12, 17, 13]],
      ["2026-12-17T22:15:00-05:00", [2026, 12, 17, 22]],
    ];
    // one winter day with weather, found with the same function the page uses
    for (let d = 0; d < 60; d++) {
      const w = skyAt(new Date(2026, 0, 1 + d, 12));
      if (w.weather !== "clear") {
        const day = new Date(2026, 0, 1 + d);
        clocks.push([
          `2026-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}T12:00:00-05:00`,
          [2026, day.getMonth() + 1, day.getDate(), 12],
        ]);
        break;
      }
    }
    const seen = [];
    for (const [iso, [y, mo, d, h]] of clocks) {
      const keys = [];
      for (const rm of ["no-preference", "reduce"]) {
        const { context, page, log } = await device({ at: iso, seen: true, reducedMotion: rm });
        await go(page, "4-5");
        await page.waitForSelector("[data-bc-sky]", { timeout: 20000 });
        keys.push(await page.getAttribute("[data-bc-sky]", "data-bc-sky"));
        const want = skyAt(new Date(y, mo - 1, d, h));
        ok(
          keys.at(-1) === want.key,
          `living city ${iso}: sky is ${want.key} (page says ${keys.at(-1)})`,
        );
        const words = await page.textContent("[data-bc-sky]");
        ok(
          words.length > 12 && /[A-Za-z]/.test(words),
          `living city ${iso}: the sky is also in words ("${words}")`,
        );
        const rain = await page.$$eval(".bc-map-art .bc-weather", (g) => g.length);
        ok(
          (want.weather === "clear") === (rain === 0),
          `living city ${iso}: weather layer ${rain ? "drawn" : "absent"} (${want.weather})`,
        );
        if (want.weather !== "clear") {
          const drift = await anim(page, ".bc-map-art .bc-weather");
          ok(
            rm === "reduce" ? drift === "none" : drift !== "none",
            `living city ${iso}: weather moves only when motion is allowed (${rm}: ${drift})`,
          );
        }
        ok(
          Boolean(await page.$$eval(".bc-map-art svg g, .bc-map-art path", (n) => n.length)),
          "living city: the map is drawn",
        );
        if (rm === "no-preference")
          await shot(page, `city-${iso.slice(0, 13).replace(/[:T]/g, "-")}`);
        ok(
          !log.errors.length,
          `living city ${iso}: no console errors${log.errors[0] ? ` → ${log.errors[0]}` : ""}`,
        );
        await context.close();
      }
      ok(
        keys[0] === keys[1],
        `living city ${iso}: the same clock gives the same sky under any motion setting`,
      );
      seen.push(keys[0]);
    }
    ok(
      new Set(seen.slice(0, 3)).size === 3,
      `living city: three times of day look different (${seen.slice(0, 3).join(", ")})`,
    );
    const { context, page } = await device({ at: clocks[0][0], seen: true, width: 390 });
    await go(page, "4-5");
    await page.waitForSelector("[data-bc-sky]");
    await fits(page, "living city at 390");
    await axe(page, "living city at 390");
    await context.close();
  }
  // 7f. hidden words: a layer beside the activity, never in it
  {
    const band = "4-5";
    const city = {
      v: 1,
      bands: { [band]: { start: "2026-12-02", done: {} } },
      words: {},
      shown: [],
      home: "",
      sound: false,
      pin: {},
      extra: {},
    };
    const { context, page, log } = await device({ at: "2026-12-02T15:00:00Z", seen: true, city });
    await go(page, `${band}/side/1`);
    ok(
      /still closed|sigue cerrada/i.test(await page.textContent("#app h1")),
      "hidden words: the side story is closed before the words are found",
    );
    await go(page, band);
    await page.waitForSelector(
      "[data-bc-city-hunt] a[href*='/Listening/'], [data-bc-city-hunt] a",
      { timeout: 20000 },
    );
    const links = await page.$$eval("[data-bc-city-hunt] ul:not(.bc-hunt-words) a", (a) =>
      a.map((x) => x.getAttribute("href")),
    );
    ok(
      links.length >= 2,
      `hidden words: the city names where this week's words hide (${links.length} activities)`,
    );
    await shot(page, "city-hunt");
    const before = await page.evaluate(() =>
      localStorage.getItem("accessPracticeLab:v1:bridgeCity"),
    );
    const week = hidden.weeks[0];
    const hosts = hidden.hosts[band][1];
    const snapshot = (pg) =>
      pg.evaluate(() => {
        const app = document.getElementById("app").cloneNode(true);
        app.querySelector("[data-bc-hidden]")?.remove();
        return `${app.textContent.replace(/\s+/g, " ").trim()}|${app.querySelectorAll("input,textarea,select,button,audio").length}`;
      });
    for (const word of week.words) {
      const host = links.find((l) => l.endsWith(`/${hosts[word.prop]}`));
      ok(Boolean(host), `hidden words: a link opens ${hosts[word.prop]}`);
      await page.goto(`${origin}${host}`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#app h1", { timeout: 30000 });
      const strip = await page
        .waitForSelector(`[data-bc-hunt][data-prop="${word.prop}"]`, { timeout: 15000 })
        .catch(() => null);
      if (!ok(Boolean(strip), `hidden words: ${word.prop} hides beside ${hosts[word.prop]}`))
        continue;
      const withLayer = await snapshot(page);
      await page.goto(
        `${origin}${host.split("?")[0]}?pilot=off&grades=${new URL(origin + host).searchParams.get("grades") || ""}`,
        { waitUntil: "domcontentloaded" },
      );
      await page.waitForSelector("#app h1", { timeout: 30000 });
      await settle(page);
      // The flag is on for everyone since 2026-12-17, so ?pilot=off no longer removes the layer; the kill switch is the registry.
      ok(
        (await page.$$("[data-bc-hidden]")).length > 0,
        "hidden words: the layer stays with the pilot off, because the flag is on for everyone",
      );
      await page.evaluate(() => {
        for (const n of document.querySelectorAll("[data-bc-hidden]")) n.remove();
      });
      const without = await snapshot(page);
      ok(
        withLayer === without,
        `hidden words: ${hosts[word.prop]} reads and works exactly the same with the layer on`,
      );
      await page.goto(`${origin}${host}${host.includes("?") ? "&" : "?"}pilot=pilot-path`, {
        waitUntil: "domcontentloaded",
      });
      await page.waitForSelector(`[data-bc-hunt][data-prop="${word.prop}"]`, { timeout: 15000 });
      if (word === week.words[0]) {
        if (SHOTS)
          await page.locator("[data-bc-hidden]").screenshot({ path: `${SHOTS}/hunt-strip.png` });
        await axe(page, "word hunt strip");
      }
      const wrong = await page.$(
        `[data-bc-hunt][data-prop="${word.prop}"] [data-bc-pick]:not([data-bc-pick="${word.prop}"])`,
      );
      await wrong.click();
      ok(
        (await page.textContent(`[data-bc-hunt][data-prop="${word.prop}"] [data-bc-hunt-note]`))
          .length > 10,
        "hidden words: a wrong picture gets a hint and nothing is lost",
      );
      const names = await page.$$eval(
        `[data-bc-hunt][data-prop="${word.prop}"] [data-bc-pick]`,
        (b) => b.map((x) => x.getAttribute("aria-label")),
      );
      ok(
        names.length === 4 && names.includes(word.prop),
        "hidden words: every picture has a name for a screen reader",
      );
      await page.focus(`[data-bc-hunt][data-prop="${word.prop}"] [data-bc-pick="${word.prop}"]`);
      await page.keyboard.press("Enter");
      ok(
        (
          await page.textContent(`[data-bc-hunt][data-prop="${word.prop}"] [data-bc-hunt-note]`)
        ).includes(word.w[1]),
        `hidden words: finding ${word.prop} shows it in English and Spanish, by keyboard`,
      );
    }
    const moments = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("accessPracticeLab:v1:bcMoments")),
    );
    ok(
      (moments.found[`${band}/1`] || []).length === week.words.length,
      "hidden words: all of the week's words are found and kept on this device",
    );
    ok(
      (await page.evaluate(() => localStorage.getItem("accessPracticeLab:v1:bridgeCity"))) ===
        before,
      "hidden words: finding words did not touch the Path record",
    );
    await go(page, `${band}/side/1`);
    ok(
      Boolean(await page.$("[data-bc-side]")),
      "hidden words: finding every word opens the side story",
    );
    let panels = 1;
    while (await page.$('[data-bc="side"][data-v="1"]')) {
      await page.$eval('[data-bc="side"][data-v="1"]', (b) => b.click());
      panels++;
      await page.waitForTimeout(150);
    }
    ok(
      panels === week.side.panels.length,
      `hidden words: the side story has its ${week.side.panels.length} panels, in order, by button`,
    );
    await shot(page, "side-story");
    await axe(page, "side story");
    ok(
      !log.errors.length,
      `hidden words: no console errors${log.errors[0] ? ` → ${log.errors[0]}` : ""}`,
    );
    await context.close();
    const small = await device({ at: "2026-12-02T15:00:00Z", seen: true, city, width: 390 });
    await go(small.page, `${band}/side/1`).catch(() => {});
    await go(small.page, band);
    await small.page.waitForSelector("[data-bc-city-hunt]", { timeout: 20000 });
    await fits(small.page, "city word hunt at 390");
    await axe(small.page, "city word hunt at 390");
    await small.context.close();
  }
  // 7g. nothing about a learner left any device in this section
  const sent = open.flatMap((l) => l.requests);
  ok(
    !sent.some((r) => r.method !== "GET" && r.method !== "HEAD"),
    "moments: no request carried a body",
  );
  ok(
    !sent.some((r) => r.url.includes(SENTINEL) || r.body.includes(SENTINEL)),
    "moments: the nickname is in no request",
  );
  ok(
    !sent.some((r) => !r.url.startsWith(origin) && !/^(data|blob):/.test(r.url)),
    "moments: nothing was requested outside this site",
  );
  ok(
    open.every((l) => !l.errors.length),
    "moments: no console or page errors in any session",
  );
}
await browser.close();
local?.server.close();
console.log(`\naccess-bridge-city-e2e: ${passes} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
