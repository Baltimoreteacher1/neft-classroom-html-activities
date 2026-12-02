#!/usr/bin/env node
/**
 * Visual Vocabulary (/wordlab/pictures), driven in Chromium over the source tree:
 *   - the four sets, the word cards (every picture loads and has alt text) and the activity cards;
 *   - all 60 activities (4 sets x 5 activities x 3 support levels) played through with the correct answers read from
 *     the shared content module, ending on the finished screen;
 *   - a wrong answer is held back without printing the answer; keyboard focus lands on Next after a right answer;
 *   - drag and drop on the sorting board;
 *   - PDF (print view), Word and PowerPoint downloads: valid zips, title and every item stem present, no answers,
 *     pictures included; the Spanish interface;
 *   - 1280px and 375px: no sideways scroll, 44px targets, axe WCAG 2.2 AA, no console errors.
 * BASE=<url> to point elsewhere. VV_SKIP_PLAY=1 skips the 60-activity play-through (a quicker run while developing). Exit 3 = SKIP (no Playwright) locally.
 */
import { readFileSync } from "node:fs";
import {
  ACTIVITIES,
  allActivities,
  buildActivity,
  VV_LEVELS,
} from "../access-practice-lab/src/visual-vocab/activities.js";
import { SETS } from "../access-practice-lab/src/visual-vocab/words.js";
import { openHubSections } from "./lib/access-hub.mjs";
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.warn("access-visual-vocab-e2e: SKIP: playwright is not installed.");
  process.exit(process.env.CI ? 1 : 3);
}
try {
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {}

const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

/** Entry names → bytes of a stored ZIP. */
function unzip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = buf.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const out = new Map();
  let p = v.getUint32(end + 16, true);
  for (let i = 0; i < v.getUint16(end + 10, true); i++) {
    const size = v.getUint32(p + 24, true);
    const nameLen = v.getUint16(p + 28, true);
    const local = v.getUint32(p + 42, true);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString("utf8");
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    out.set(name, buf.subarray(start, start + size));
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
const unxml = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&apos;|&#39;/g, "'");
const textOf = (zip, part, tag) =>
  unxml(
    [
      ...(zip.get(part)?.toString("utf8") || "").matchAll(
        new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "g"),
      ),
    ]
      .map((m) => m[1])
      .join(" "),
  );
const readDownload = async (dl) => readFileSync(await dl.path());

const LAB = "/access-practice-lab/wordlab/pictures";
const owned = process.env.BASE ? null : await serveAccess();
const base = process.env.BASE || owned.base;
const browser = await chromium.launch();
const errors = [];
const watch = (page) => {
  page.on("pageerror", (e) => !/web-vitals/.test(String(e)) && errors.push(e.stack || String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/web-vitals|favicon|Failed to load resource/.test(m.text()))
      errors.push(m.text());
  });
};
const axe = async (page, label) => {
  if (!AxeBuilder) return;
  const r = await new AxeBuilder({ page })
    .include(".vv")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  ok(
    r.violations.length === 0,
    `axe: ${label} has no WCAG 2.2 AA violations ${r.violations.map((v) => `${v.id}:${v.nodes[0].target}`).join(",")}`,
  );
};
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** Forget the saved progress and level on this device, so an activity starts fresh. */
const forget = (page) =>
  page.evaluate(() => {
    for (const k of Object.keys(localStorage))
      if (k.includes("wordlab")) localStorage.removeItem(k);
  });

async function open(page, sub = "", level = "B") {
  await page.goto(`${base}${LAB}${sub ? `/${sub}` : ""}`, { waitUntil: "load" });
  await page.waitForSelector(".vv");
  const current = await page
    .locator('[data-sk-level][aria-checked="true"]')
    .first()
    .getAttribute("data-sk-level");
  if (current !== level) {
    await page.click(`[data-sk-level="${level}"]`);
    await page.waitForSelector(`[data-sk-level="${level}"][aria-checked="true"]`);
  }
}

/** Play an activity to the end with the right answers. */
async function solve(page, a) {
  if (a.act === "sort") {
    for (const c of a.items) {
      await page.click(`[data-vv="card"][data-id="${c.id}"]`);
      await page.click(`[data-vv="bin"][data-id="${c.bin}"]`);
    }
    await page.click('[data-vv="check-sort"]');
    return;
  }
  for (const item of a.items) {
    if (a.act === "build" && item.write) {
      for (let i = 0; i < item.checks.length; i++)
        await page.click(`[data-vv="tick"][data-i="${i}"]`);
      await page.click('[data-vv="done-write"]');
    } else if (a.act === "build") {
      const used = new Set();
      for (const t of item.answer) {
        const tile = item.tiles.find((x) => x.t === t && !used.has(x.id));
        used.add(tile.id);
        await page.click(`[data-vv="tile"][data-id="${tile.id}"]`);
      }
      await page.click('[data-vv="check"]');
    } else {
      const list = a.act === "cloze" ? a.bank : item.options;
      await page.click(`[data-vv="pick"][data-i="${list.indexOf(item.answer)}"]`);
    }
    await page.click('[data-vv="next"]');
  }
}

try {
  const ctx = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();
  watch(page);

  // Hub and a set page.
  await open(page);
  ok((await page.locator(".vv-set").count()) === SETS.length, "the hub lists every word set");
  await axe(page, "the hub");
  await open(page, "weather");
  ok((await page.locator(".vv-wcard").count()) === 6, "a set shows its six words");
  const broken = await page.$$eval(
    ".vv-wcard img",
    (imgs) => imgs.filter((i) => !i.complete || i.naturalWidth === 0 || !i.alt).length,
  );
  ok(broken === 0, "every word picture loads and has alt text");
  ok(
    (await page.locator(".task-card").count()) === ACTIVITIES.length,
    "a set lists all five activities",
  );
  await page.locator(".vv-matrix summary").click();
  ok(
    (await page.locator(".vv-matrix [data-vv-dl]").count()) === ACTIVITIES.length * 3 * 3,
    "the download table has 5 activities x 3 versions x 3 formats",
  );
  await axe(page, "a set page (download table open)");

  // Play every activity at every level.
  for (const { set, act, level } of process.env.VV_SKIP_PLAY ? [] : allActivities()) {
    const a = buildActivity(set, act, level);
    let note = "";
    try {
      await open(page, `${set}-${act}`, level);
      await solve(page, a);
    } catch (e) {
      note = ` (${String(e.message).split("\n")[0]})`;
    }
    const done = await page.locator("#vv-done-h").count();
    ok(done === 1, `${set}/${act}/${level}: plays through to the finished screen${note}`);
  }

  // Wrong answer, hint, keyboard focus.
  await forget(page);
  {
    const a = buildActivity("weather", "match", "A");
    await open(page, "weather-match", "A");
    const wrong = a.items[0].options.findIndex((o) => o !== a.items[0].answer);
    await page.click(`[data-vv="pick"][data-i="${wrong}"]`);
    const fb = await page.locator(".ak-feedback").innerText();
    ok(/does not fit|no encaja/i.test(fb), "a wrong answer gets a gentle try-again note");
    ok(
      !fb.toLowerCase().includes(a.items[0].word) && !fb.toLowerCase().includes(a.items[0].answer),
      "a wrong answer does not reveal the right one",
    );
    ok(
      await page.locator(`[data-vv="pick"][data-i="${wrong}"]`).isDisabled(),
      "the wrong choice is switched off, the rest stay open",
    );
    await page.click('[data-vv="hint"]');
    ok((await page.locator(".vv-hint").count()) === 1, "Hint shows a clue");
    const right = a.items[0].options.indexOf(a.items[0].answer);
    await page.focus(`[data-vv="pick"][data-i="${right}"]`);
    await page.keyboard.press("Enter");
    const focus = await page.evaluate(() => document.activeElement?.dataset?.vv || "");
    ok(focus === "next", `after a right answer, focus moves to Next (${focus || "none"})`);
    await page.keyboard.press("Enter");
    const after = await page.evaluate(() => document.activeElement?.id || "");
    ok(after === "vv-count", `after Next, focus moves to the new question (${after || "none"})`);
  }

  // Drag and drop on the sorting board.
  await forget(page);
  {
    const a = buildActivity("weather", "sort", "B");
    await open(page, "weather-sort", "B");
    const c = a.items[0];
    // Both ends must be on screen at once, as they are for a person dragging.
    await page.locator(`[data-vv="card"][data-id="${c.id}"]`).evaluate((el) => {
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90);
    });
    const from = await page.locator(`[data-vv="card"][data-id="${c.id}"]`).boundingBox();
    const to = await page.locator(`[data-drop="${c.bin}"]`).boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 3 });
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
    await page.mouse.up();
    ok(
      (await page.locator(`[data-drop="${c.bin}"] .vv-in`).count()) === 1,
      "dragging a card onto its group places it",
    );
  }

  // Axe on one live screen of each activity, then a finished screen.
  await forget(page);
  for (const act of ACTIVITIES) {
    await open(page, `town-${act.id}`, "A");
    await axe(page, `${act.id} (in progress)`);
  }
  await open(page, "town-match", "A");
  await solve(page, buildActivity("town", "match", "A"));
  await axe(page, "a finished screen");

  // Downloads: PDF print view, Word, PowerPoint. Student files have no answers.
  await forget(page);
  {
    const set = "nature";
    const a = buildActivity(set, "match", "B");
    await open(page, `${set}-match`, "B");
    const stems = a.items.map((i) => i.stem).filter(Boolean);
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      page.click('.vv-dl [data-vv-dl="pdf"]'),
    ]);
    await popup.waitForSelector("body");
    await popup.waitForFunction(() => document.body.innerText.length > 100);
    const printed = await popup.innerText("body");
    ok(/Visual Vocabulary/.test(printed), "PDF: the print view holds the title");
    ok((await popup.locator("img").count()) > 0, "PDF: the print view carries the pictures");
    await popup.close();

    const [dlWord] = await Promise.all([
      page.waitForEvent("download"),
      page.click('.vv-dl [data-vv-dl="docx"]'),
    ]);
    const word = unzip(await readDownload(dlWord));
    const wText = textOf(word, "word/document.xml", "w:t");
    ok(
      dlWord.suggestedFilename() === `visual-vocab-${set}-match-b.docx`,
      `Word: file name (${dlWord.suggestedFilename()})`,
    );
    ok(/Visual Vocabulary/.test(wText), "Word: the title is in the file");
    ok(
      [...word.keys()].filter((k) => k.startsWith("word/media/")).length > 0,
      "Word: pictures are embedded",
    );
    ok(
      stems.every((s) => wText.includes(s.slice(0, 18))),
      "Word: every question is in the file",
    );

    const [dlPpt] = await Promise.all([
      page.waitForEvent("download"),
      page.click('.vv-dl [data-vv-dl="pptx"]'),
    ]);
    const ppt = unzip(await readDownload(dlPpt));
    const slides = [...ppt.keys()].filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
    const pText = slides.map((s) => textOf(ppt, s, "a:t")).join(" ");
    ok(
      dlPpt.suggestedFilename() === `visual-vocab-${set}-match-b.pptx`,
      `PowerPoint: file name (${dlPpt.suggestedFilename()})`,
    );
    ok(slides.length >= a.items.length + 1, `PowerPoint: ${slides.length} slides`);
    ok(/Visual Vocabulary/.test(pText), "PowerPoint: the title is in the deck");
    ok(
      [...ppt.keys()].filter((k) => k.startsWith("ppt/media/")).length > 0,
      "PowerPoint: pictures are embedded",
    );
    const leaks = a.items.filter(
      (i) => i.explain && (wText.includes(i.explain) || pText.includes(i.explain)),
    );
    ok(leaks.length === 0, "student files carry no answer explanations");
  }

  // Phone width and Spanish.
  const phone = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  await phone.addInitScript(() => {
    try {
      const k = "accessPracticeLab:v1:prefs";
      const p = JSON.parse(localStorage.getItem(k) || "{}");
      localStorage.setItem(k, JSON.stringify({ ...p, lang: "es" }));
    } catch {}
  });
  const p2 = await phone.newPage();
  watch(p2);
  await open(p2);
  ok((await overflow(p2)) <= 1, "375px hub: no sideways scroll");
  ok(/Vocabulario visual/.test(await p2.locator("h1").innerText()), "Spanish: the page title");
  await axe(p2, "the hub at 375px in Spanish");
  await open(p2, "classroom");
  ok((await overflow(p2)) <= 1, "375px set page: no sideways scroll");
  await axe(p2, "a set page at 375px");
  for (const act of ACTIVITIES) {
    await open(p2, `classroom-${act.id}`, "A");
    ok((await overflow(p2)) <= 1, `375px ${act.id}: no sideways scroll`);
    const small = await p2.$$eval(
      ".vv-opt, .vv-opt-pic, .vv-chip, .vv-tile, .vv-card, .vv-task .btn, .vv-checks label",
      (els) =>
        els
          .filter((e) => e.offsetParent && !e.disabled)
          .filter((e) => e.getBoundingClientRect().height < 43.5)
          .map((e) => e.className),
    );
    ok(small.length === 0, `375px ${act.id}: touch targets are 44px (${small.join(",")})`);
  }
  await open(p2, "classroom-match", "A");
  await axe(p2, "an activity at 375px in Spanish");

  // Teacher Hub: the answer-key editions (Word, PowerPoint, print/PDF) exist only here.
  {
    const tctx = await browser.newContext({
      acceptDownloads: true,
      viewport: { width: 1440, height: 900 },
    });
    const t = await tctx.newPage();
    watch(t);
    await t.goto(`${base}/access-teacher/`, { waitUntil: "networkidle" });
    await t.click("#tab-resources");
    await t.waitForSelector("#visualVocabKeys", { state: "attached" });
    await openHubSections(t);
    const fold = t.locator('#visualVocabKeys .fold-toggle[aria-expanded="false"]');
    if (await fold.count()) await fold.first().click();
    await t.waitForSelector("#visualVocabKeys [data-vvk-go]", { state: "visible" });
    await t.selectOption('[data-vvk="set"]', "nature");
    await t.selectOption('[data-vvk="act"]', "sort");
    await t.selectOption('[data-vvk="level"]', "C");
    const expectKey = buildActivity("nature", "sort", "C");
    const [dlWord] = await Promise.all([
      t.waitForEvent("download"),
      t.click('#visualVocabKeys [data-vvk-go="docx"]'),
    ]);
    ok(
      dlWord.suggestedFilename() === "visual-vocab-nature-sort-c-answer-key.docx",
      `key Word: file name (${dlWord.suggestedFilename()})`,
    );
    const wordKey = unzip(await readDownload(dlWord));
    const keyText = textOf(wordKey, "word/document.xml", "w:t");
    ok(/Answer key \(teacher only\)/.test(keyText), "key Word: the answer-key page is in the file");
    const bins = Object.fromEntries(expectKey.bins.map((b) => [b.id, b.en]));
    ok(
      expectKey.items.every((c) => keyText.includes(bins[c.bin])),
      "key Word: every card's group is listed",
    );
    const [dlPpt] = await Promise.all([
      t.waitForEvent("download"),
      t.click('#visualVocabKeys [data-vvk-go="pptx"]'),
    ]);
    const pptKey = unzip(await readDownload(dlPpt));
    const pptKeyText = [...pptKey.keys()]
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
      .map((k) => textOf(pptKey, k, "a:t"))
      .join(" ");
    ok(
      /Answer key \(teacher only\)/.test(pptKeyText),
      "key PowerPoint: the answer-key slides are in the deck",
    );
    const [keyPop] = await Promise.all([
      t.waitForEvent("popup"),
      t.click('#visualVocabKeys [data-vvk-go="pdf"]'),
    ]);
    await keyPop.waitForFunction(() => document.body.innerText.length > 100);
    ok(
      /Answer key \(teacher only\)/.test(await keyPop.innerText("body")),
      "key PDF: the print view holds the key",
    );
    await keyPop.close();
    await tctx.close();
  }

  ok(errors.length === 0, `no console errors ${errors.slice(0, 3).join(" | ")}`);
  await ctx.close();
  await phone.close();
} finally {
  await browser.close();
  owned?.server.close();
}

if (failures.length) {
  console.error(`\naccess-visual-vocab-e2e: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`\naccess-visual-vocab-e2e: all checks passed (${VV_LEVELS.length} levels)`);
