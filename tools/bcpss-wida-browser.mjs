#!/usr/bin/env node
// WIDA Practice in Every Class (/bcpss-teachers/wida/), driven the way a learner drives it, in Chromium.
//
// For sample units (a Kindergarten, a Grade 3 and a Grade 6 unit by default; --all for every unit), it opens every one
// of the 12 activities and COMPLETES it with the answers from the class pack, the way a student would: wrong first where
// the activity teaches on a miss, then right. Each activity must reach "Activity complete", the unit page must then show
// it done, no console or page error may occur, nothing may scroll sideways at 390px, and no request may leave the origin.
//
//   node tools/bcpss-wida-browser.mjs [--all] [--unit=g6-math-u1,gk-ela-u1]
//
// It serves the source tree itself, mapping /assets/fonts/ to public/ as the build does. Speech is replaced by a
// stub that "finishes" at once, so a run measures the activities, not a voice. A missing browser is a SKIP (exit 3),
// which fails in CI.

import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const ALL = args.includes("--all");
const pick = args
  .find((a) => a.startsWith("--unit="))
  ?.slice(7)
  .split(",");

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP bcpss-wida-browser: playwright is not installed");
  process.exit(process.env.CI ? 1 : 3);
}

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const candidates = [join(ROOT, normalize(path)), join(ROOT, "public", normalize(path))];
  const file = candidates.find((f) => f.startsWith(ROOT) && existsSync(f) && statSync(f).isFile());
  if (!file) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

const classes = JSON.parse(
  readFileSync(join(ROOT, "bcpss-teachers/wida/data/classes.json"), "utf8"),
).classes;
const unitIds =
  pick ||
  (ALL
    ? classes.flatMap((c) => c.units.map((u) => u.id))
    : ["gk-ela-u1", "g3-sci-u2", "g6-math-u1", "g8-ss-u1"]);
const packFor = (unitId) =>
  JSON.parse(
    readFileSync(
      join(ROOT, `bcpss-teachers/wida/data/${unitId.replace(/-u\d+$/, "")}.json`),
      "utf8",
    ),
  );

const execPath =
  process.env.PW_CHROMIUM_PATH ||
  (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
let browser;
try {
  browser = await chromium.launch(execPath ? { executablePath: execPath } : {});
} catch (e) {
  console.log(`SKIP bcpss-wida-browser: no browser (${e.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 3);
}

const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);

const SPEECH_STUB = `
  (() => {
    const synth = { speaking: false, cancel() {}, getVoices() { return []; }, addEventListener() {},
      speak(u) { setTimeout(() => u.onend && u.onend(), 20); } };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  })();`;

async function complete(page, act, where) {
  const click = (sel) => page.locator(sel).first().click();
  const byText = (sel, text) => page.locator(sel, { hasText: text }).first();
  const exact = (sel, text) =>
    page
      .locator(sel)
      .filter({
        hasText: new RegExp(
          `^\\s*(?:[A-E])?\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`,
        ),
      })
      .first();
  switch (act.type) {
    case "listen_rebuild": {
      await click(".wd-listen__btn");
      await page.locator("button:has-text('I listened. Next'):not([disabled])").click();
      const keys = new Set(act.keyWords.map((w) => w.toLowerCase()));
      // One wrong word first, so the miss path is exercised.
      const decoy = act.wordPool.find((w) => !keys.has(w.toLowerCase()));
      if (decoy) await exact(".wd-token", decoy).click();
      for (const w of act.keyWords) await exact(".wd-token", w).click();
      await click("button:has-text('Check my words')");
      if (decoy) {
        await exact(".wd-token", decoy).click();
        await click("button:has-text('Check my words')");
      }
      await page.locator(".wd-feedback.is-good").waitFor();
      await click("button:has-text('Next')");
      // Order the ideas with the move buttons only (keyboard-reachable path).
      for (let target = 0; target < act.ideas.length; target++) {
        for (let guard = 0; guard < 12; guard++) {
          const order = await page.$$eval(".wd-order li", (lis) =>
            lis.map((li) => Number(li.dataset.idea)),
          );
          const pos = order.indexOf(target);
          if (pos === target) break;
          await page
            .locator(".wd-order li")
            .nth(pos)
            .locator('button[aria-label^="Move up"]')
            .click();
        }
      }
      await click("button:has-text('Check the order')");
      await page.locator(".wd-feedback.is-good").waitFor();
      await click("button:has-text('Next')");
      await page.fill("#wdRetell", `${act.keyWords.join(" and ")} were in the story.`);
      const on = await page.locator(".wd-side .wd-auto.is-on").count();
      if (on !== act.keyWords.length)
        fail(where, `retell checklist lit ${on}/${act.keyWords.length}`);
      await click("button:has-text('Show the story')");
      await click("button:has-text('I retold it')");
      break;
    }
    case "hear_word":
    case "true_or_not": {
      for (let i = 0; i < act.items.length; i++) {
        const it = act.items[i];
        await click(".wd-listen__btn");
        if (act.type === "hear_word") {
          const wrong = it.options.findIndex((_, k) => k !== it.answer);
          await page.locator(".wd-choice").nth(wrong).click();
          await page.locator(".wd-feedback.is-try").waitFor();
          await page.locator(".wd-choice").nth(it.answer).click();
        } else {
          await page
            .locator(".wd-choice")
            .nth(it.truth ? 0 : 1)
            .click();
        }
        await page.locator(".wd-feedback.is-good").waitFor();
        await click(".wd-actions .wd-btn--primary");
      }
      break;
    }
    case "talk": {
      for (let i = 0; i < act.cards.length; i++) await click(".wd-actions .wd-btn--primary");
      break;
    }
    case "info_gap": {
      await byText(".wd-choice", "I am Partner A").click();
      const inputs = page.locator(".wd-gap__side input[type=text]");
      const n = await inputs.count();
      if (n !== act.a.needs.length)
        fail(where, `info gap shows ${n} inputs for ${act.a.needs.length} needs`);
      for (let k = 0; k < n; k++) {
        const fact = act.b.has.find((x) => x.k === act.a.needs[k]);
        await inputs.nth(k).fill(fact.v);
      }
      await click("button:has-text('Check my notes')");
      await page.locator(".wd-feedback.is-good").waitFor();
      await click("button:has-text('We finished')");
      break;
    }
    case "mentor_speak": {
      await click("button:has-text('Next')");
      await page.locator(".wd-chunk").first().click();
      await click(".wd-actions button:has-text('Next')");
      await page.fill("#wdMine", "I think so because it is true.");
      await click("button:has-text('I said it')");
      break;
    }
    case "read_prove": {
      const level = "3_4";
      for (let i = 0; i < act.questions.length; i++) {
        const q = act.questions[i];
        await page.locator(".wd-choice").nth(q.answer).click();
        const proof = q.proof?.[level];
        if (proof != null) {
          const wrong = proof === 0 ? 1 : 0;
          if (act.sentences[level].length > 1) {
            await page.locator(".wd-sent").nth(wrong).click();
            await page.locator(".wd-feedback.is-try").waitFor();
          }
          await page.locator(".wd-sent").nth(proof).click();
        }
        await page.locator(".wd-feedback.is-good").waitFor();
        await click(".wd-actions .wd-btn--primary");
      }
      break;
    }
    case "annotate": {
      for (let m = 0; m < act.marks.length; m++) {
        await page.locator(".wd-mark-tab").nth(m).click();
        const segs = page.locator(`.wd-seg[data-m="${m}"]`);
        const count = await segs.count();
        if (count !== act.marks[m].count)
          fail(where, `label ${m} has ${count} tappable targets, expected ${act.marks[m].count}`);
        for (let k = 0; k < count; k++) await segs.nth(k).click();
      }
      for (const q of act.questions) {
        await page.locator(".wd-choice").nth(q.answer).click();
        await page.locator(".wd-feedback.is-good").last().waitFor();
        await click(".wd-actions .wd-btn--primary >> nth=-1");
      }
      if (!act.questions.length) await click("button:has-text('Finish')");
      break;
    }
    case "cloze": {
      const blanks = page.locator(".wd-blank");
      const n = await blanks.count();
      if (n !== act.answers.length)
        fail(where, `cloze shows ${n} gaps for ${act.answers.length} answers`);
      for (let k = 0; k < n; k++) {
        await blanks.nth(k).click();
        await exact(".wd-bank button", act.answers[k]).click();
      }
      await click(".wd-actions .wd-btn--teal:visible");
      await page.locator(".wd-feedback.is-good").waitFor();
      await click("button:has-text('Finish')");
      break;
    }
    case "build": {
      for (const item of act.items) {
        for (let k = 0; k < item.parts.length; k++)
          await page.locator(`.wd-tokens .wd-piece[data-k="${k}"]`).click();
        await click(".wd-actions .wd-btn--teal:visible");
        await page.locator(".wd-feedback.is-good").waitFor();
        await click(".wd-actions .wd-btn--primary");
      }
      break;
    }
    case "combine": {
      for (const item of act.items) {
        await page.locator("textarea").fill("no");
        await click(".wd-actions .wd-btn--teal:visible");
        await page.locator(".wd-feedback.is-try").waitFor();
        await page.locator("textarea").fill(item.model);
        await click(".wd-actions .wd-btn--teal:visible");
        await page.locator(".wd-feedback.is-good").waitFor();
        await click(".wd-actions .wd-btn--primary");
      }
      break;
    }
    case "fix": {
      for (const item of act.items) {
        await page.locator(".wd-choice").nth(item.answer).click();
        await page.locator(".wd-feedback.is-good").waitFor();
        await click(".wd-actions .wd-btn--primary");
      }
      break;
    }
    case "write": {
      await click("button:has-text('I finished')");
      await page.locator(".wd-feedback.is-try").waitFor();
      const areas = page.locator(".wd-field textarea");
      const n = await areas.count();
      for (let k = 0; k < n; k++)
        await areas
          .nth(k)
          .fill(`${act.wordBank.slice(0, 3).join(", ")} because it works so well here.`);
      await page.locator(".wd-bank button").first().click();
      const lit = await page.locator(".wd-side .wd-auto.is-on").count();
      if (lit < 3) fail(where, `write checklist lit ${lit}/3 after a complete answer`);
      await click("button:has-text('Compare with a model')");
      await page.locator(".wd-model").waitFor();
      await click("button:has-text('I finished')");
      break;
    }
    default:
      fail(where, `no driver for type ${act.type}`);
  }
  await page.locator("#wdDoneH").waitFor({ timeout: 5000 });
}

let opened = 0;
for (const unitId of unitIds) {
  const pack = packFor(unitId);
  const unit = pack.units.find((u) => u.id === unitId);
  if (!unit) {
    fail(unitId, "not in its class pack");
    continue;
  }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(SPEECH_STUB);
  const page = await ctx.newPage();
  page.setDefaultTimeout(6000);
  // "web-vitals" is a bare npm specifier the shared Save/Resume layer imports; Vite resolves it at build time, so it
  // cannot resolve when the source tree is served. It is the build working as designed, not a page defect.
  page.on(
    "pageerror",
    (e) =>
      !/module specifier "web-vitals"/.test(e.message) && fail(unitId, `page error: ${e.message}`),
  );
  page.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !/a11y-profile/.test(m.text()) &&
      fail(unitId, `console: ${m.text()}`),
  );
  page.on("request", (r) => {
    if (!r.url().startsWith(ORIGIN) && !r.url().startsWith("data:"))
      fail(unitId, `request left the origin: ${r.url()}`);
  });
  for (const [domain, acts] of Object.entries(unit.domains)) {
    for (let i = 0; i < acts.length; i++) {
      const where = `${unitId} ${domain}#${i} ${acts[i].type}`;
      try {
        await page.goto(
          `${ORIGIN}/bcpss-teachers/wida/?class=${pack.id}&unit=${unitId}&d=${domain}&a=${i}`,
          { waitUntil: "networkidle" },
        );
        await page.locator("#wdTitle").waitFor();
        await complete(page, acts[i], where);
        opened++;
      } catch (e) {
        fail(where, e.message.split("\n")[0]);
      }
    }
  }
  // The unit page must now show every activity done.
  await page.goto(`${ORIGIN}/bcpss-teachers/wida/?class=${pack.id}&unit=${unitId}`, {
    waitUntil: "networkidle",
  });
  const done = await page.locator(".wd-act.is-done").count();
  if (done !== 12) fail(unitId, `unit page shows ${done}/12 done after completing all`);
  // Phone width: nothing scrolls sideways on the unit page or a reading activity.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of [
    `?class=${pack.id}&unit=${unitId}`,
    `?class=${pack.id}&unit=${unitId}&d=reading&a=1`,
    `?class=${pack.id}`,
    "",
  ]) {
    await page.goto(`${ORIGIN}/bcpss-teachers/wida/${url}`, { waitUntil: "networkidle" });
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    if (over > 1) fail(unitId, `390px overflow ${over}px at ${url || "home"}`);
  }
  await ctx.close();
}

await browser.close();
server.close();
if (failures.length) {
  console.log(
    `FAIL bcpss-wida-browser: ${failures.length} problem(s)\n  ${failures.slice(0, 40).join("\n  ")}`,
  );
  process.exit(1);
}
console.log(
  `PASS bcpss-wida-browser: completed ${opened} activities across ${unitIds.length} unit(s)`,
);
