#!/usr/bin/env node
/**
 * Quick Builder in a real browser: a teacher pastes a list, is stopped by an empty and an unread definition, shares a
 * link; a student on another device opens it and plays all four games with the keyboard only. Also the file round trip,
 * a broken link, flag off, axe, reduced motion and 390/1280 layouts. SHOTS=<dir> saves screenshots.
 */
import { readFile } from "node:fs/promises";
import { openLab } from "./lib/access-lab-browser.mjs";

const lab = await openLab("access-quick-builder-e2e");
const { check, audit, shot, open } = lab;
const LIST = `habitat - the place where an animal or plant lives | A pond is a good habitat for a frog.
erosion - the slow wearing away of rock or soil | Erosion made the river bank smaller.
predator: an animal that hunts other animals for food | The hawk is a predator.
orbit\tthe path one object takes around another in space\tEarth makes one orbit each year.
shelter - a safe place that covers and protects
food chain
orbit`;

// ── flag off ──
const off = await lab.page();
const asked = [];
off.on("request", (r) => asked.push(r.url()));
await open(off, "/quick-builder");
check(!(await off.locator("#qbText").count()), "flag off: the builder is not shown");
await open(off, "/quick-set");
check(!(await off.locator("[data-qs-file]").count()), "flag off: the student page is not shown");

// ── teacher ──
const t = await lab.page({
  acceptDownloads: true,
  permissions: ["clipboard-read", "clipboard-write"],
});
const sent = [];
t.on(
  "request",
  (r) => r.method() !== "GET" && sent.push(`${r.method()} ${r.url()} ${r.postData() || ""}`),
);
await open(t, "/quick-builder?pilot=pilot-all");
await audit(t, "builder, empty");
await shot(t, "builder-empty-1280");
await t.fill("#qbText", LIST);
await t.click("[data-qb-add]");
await t.waitForSelector(".qb-row");
check((await t.locator(".qb-row").count()) === 6, "six rows; the repeated word is merged");
check(/orbit/.test(await t.textContent("[data-qb-parse]")), "the repeated word is named");
check(
  (await t.locator(".qb-row.is-fix").count()) === 1 &&
    (await t.locator(".qb-row.is-ask").count()) === 5,
  "one row needs a definition, five wait for the teacher",
);
await t.click("[data-qb-link]", { force: true });
check(
  await t.evaluate(
    () =>
      document.activeElement.id === "qbW0" || document.activeElement.closest("[data-row]") !== null,
  ),
  "sharing too early moves to the first open row",
);
check(!(await t.locator("[data-qb-out] a").count()), "no link while a definition is open");
await shot(t, "builder-review-1280");
await audit(t, "builder, review");
await t.setViewportSize({ width: 390, height: 844 });
await audit(t, "builder, review at 390");
await shot(t, "builder-review-390");
await t.setViewportSize({ width: 1280, height: 900 });
await t.fill("#qbD5", "the order in which living things eat each other");
await t.fill("#qbTitle", "Week 14 science");
await t.locator("#qbTitle").press("Tab");
await t.click("[data-qb-all]");
check((await t.locator(".qb-ok").count()) === 6, "all six are checked");
await t.click("[data-qb-link]");
await t.waitForSelector("[data-qb-out] a");
const link = await t.evaluate(() => navigator.clipboard.readText());
check(
  /\/quick-set\?pilot=pilot-builder#s=[zp][\w-]+$/.test(link),
  `the link holds the set after # (${link.length} characters)`,
);
await shot(t, "builder-ready-1280");
await audit(t, "builder, ready");
const [file] = await Promise.all([t.waitForEvent("download"), t.click("[data-qb-file]")]);
const saved = await file.path();
check(
  JSON.parse(await readFile(saved, "utf8")).words.length === 6,
  `file ${file.suggestedFilename()} holds the set`,
);
await t.reload();
await t.waitForSelector(".qb-open");
await t.click(".qb-open");
check((await t.locator(".qb-ok").count()) === 6, "the set is still on the device after a reload");
await t.setInputFiles("[data-qb-import]", saved);
await t.waitForSelector(".qb-row.is-ask");
check(
  (await t.locator(".qb-row.is-ask").count()) === 6,
  "an opened file waits for the teacher's check",
);
check(
  !sent.some((s) => /habitat|erosion|quick/i.test(s)),
  "nothing about the set was sent to a server",
);
check(!t.errors.length, `builder: no page errors ${t.errors.join("; ")}`);

// ── student ──
/** Plays a studio game to its end through the game's own plan(): every step is a focus and Enter, never a click. */
async function playByKeyboard(s, label) {
  await s.goto(`${s.url().split("?")[0]}?qa=1&pilot=pilot-all`);
  await s.waitForFunction(() => window.__ACCESS_GAMES__);
  for (let step = 0; step < 160 && !(await s.locator("[data-qs-done]").count()); step += 1) {
    const plan = await s.evaluate(() => window.__ACCESS_GAMES__?.plan?.() || []);
    for (const a of plan) {
      if (!a.click) throw new Error(`${label}: unknown step ${JSON.stringify(a)}`);
      const el = s.locator(a.click).first();
      if (!(await el.count())) break;
      await el.focus();
      await s.keyboard.press("Enter");
      await s.waitForTimeout(40);
    }
    if (!plan.length) {
      const next = s.locator("[data-g-next], [data-g-finish], [data-g-done]").first();
      if (await next.count()) {
        await next.focus();
        await s.keyboard.press("Enter");
      }
      await s.waitForTimeout(60);
    }
  }
  const done = await s.locator("[data-qs-done]").count();
  check(Boolean(done), `${label}: finished by keyboard`);
  if (!done) await shot(s, `stuck-${label.replace(/\W+/g, "-")}`);
}
for (const [width, reducedMotion] of [
  [1280, "no-preference"],
  [390, "reduce"],
]) {
  const s = await lab.page({
    viewport: { width, height: width === 390 ? 844 : 900 },
    reducedMotion,
  });
  const requests = [];
  s.on("request", (r) => requests.push(r.url()));
  await s.goto(link);
  await s.waitForSelector(".qs-game");
  check((await s.locator(".qs-game").count()) === 4, `${width}: four games`);
  await audit(s, `${width}: set page`);
  await shot(s, `set-${width}`);
  const menu = s.url();
  const tabTo = async (sel, max = 90) => {
    for (let i = 0; i < max; i += 1) {
      if (await s.evaluate((q) => Boolean(document.activeElement?.matches?.(q)), sel)) return true;
      await s.keyboard.press("Tab");
    }
    check(false, `${width}: Tab never reached ${sel}`);
    return false;
  };
  const press = async (sel) => (await tabTo(sel)) && s.keyboard.press("Enter");
  const enter = async (game) => {
    await s.goto(menu);
    await s.waitForSelector(".qs-game");
    await press(`[data-qs-game="${game}"]`);
    await s.waitForURL(`**/${game}*`);
  };

  // Word Tiles: place every word with the keyboard, reading the answer from the module the page uses.
  await enter("word-tiles");
  await s.waitForSelector(".qt-tray .qt-tile");
  await shot(s, `tiles-start-${width}`);
  const rounds = await s.evaluate(async () => {
    const { openedSets } = await import("/access-practice-lab/src/quick-builder/store.js");
    const { tilesContent } = await import("/access-practice-lab/src/quick-builder/content.js");
    return tilesContent(openedSets()[0]);
  });
  for (const [i, r] of rounds.entries()) {
    const order = [];
    for (const w of r.answer)
      order.push(r.words.findIndex((x, n) => x === w && !order.includes(n)));
    if (i === 0) {
      // A wrong order first: swap the last two, check, then move with the arrow key.
      const wrong = [...order];
      [wrong[wrong.length - 1], wrong[wrong.length - 2]] = [
        wrong[wrong.length - 2],
        wrong[wrong.length - 1],
      ];
      for (const n of wrong) {
        await s.locator(`.qt-tray [data-qt="${n}"]`).focus();
        await s.keyboard.press("Enter");
      }
      await press("[data-qt-check]");
      check(
        (await s.locator(".qt-tile.is-kept").count()) === r.answer.length - 2,
        `${width}: a miss keeps the right start`,
      );
      await shot(s, `tiles-miss-${width}`);
      await audit(s, `${width}: tiles after a miss`);
      await s.locator(`[data-qt-line] [data-qt="${wrong.at(-1)}"]`).focus();
      await s.keyboard.press("ArrowLeft");
    } else
      for (const n of order) {
        await s.locator(`.qt-tray [data-qt="${n}"]`).focus();
        await s.keyboard.press("Enter");
      }
    await press("[data-qt-check]");
    await s.waitForSelector("[data-qt-next]");
    if (i === 0) await shot(s, `tiles-right-${width}`);
    await s.keyboard.press("Enter");
  }
  await s.waitForSelector("[data-qs-done]");
  await s.waitForTimeout(900);
  await shot(s, `done-${width}`);
  await audit(s, `${width}: end of a game`);
  check(true, `${width}: Word Tiles finished by keyboard`);

  // The studio games: driven through their own controls with focus + Enter.
  await enter("word-jeopardy");
  await s.waitForSelector("main#app [data-wj-tile], main#app .wj-board");
  await shot(s, `jeopardy-${width}`);
  await audit(s, `${width}: Word Jeopardy`);
  await playByKeyboard(s, `${width} Word Jeopardy`);
  await enter("mystery-word");
  await s.waitForSelector(".mw-board, .mw-clue");
  await shot(s, `mystery-${width}`);
  await audit(s, `${width}: Mystery Word`);
  await playByKeyboard(s, `${width} Mystery Word`);
  await enter("word-search-adventure");
  await s.waitForSelector("main#app [class*=ws-]");
  await shot(s, `search-${width}`);
  await audit(s, `${width}: Word Search`);
  await playByKeyboard(s, `${width} Word Search`);

  check(!requests.some((u) => /#s=|habitat/.test(u)), `${width}: the set never reached a request`);
  const stored = await s.evaluate(() => Object.keys(localStorage).filter((k) => /quick/i.test(k)));
  check(
    stored.every((k) => k.startsWith("accessPracticeLabLocal:")),
    `${width}: kept outside the class copy (${stored.join(", ")})`,
  );
  check(
    !(await s
      .evaluate(() => localStorage.getItem("accessPracticeLab:v1:games") || "")
      .then((v) => /habitat|q[a-z0-9]{8}/.test(v))),
    `${width}: the studio's own games are untouched`,
  );
  check(!s.errors.length, `${width}: no page errors ${s.errors.join("; ")}`);
}

// ── a broken link ──
const b = await lab.page();
await open(b, "/quick-set?pilot=pilot-builder#s=zbroken");
check(await b.locator(".qs-problem").isVisible(), "a broken link says so and offers the file");
await audit(b, "broken link");
await shot(b, "broken-1280");
await b.setInputFiles("[data-qs-file]", saved);
await b.waitForSelector(".qs-game");
check(true, "a student can open the file");
await lab.close();
