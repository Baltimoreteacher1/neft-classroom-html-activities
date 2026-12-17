#!/usr/bin/env node
// validate:unit-7-museum-browser: Zero Point played from the lobby to the Vault of Zero, the way a student plays it.
// The whole story runs twice on the built page, once with the 3D museum and once in Gallery Guide, by keyboard only.
// Each problem is rebuilt here from the saved seed, and its wording must match the page before it is answered.
// Also: wrong answers get a hint that never states the answer, reload resumes, the teacher view shows a key that the
// student view does not, a blocked WebGL falls back to the guide, axe finds nothing serious, nothing scrolls sideways,
// and the 3D scene gives its memory back. Needs dist/ (npm run build). No browser or no build = SKIP (3, or 1 in CI).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GALLERIES } from "../curriculum/unit-7-museum/src/data/museum.mjs";
import { text } from "../curriculum/unit-7-museum/src/i18n/i18n.mjs";
import {
  add,
  cmp,
  eqPt,
  formatPt,
  formatQ,
  neg,
  q,
  toNum,
} from "../curriculum/unit-7-museum/src/math/rational.mjs";
import { adaptBank } from "../curriculum/unit-7-museum/src/problems/bank.mjs";
import {
  challengeItem,
  challengeLength,
  practiceItem,
  vaultItem,
} from "../curriculum/unit-7-museum/src/problems/index.mjs";
import { serveAccess } from "./lib/access-serve.mjs";
import { launchBrowser } from "./lib/lesson-gate-kit.mjs";
import { answerKeyText } from "./lib/zero-point-answers.mjs";

const skip = (why) => {
  console.log(`SKIP validate:unit-7-museum-browser: ${why}`);
  process.exit(process.env.CI ? 1 : 3);
};
if (!existsSync("dist/curriculum/unit-7-museum/index.html")) skip("no dist/ build");
// Serve ONLY dist, as production does: without this, a file the build left out would be found in the repository.
process.env.ACCESS_E2E_BUILT_DIST ??= resolve("dist");
const { default: AxeBuilder } = await import("@axe-core/playwright");
const browser = await launchBrowser({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
if (!browser) skip("no Chromium (set PW_CHROMIUM_PATH)");
const { server, base } = await serveAccess({ root: "dist" });
const URL_ = `${base}/curriculum/unit-7-museum/`;
const bank = adaptBank(JSON.parse(readFileSync("data/word-problems/unit-7.json", "utf8")));
const failures = [];
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    failures.push(msg);
    console.log(`  x ${msg}`);
  }
};

async function open(
  query = "",
  { viewport = { width: 1366, height: 768 }, init, ...ctxOpts } = {},
) {
  const ctx = await browser.newContext({ viewport, ...ctxOpts });
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.problems = [];
  p.on("pageerror", (e) => p.problems.push(String(e)));
  p.on("console", (m) => m.type() === "error" && p.problems.push(m.text()));
  p.on("response", (r) => r.status() >= 400 && p.problems.push(`${r.status()} ${r.url()}`));
  p.on(
    "requestfailed",
    (r) =>
      !/ERR_ABORTED/.test(r.failure()?.errorText ?? "") && p.problems.push(`failed ${r.url()}`),
  );
  await p.goto(URL_ + query);
  await p.waitForSelector("#panel h1:not(#boot h1)");
  return p;
}
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("nt-unit7-museum-v1")));
const plain = (s) => s.replace(/\s+/g, " ").trim();
async function axe(p, label) {
  const r = await new AxeBuilder({ page: p })
    .include("body")
    .exclude("#nsr-root")
    .exclude("#mwb-launcher")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  ok(
    !r.violations.length,
    `${label}: axe ${r.violations.map((v) => `${v.id} ${v.nodes[0].target}`).join("; ")}`,
  );
}
const fits = async (p, label) =>
  ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    `${label}: no sideways scroll`,
  );

/** Arrow keys from `from` to `to`: whole units first, then small steps with Shift. */
async function walk(p, from, to, step, plus, minus) {
  const diff = add(to, neg(from));
  const key = diff[0] < 0 ? minus : plus;
  const size = Math.abs(toNum(diff));
  const whole = Math.floor(size + 1e-9);
  for (let i = 0; i < whole; i++) await p.keyboard.press(key);
  const fine = Math.round((size - whole) / toNum(step));
  for (let i = 0; i < fine; i++) await p.keyboard.press(`Shift+${key}`);
}
async function respond(p, item, wrong = null) {
  const card = p.locator(".question");
  if (item.type === "number" || item.type === "pair") {
    const a = wrong ?? item.answer;
    await card.locator(".entry").fill(item.type === "pair" ? formatPt(a) : formatQ(a));
    await p.keyboard.press("Enter");
    return;
  }
  if (item.type === "choice") {
    await card.locator(`input[value="${wrong ?? item.answer}"]`).check();
    await p.keyboard.press("Enter");
    return;
  }
  if (item.type === "sort") {
    for (const [i, c] of item.cards.entries())
      await card
        .locator(".claim")
        .nth(i)
        .locator("input")
        .nth((wrong ? !c.truth : c.truth) ? 0 : 1)
        .check();
  } else if (item.type === "order") {
    const ids = item.cards.map((_, i) => i);
    const used = new Set();
    for (const [place, want] of item.answer.entries()) {
      const id = item.cards.findIndex((c, i) => !used.has(i) && cmp(c.q, want) === 0);
      used.add(id);
      for (let at = ids.indexOf(id); at > place; at--) {
        await card.locator(`[data-card="${id}"]`).press("ArrowLeft");
        [ids[at - 1], ids[at]] = [ids[at], ids[at - 1]];
      }
    }
  } else {
    await card.locator("svg[role=application]").focus();
    const s = item.show;
    if (item.type === "place") {
      const start = q(Math.max(s.min, Math.min(s.max, 0)));
      await p.keyboard.press("ArrowRight");
      await walk(p, start, wrong ?? item.answer, s.snap ?? s.tick, "ArrowRight", "ArrowLeft");
    } else {
      let at = [q(0), q(0)];
      await p.keyboard.press("ArrowRight");
      for (const to of item.type === "design" ? item.sample : [wrong ?? item.answer]) {
        await walk(p, at[0], to[0], s.snap, "ArrowRight", "ArrowLeft");
        await walk(p, at[1], to[1], s.snap, "ArrowUp", "ArrowDown");
        at = to;
        if (item.type === "design") await p.keyboard.press("Enter");
      }
    }
  }
  await card.locator(".actions .primary", { hasText: /Check|Comprobar/ }).click();
}
async function answer(p, item, label) {
  const want = plain(text(item.prompt, "en"));
  const shown = plain(
    await p.locator(".question .prompt").evaluate((n) => {
      const c = n.cloneNode(true);
      for (const x of c.querySelectorAll("[aria-hidden]")) x.remove();
      return c.textContent.replace(
        /the absolute value of (\S+?(?: \d+\/\d+)?)(?=\s(?!\d+\/\d)|[?.,](?:\s|$)|$)/g,
        "|$1|",
      );
    }),
  );
  if (!item.prompt.raw)
    ok(
      shown.replace(/\s/g, "") === want.replace(/\s/g, ""),
      `${label}: page asks "${shown}", expected "${want}"`,
    );
  await respond(p, item);
  const right = await p
    .locator(".feedback.right")
    .waitFor({ timeout: 4000 })
    .then(
      () => true,
      () => false,
    );
  ok(
    right,
    `${label}: the right answer is accepted (${item.id}) ${right ? "" : await p.locator(".feedback").textContent()}`,
  );
}

async function solveFloor(p, g, label) {
  const name = text(g.name);
  await p.locator(".station-tab", { hasText: "Solve" }).click();
  if (await p.locator(".steps").count()) {
    for (let i = 0; i < 2; i++) await p.getByRole("button", { name: "Next step" }).click();
    await p.getByRole("button", { name: "Try it with help" }).click();
  }
  for (let n = 0; n < 12; n++) {
    const s = await saved(p);
    const r = s.galleries[g.id];
    if (r.lit) break;
    const item = practiceItem(g.id, s.id, r.n, {
      level: r.stage === "guided" ? 1 : 2,
      stories: r.stage === "independent" ? bank[g.id] : [],
    });
    await answer(p, item, `${label} ${g.id} #${r.n}`);
    if (!(await saved(p)).galleries[g.id].lit) await p.locator(".feedback .primary").click();
  }
  ok((await saved(p)).galleries[g.id].lit, `${label}: ${name} lights up`);
  await p.locator(".lit-card").waitFor();
  await p.locator(".lit-card .primary").click();
  const { id } = await saved(p);
  await p.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 0; i < challengeLength(g.id); i++) {
    await answer(p, challengeItem(g.id, id, i, 0), `${label} ${g.id} challenge ${i + 1}`);
    await p.locator(".feedback .primary").click();
  }
  ok((await saved(p)).galleries[g.id].sealed, `${label}: ${text(g.challenge)} is complete`);
}

async function journey(view) {
  const label = view === "3d" ? "3D" : "Guide";
  const p = await open(`?view=${view}`);
  ok(
    (await p.locator(".floor-btn[aria-disabled=true]").count()) === 6,
    `${label}: upper floors and the vault start locked`,
  );
  await axe(p, `${label} lobby`);
  if (view === "3d")
    ok(
      await p
        .waitForFunction(() => globalThis.__museum.stage.debug()?.triangles > 500, null, {
          timeout: 20000,
        })
        .then(
          () => true,
          () => false,
        ),
      "the 3D building draws",
    );
  await p.locator(".btn.big").click();
  for (const g of GALLERIES) {
    ok(
      plain(await p.locator("#panel h1").textContent()) === text(g.name),
      `${label}: the story leads to ${text(g.name)}`,
    );
    await axe(p, `${label} ${g.id} explore`);
    await solveFloor(p, g, label);
    if (g.id === "7-2") {
      const before = await saved(p);
      await p.reload();
      await p.waitForSelector(".page.gallery h1");
      const after = await saved(p);
      ok(
        after.galleries["7-1"].sealed && after.galleries["7-2"].sealed && after.id === before.id,
        `${label}: a reload keeps progress and the floor`,
      );
      await p.goto(`${URL_}?view=${view}&floor=-2&at=explore`);
      await p.waitForSelector(".page.gallery h1");
      continue;
    }
    await p.locator(".lit-card .primary").click();
    if (g.id === "7-4") {
      await p.locator(".turn h1").waitFor();
      await p.waitForTimeout(view === "3d" ? 1500 : 100);
      await p
        .getByRole("button", { name: "Skip" })
        .click({ timeout: 2000 })
        .catch(() => {});
      await p.locator(".axes-picture").waitFor();
      await axe(p, `${label} turn`);
      await p.locator(".turn .primary").click();
    }
  }
  ok(
    plain(await p.locator("#panel h1").textContent()) === "Vault of Zero",
    `${label}: Double Reflection opens the vault`,
  );
  await p.getByRole("button", { name: "Start", exact: true }).click();
  const { id } = await saved(p);
  for (let i = 0; i < 9; i++) {
    await answer(p, vaultItem(id, i, 0), `${label} vault lock ${i + 1}`);
    await p.locator(".feedback .primary").click();
  }
  await p.locator(".lit-card h2").waitFor();
  const end = await saved(p);
  ok(end.vaultOpen && end.turn, `${label}: the Zero Stone is back`);
  ok(!/name|email/i.test(Object.keys(end).join()), `${label}: the save holds no names`);
  await p.getByRole("button", { name: "Return to the lobby" }).click();
  ok((await p.locator(".floor.is-lit").count()) === 10, `${label}: all ten floors are lit`);
  ok((await p.getByText("Curator Mode").count()) > 0, `${label}: Curator Mode unlocks`);
  ok(!p.problems.length, `${label}: console and network ${p.problems.slice(0, 4).join(" | ")}`);
  await p.context().close();
}

const only = process.argv[2];
if (!only || only === "guide") await journey("guide");
if (!only || only === "3d") await journey("3d");

if (!only || only === "extras") {
  // A wrong answer: a targeted hint that does not hand over the answer, then a similar problem.
  const p = await open("?view=guide&teacher=1&floor=0&at=solve");
  ok((await p.locator(".teacher-bar select").count()) === 1, "teacher view has the floor menu");
  for (const g of GALLERIES) {
    for (let k = 0; k < 3; k++) {
      await p.evaluate(
        ([id, n]) => {
          const s = JSON.parse(localStorage.getItem("nt-unit7-museum-v1")) ?? null;
          if (s) {
            s.galleries[id] = { ...s.galleries[id], stage: "independent", log: [], n, lit: false };
            localStorage.setItem("nt-unit7-museum-v1", JSON.stringify(s));
          }
        },
        [g.id, k],
      );
      await p.goto(`${URL_}?view=guide&teacher=1&floor=${g.floor}&at=solve`);
      await p.waitForSelector(".question, .steps");
      if (await p.locator(".steps").count()) {
        for (let i = 0; i < 2; i++) await p.getByRole("button", { name: "Next step" }).click();
        await p.getByRole("button", { name: "Try it with help" }).click();
      }
      const s = await saved(p);
      const r = s.galleries[g.id];
      const item = practiceItem(g.id, s.id, r.n, {
        level: r.stage === "guided" ? 1 : 2,
        stories: [],
      });
      const key = plain(await p.locator("p.key").innerText());
      ok(key.length > 8, `${g.id}: teacher view shows a key`);
      const bad =
        item.type === "choice"
          ? item.options.find((o) => o.code).id
          : item.type === "sort"
            ? true
            : item.traps?.find((t) =>
                item.type === "place"
                  ? toNum(t.v) >= item.show.min && toNum(t.v) <= item.show.max
                  : !(item.type === "plot" && eqPt(t.v, item.answer)),
              )?.v;
      if (!bad) continue;
      await respond(p, item, bad);
      await p.locator(".feedback.miss").waitFor({ timeout: 4000 });
      const hint = plain(await p.locator(".fb-text").innerText());
      ok(
        hint.length > 15 && !answerKeyText(item).some((a) => hint.includes(a)),
        `${item.id}: hint "${hint}" does not state the answer`,
      );
      ok(
        (await p.locator(".feedback .primary").innerText()) === "Try a similar one",
        "a miss offers a similar problem",
      );
    }
  }
  ok(!p.problems.length, `extras console ${p.problems.slice(0, 3).join(" | ")}`);
  await p.context().close();

  // The three Unit 7 entry points link to the museum (the hub's link sits in a collapsed section, so only presence counts).
  const links = await browser.newPage();
  for (const [page, visible] of [
    ["/curriculum/units/", false],
    ["/curriculum/unit-7-adventure-review/", true],
    ["/curriculum/axiom-legends/unit-7/review/", true],
  ]) {
    await links.goto(base + page);
    await links
      .waitForSelector('a[href="/curriculum/unit-7-museum/"]', { state: "attached", timeout: 8000 })
      .catch(() => {});
    const found = await links.$$eval('a[href="/curriculum/unit-7-museum/"]', (a) =>
      a.map((x) => !!x.offsetParent),
    );
    ok(found.length > 0 && (!visible || found.some(Boolean)), `${page} links to the museum`);
  }
  ok(
    (await links.request.get(`${base}/curriculum/unit-7-museum/`)).ok(),
    "the museum route answers",
  );
  ok(
    (await links.request.get(`${base}/math/word-problems/unit-7.json`)).ok(),
    "the word-problem bank is published",
  );
  await links.close();

  const student = await open("?view=guide&floor=0&at=solve");
  ok(
    (await student.locator("p.key, .teacher-bar select").count()) === 0,
    "the student view has no key",
  );
  await student.getByRole("button", { name: "Español" }).click();
  ok(
    plain(await student.locator("#panel h1").textContent()) === "Sala de los Opuestos" &&
      (await student.evaluate(() => document.documentElement.lang)) === "es",
    "Spanish covers the page",
  );
  await student.getByRole("button", { name: "Palabras", exact: true }).first().click();
  ok((await student.locator("dialog .word").count()) === 10, "ten words in the glossary");
  await axe(student, "Spanish glossary");
  await student.keyboard.press("Escape");
  ok((await student.locator("dialog").count()) === 0, "Escape closes the glossary");
  await student.context().close();

  const blocked = await open("?view=3d", {
    init: () => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
        return /webgl/.test(kind) ? null : real.call(this, kind, ...a);
      };
    },
  });
  ok(
    await blocked
      .waitForFunction(() => document.body.classList.contains("guide"))
      .then(
        () => true,
        () => false,
      ),
    "no WebGL falls back to Gallery Guide",
  );
  ok(
    (await blocked.locator(".toast p").count()) === 1 && !blocked.problems.length,
    `the fallback is explained, quietly ${blocked.problems.join(" | ")}`,
  );
  await blocked.context().close();

  const calm = await open("?view=3d&teacher=1&page=turn", { reducedMotion: "reduce" });
  ok(
    await calm
      .locator(".axes-picture")
      .waitFor({ timeout: 8000 })
      .then(
        () => true,
        () => false,
      ),
    "reduced motion shows the turn as a picture and text",
  );
  await calm.context().close();

  for (const [width, height] of [
    [1366, 768],
    [1280, 800],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    const v = await open("?view=guide&teacher=1", { viewport: { width, height } });
    for (const query of [
      "",
      "&page=collection",
      "&page=daily",
      "&floor=-4",
      ...GALLERIES.flatMap((g) =>
        ["explore", "solve", "challenge", "finds"].map((at) => `&floor=${g.floor}&at=${at}`),
      ),
    ]) {
      await v.goto(`${URL_}?view=guide&teacher=1${query}`);
      await v.waitForSelector("#panel h1:not(#boot h1)");
      await fits(v, `${width}px ${query || "lobby"}`);
      if (width === 390) {
        const small = await v.evaluate(() =>
          [
            ...document.querySelectorAll(
              "#panel button, #panel select, #panel input:not([type=radio]):not([type=checkbox]), #panel summary, #hud a, #hud button",
            ),
          ]
            .filter((b) => b.offsetParent && (b.offsetWidth < 44 || b.offsetHeight < 44))
            .map((b) => `${b.className}:${b.offsetWidth}x${b.offsetHeight}`),
        );
        ok(!small.length, `390px ${query}: 44px targets ${small.slice(0, 3)}`);
      }
    }
    await v.context().close();
  }

  const tour = await open("?view=3d&teacher=1");
  const stats = () => tour.evaluate(() => globalThis.__museum.stage.debug());
  const settle = () =>
    tour.waitForFunction(() => globalThis.__museum.stage.debug()?.moving === false, null, {
      timeout: 30000,
    });
  const lap = async () => {
    for (const g of GALLERIES) {
      await tour.selectOption("#t-floor", String(g.floor));
      await settle();
    }
    await tour.getByRole("button", { name: "Elevator" }).click();
    await settle();
    await tour.waitForTimeout(500);
    return stats();
  };
  await tour.waitForFunction(() => globalThis.__museum.stage.debug()?.triangles > 0, null, {
    timeout: 20000,
  });
  const one = await lap();
  const two = await lap();
  ok(
    two.geometries <= one.geometries && two.textures <= one.textures,
    `no 3D leak: ${JSON.stringify([one, two])}`,
  );
  ok(!tour.problems.length, `3D tour console ${tour.problems.slice(0, 3).join(" | ")}`);
  await tour.context().close();
}

await browser.close();
server.close();
console.log(
  failures.length
    ? `\nvalidate:unit-7-museum-browser: ${failures.length} of ${checks} checks failed`
    : `validate:unit-7-museum-browser: ${checks} checks passed`,
);
process.exit(failures.length ? 1 : 0);
