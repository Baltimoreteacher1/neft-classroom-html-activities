/**
 * Talking Characters (access-practice-lab/src/talk/*, src/views/talk-characters.js): the scene graph, the level fit of
 * every authored line, Spanish parity, the "no model, no judging" promise in the walker, the typed-reply cleaner with
 * hostile input, recording that never touches the network, and a source scan of the shipped files.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const { SCENES, CHARACTERS, sceneById } = await import(join(LAB, "src/talk/scenes.js"));
const E = await import(join(LAB, "src/talk/engine.js"));
const { levelFit } = await import(join(LAB, "src/level/index.js"));
const { defaultBank, seededRng } = await import(join(LAB, "src/level/utterances.js"));

const lines = (scene) =>
  Object.entries(scene.nodes).flatMap(([id, n]) => [
    ["say", id, n.say],
    ...(n.hint ? [["hint", id, n.hint]] : []),
    ...(n.options ?? []).map((o) => [`option ${o.id}`, id, o]),
  ]);

test("there are 2 characters and 4 scenes, two per character, one per grade band each", () => {
  assert.equal(Object.keys(CHARACTERS).length, 2);
  assert.equal(SCENES.length, 4);
  for (const id of Object.keys(CHARACTERS)) {
    const mine = SCENES.filter((s) => s.character === id);
    assert.deepEqual(mine.map((s) => s.band).sort(), ["3-5", "6-8"], id);
  }
});

test("every scene graph is sound: reachable, no dead ends, an ending from every node", () => {
  assert.deepEqual(E.scenesProblems(SCENES, CHARACTERS), []);
});

test("the checker catches a dead end, an unreachable node, a missing target and a Spanish copy", () => {
  const T = (en, es) => ({ en, es });
  const bad = {
    id: "bad",
    character: "pip",
    band: "3-5",
    level: 2,
    title: T("A", "B"),
    setting: T("C", "D"),
    start: "a",
    nodes: {
      a: {
        say: T("Hello there", "Hola"),
        options: [
          { id: "x", en: "Hi there", es: "Hi there", next: "ghost" },
          { id: "y", en: "Yes", es: "Sí", next: "loop" },
        ],
      },
      loop: {
        say: T("Again", "Otra vez"),
        options: [{ id: "z", en: "OK", es: "Bien", next: "loop" }],
      },
      orphan: { say: T("Alone", "Solo"), end: true },
    },
  };
  const out = E.sceneProblems(bad, CHARACTERS).join("\n");
  for (const want of [
    "missing node ghost",
    "unreachable",
    "no way to reach an ending",
    "Spanish is a copy",
  ])
    assert.match(out, new RegExp(want), want);
});

test("every English line, hint and sentence frame passes levelFit for its scene's target level", () => {
  let n = 0;
  for (const s of SCENES)
    for (const [kind, id, l] of lines(s)) {
      const fit = levelFit(l.en, s.level, { lang: "en" });
      assert.ok(
        fit.ok,
        `${s.id}/${id} ${kind} at level ${s.level}: ${l.en} -> ${fit.reasons.map((r) => r.code)}`,
      );
      n++;
    }
  assert.ok(n >= 80, `swept ${n} lines`);
});

test("every Spanish line exists, is not the English, and every node has an authored say", () => {
  for (const s of SCENES)
    for (const [kind, id, l] of lines(s)) {
      assert.ok(l.es?.trim(), `${s.id}/${id} ${kind} has Spanish`);
      assert.notEqual(
        l.es.trim().toLowerCase(),
        l.en.trim().toLowerCase(),
        `${s.id}/${id} ${kind}`,
      );
    }
});

test("bank lines used by the walker are claim-free at every level, with Spanish, and pass levelFit", () => {
  for (let level = 1; level <= 6; level++)
    for (const fn of ["greet", "clarify", "encourage", "move_on"]) {
      const seen = new Set();
      for (let i = 0; i < 60; i++) {
        const l = E.bankLine(fn, level, { rng: seededRng(i) });
        seen.add(l.id);
        assert.ok(!E.CLAIMS_TO_AVOID.test(l.en), `${fn} L${level}: ${l.en}`);
        assert.ok(l.es && l.es !== l.en, `${fn} L${level} has Spanish`);
        assert.ok(levelFit(l.en, level, { lang: "en" }).ok, `${l.id} fits`);
        assert.ok(!/\{\w+\}/.test(l.en), "no unfilled slot");
      }
      assert.ok(seen.size >= 1);
    }
  // and a bank line that makes a claim exists, so the filter is doing real work
  assert.ok(defaultBank.variants("clarify", 2).some((u) => E.CLAIMS_TO_AVOID.test(u.text)));
});

test("a full walk by picking frames reaches an ending in every scene, whichever options are picked", () => {
  for (const s of SCENES)
    for (const pickIndex of [0, 1, 2]) {
      let st = E.startScene(s, { rng: seededRng(3) });
      for (let i = 0; i < 20 && !st.ended; i++) {
        const opts = s.nodes[st.node].options;
        st = E.choose(s, st, opts[Math.min(pickIndex, opts.length - 1)].id);
      }
      assert.ok(st.ended, `${s.id} pick ${pickIndex}`);
      assert.equal(st.log.filter((e) => e.role === "student").length, st.path.length - 1);
    }
});

test("typed and recorded answers are content-blind: the same next node whatever was typed", () => {
  const junk = [
    "yes",
    "no",
    "I want pizza",
    "pizza pizza",
    "asdf",
    "🍕",
    "<b>hi</b>",
    "no sé",
    "x".repeat(5000),
    "I hate this",
    "Great answer!!",
    "42",
  ];
  for (const s of SCENES)
    for (const [id, n] of Object.entries(s.nodes)) {
      if (!n.open) continue;
      const base = E.startScene(s);
      const st = { ...base, node: id };
      const targets = new Set(junk.map((t) => E.reply(s, st, "typed", t).node));
      assert.deepEqual([...targets], [n.open], `${s.id}/${id}`);
      assert.equal(E.reply(s, st, "voice").node, n.open);
    }
});

// Lines a student can reach by typing or recording are the ones the character says about an answer it never read.
// They may be a courtesy, the next question or a farewell. They may not claim understanding, praise, or assume what was said.
const ASSUMES =
  /\b(good|great|nice|thanks to you|that helps|you (said|told|mean)|thank you for (helping|going|working|telling|sharing)|thanks for (telling|helping|sharing)|i understand)\b/i;
const openTargets = (scene) =>
  new Set(Object.values(scene.nodes).flatMap((n) => (n.open ? [n.open] : [])));

test("every line reached by a typed or recorded reply claims nothing about what was said", () => {
  let n = 0;
  for (const s of SCENES)
    for (const id of openTargets(s)) {
      const say = s.nodes[id].say;
      for (const lang of ["en", "es"]) {
        const text = say[lang];
        if (lang === "en")
          assert.ok(!E.CLAIMS_TO_AVOID.test(text) && !ASSUMES.test(text), `${s.id}/${id}: ${text}`);
        else
          assert.ok(
            !/gracias por (decírmelo|ayudarme|ir conmigo)|gracias a ti|ya entiendo/i.test(text),
            `${s.id}/${id}: ${text}`,
          );
      }
      n++;
    }
  assert.ok(n >= 8, `checked ${n} open-target lines`);
});

test("the open-target check can fail: a line that claims to understand is caught", () => {
  assert.ok(
    ASSUMES.test("Thanks to you, I understand the plan now.") &&
      E.CLAIMS_TO_AVOID.test("I understand."),
  );
  assert.ok(ASSUMES.test("Thank you for telling me."));
});

test("no character line contains or reacts to typed text", () => {
  const s = sceneById("pip-lunch");
  const st = E.reply(s, E.startScene(s), "typed", "SECRET-MARKER-123");
  const said = st.log
    .filter((e) => e.role === "character")
    .map((e) => `${e.en} ${e.es}`)
    .join(" ");
  assert.ok(!said.includes("SECRET-MARKER"));
  assert.equal(st.log.at(-2).text, "SECRET-MARKER-123"); // shown back as the student's own line
});

test("bad inputs are refused and change nothing", () => {
  const s = sceneById("mari-pencil");
  const st = E.startScene(s);
  for (const bad of ["", "   ", "<>", "<script></script>", "\u0000‮", null, undefined, 7, {}]) {
    const r = E.reply(s, st, "typed", bad);
    assert.ok(r.error, `refused ${String(bad)}`);
    assert.equal(r.node, st.node);
    assert.equal(r.log.length, st.log.length);
  }
  assert.ok(E.choose(s, st, "not-an-option").error);
  assert.ok(E.reply(s, st, "telepathy", "hi").error);
  assert.ok(E.hint(s, { ...st, node: "doneShare" }).error);
  const ended = { ...st, ended: true };
  assert.ok(E.choose(s, ended, "yes").error && E.again(s, ended).error);
});

test("cleanReply strips markup and control characters and caps length", () => {
  assert.equal(E.cleanReply("<img src=x onerror=alert(1)>hello").text, "hello");
  assert.equal(E.cleanReply("a\u0000b‮c​d").text, "a b c d");
  assert.equal(E.cleanReply("x".repeat(10000)).text.length, E.MAX_REPLY_CHARS);
  assert.equal(E.cleanReply("  two   spaces ").text, "two spaces");
});

test("say it another way keeps the node, uses a claim-free line, and adds encouragement on the second try", () => {
  const s = sceneById("pip-lunch");
  let st = E.startScene(s);
  const node = st.node;
  st = E.again(s, st);
  st = E.again(s, st);
  assert.equal(st.node, node);
  assert.equal(st.tries, 2);
  const fns = st.log.filter((e) => e.fn).map((e) => e.fn);
  assert.deepEqual(fns, ["greet", "clarify", "clarify", "encourage"]);
  for (const e of st.log.filter((x) => x.source === "bank"))
    assert.ok(!E.CLAIMS_TO_AVOID.test(e.en), e.en);
});

test("progress keeps only known scene ids with a date, nothing else", () => {
  const ids = SCENES.map((s) => s.id);
  assert.deepEqual(
    E.cleanProgress(
      { "pip-lunch": "2026-12-04", evil: "2026-12-04", "mari-pencil": "yesterday", name: "Ana" },
      ids,
    ),
    { "pip-lunch": "2026-12-04" },
  );
  assert.deepEqual(E.cleanProgress("x", ids), {});
  assert.deepEqual(E.cleanProgress([1], ids), {});
});

test("recording never calls fetch, sendBeacon or XHR; the Blob stays in memory", async () => {
  const { wireRecordControl } = await import(join(LAB, "src/ui/shared/record-control.js"));
  const { makeI18n } = await import(join(LAB, "src/i18n.js"));
  const dom = new JSDOM(`<!doctype html><div id="r"></div>`);
  globalThis.document = dom.window.document;
  globalThis.window = dom.window;
  const calls = [];
  const trap =
    (name) =>
    (..._a) => (calls.push(name), Promise.reject(new Error("network")));
  globalThis.fetch = trap("fetch");
  dom.window.fetch = trap("window.fetch");
  dom.window.navigator.sendBeacon = trap("sendBeacon");
  dom.window.XMLHttpRequest = function () {
    calls.push("xhr");
  };
  class Rec {
    constructor() {
      this.state = "inactive";
      this.mimeType = "audio/webm";
    }
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable({ data: { size: 3 } });
      this.onstop();
    }
  }
  let got = null;
  const ctl = wireRecordControl(dom.window.document.getElementById("r"), {
    I: makeI18n("en"),
    onRecorded: (b) => (got = b),
    env: {
      getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }),
      MediaRecorder: Rec,
      URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} },
      Audio: class {
        play() {}
        pause() {}
      },
    },
  });
  dom.window.document.querySelector('[data-act="record"]').click();
  await new Promise((r) => setTimeout(r, 10));
  dom.window.document.querySelector('[data-act="stop"]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(got instanceof dom.window.Blob || got?.size >= 0, "a blob was handed to the caller");
  ctl.destroy();
  assert.deepEqual(calls, []);
});

test("shipped files use no speech recognition, no network calls and no level engine in the student route", () => {
  const files = ["src/talk/scenes.js", "src/talk/engine.js", "src/views/talk-characters.js"];
  for (const f of files) {
    const text = readFileSync(join(LAB, f), "utf8");
    for (const banned of [
      /SpeechRecognition/i,
      /\bfetch\s*\(/,
      /sendBeacon/,
      /XMLHttpRequest/,
      /WebSocket/,
      /EventSource/,
      /https?:\/\//,
      /\banalyzeText\b/,
      /\blevelFit\b/,
      /\bsimplify\b/,
      /indexedDB/i,
      /localStorage/,
    ])
      assert.ok(!banned.test(text), `${f} must not match ${banned}`);
  }
});

test("the data-map device flow names the files and says nothing leaves the device", () => {
  const map = JSON.parse(readFileSync(join(REPO_ROOT, "data/data-map.json"), "utf8"));
  const flow = map.flows.find((f) => f.id === "dev-talk-characters");
  assert.ok(flow, "flow declared");
  assert.equal(flow.leavesDevice, false);
  assert.equal(flow.channel, "device");
  for (const f of [
    "access-practice-lab/src/views/talk-characters.js",
    "access-practice-lab/src/talk/engine.js",
  ])
    assert.ok(flow.sources.includes(f));
});

test("the review copy of the scenes is fresh, so an edited scene cannot keep an old Spanish review", async () => {
  const { sceneJson, OUT } = await import("./generate-talk-scenes-json.mjs");
  const { readFileSync } = await import("node:fs");
  assert.equal(readFileSync(OUT, "utf8"), sceneJson(), "run npm run generate:talk-scenes");
});
