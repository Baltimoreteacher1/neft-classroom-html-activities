// Regressions from play-testing the older math games (December 2026).
// Run: node tools/cabinet-play-bugs.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
/** Source from `start` through the first following `end`. */
function slice(src, start, end) {
  const i = src.indexOf(start);
  assert.ok(i >= 0, "missing: " + start);
  const j = src.indexOf(end, i + start.length);
  assert.ok(j >= 0, "missing end of: " + start);
  return src.slice(i, j + end.length);
}
const run = (code, context = {}) => {
  vm.createContext(context);
  vm.runInContext(code, context);
  return context;
};
/** A Phaser scene method as a plain function over a stub `this`. */
const method = (src, scene, name, context = {}) => {
  const code = slice(src, `${scene}.prototype.${name} = function`, "\n      };");
  return run(
    `const ${scene} = function () {}; ${code} this.fn = ${scene}.prototype.${name};`,
    context,
  ).fn;
};
const textStub = () => {
  const t = {
    text: "",
    setText: (v) => ((t.text = v), t),
    setColor: () => t,
    setAlpha: () => t,
    setVisible: () => t,
  };
  return t;
};

/* 1. The world map printed "[object Object]" for every {en, es} title. */
for (const lang of ["en", "es"]) {
  const dom = new JSDOM(read("math/games/practice-arcade/map.html"), {
    runScripts: "dangerously",
    url: "https://example.test/math/games/practice-arcade/map.html",
    beforeParse(window) {
      window.localStorage.setItem("pa-lang", lang);
      window.fetch = async () => ({
        ok: true,
        json: async () => ({
          lessons: [{ id: "3-1", unit: 3, lesson: 1, title: { en: "Ratios", es: "Razones" } }],
        }),
      });
    },
  });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(
    dom.window.document.querySelector("#unit-3 .lesson .name").textContent,
    lang === "es" ? "1. Razones" : "1. Ratios",
  );
  dom.window.close();
}

/* 2. Focus stayed on "Launch mission", so the lock key restarted the mission. */
{
  const dom = new JSDOM("<!doctype html><title>Area</title><body><canvas></canvas></body>", {
    runScripts: "outside-only",
    url: "https://example.test/math/unit-5/games/unit5-area-architect.html",
  });
  const { window } = dom;
  const canvas = window.document.querySelector("canvas");
  window.ResizeObserver = class {
    observe() {}
  };
  window.__flagshipGame = {
    canvas,
    config: { width: 800, height: 600 },
    scale: { refresh() {}, updateBounds() {} },
    sound: {},
    scene: {
      scenes: [
        {
          scene: { key: "GameScene", isActive: () => false, isPaused: () => false },
          events: { on() {} },
        },
      ],
      getScenes: () => [],
      getScene: () => null,
      start() {},
      stop() {},
    },
  };
  window.eval(read("math/games/shared/flagship-studio.js"));
  const start = window.document.querySelector("#fm-start");
  start.focus();
  start.click();
  start.disabled = false; // enabled by the game once its scenes exist
  start.click();
  assert.equal(
    window.document.activeElement,
    canvas,
    "Launch mission hands the keyboard to the game",
  );
  window.close();
}

/* 3. Review Arcade pictures and help. */
{
  await import("../math/review-arcade/models.js");
  const Models = globalThis.ReviewModels;
  const page = read("math/review-arcade/index.html");
  const BANK = run(slice(page, "const BANK = {", "\n      };") + " this.BANK = BANK;").BANK;
  const all = Object.values(BANK).flat();
  const printer = all.find((q) => q.q.startsWith("A printer prints 48 pages"));
  assert.equal(printer.model.total[0], "48 pages");
  assert.equal(printer.model.parts, 4);
  assert.doesNotMatch(Models.render(printer.model, "en"), /\b12\b|\b10\b/);
  for (const q of all) {
    for (const key of ["hint", "hint_es", "step", "step_es"]) assert.ok(q[key], `${key}: ${q.q}`);
    if (!q.model) continue;
    for (const lang of ["en", "es"]) {
      const html = Models.render(q.model, lang);
      assert.ok(html, q.q);
      assert.doesNotMatch(html, /undefined|NaN|object Object/, q.q);
    }
  }
  // Every number a sharing or ratio picture shows is one the question states.
  for (const q of all.filter((q) => ["share", "tape"].includes(q.model?.type))) {
    const m = q.model;
    const shown = m.type === "share" ? [m.total, m.parts] : [m.a.parts, m.b.parts, m.known.value];
    for (const value of shown) {
      const n = String(Array.isArray(value) ? value[0] : value).match(/\d+(\.\d+)?/)[0];
      assert.ok(q.q.replace(/\$/g, "").replace("Three", "3").includes(n), `${n} is not in: ${q.q}`);
    }
  }
  const help = run(
    slice(page, "function defaultHintFor(q) {", "\n      /* ── Language").replace(
      /\n      \/\* ── Language$/,
      "",
    ) + " this.hint = defaultHintFor; this.step = concreteStepFor;",
    { lang: "en" },
  );
  const bare = { why: "Unit rate = 48 ÷ 4 = 12 pages per minute." };
  assert.doesNotMatch(help.hint(bare) + help.step(bare), /12/);
  const handle = slice(page, "function handleAnswer(choiceIdx) {", "function nextQuestion");
  assert.doesNotMatch(handle, /btns\[q\.answer\]\.classList/, "a miss never highlights the answer");
  assert.match(handle, /: \(state\.triesOnCurrent === 1[^;]+concreteStepFor\(q\)/);
}

/* 4. Misses that printed the solution. */
{
  const u4 = read("math/games/u4-percent-power/index.html");
  const { concreteHint } = run(
    slice(u4, "function concreteHint", "\n      }") + " this.concreteHint = concreteHint;",
  );
  const part = concreteHint({ kind: "part", targetPct: 70, tenth: 4 }, "shade");
  assert.doesNotMatch(part, /Shade 7 of/);
  assert.doesNotMatch(
    concreteHint({ kind: "decimal", targetPct: 75, dec: "0.75" }, "shade"),
    /7 and a half/,
  );

  const u5 = read("math/games/u5-area-attack/index.html");
  assert.doesNotMatch(
    slice(u5, "GameScene.prototype.lockIn = function", "Step 2: state the area"),
    /exact cover|p\.cells\.forEach/,
  );

  const u9 = read("math/games/u9-coordinate-quest/index.html");
  const hintText = textStub();
  method(u9, "GameScene", "updateCoach", { C: {} }).call({
    chosenLevel: 1,
    phase: "plot",
    problem: { tx: 3, ty: 4 },
    mx: 3,
    my: 4,
    hintText,
  });
  assert.doesNotMatch(hintText.text, /✓|you are at/, "no verdict before Lock In");

  const u10 = read("math/games/u10-volume-blast/index.html");
  const layers = textStub();
  method(u10, "GameScene", "updateCoach", { vbLevel: 1, fmtHalf: (v) => String(v / 2) }).call({
    problem: { l: 10, w: 4, h: 4 },
    phase: "answer",
    nextMode: false,
    hintText: layers,
  });
  assert.doesNotMatch(layers.text, /\d/, "the coach gives the method, not the working");

  const u8 = read("math/games/u8-data-dash/index.html");
  const coach = method(u8, "GameScene", "coachStep", { DOT_CAP: 12 }).call({
    problem: { target: 3 },
    n: 6,
    lo: 1,
    hi: 6,
    counts: [2, 0, 0, 0, 0, 0],
    misses: 0,
    totalDots: () => 2,
  });
  assert.doesNotMatch(coach.text, /Tap \d|ABOVE|BELOW 3\. /);

  const dash = read("math/unit-4/games/unit4-discount-dash.html");
  assert.doesNotMatch(dash, /workItOut|wholeCheck\(/);
  const step = run("this.tx = {" + slice(dash, "stepLane: {", "\n        },") + "};").tx.stepLane;
  for (const lang of ["en", "es"]) assert.doesNotMatch(step[lang](2, "$50", 20), /\$40/);

  const u9v = read("math/unit-9/games/unit9-variable-velocity.html");
  const answerWrong = slice(u9v, "answerWrong(q, why, after) {", "\n        plotPoint(");
  assert.doesNotMatch(answerWrong, /q\.explain|q\.plotY|Here is how/);
}

/* 5. Factor Frenzy: a branch of one tree counted as a solved challenge. */
{
  const u1 = read("math/games/u1-factor-frenzy/index.html");
  const events = [];
  const flash = run(
    slice(u1, "function flash(msg, cls, solved) {", "\n      }") + " this.flash = flash;",
    {
      $: () => ({}),
      srSay() {},
      CustomEvent: class {
        constructor(_type, init) {
          this.detail = init.detail;
        }
      },
      document: { dispatchEvent: (e) => events.push(e.detail) },
    },
  ).flash;
  flash("12 = 3 × 4", "good");
  flash("Vault unlocked!", "good", true);
  flash("Not a factor", "bad");
  assert.deepEqual(
    events.map((e) => e.step),
    [true, false, false],
  );

  const studio = read("assets/game-studio.js");
  const session = { attempts: 0, correct: 0 };
  const note = run(
    slice(studio, "function noteFeedback(detail) {", "session.attempts += 1;") +
      " return true; } this.note = noteFeedback;",
    { session },
  ).note;
  assert.equal(note({ correct: true, step: true }), false);
  assert.equal(session.attempts, 0);
  assert.equal(note({ correct: true, step: false }), true);
}

console.log(
  "cabinet-play-bugs: map titles, launch focus, review pictures, miss help and solve counting pass",
);
