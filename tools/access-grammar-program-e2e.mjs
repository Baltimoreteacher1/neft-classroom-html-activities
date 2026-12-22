// Plays the grammar program in a real browser: every step of a lesson, with the keyboard, wrong answers and help,
// then saved work, the review, the hub, the Writing room card, axe and phone width.
//   node tools/access-grammar-program-e2e.mjs          three lessons (K, 4, 8)
//   node tools/access-grammar-program-e2e.mjs --all    all 72 lessons, start to finish
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import * as m from "../access-practice-lab/src/grammar/model.js";
import { readingOf } from "../access-practice-lab/src/grammar/workshop.js";
import { serveAccess } from "./lib/access-serve.mjs";

const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const LAB = new URL("../access-practice-lab/", import.meta.url);
const grades = m.GRADES.map((g) => ({
  ...g,
  lessons: JSON.parse(readFileSync(new URL(`content/grammar/program/${g.file}.json`, LAB), "utf8"))
    .grades[g.key],
}));
const all = process.argv.includes("--all");
const server = await serveAccess();
const browser = await chromium.launch();
const errors = [];
const open = async (path, { width = 1280, lang = "en", level = "l3_4" } = {}) => {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  await context.addInitScript((lv) => {
    if (!localStorage.getItem("lp:my-level")) localStorage.setItem("lp:my-level", lv);
  }, level);
  const page = await context.newPage();
  // The raw-source server cannot resolve the bare "web-vitals" import that the build bundles; nothing else is excused.
  page.on("pageerror", (e) => /web-vitals/.test(e.message) || errors.push(`${path}: ${e.message}`));
  await page.goto(
    `${server.base}/access-practice-lab/${path}${path.includes("?") ? "&" : "?"}lang=${lang}`,
  );
  await page.waitForSelector("h1");
  return page;
};
const axe = async (page, at) => {
  // Start each document audit at a consistent scroll position. The sticky site
  // header can intersect a sliver of any control during a scroll.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.evaluate(AXE);
  const bad = await page.evaluate(async () =>
    (
      await window.axe.run("#app", { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })
    ).violations.map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary}`),
  );
  assert.deepEqual(bad, [], `${at}: axe`);
};
const noOverflow = async (page, at) =>
  assert.ok(
    (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0,
    `${at}: scrolls sideways`,
  );

const press = async (page, sel, key) => {
  if (!key) return page.click(sel);
  await page.focus(sel);
  await page.keyboard.press("Enter");
};
/** Answer whatever activity is on screen. `key` uses the keyboard only. */
async function solve(page, lesson, id, key, last = true) {
  const a = m.activitiesOf(lesson).find((x) => x.id === id);
  if (a.type === "scene") await press(page, '[data-ga-scene="0"]', key);
  else if (a.type === "make") {
    const p = m.parseMake(a.raw);
    for (const sel of p.ok.slice(1, p.goal + 1)) {
      for (const [k, i] of sel.entries()) await press(page, `[data-ga-sel="${k}:${i}"]`, key);
      await press(page, "[data-ga-check]", key);
    }
  } else if (a.type === "sort") {
    const cards = m.sortCards(lesson);
    for (let i = m.SORT_SHOWN; i < cards.length; i += 1) {
      const t = await page.textContent(".gp-sort-card strong");
      await press(page, `[data-ga-bin="${cards.find((c) => c.t === t).bin}"]`, key);
    }
  } else if (a.type === "tap") {
    for (const [i, w] of m.parseTap(a.raw).words.entries())
      if (w.on) await press(page, `[data-ga-tap="${i}"]`, key);
  } else if (a.type === "build") {
    for (const i of m.parseBuild(a.raw).words.keys()) await press(page, `[data-ga-in="${i}"]`, key);
    await press(page, "[data-ga-check]", key);
  } else if (a.type === "mark") {
    for (const [i, w] of m.parseMark(a.raw, a.set).words.entries())
      if (w.mark) {
        if (await page.$(`[data-ga-tool="${w.mark}"]`))
          await press(page, `[data-ga-tool="${w.mark}"]`, key);
        await press(page, `[data-ga-gap="${i}"]`, key);
      }
    await press(page, "[data-ga-check]", key);
  } else if (a.type === "pick") await press(page, '[data-ga-pick="0"]', key);
  else {
    if (await page.$('[data-ga-find][data-bad="1"]'))
      await press(page, '[data-ga-find][data-bad="1"]', key);
    await press(page, '[data-ga-fix="0"]', key);
  }
  // The last item of a round ends on Next. After any other item the next one is already open, and focus is in it.
  if (!last) {
    assert.notEqual(
      await page.getAttribute("[data-ga]", "data-ga"),
      id,
      `${lesson.id}/${id}: the right answer was refused`,
    );
    assert.ok(
      await page.evaluate(() => document.activeElement?.closest(".gp-open")),
      `${lesson.id}/${id}: focus left the activity`,
    );
    return;
  }
  assert.equal(
    await page.getAttribute(".ak-feedback", "data-fb-status"),
    "right",
    `${lesson.id}/${id}: the right answer was refused`,
  );
  assert.ok(
    await page.evaluate(() => document.activeElement?.matches("[data-gp-next]")),
    `${lesson.id}/${id}: focus is not on Next`,
  );
}
async function solveRound(page, lesson, round, key) {
  for (const a of round.items) await solve(page, lesson, a.id, key, a === round.items.at(-1));
}
async function playWorkshop(page, lesson, { key, check }) {
  const tab = (id) => `#gp-tab-${id}`;
  const option = (id) => `[data-gp-workshop="${id}"]`;
  if (key) {
    await page.focus(tab("learn"));
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(() => document.activeElement.id), "gp-tab-explore");
    assert.equal(await page.getAttribute(tab("learn"), "aria-selected"), "true");
    await page.keyboard.press("Enter");
  } else await page.click(".gp-learn [data-gp-open=explore]");
  assert.equal(await page.getAttribute("#gpPanel", "aria-labelledby"), "gp-tab-explore");
  for (const i of lesson.flip.l.keys()) await press(page, `[data-gp-flip="${i}"]`, key);
  await press(page, ".gp-compare summary", key);
  assert.equal(await page.locator(".gp-compare[open] dd").count(), lesson.flip.r.length * 2);
  if (check) await axe(page, "explore");
  await press(page, "[data-gp-open=read]", key);
  if (check) {
    await page.reload();
    await page.waitForSelector("#gpPanel[aria-labelledby=gp-tab-read]");
    await axe(page, "read");
    await noOverflow(page, "read");
    await press(page, option("read-check"), key);
    await page.waitForSelector(".gp-workshop-feedback.is-retry");
  }
  const { words } = readingOf(lesson);
  for (const [index, word] of words.entries()) {
    if (word.on) await press(page, option(`word-${index}`), key);
  }
  await press(page, option("read-check"), key);
  await page.waitForSelector(".gp-workshop-feedback.is-right");
  if (key) {
    await page.focus(tab("read"));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
  } else await page.click(tab("game"));
  if (check) {
    await axe(page, "game");
    await noOverflow(page, "game");
    await page.locator("[data-gp-workshop^=edit-]:not([data-gp-workshop=edit-0])").first().click();
    await page.waitForSelector(".gp-workshop-feedback.is-retry");
  }
  for (const _ of lesson.pick) {
    await press(page, option("edit-0"), key);
    await press(page, option("game-next"), key);
  }
  assert.equal(await page.locator(".gp-workshop-copy li").count(), lesson.pick.length);
  await press(page, option("game-replay"), key);
  assert.equal(await page.locator(".gp-workshop-progress progress").getAttribute("value"), "0");
  if (check) await axe(page, "game replay");
  await page.click(tab("practice"));
}

async function play(page, g, lesson, { key = false, check = false } = {}) {
  const at = `${g.key}/${lesson.id}`;
  if (check) {
    await axe(page, `${at} learn`);
    assert.equal(
      await page.locator(".dl-page").count(),
      0,
      `${at}: use the lesson's own workbook shelf`,
    );
    for (const ext of ["pdf", "docx"]) {
      const href = await page.locator(`.gp-workbook a[href$=".${ext}"]`).getAttribute("href");
      const file = await page.request.get(
        href.startsWith("/") ? new URL(href, page.url()).href : href,
      );
      assert.equal(file.status(), 200, `${at}: ${ext} download`);
      const magic = ext === "pdf" ? "%PDF-" : "PK";
      assert.equal(
        (await file.body()).subarray(0, magic.length).toString(),
        magic,
        `${at}: ${ext} payload`,
      );
    }
  }
  await playWorkshop(page, lesson, { key, check });
  for (const r of m.roundsOf(lesson)) {
    assert.equal(await page.getAttribute("[data-ga]", "data-ga"), r.items[0].id, at);
    if (check) await axe(page, `${at} ${r.id}`);
    await solveRound(page, lesson, r, key);
    if (check) {
      await axe(page, `${at} ${r.id} answered`);
      await noOverflow(page, `${at} ${r.id}`);
    }
    await press(page, "[data-gp-next]", key);
  }
  await page.fill("#gpText", "i like cats");
  await press(page, "[data-gp-write-check]", key);
  assert.equal(
    await page.getAttribute(".ak-feedback", "data-fb-status"),
    "notyet",
    `${at}: form checks`,
  );
  await page.fill("#gpText", lesson.write.m);
  await press(page, "[data-gp-write-check]", key);
  assert.equal(
    await page.getAttribute(".ak-feedback", "data-fb-status"),
    "right",
    `${at}: the model must pass its own check`,
  );
  if (check) await axe(page, `${at} write`);
  await press(page, "[data-gp-finish]", key);
  await page.waitForSelector(".gp-done");
  if (check) await axe(page, `${at} done`);
}

try {
  if (all) {
    for (const g of grades)
      for (const lesson of g.lessons) {
        const page = await open(`grammar/grade-${g.id}/${lesson.id}?grades=${g.picker}`, {
          width: 390,
          lang: "bi",
        });
        await noOverflow(page, `${g.key}/${lesson.id}`);
        await play(page, g, lesson, {});
        await page.context().close();
      }
    console.log("all 72 lessons play to the end at 390px, English + Spanish");
  } else {
    for (const [gi, li, o] of [
      [0, 2, { width: 390, lang: "bi" }],
      [4, 5, { width: 320 }],
      [8, 6, { lang: "es", level: "l5_6" }],
    ]) {
      const g = grades[gi];
      const page = await open(`grammar/grade-${g.id}/${g.lessons[li].id}?grades=${g.picker}`, o);
      await play(page, g, g.lessons[li], { key: gi === 4, check: true });
      const first = await page.evaluate(
        () => JSON.parse(localStorage.getItem("accessPracticeLab:v1:grammar-program")).lessons,
      );
      const rec = Object.values(first)[0];
      assert.ok(
        rec.done && Object.values(rec.first).every((x) => x === 1),
        "a clean run records every first try as right",
      );
      await page.click(`.gp-done-go a[href*="grade-${g.id}?"]`);
      await page.waitForSelector(".gp-card.is-done");
      await axe(page, `${g.key} hub`);
      await noOverflow(page, `${g.key} hub`);
      await page.context().close();
    }
    // Help: a miss teaches, a later right answer does not rewrite the first try, and the answer waits for two misses.
    {
      const g = grades[4];
      const lesson = g.lessons[0];
      const page = await open(`grammar/grade-4/${lesson.id}?grades=4-5`);
      await page.click('[data-gp-step="practice"]');
      const rounds = m.roundsOf(lesson);
      await page.click('[data-gp-round="r-pick"]');
      const picks = rounds.find((r) => r.type === "pick").items;
      await page.click('[data-ga-pick="1"]');
      assert.equal(
        await page.$("[data-ga-show]"),
        null,
        "the answer is not offered after one miss",
      );
      await page.click('[data-ga-pick="2"]');
      await page.click("[data-ak-hint-next]");
      assert.equal(await page.$$eval(".ak-hint:not([hidden])", (x) => x.length), 1);
      await page.click("[data-ga-show]");
      assert.equal(
        await page.getAttribute("[data-ga]", "data-ga"),
        picks[1].id,
        "a shown answer folds up and the next item opens",
      );
      const read = () =>
        page.evaluate(
          () =>
            Object.values(
              JSON.parse(localStorage.getItem("accessPracticeLab:v1:grammar-program")).lessons,
            )[0],
        );
      assert.equal((await read()).first[picks[0].id], 0);
      for (const a of picks.slice(1)) await solve(page, lesson, a.id, false, a === picks.at(-1));
      await page.click("[data-gp-next]");
      const at = await page.getAttribute("[data-ga]", "data-ga");
      await page.reload();
      await page.waitForSelector("[data-ga]");
      assert.equal(
        await page.getAttribute("[data-ga]", "data-ga"),
        at,
        "a refresh comes back to the same activity",
      );
      await page.context().close();
    }
    // Dragging: the same answers by mouse. A drop in the wrong place changes nothing.
    {
      const g = grades[1];
      const lesson = g.lessons[1];
      const page = await open(`grammar/grade-1/${lesson.id}?grades=1`);
      const mid = async (sel) => {
        const loc = page.locator(sel).first();
        await loc.scrollIntoViewIfNeeded();
        const b = await loc.boundingBox();
        return [b.x + b.width / 2, b.y + b.height / 2];
      };
      const drag = async (from, to) => {
        await page.locator(to).first().scrollIntoViewIfNeeded();
        const a = await mid(from);
        const b = await page.locator(to).first().boundingBox();
        await page.mouse.move(...a);
        await page.mouse.down();
        await page.mouse.move(a[0] + 12, a[1] + 12);
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
        await page.mouse.up();
        await page.waitForTimeout(20);
      };
      await page.click("#gp-tab-practice");
      for (const r of m.roundsOf(lesson)) {
        for (const a of r.items) {
          if (a.type === "sort") {
            const cards = m.sortCards(lesson);
            const first = await page.textContent(".gp-sort-card strong");
            await drag(".gp-sort-card", ".gp-act-head h2");
            assert.equal(
              await page.textContent(".gp-sort-card strong"),
              first,
              "a drop outside the groups is not an answer",
            );
            for (let i = m.SORT_SHOWN; i < cards.length; i += 1) {
              const t = await page.textContent(".gp-sort-card strong");
              await drag(
                ".gp-sort-card",
                `.gp-bin:nth-child(${cards.find((c) => c.t === t).bin + 1})`,
              );
            }
          } else if (a.type === "build") {
            for (const i of m.parseBuild(a.raw).words.keys())
              await drag(`[data-ga-in="${i}"]`, ".gp-built");
            await page.click("[data-ga-check]");
          } else await solve(page, lesson, a.id, false, a === r.items.at(-1));
        }
        assert.equal(
          await page.getAttribute(".ak-feedback", "data-fb-status"),
          "right",
          `drag ${r.id}`,
        );
        await page.click("[data-gp-next]");
      }
      await page.context().close();
    }
    // Review, the Writing room card for every band, the header grade switch, and the older check-in and packs.
    const rev = await open("grammar/grade-6/review?grades=6-8", { width: 390 });
    for (let i = 0; i < 10; i += 1) {
      const [lid, id] = (await rev.getAttribute("[data-ga]", "data-ga")).split(":");
      await solve(
        rev,
        grades[6].lessons.find((l) => l.id === lid),
        id,
      );
      await rev.click("[data-gp-next]");
    }
    await rev.waitForSelector(".gp-done");
    await rev.context().close();
    for (const band of ["K", "1", "2-3", "4-5", "6-8"]) {
      const room = await open(`Writing?grades=${band}`);
      await room.click(".rm-grammar a.btn");
      await room.waitForSelector(".gp-cards");
      assert.equal(await room.$$eval(".gp-card", (x) => x.length), 8, band);
      await room.context().close();
    }
    // Skill search, filter, revision retries and resume on the same device.
    const map = await open("grammar/grade-6?grades=6-8", { width: 390 });
    await map.fill("[data-gp-search]", "pronoun");
    assert.ok((await map.locator("[data-gp-card]:visible").count()) > 0);
    await map.click('[data-gp-filter="finished"]');
    assert.equal(await map.locator("[data-gp-card]:visible").count(), 0);
    assert.ok(await map.locator("[data-gp-empty]").isVisible());
    await map.click('[data-gp-filter="all"]');
    await map.fill("[data-gp-search]", "");
    await map.locator("[data-gp-card] a").first().click();
    await map.click("#gp-tab-studio");
    const { studioDeck } = await import("../access-practice-lab/src/grammar/studio.js");
    const deck = studioDeck(grades[6].lessons[0], 0);
    const wrong = deck[0].order.find((i) => i !== 0);
    await map.click(`[data-gp-studio="${wrong}"]`);
    assert.ok(await map.locator(".gp-studio-feedback").isVisible());
    await map.click('[data-gp-studio="hint"]');
    assert.ok(await map.locator(".gp-studio-hint").isVisible());
    await map.click('[data-gp-studio="0"]');
    assert.ok(await map.locator("#gpStudioResult").isVisible());
    await map.reload();
    await map.waitForSelector("#gpStudioResult");
    await map.click('[data-gp-studio="next"]');
    await map.click('[data-gp-studio="0"]');
    await map.click('[data-gp-studio="next"]');
    await map.click('[data-gp-studio="0"]');
    await map.click('[data-gp-studio="next"]');
    assert.ok(await map.locator('[data-gp-studio="replay"]').isVisible());
    await map.click('[data-gp-studio="replay"]');
    await noOverflow(map, "revision studio phone");
    await axe(map, "revision studio phone");
    await map.context().close();
    const sw = await open("grammar/grade-4?grades=6-8");
    assert.match(sw.url(), /grade-6/, "a grade switch on the hub opens that grade");
    await sw.context().close();
    const ci = await open("grammar/check-in?grades=6-8");
    assert.ok(await ci.$('[data-gc="7:1"]'));
    await ci.context().close();
    const pack = await open("grammar/3?grades=6-8");
    assert.ok(await pack.$("[data-gp]"));
    await pack.context().close();
    console.log(
      "grammar program: lessons, help, saved work, review, room card, check-in, axe and phone width pass",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.server.close();
  server.server.closeAllConnections?.();
}
