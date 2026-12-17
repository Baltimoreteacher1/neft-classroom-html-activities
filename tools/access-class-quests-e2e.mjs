#!/usr/bin/env node
/**
 * Class Quests in a real browser against the REAL class endpoint: a teacher starts a quest, students see the meter and
 * harbor on My class and the big screen, milestones and the reward show, and no learner's count reaches a browser.
 * Flag off, axe, reduced motion, 390 and 1280. SHOTS=<dir> saves screenshots.
 */
import { weekStart } from "../access-practice-lab/src/word-goal.js";
import { openLab } from "./lib/access-lab-browser.mjs";
import { classApi } from "./lib/class-api-fake.mjs";

const api = classApi();
const lab = await openLab("access-class-quests-e2e", { api: api.handle });
const { check, audit, shot, open } = lab;
const week = weekStart();
const cls = await api.room(["Robin", "Lark", "Wren"]);
let clock = Date.now();
const add = (i, n) =>
  api.send(cls, cls.students[i], { week, activities: n, spoken: 0, texts: 0, words: 0 }, ++clock);
const total = async () => (await api.call(`info?code=${cls.code}`)).json.goal?.value;
const join = (page, s) =>
  page.addInitScript(
    ([link, key]) => localStorage.getItem(key) || localStorage.setItem(key, link),
    [
      JSON.stringify({
        code: cls.code,
        studentId: s.studentId,
        studentKey: s.studentKey,
        alias: "Wren",
        title: "Harbor room",
        dirtyAt: 0,
        syncedAt: 0,
      }),
      "accessPracticeLabClass:v1:link",
    ],
  );

// ── teacher ──
const t = await lab.page();
await t.addInitScript(
  ([list, key]) => {
    localStorage.setItem("accessPracticeLabClass:v1:teacher-classes", list);
    sessionStorage.setItem("accessPracticeLabClass:v1:site-key", key);
  },
  [
    JSON.stringify([{ code: cls.code, passcode: cls.teacherPasscode, title: "Harbor room" }]),
    api.teacher["x-teacher-key"],
  ],
);
await open(t, "/class/teacher");
await t.click("#ctvRoot .cls-list button");
await t.waitForSelector(".cls-table tbody tr");
await t.waitForTimeout(400);
check(!(await t.locator("#cqKind").count()), "flag off: no quest form");
await open(t, "/class/teacher?pilot=pilot-all");
await t.click("#ctvRoot .cls-list button");
await t.waitForSelector("#cqKind");
check(
  (await t.locator('a[href*="/quick-builder"]').count()) === 1,
  "the panel links to Quick Builder",
);
await t.selectOption("#cqKind", "activities");
await t.fill("#cqTarget", "40");
await t.fill("#cqLabel", "Wake up the harbor");
await t.click("#cqKind >> xpath=ancestor::form >> button[type=submit]");
await t.waitForSelector("[data-cq-now]");
check(
  /0 of 40 activities finished/.test(await t.textContent("[data-cq-now]")),
  "the quest is saved and the panel shows the total",
);
await audit(t, "teacher panel", "#ctvRoot");
await (await t.$("#cqKind")).scrollIntoViewIfNeeded();
await shot(t, "quest-teacher-1280", {});
await open(t, "/games");
await t.waitForSelector("[data-qb-entry]");
check(true, "the games page links to Quick Builder on a teacher device");

// ── students ──
await add(0, 8);
await add(1, 6); // 14 of 40: past 25%
const off = await lab.page();
await join(off, cls.students[2]);
await open(off, "/class");
await off.waitForSelector(".cls-assigned");
await off.waitForTimeout(500);
check(!(await off.locator("[data-cq]").count()), "flag off: My class is as before");

const s = await lab.page();
await join(s, cls.students[2]);
const seen = [];
s.on(
  "response",
  async (r) => /\/api\/class\//.test(r.url()) && seen.push(await r.text().catch(() => "")),
);
await open(s, "/class?pilot=pilot-quests");
await s.waitForSelector("[data-cq]");
await s.waitForFunction(() => document.querySelector("[data-cq-value]")?.textContent === "14");
await s.waitForTimeout(700);
check(
  (await s.locator(".cq-part.is-in").count()) === 1,
  "25%: the sailboats are in, the rest is a sketch",
);
check(
  (await s.textContent("[data-cq-next]")).includes("6 more to bring the market"),
  "the next milestone is in words",
);
check(
  (await s.getAttribute("[data-cq-meter]", "aria-valuetext")) === "14 of 40 activities finished",
  "the meter has a spoken value",
);
await audit(s, "My class with a quest");
await shot(s, "quest-class-1280");
await s.setViewportSize({ width: 390, height: 844 });
await audit(s, "My class with a quest at 390");
await shot(s, "quest-class-390");
check(
  !seen.some((x) => /"quest"|Robin|Lark/.test(x)),
  "no other student and no per-student count in any reply",
);

// ── the big screen, from 14 to 100% ──
const b = await lab.page();
await open(b, `/class/quest?code=${cls.code}&pilot=pilot-all`);
await b.waitForSelector("[data-cq]");
await b.waitForTimeout(2000);
await shot(b, "quest-big-35", {});
await audit(b, "big screen");
check(
  await b.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
  "the big screen fits without scrolling",
);
await add(0, 20);
await add(1, 11);
await b.reload();
await b.waitForFunction(() => document.querySelector("[data-cq-value]")?.textContent === "31");
await b.waitForTimeout(800);
check((await b.locator(".cq-part.is-in").count()) === 3, "75%: three parts are in");
await shot(b, "quest-big-77", {});
await add(1, 23);
check((await total()) === 43, "the total is the class's");
await b.reload();
await b.waitForSelector(".cq-scene.is-party", { timeout: 8000 });
await b.waitForTimeout(3200);
await shot(b, "quest-big-100", {});
check(await b.locator("[data-cq-replay]").isVisible(), "the reward can be played again");
check(
  /We did it together/.test(await b.textContent("[data-cq-next]")),
  "the class is named as one group",
);
await b.locator("[data-cq-replay]").focus();
await b.keyboard.press("Enter");
await audit(b, "big screen, done");
await b.setViewportSize({ width: 390, height: 844 });
await b.waitForTimeout(300);
await audit(b, "big screen at 390");
await shot(b, "quest-big-390");

// ── reduced motion: the same end picture, nothing moves ──
const r = await lab.page({ reducedMotion: "reduce" });
await open(r, `/class/quest?code=${cls.code}&pilot=pilot-all`);
await r.waitForSelector(".cq-scene.is-done");
await r.waitForTimeout(900); // one short fade on the last milestone is allowed
const moving = await r.evaluate(() =>
  document
    .getAnimations()
    .filter((a) => a.playState === "running" && a.effect?.getTiming().duration > 10)
    .map(
      (a) =>
        `${a.animationName || a.transitionProperty} on ${a.effect.target?.getAttribute("class") || a.effect.target?.id}`,
    ),
);
check(
  !moving.length,
  `reduced motion: the finished harbor is a still picture ${moving.join(", ")}`,
);
check(!(await r.locator(".eg-burst").count()), "reduced motion: no burst");
await shot(r, "quest-reduced-1280", {});
await open(r, "/class/quest?code=ZZZZZZ&pilot=pilot-all");
await r.waitForFunction(() => /code did not work/.test(document.querySelector("h1")?.textContent));
check(true, "a wrong code says so");
for (const [name, p] of Object.entries({ teacher: t, student: s, screen: b, reduced: r }))
  check(!p.errors.length, `${name}: no page errors ${p.errors.join("; ")}`);
await lab.close();
