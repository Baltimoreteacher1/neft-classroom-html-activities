/**
 * Drives "Math at the table" from Start to Finish in a real browser, for every lesson that has it, using the deal
 * module to know each answer. Fails on a console error, a dead end, sideways scrolling or a small touch target.
 *
 * Run: PW_CHROMIUM_PATH=... node tools/family-table-journey.mjs [--base http://localhost:5199] [--shots DIR] [--lang es]
 */
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { DEALS, pitcherOrder } from "../assets/family-table/deals.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const base = arg("base", "http://localhost:5199");
const shots = arg("shots", "");
const lang = arg("lang", "en");
const width = Number(arg("width", 390));
const lessons = readdirSync(new URL("../assets/family-table/lessons/", import.meta.url)).map((f) =>
  f.replace(".json", ""),
);
const problems = [];

async function audit(page, name) {
  await page.waitForTimeout(120);
  const bad = await page.evaluate(() => {
    const out = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1)
      out.push(`scrolls sideways by ${root.scrollWidth - root.clientWidth}px`);
    for (const el of document.querySelectorAll(
      "#family_table button, #family_table input:not([type=range]), .ft-foot button",
    )) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.height < 43.5 || b.width < 43.5))
        out.push(
          `small target ${Math.round(b.width)}x${Math.round(b.height)}: ${el.textContent.slice(0, 30) || el.id}`,
        );
      if (b.width && (b.left < -1 || b.right > root.clientWidth + 1))
        out.push(`off screen: ${el.textContent.slice(0, 30) || el.id}`);
    }
    for (const el of document.querySelectorAll(".ft-prog button")) {
      const label = el.querySelector("span");
      const look = getComputedStyle(el);
      if (!el.getClientRects().length) continue;
      if (look.backgroundColor !== "rgba(0, 0, 0, 0)" || label.getBoundingClientRect().height > 30)
        out.push(`step name is not readable on one line: ${label.textContent}`);
    }
    if (root.dataset.ftLive === "solve")
      for (const el of document.querySelectorAll(
        ".homework-tab-bar, .hw-lab-nav, .hw-mission-start",
      ))
        if (el.getClientRects().length)
          out.push(`Solve shows a way out of this part: ${el.className}`);
    return out;
  });
  for (const b of bad) problems.push(`${name}: ${b}`);
  if (shots)
    await page.screenshot({ path: `${shots}/${name}-${lang}-${width}.png`, fullPage: true });
}

/** Reads the Guide's card the way a person would: the big numbers, in order. */
const cardNumbers = (page) =>
  page.$$eval(".ft-secret dd", (els) => els.map((e) => Number.parseInt(e.textContent, 10)));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const CARD = {
  vault: (r) => Object.values(r.parts),
  pitcher: (r) => [r.mix, r.milk],
  blueprint: (r) => [r.base, r.ask === "height" ? r.area : r.height, ...(r.slant ? [r.slant] : [])],
};
const slide = (page, i, v) =>
  page.$$eval(
    ".ft-range",
    (els, [n, x]) => {
      els[n].value = x;
      els[n].dispatchEvent(new Event("input", { bubbles: true }));
    },
    [i, v],
  );
const SOLVE = {
  async vault(page, r) {
    const boxes = page.locator(".ft-expr .ft-num");
    const slots = r.tokens.filter((k) => k.slot).map((k) => k.slot);
    await page.locator(".ft-stack > .ft-btn--gold:visible").click();
    if (!(await page.locator(".ft-note").innerText()))
      problems.push("vault: no message for empty spaces");
    for (let i = 0; i < slots.length; i++) await boxes.nth(i).fill(String(r.parts[slots[i]]));
    await page.locator(".ft-stack > .ft-btn--gold:visible").click();
    const code = page.locator(".ft-stack .ft-stack .ft-num");
    await code.fill("1");
    await code.press("Enter");
    if (!(await page.locator(".ft-note").innerText()))
      problems.push("vault: no message for a wrong code");
    await code.fill(String(r.value));
    await code.press("Enter");
  },
  async pitcher(page, r) {
    const plus = page.locator(".ft-step__b:last-child");
    for (let i = 0; i < r.goalMix; i++) await plus.nth(0).click();
    for (let i = 0; i < r.goalMilk - 1; i++) await plus.nth(1).click();
    await page.locator(".ft-stack > .ft-btn--gold:visible").click();
    if (!(await page.locator(".ft-note").innerText()))
      problems.push("pitcher: no message for a wrong drink");
    await plus.nth(1).click();
    await page.locator(".ft-stack > .ft-btn--gold:visible").click();
  },
  async blueprint(page, r) {
    await slide(page, 0, r.base);
    await slide(page, 1, r.height);
    await page.locator(".ft-stack > .ft-btn--gold:visible").click();
    if (r.ask === "height") return;
    const box = page.locator(".ft-stack .ft-stack .ft-num");
    await box.fill(String(r.base * r.height));
    await box.press("Enter");
    if (!(await page.locator(".ft-note").innerText()))
      problems.push("blueprint: no message for base times height");
    await box.fill(String(r.area));
    await box.press("Enter");
  },
};
const PROVE = {
  async grow(page) {
    for (let i = 0; i < 3; i++) await page.locator(".ft-row .ft-btn").nth(0).click();
    return () => page.locator(".ft-row .ft-btn").nth(1).click();
  },
  async pack(page) {
    await page.locator(".ft-row .ft-btn").click();
    await page.locator(".ft-row .ft-btn").click();
    return () => page.locator(".ft-row .ft-btn").nth(1).click();
  },
  async corners(page) {
    await page.locator(".ft-row .ft-btn").nth(0).click();
    return () => page.locator(".ft-row .ft-btn").nth(1).click();
  },
};
const SEND = { "6-review": ["6"], "3-3": ["5", "14"], "5-2": ["21.5", "28"] };

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});
async function run(lesson) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on("pageerror", (e) => problems.push(`${lesson}: ${e.message}`));
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/api\//.test(m.location().url) &&
      problems.push(`${lesson}: console: ${m.text()} ${m.location().url}`),
  );
  const content = await (await fetch(`${base}/assets/family-table/lessons/${lesson}.json`)).json();
  const shot = (n) => audit(page, `${lesson}-${n}`);
  await page.goto(`${base}/lessons/${lesson}/homework.html?lang=${lang}`, { waitUntil: "load" });
  await page.waitForTimeout(400);
  await shot("00-home");

  await page.click("[data-ft-start]");
  await page.waitForSelector(".ft-mode");
  await shot("01-play");
  await page.locator(".ft-mode").nth(1).click();
  await page.waitForSelector(".ft-qr svg");
  await shot("02-two-phones");
  await page.locator(".ft-prog button").first().click();
  await page.locator(".ft-mode").first().click();
  let rounds = null;
  for (let i = 0; i < 3; i++) {
    if (i === 0) await shot("03-pass");
    await page.locator(".ft-pass .ft-btn").click();
    const card = await cardNumbers(page);
    rounds ??= Array.from({ length: 90 }, (_, n) => DEALS[content.game](n + 10)).filter((d) =>
      same(CARD[content.game](d[0]), card),
    );
    rounds = rounds.filter((d) => same(CARD[content.game](d[i]), card));
    if (!rounds.length) throw new Error(`${lesson}: the Guide's card matches no table (${card})`);
    await shot(`04-card-${i + 1}`);
    await page.locator(".ft-stage > .ft-btn--gold").click();
    await page.locator(".ft-pass .ft-btn").click();
    await shot(`05-build-${i + 1}`);
    // Two tables can deal the same recipe with a different order, so the Builder's own heading settles it.
    if (content.game === "pitcher") {
      const order = Number((await page.locator(".ft-stage h2").innerText()).match(/\d+/)[0]);
      rounds = rounds.filter((d) => pitcherOrder(d[i]) === order);
    }
    await SOLVE[content.game](page, rounds[0][i]);
    await page.waitForSelector(".ft-after .ft-btn").catch(async () => {
      const where = await page.locator(".ft-stage").innerText();
      throw new Error(
        `round ${i + 1} stuck (${JSON.stringify(rounds[0][i])}): ${where.replaceAll("\n", " / ")}`,
      );
    });
    await shot(`06-solved-${i + 1}`);
    await page.locator(".ft-after .ft-btn").click();
  }
  await shot("07-play-won");

  await page.locator(".ft-stage > .ft-btn--gold").click();
  // Prove loads on demand; without this the next click can land on the button still showing from Play.
  await page.locator(".ft-say").first().waitFor();
  await shot("10-claim");
  await page.locator(".ft-stage > .ft-btn--gold").click();
  await shot("11-show");
  const finish = await PROVE[content.prove.model](page);
  await shot("12-show-mid");
  await finish();
  await page.waitForSelector(".ft-after .ft-btn");
  await shot("13-shown");
  await page.locator(".ft-after .ft-btn").click();
  const good = content.prove.replies.findIndex((r) => r.good);
  await page
    .locator(".ft-choice")
    .nth(good === 0 ? 1 : 0)
    .click();
  await shot("14-push");
  await page.locator(".ft-choice").nth(good).click();
  await shot("15-own-words");
  await page.locator(".ft-stage > .ft-btn--gold").click();
  await page.locator(".ft-stage > .ft-btn--gold").click();

  await page.waitForSelector(".ft-foot");
  await shot("20-solve");
  const problem = page.locator("#hw_panel_check .is-active-problem");
  if (!(await problem.isVisible())) problems.push(`${lesson}: Solve shows no problem`);
  await page.evaluate(() => {
    window
      .fpGetAllActiveProblems()
      .slice(0, 3)
      .forEach((p) => p.classList.add("reviewed"));
  });
  await shot("21-solve-enough");
  await page.locator(".ft-foot .ft-btn--gold").click();
  await page.waitForSelector(".ft-fields");
  await shot("30-send");
  const nums = page.locator(".ft-fields .ft-num");
  for (const [i, v] of SEND[lesson].entries()) await nums.nth(i).fill(v);
  await page.locator(".ft-stage > .ft-btn--gold").click();
  await page.locator(".ft-code summary").click();
  await shot("31-result");
  await page.locator(".ft-stage > .ft-btn--gold").click();
  await shot("32-end");
  await page.locator(".ft-stage .ft-btn--gold").click();
  await page.waitForFunction(() => !document.documentElement.dataset.ftLive);
  await shot("33-home-lit");
  if ((await page.locator(".ft-beats [data-done]").count()) !== 4)
    problems.push(`${lesson}: the four parts are not marked done`);
  await page.click("[data-ft-more-btn]");
  if (!(await page.locator(".homework-tabs-shell").isVisible()))
    problems.push(`${lesson}: All lesson tools does not open the lesson`);
  await shot("34-more");

  // A second phone that scanned the code shows the Guide's card for that table.
  await page.goto(`${base}/lessons/${lesson}/homework.html?lang=${lang}&seat=guide&deal=42`, {
    waitUntil: "load",
  });
  await page.waitForSelector(".ft-secret");
  if (!same(await cardNumbers(page), CARD[content.game](DEALS[content.game](42)[0])))
    problems.push(`${lesson}: second phone shows the wrong card`);
  await shot("40-second-phone");
  await context.close();
}
const results = await Promise.allSettled(
  lessons.map((id) =>
    run(id).catch((e) => {
      throw new Error(`${id}: ${e.message}`);
    }),
  ),
);
await browser.close();
for (const r of results)
  if (r.status === "rejected")
    problems.push(
      String(r.reason?.message ?? r.reason)
        .split("\n")
        .slice(0, 4)
        .join(" | "),
    );
if (problems.length) {
  console.error([...new Set(problems)].map((p) => `✖ ${p}`).join("\n"));
  process.exit(1);
}
console.log(`✔ ${lessons.length} lessons played start to finish (${lang}, ${width}px)`);
