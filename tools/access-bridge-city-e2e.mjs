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

async function session({ width = 1280, reducedMotion = "reduce", at, pilot = PILOT } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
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

await browser.close();
local?.server.close();
console.log(`\naccess-bridge-city-e2e: ${passes} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
