#!/usr/bin/env node
// node tools/lp/mission-e2e.mjs — the Language Mission in a real browser (docs/language-page/language-missions.md).
// Simulated student profiles (software tests, not student research): strong, guessing, persistent misconception,
// hint-reliant, beginning English learner (Spanish interface), multistep-difficulty (leaves and resumes), keyboard only,
// no device voice. Plus: entry panel states, playlist, My practice, existing routes, tampered storage, viewports,
// reduced motion, axe (WCAG 2.2 AA tags), console errors. Screenshots: reports/mission-e2e/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./server.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "reports/mission-e2e");
const AXE = fs.readFileSync(path.join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
const MISSION = "/practice/grades-6-8/missions/community-garden/";
const ENTRY = "/practice/grades-6-8/";
const ID = "grades-6-8-mission-community-garden";
const C = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "tools/lp/data/missions/grades-6-8/community-garden.json"),
    "utf8",
  ),
);
fs.mkdirSync(OUT, { recursive: true });

let fails = 0;
const log = (name, ok, detail = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const { chromium } = await import("playwright");
const { server, base } = await startServer({ port: 4833 });
const browser = await chromium.launch();
const errors = [];

async function ctxPage(opts = {}) {
  // bypassCSP lets the harness inject axe; the pages keep their strict policy.
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    bypassCSP: true,
    ...opts,
  });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errors.push(`${pg.url()}: ${e.message}`));
  pg.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/favicon|signals|vitals|net::ERR/.test(m.text()) &&
      errors.push(`${pg.url()}: ${m.text()}`),
  );
  return { ctx, pg };
}
const goto = async (pg, p) => {
  await pg.goto(base + p, { waitUntil: "networkidle" });
  await pg.waitForSelector("[data-mission-app]:not([hidden]), [data-next-step], main", {
    timeout: 10000,
  });
};
const heading = (pg) => pg.locator("#ms-h").innerText();
const btnText = (pg, text) => pg.locator("[data-mission-app] button", { hasText: text }).first();
const next = (pg) => pg.locator("[data-next]:not([hidden])").click();
const record = (pg) =>
  pg.evaluate((id) => JSON.parse(localStorage.getItem(`lp:mission:${id}`) || "null"), ID);
const ls = (pg, k) =>
  pg.evaluate((key) => JSON.parse(localStorage.getItem(`lp:${key}`) || "null"), k);
async function axe(pg, label) {
  await pg.addScriptTag({ content: AXE });
  const v = await pg.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      })
    ).violations
      .filter((x) => x.impact === "serious" || x.impact === "critical")
      .map((x) => `${x.id}(${x.nodes.length}): ${x.nodes[0]?.target}`),
  );
  log(`axe ${label}: zero serious/critical`, v.length === 0, v.join(" | "));
}
const overflow = (pg) =>
  pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const L1 = (t) => C.listen[0].choices.find((c) => c.text === t).text;

/** Full run. opts: mate, wrongListen, firstAsk, evTries, firstPlan, help, keyboard, talk */
async function play(pg, o) {
  const click = async (loc) => (o.keyboard ? loc.press("Enter") : loc.click());
  await click(pg.locator(`[data-mate="${o.mate}"]`));
  await click(pg.locator("[data-next]:not([hidden])"));
  log(
    `${o.who}: lands on Listen with focus on the step heading`,
    (await heading(pg)).includes(C.steps[1].label.en) &&
      (await pg.evaluate(() => document.activeElement?.id)) === "ms-h",
  );
  for (const [qi, q] of C.listen.entries()) {
    for (const w of o.wrongListen?.[qi] || []) {
      await click(pg.locator(`[data-listen="${q.id}"][data-i="${w}"]`));
      const fbText = await pg.locator(".ms-q").nth(qi).locator(".ms-fb").innerText();
      log(
        `${o.who}: wrong listening answer ${q.id}/${w} gets its own feedback`,
        fbText.includes(q.choices[w].feedback.en.slice(0, 30)),
        fbText.slice(0, 80),
      );
    }
    await click(
      pg.locator(`[data-listen="${q.id}"][data-i="${q.choices.findIndex((c) => c.correct)}"]`),
    );
  }
  await click(pg.locator("[data-next]:not([hidden])"));
  if (o.help) {
    await pg.locator("details[data-help=frames] summary").click();
    await pg.locator("details[data-help=words] summary").click();
  }
  const mate = C.teammates[o.mate];
  if (o.firstAsk) {
    await click(pg.locator(`[data-ask="${o.firstAsk}"]`));
    const reply = mate.questions.find((q) => q.id === o.firstAsk).reply;
    log(
      `${o.who}: weak question shows its own reply and keeps the step open`,
      (await pg.locator(".ms-reply").innerText()).includes(reply) &&
        (await pg.locator("[data-next]").isHidden()),
    );
  }
  await click(pg.locator(`[data-ask="${mate.questions.find((q) => q.quality === "strong").id}"]`));
  await click(pg.locator("[data-next]:not([hidden])"));
  for (const ev of o.evTries) {
    const cur = await record(pg);
    for (const id of new Set([...cur.evidence, ...ev])) {
      const want = ev.includes(id);
      const has = (await record(pg)).evidence.includes(id);
      if (want !== has) await click(pg.locator(`[data-ev="${id}"]`));
    }
    await click(pg.locator("[data-check-ev]"));
  }
  log(
    `${o.who}: evidence accepted after ${o.evTries.length} check(s)`,
    (await record(pg)).evidenceOk,
  );
  await click(pg.locator("[data-next]:not([hidden])"));
  if (o.help) await pg.locator("details[data-help=model] summary").click();
  if (o.talk === "say") {
    await click(pg.locator('[data-mode="say"]'));
    await pg.locator("[data-said]").check();
  } else
    await pg
      .locator("[data-talk]")
      .fill(
        `The message did not say when the gate is open. The notice says the ${o.mate === "jordan" ? "side path is gravel" : "side gate is unlocked during volunteer hours"}.`,
      );
  for (let i = 0; i < 3; i++) await pg.locator(`[data-check="${i}"]`).check();
  await click(pg.locator("[data-next]:not([hidden])"));
  if (o.firstPlan) {
    await click(pg.locator(`[data-decide="${o.firstPlan}"]`));
    log(
      `${o.who}: conflicting plan explains the conflict and hides the writing`,
      (await pg.locator(".ms-fb.is-retry").innerText()).length > 40 &&
        (await pg.locator("[data-draft]").count()) === 0,
    );
  }
  const good = mate.decisions.find((d) => d.verdict === "supported");
  await click(pg.locator(`[data-decide="${good.id}"]`));
  await pg.locator("[data-draft]").fill(o.draft);
  await pg.waitForTimeout(450);
  await click(pg.locator("[data-finish]:not([hidden])"));
  await pg.waitForSelector(".ms-step--result");
}

try {
  /* ---------- entry, default state ---------- */
  {
    const { ctx, pg } = await ctxPage();
    await goto(pg, ENTRY);
    const panel = pg.locator("[data-next-step]");
    log(
      "entry: Your next step panel renders first, recommending the mission",
      (await panel.getAttribute("data-ns-kind")) === "mission" &&
        (await pg.locator("[data-ns-primary]").getAttribute("href")) === MISSION,
    );
    log(
      "entry: panel says duration and skill",
      /about 10 minutes/.test(await panel.innerText()) && /Skill:/.test(await panel.innerText()),
    );
    await pg.locator("[data-ns-explore]").click();
    log(
      "entry: Explore activities jumps to the skill list",
      (await pg.evaluate(() => location.hash)) === "#skills",
    );
    for (const d of ["listening", "reading", "speaking", "writing"])
      log(
        `entry: ${d} skill link still present`,
        (await pg.locator(`a[href="/practice/grades-6-8/${d}/"]`).count()) > 0,
      );
    await axe(pg, "entry 1280");
    await pg.screenshot({ path: path.join(OUT, "entry-1280.png"), fullPage: false });
    await ctx.close();
    const { ctx: c2, pg: p2 } = await ctxPage({ viewport: { width: 390, height: 844 } });
    await goto(p2, ENTRY);
    log("entry 390: no horizontal overflow", (await overflow(p2)) <= 0);
    await p2.screenshot({ path: path.join(OUT, "entry-390.png") });
    await c2.close();
    // stale state must not read as unfinished work
    const { ctx: c3, pg: p3 } = await ctxPage();
    await goto(p3, ENTRY);
    await p3.evaluate((id) => {
      localStorage.setItem(`lp:pos:${id}`, "3"); // pos without a mission record
      localStorage.setItem("lp:pos:grades-6-8-reading-1", "0"); // opened, never moved
    }, ID);
    await p3.reload({ waitUntil: "networkidle" });
    log(
      "entry: stale or empty positions do not become a Continue button",
      (await p3.locator("[data-next-step]").getAttribute("data-ns-kind")) === "mission",
    );
    await c3.close();
  }

  /* ---------- strong student, keyboard only, Jordan ---------- */
  {
    const { ctx, pg } = await ctxPage();
    await goto(pg, MISSION);
    log(
      "mission: static fallback hidden, app shown",
      (await pg.locator("[data-mission-static]").isHidden()) &&
        (await pg.locator("[data-mission-app]").isVisible()),
    );
    log(
      "mission: step 1 shows the situation, the goal and one choice",
      (await heading(pg)).includes("Meet the problem") &&
        (await pg.locator("[data-mate]").count()) === 2 &&
        (await pg.locator("[data-next]").isHidden()),
    );
    const prog = await pg.locator(".ms-progress").innerText();
    log(
      "mission: progress lists 7 labelled steps",
      C.steps.every((s) => prog.includes(s.label.en)) && /Step 1 of 7/.test(await heading(pg)),
    );
    await axe(pg, "mission step 1 1280");
    await play(pg, {
      who: "strong/keyboard",
      mate: "jordan",
      keyboard: true,
      evTries: [["n3", "n4", "n5", "n6"]],
      draft:
        "I recommend Saturdays from 9 to 12 because the main gate path is paved and 5 feet wide.",
    });
    const res = await pg.locator(".ms-step--result").innerText();
    log(
      "strong: result map and plan reflect Jordan + Saturday main gate",
      /Saturdays, 9:00–12:00/.test(res) &&
        /main gate on Elm Street/.test(res) &&
        (await pg.locator(".garden-map .gm-route--main.is-chosen").count()) === 1,
    );
    log(
      "strong: result shows the student's own words",
      res.includes("because the main gate path is paved"),
    );
    log(
      "strong: no percentage, score or level on the result",
      !/\d+\s?%|score:|level \d/i.test(res.replace(/not a score, a grade or a WIDA level/, "")),
    );
    log(
      "strong: practice, not a WIDA level, is stated",
      /not a score, a grade or a WIDA level/.test(res),
    );
    log(
      "strong: done and pos keys follow the set contract",
      Boolean(await ls(pg, `done:${ID}`)) && (await ls(pg, `pos:${ID}`)) === null,
    );
    await pg.locator("[data-open-transfer]").press("Enter");
    log(
      "transfer: opens in place with focus on its heading",
      (await pg.evaluate(() => document.activeElement?.id)) === "ms-t-h",
    );
    await pg.locator('[data-tq="t-strong"]').press("Enter");
    await pg.locator('[data-tev="t1"]').press("Enter");
    await pg.locator("[data-tcheck]").press("Enter");
    await pg
      .locator("[data-ttext]")
      .fill("Malia can help on Wednesdays from 3:15 to 4:45 because the sign says so.");
    await pg.locator("[data-tfinish]").press("Enter");
    const tl = await pg.locator(".ms-teacher").innerText();
    await pg.locator(".ms-teacher summary").click();
    const teacher = await pg.locator(".ms-teacher").innerText();
    log(
      "teacher summary: observed vs possible are separate headings",
      /Observed on this device/.test(teacher) &&
        /Possible next steps \(to check with the student, not conclusions\)/.test(teacher),
    );
    log(
      "teacher summary: strong run shows all first tries right and independent transfer",
      /First tries right on scored steps: 5 of 5/.test(teacher) &&
        /finished without help/.test(teacher) &&
        !/Supports opened: (?!none)/.test(teacher),
      tl.slice(0, 0),
    );
    const [dl] = await Promise.all([
      pg.waitForEvent("download"),
      pg.locator("[data-download]").click(),
    ]);
    const file = fs.readFileSync(await dl.path(), "utf8");
    log(
      "download: work file holds question, evidence, draft and teacher lines",
      file.includes("Is the path from the Pine Street gate") &&
        file.includes("paved and 5 feet wide") &&
        file.includes(
          "Observed on this device".replace("Observed on this device", "observed on this device"),
        ),
    );
    await pg.screenshot({ path: path.join(OUT, "result-1280.png"), fullPage: true });
    // help the other teammate: new branch, other outcome
    await pg.locator("[data-other]").click();
    log(
      "help other: back at step 1 with Sofia chosen",
      (await heading(pg)).includes("Meet the problem") &&
        (await pg.locator('[data-mate="sofia"]').getAttribute("aria-pressed")) === "true",
    );
    const fresh = await record(pg);
    log(
      "help other: the new run starts clean (no draft, no ticked self-checks) and the Jordan run is archived",
      fresh.draft === "" && fresh.talk.checks.every((x) => !x) && fresh.doneAt === 0 && fresh.history.length === 1 && fresh.history[0].teammate === "jordan",
    );
    await ctx.close();
  }

  /* ---------- review regressions: unselect after finishing, select-all, double click ---------- */
  {
    const { ctx, pg } = await ctxPage();
    await goto(pg, MISSION);
    await play(pg, {
      who: "regress",
      mate: "jordan",
      evTries: [["n3", "n4", "n5"]],
      draft: "I recommend Saturdays because the main gate path is paved and wide.",
    });
    await pg.locator('[data-go="3"]').click();
    await pg.waitForTimeout(450);
    await pg.locator('[data-ev="n5"]').click();
    log(
      "review #1: unselecting needed evidence after finishing locks the later steps and the result",
      (await pg.locator('.ms-progress li.is-locked').count()) >= 3 && (await pg.locator('[data-go="6"]').count()) === 0,
    );
    for (const id of C.notice.lines.map((l) => l.id)) {
      if ((await pg.locator(`[data-ev="${id}"]`).getAttribute("aria-pressed")) !== "true") await pg.locator(`[data-ev="${id}"]`).click();
    }
    await pg.locator("[data-check-ev]").click();
    log(
      "review #8: selecting every sentence gets a count, not a per-line answer key",
      (await pg.locator(".ms-verdict").count()) === 0 && /2 of the sentences you chose do not answer/.test(await pg.locator(".ms-fb").innerText()),
    );
    await ctx.close();
    const { ctx: c2, pg: p2 } = await ctxPage();
    await goto(p2, MISSION);
    await p2.locator('[data-mate="jordan"]').click();
    await next(p2);
    await p2.locator('[data-listen="l2"][data-i="2"]').dblclick();
    const rec = await record(p2);
    log("review #4: a double click is one try, and the pointer stays closed", rec.tries.l2.length === 1 && rec.pointer.l2 === false);
    for (const q of C.listen) await p2.locator(`[data-listen="${q.id}"][data-i="${q.choices.findIndex((c) => c.correct)}"]`).click();
    await p2.locator("[data-next]:not([hidden])").dblclick();
    log("review nit: double-clicking Next moves one step, not two", (await heading(p2)).includes("Choose a question"));
    await c2.close();
  }

  /* ---------- guesser + misconceptions + hint-reliant, Sofia ---------- */
  {
    const { ctx, pg } = await ctxPage();
    await goto(pg, MISSION);
    const w1 = [1, 2]; // both wrong l1 choices: pointer must open
    await play(pg, {
      who: "guesser",
      mate: "sofia",
      wrongListen: [w1, [2]],
      help: true,
      firstAsk: "s-off",
      evTries: [
        ["n1", "n4"],
        ["n1", "n2"],
      ],
      firstPlan: "s-key",
      draft: "Sofia should come on Tuesday and Thursday after school.",
    });
    const rec = await record(pg);
    log(
      "guesser: tries kept in order; pointer opened after two misses",
      rec.tries.l1.length === 3 && rec.pointer.l1 === true,
    );
    log(
      "hint-reliant: writing support defaulted to sentence starters after missed first tries",
      rec.support === "some" && rec.supportsSeen.length === 0, // shown by default, not logged as chosen
    );
    const res = await pg.locator(".ms-step--result").innerText();
    log(
      "guesser: Sofia outcome is Tue/Thu side gate",
      /Tuesdays and Thursdays, 3:30–5:30/.test(res) && /side gate on Pine Street/.test(res),
    );
    await pg.locator(".ms-teacher summary").click();
    const teacher = await pg.locator(".ms-teacher").innerText();
    log(
      "teacher: guessing never counts as first-try success",
      /First tries right on scored steps: 0 of 5/.test(teacher),
      teacher.match(/First tries[^\n]*/)?.[0],
    );
    log(
      "teacher: misconceptions named as observations",
      /chose a where detail for a when question/.test(teacher) &&
        /chose something the message already made clear/.test(teacher),
    );
    log(
      "teacher: possible reasons framed as things to check",
      /Possible confusion between where and when/.test(teacher) && /no reason word/.test(teacher),
    );
    log(
      "teacher: supports listed",
      /Supports opened: frames, words, model, pointer:l1/.test(teacher),
      teacher.match(/Supports opened[^\n]*/)?.[0],
    );
    await ctx.close();
  }

  /* ---------- leaves and resumes (multistep difficulty) ---------- */
  {
    const { ctx, pg } = await ctxPage({ viewport: { width: 1366, height: 768 } }); // Chromebook
    await goto(pg, MISSION);
    await pg.locator('[data-mate="jordan"]').click();
    await next(pg);
    for (const q of C.listen)
      await pg
        .locator(`[data-listen="${q.id}"][data-i="${q.choices.findIndex((c) => c.correct)}"]`)
        .click();
    await next(pg);
    await pg.locator('[data-ask="j-strong"]').click();
    await next(pg);
    for (const id of ["n3", "n4", "n5"]) await pg.locator(`[data-ev="${id}"]`).click();
    await pg.locator("[data-check-ev]").click();
    await next(pg);
    await pg.locator("[data-talk]").fill("The message did not say which paths have gravel.");
    await pg.locator('[data-check="0"]').check();
    await pg.waitForTimeout(400);
    await pg.reload({ waitUntil: "networkidle" });
    log(
      "resume: refresh returns to Prepare to explain with the draft and checks",
      (await heading(pg)).includes("Prepare to explain") &&
        (await pg.locator("[data-talk]").inputValue()).includes("which paths have gravel") &&
        (await pg.locator('[data-check="0"]').isChecked()),
    );
    log(
      "resume: a visible welcome-back line names the step",
      /Welcome back\. You are on step 5/.test(await pg.locator(".ms-resumed").innerText()),
    );
    await pg.locator('[data-go="3"]').click();
    log(
      "resume: earlier steps reopen with evidence still selected",
      (await pg.locator('[data-ev="n5"]').getAttribute("aria-pressed")) === "true",
    );
    // leave to the entry page
    await goto(pg, ENTRY);
    const kind = await pg.locator("[data-next-step]").getAttribute("data-ns-kind");
    log(
      "entry: unfinished mission becomes the main action",
      kind === "resume" &&
        /Step 4 of 7|Step 5 of 7/.test(await pg.locator("[data-next-step]").innerText()),
      await pg.locator("[data-ns-text]").innerText(),
    );
    await pg.locator("[data-ns-primary]").click();
    await pg.waitForSelector("#ms-h");
    log(
      "entry: Continue reopens the mission where it was",
      (await heading(pg)).includes("Find evidence") ||
        (await heading(pg)).includes("Prepare to explain"),
    );
    // typing in the last moment survives navigation (pagehide save)
    await pg.locator('[data-go="4"]').click();
    await pg.locator("[data-talk]").fill("Typed right before leaving the page.");
    await goto(pg, ENTRY);
    await goto(pg, MISSION);
    log(
      "resume: text typed just before leaving is kept",
      (await pg.locator("[data-talk]").inputValue()) === "Typed right before leaving the page.",
    );
    await ctx.close();
  }

  /* ---------- playlist (teacher assignment) and My practice ---------- */
  {
    const { ctx, pg } = await ctxPage();
    await goto(pg, ENTRY);
    await pg.evaluate((id) => {
      localStorage.setItem(
        "lp:playlist",
        JSON.stringify({
          code: "pTEST",
          t: "This week",
          items: [
            {
              id,
              t: "The Community Garden Problem",
              u: "/practice/grades-6-8/missions/community-garden/",
            },
            { id: "grades-6-8-reading-1", t: "Reading set", u: "/practice/grades-6-8/reading/x/" },
          ],
        }),
      );
    }, ID);
    await pg.reload({ waitUntil: "networkidle" });
    log(
      "entry: assigned playlist item is the main action",
      (await pg.locator("[data-next-step]").getAttribute("data-ns-kind")) === "assigned" &&
        (await pg.locator("[data-ns-primary]").getAttribute("href")) === MISSION,
    );
    await goto(pg, MISSION);
    await play(pg, {
      who: "assigned",
      mate: "sofia",
      evTries: [["n1", "n2", "n3"]],
      talk: "say",
      draft: "I recommend Tuesdays and Thursdays because the side gate is unlocked then.",
    });
    log(
      "assigned: result offers Next in your playlist",
      (await pg.locator(".ms-next a", { hasText: "Next in your playlist" }).count()) === 1,
    );
    await goto(pg, "/practice/my-practice/");
    log(
      "My practice lists the finished mission",
      (await pg.locator(".mine-table", { hasText: "The Community Garden Problem" }).count()) > 0,
    );
    await goto(pg, "/tools/playlist-maker/");
    log(
      "Playlist maker offers the mission as a Language mission",
      (await pg.locator(`input[value="${ID}"]`).count()) === 1,
    );
    await ctx.close();
  }

  /* ---------- beginning English learner: Spanish interface, 390px ---------- */
  {
    const { ctx, pg } = await ctxPage({ viewport: { width: 390, height: 844 } });
    await goto(pg, `${MISSION}?lang=es`);
    const t = await pg.locator("[data-mission-app]").innerText();
    log(
      "ES: directions in Spanish and the machine-draft notice is shown",
      t.includes("Conoce el problema") && t.includes("borrador hecho con ayuda de una máquina"),
    );
    log(
      "ES: scenario text stays English and is marked lang=en",
      (await pg.locator('[data-mate="jordan"] span[lang="en"]').count()) === 1,
    );
    await pg.locator('[data-mate="jordan"]').click();
    await next(pg);
    log(
      "ES: listening question shows a Spanish gloss",
      (await pg.locator(".ms-q .ms-gloss[lang=es]").count()) === 2,
    );
    log("390: no horizontal overflow on Listen", (await overflow(pg)) <= 0);
    await axe(pg, "mission listen 390 ES");
    await pg.screenshot({ path: path.join(OUT, "listen-390-es.png"), fullPage: true });
    await goto(pg, `${ENTRY}?lang=es`);
    log(
      "ES entry: panel in Spanish with the draft note",
      /Tu próximo paso/.test(await pg.locator("[data-next-step]").innerText()) &&
        /revisa una persona/.test(await pg.locator("[data-next-step]").innerText()),
    );
    await ctx.close();
  }

  /* ---------- no device voice, reduced motion, tampered storage ---------- */
  {
    const ctx = await browser.newContext({
      viewport: { width: 768, height: 1024 },
      reducedMotion: "reduce",
    });
    await ctx.addInitScript(() => {
      delete window.speechSynthesis;
      delete window.SpeechSynthesisUtterance;
      try {
        localStorage.setItem(
          "lp:mission:grades-6-8-mission-community-garden",
          '{"v":1,"teammate":"jordan","step":6,"reached":6,"evidenceOk":true,"tries":{"l1":["x"]},"draft":42}',
        );
      } catch {}
    });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errors.push(`tamper: ${e.message}`));
    await pg.goto(base + MISSION, { waitUntil: "networkidle" });
    log(
      "tampered storage: claims step 7 but opens at Listen, the furthest step its answers earn",
      /Step 2 of 7/.test(await heading(pg)),
      await heading(pg),
    );
    log(
      "no voice: listening step says so and the full text is there",
      /cannot read aloud/.test(await pg.locator(".ms-step").innerText()) &&
        (await pg.locator(".ms-transcript li").count()) === 6,
    );
    log("768 tablet: no horizontal overflow", (await overflow(pg)) <= 0);
    log(
      "reduced motion: choice transitions are off (site rule: 0.01 ms or none)",
      parseFloat(
        await pg
          .locator(".ms-choice")
          .first()
          .evaluate((el) => getComputedStyle(el).transitionDuration),
      ) <= 0.0001,
    );
    await ctx.close();
  }

  /* ---------- 320 reflow + every step axe at 320 ---------- */
  {
    const { ctx, pg } = await ctxPage({ viewport: { width: 320, height: 700 } });
    await goto(pg, MISSION);
    await play(pg, {
      who: "320",
      mate: "jordan",
      evTries: [["n3", "n4", "n5"]],
      draft: "I recommend Saturdays because the main gate path is paved.",
    });
    for (let i = 0; i < 7; i++) {
      await pg
        .locator(`[data-go="${i}"]`)
        .click()
        .catch(() => {});
      log(`320: step ${i + 1} no horizontal overflow`, (await overflow(pg)) <= 0);
    }
    await axe(pg, "result 320");
    await pg.screenshot({ path: path.join(OUT, "result-320.png"), fullPage: true });
    await ctx.close();
  }

  /* ---------- existing routes unchanged ---------- */
  {
    const { ctx, pg } = await ctxPage();
    for (const p of [
      "/practice/",
      "/practice/grades-6-8/reading/",
      "/practice/grades-4-5/",
      "/practice/playlist/",
      "/practice/my-practice/",
      "/tools/playlist-maker/",
    ]) {
      const r = await pg.goto(base + p, { waitUntil: "networkidle" });
      log(`route ${p} still answers 200`, r.status() === 200);
    }
    const set = await pg.evaluate(() =>
      [...document.querySelectorAll("a")]
        .map((a) => a.getAttribute("href"))
        .find((h) => /\/practice\/grades-6-8\/reading\/[a-z-]+\/$/.test(h || "")),
    );
    if (set) {
      await pg.goto(base + set, { waitUntil: "networkidle" });
      log(
        "a 6-8 reading set still opens in student mode",
        (await pg.locator(".stepper").count()) === 1,
      );
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
log("no page errors or console errors", errors.length === 0, errors.slice(0, 5).join(" | "));
console.log(`\n${fails ? "FAIL" : "PASS"} mission-e2e (${fails} failing)`);
process.exit(fails ? 1 : 0);
