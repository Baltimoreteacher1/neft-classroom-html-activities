#!/usr/bin/env node
// Visual Model Builder (teacher-tools/model-builder/, student page /models/): parsers, validation, link round
// trips, the language deep link, the static pictures, the Word image path and the student page's gate status.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import { isTeacherSurface } from "../functions/_lib/teacher-surface.js";
import { decodeModel, encodeModel, studentPath, unpack } from "../models/lib/codec.js";
import { parseEquation } from "../models/lib/equation-model.js";
import {
  missionsFor,
  OBJECTIVES,
  scenarioCard,
  scenarioPath,
  validateScenario,
} from "../models/lib/language-model.js";
import {
  checkAnswer,
  simplify,
  tableRows,
  tapeParts,
  validateRatio,
} from "../models/lib/ratio-model.js";
import {
  equationSvg,
  esc,
  ratioSvg,
  scenarioSvg,
  vocabSvg,
  wrap,
} from "../models/lib/render-svg.js";
import { checkSort, sortCards, usableEntries } from "../models/lib/vocab-model.js";

let passed = 0;
const t = async (name, fn) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};
const root = new URL("..", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// ── equation ──
await t("one- and two-step equations parse to balance sides with the right solution", () => {
  const cases = [
    ["3x + 4 = 19", 2, 5],
    ["x/2 - 3 = 5", 2, 16],
    ["5 = 2x - 1", 2, 3],
    ["x + 7 = 12", 1, 5],
    ["4n = 28", 1, 7],
    ["2(x + 1) = 14", 2, 6],
    ["−x + 4 = 10", 2, -6],
  ];
  for (const [text, steps, x] of cases) {
    const r = parseEquation(text);
    assert.ok(r.ok, text);
    assert.equal(r.steps, steps, text);
    assert.equal(r.solution.n / r.solution.d, x, text);
  }
  assert.equal(parseEquation("4n = 28").v, "n");
});

await t("invalid equations are refused with a clear EN and ES message", () => {
  const bad = {
    "3x + 4": "noEquals",
    "3x < 5": "inequality",
    "x^2 = 4": "linear",
    "x + y = 3": "oneVariable",
    "4 = 4": "noVariable",
    "x = 5": "solved",
    "2x + 1 = 2x + 3": "noSolution",
    "3x + 2 = x + 10 - 2x/5": "steps",
    "99999x = 3": "tooBig",
    "3x + = 4": "end",
    "3x $ 4 = 1": "char",
    "": "empty",
  };
  for (const [text, code] of Object.entries(bad)) {
    const r = parseEquation(text);
    assert.equal(r.ok, false, text);
    assert.equal(r.code, code, text);
    assert.ok(r.message.en.length > 10 && r.message.es.length > 10, text);
    assert.notEqual(r.message.en, r.message.es, text);
  }
});

// ── ratio ──
await t(
  "ratio validation: whole numbers 1-100, named different units, a view, k 2-10, tape parts <= 12",
  () => {
    const ok = validateRatio({
      a: "3",
      au: "cups of flour",
      b: 2,
      bu: "cups of sugar",
      view: "tape",
      k: 4,
    });
    assert.ok(ok.ok);
    assert.deepEqual(ok.config, {
      a: 3,
      au: "cups of flour",
      b: 2,
      bu: "cups of sugar",
      view: "tape",
      k: 4,
    });
    const base = { a: 3, au: "laps", b: 2, bu: "minutes", view: "table", k: 4 };
    for (const [patch, field] of [
      [{ a: 0 }, "a"],
      [{ a: 2.5 }, "a"],
      [{ b: 101 }, "b"],
      [{ au: "" }, "au"],
      [{ bu: "<script>" }, "bu"],
      [{ bu: "Laps" }, "bu"],
      [{ view: "pie" }, "view"],
      [{ k: 1 }, "k"],
      [{ k: 11 }, "k"],
      [{ a: 13, b: 1, view: "tape" }, "view"],
    ]) {
      const r = validateRatio({ ...base, ...patch });
      assert.equal(r.ok, false, JSON.stringify(patch));
      assert.equal(r.field, field, JSON.stringify(patch));
      assert.ok(r.message.en && r.message.es);
    }
    assert.equal(
      validateRatio({ ...base, a: 26, b: 2, view: "tape" }).ok,
      false,
      "26:2 is 13:1 in lowest terms",
    );
    assert.ok(validateRatio({ ...base, a: 24, b: 2, view: "tape" }).ok, "24:2 is 12:1");
  },
);

await t("ratio rows, tape parts and answer checks", () => {
  const c = validateRatio({ a: 6, au: "red", b: 4, bu: "blue", view: "table", k: 5 }).config;
  assert.deepEqual(
    tableRows(c).map((r) => [r.m, r.a, r.b, r.ask]),
    [
      [1, 6, 4, false],
      [2, 12, 8, false],
      [3, 18, 12, false],
      [5, 30, 20, true],
    ],
  );
  assert.deepEqual(simplify(6, 4), { a: 3, b: 2, g: 2 });
  assert.deepEqual(tapeParts(c), { pa: 3, pb: 2, partA: 2, partB: 2 });
  assert.deepEqual(checkAnswer(c, "20"), { ok: true });
  assert.deepEqual(checkAnswer(c, " 20.0 "), { ok: true });
  assert.equal(checkAnswer(c, "28").reason, "added"); // 4 + (30 - 6)
  assert.equal(checkAnswer(c, "21").reason, "wrong");
  assert.equal(checkAnswer(c, "twenty").reason, "unreadable");
});

// ── links ──
await t("every kind round-trips through the student link and re-validates", () => {
  const eq = parseEquation("2x + 5 = 17");
  const models = [
    { kind: "eq", lang: "en", eq: eq.eq, v: eq.v },
    { kind: "eq", lang: "es", eq: parseEquation("x/3 + 1 = 4").eq, v: "x" },
    {
      kind: "ratio",
      lang: "both",
      ratio: validateRatio({ a: 3, au: "tazas", b: 5, bu: "vasos", view: "dnl", k: 6 }).config,
    },
    { kind: "vocab", lang: "both", id: "absolute-value" },
  ];
  for (const m of models) {
    const code = encodeModel(m);
    assert.match(code, /^[A-Za-z0-9_-]+$/);
    const back = decodeModel(code);
    assert.ok(back.ok, m.kind);
    assert.equal(encodeModel(back.model), code, `${m.kind} is stable`);
    assert.ok(studentPath(m).startsWith("/models/?m="));
  }
});

await t("tampered or foreign links are refused, never thrown", () => {
  for (const bad of ["", "%%%", "a".repeat(700), "eyJ2IjoyfQ", "bm90IGpzb24"])
    assert.equal(decodeModel(bad).ok, false, bad);
  assert.equal(
    unpack({ v: 1, k: "eq", x: "x", s: ["1", "0", "0", "5"] }).ok,
    false,
    "x = 5 is already solved",
  );
  assert.equal(unpack({ v: 1, k: "eq", x: "x", s: ["1", "2", "0", "5", "9"] }).ok, false);
  assert.equal(
    unpack({ v: 1, k: "ratio", a: 3, au: "a", b: 2, bu: "a", view: "table", q: 4 }).ok,
    false,
  );
  assert.equal(unpack({ v: 1, k: "vocab", id: "../../etc" }).ok, false);
  assert.equal(unpack({ v: 1, k: "lang" }).ok, false);
  assert.throws(() => encodeModel({ kind: "ratio", lang: "en", ratio: { a: 0 } }));
});

// ── vocabulary ──
const vocabData = JSON.parse(read("data/ewl/pocket-reference.json"));
const entries = usableEntries(vocabData);
await t("vocabulary comes from the Pocket Reference: complete entries only, sortable cards", () => {
  assert.ok(entries.length > 200, `${entries.length}`);
  for (const e of entries) {
    const cards = sortCards(e);
    assert.equal(cards.length, 2);
    assert.ok(
      checkSort(
        cards.find((c) => c.kind === "example"),
        "example",
      ),
    );
    assert.ok(
      !checkSort(
        cards.find((c) => c.kind === "non"),
        "example",
      ),
    );
  }
  const firsts = new Set(entries.map((e) => sortCards(e)[0].kind));
  assert.equal(firsts.size, 2, "the example is not always first");
});

// ── language scenario ──
await t(
  "language scenarios: every band x objective has a mission, and the link encodes band and tier",
  () => {
    for (const band of ["K", "1", "2-3", "3-5", "6-8"])
      for (const obj of OBJECTIVES) assert.ok(missionsFor(band, obj).length > 0, `${band} ${obj}`);
    const m = missionsFor("6-8", "Argue")[0];
    const path = scenarioPath({ band: "6-8", obj: "Argue", mission: m.id, sup: "cues" });
    assert.equal(
      path,
      `/access-practice-lab/future-language/${m.system}/${m.id}?grades=6-8&tier=2`,
    );
    assert.match(
      scenarioPath({
        band: "3-5",
        obj: "Inform",
        mission: missionsFor("3-5", "Inform")[0].id,
        sup: "frames",
      }),
      /grades=4-5&tier=1$/,
    );
    assert.equal(
      validateScenario({ band: "K", obj: "Argue", mission: m.id, sup: "cues" }).field,
      "mission",
    );
    assert.equal(
      validateScenario({ band: "6-8", obj: "Shout", mission: m.id, sup: "cues" }).field,
      "obj",
    );
    assert.throws(() => scenarioPath({ band: "6-8", obj: "Argue", mission: m.id, sup: "loud" }));
    const card = scenarioCard({ band: "6-8", obj: "Argue", mission: m.id, sup: "independent" });
    assert.equal(card.support, m.scaffolds.tier3);
    assert.ok(ALL_MISSIONS.length >= 40);
  },
);

await t(
  "the Practice Lab reads ?tier= on a mission deep link, once, without blocking the learner's own tier buttons",
  () => {
    assert.match(
      read("access-practice-lab/src/main.js"),
      /view: "future-language",[\s\S]{0,300}?tier: q\.get\("tier"\)/,
    );
    const view = read("access-practice-lab/src/views/future-language.js");
    assert.match(view, /ui\.tierLinkApplied !== tierKey/);
    assert.match(view, /ui\.supportTierOverride\[ctx\.route\.missionId\] = tier/);
  },
);

// ── pictures ──
await t(
  "static pictures are self-contained SVG with a title and description, and hide the answer",
  () => {
    const eq = parseEquation("3x + 4 = 19");
    const c = validateRatio({
      a: 3,
      au: "cups of flour",
      b: 2,
      bu: "cups of sugar",
      view: "table",
      k: 7,
    }).config;
    const m = missionsFor("6-8", "Explain")[0];
    const svgs = [
      equationSvg({ eq: eq.eq, v: eq.v }),
      ...["table", "dnl", "tape"].map((view) => ratioSvg({ ...c, view })),
      vocabSvg(entries[0], { lang: "both" }),
      scenarioSvg(scenarioCard({ band: "6-8", obj: "Explain", mission: m.id, sup: "frames" }), {
        lang: "es",
      }),
    ];
    for (const svg of svgs) {
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 720 \d+"/);
      assert.match(
        svg,
        /<title id="vmsvg\d+-t">[^<]+<\/title><desc id="vmsvg\d+-d">[^<]+<\/desc><style>/,
      );
      assert.ok(!/href=|<script|url\(/.test(svg), "no external reference");
    }
    for (const view of ["table", "dnl", "tape"]) {
      assert.ok(!ratioSvg({ ...c, view }).includes(">14<"), `${view} hides 2 x 7`);
      assert.ok(ratioSvg({ ...c, view }, { reveal: true }).includes("14"), `${view} key shows it`);
    }
    assert.ok(ratioSvg({ ...c, au: "<b>" }).includes("&#60;b&#62;"), "text is escaped");
    assert.deepEqual(wrap("one two three four", 9), ["one two", "three", "four"]);
    const quiz = vocabSvg(entries[0], { cards: false });
    assert.ok(
      !quiz.includes(esc(entries[0].example)) && !quiz.includes(esc(entries[0].nonExample)),
      "the student picture does not answer the sort",
    );
    assert.ok(
      vocabSvg(entries[0]).includes(esc(entries[0].example)),
      "the printed card shows both",
    );
    const withIcon = vocabSvg(entries[0], {
      iconSvg: '<svg viewBox="0 0 64 64" width="64" height="64" role="img"><title>t</title></svg>',
    });
    for (const tag of withIcon.match(/<svg\b[^>]*>/g)) {
      const names = [...tag.matchAll(/\s([a-z:-]+)=/g)].map((m) => m[1]);
      assert.equal(new Set(names).size, names.length, `duplicate attribute in ${tag}`);
    }
  },
);

// ── Word export ──
await t(
  "NeftDocx.exportBlocks writes a picture into a valid .docx (and text-only exports are unchanged)",
  () => {
    const sandbox = {
      window: {},
      TextEncoder,
      Blob,
      Uint8Array,
      Uint32Array,
      document: {},
      setTimeout,
      URL,
    };
    vm.runInNewContext(read("assets/docx-export.js"), sandbox);
    const D = sandbox.window.NeftDocx;
    assert.equal(typeof D.exportBlocks, "function");
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
    return Promise.all([
      D.buildDocx([
        { t: "title", text: "Ratio" },
        { t: "image", data: png, w: 1440, h: 400, alt: "A tape diagram" },
      ]).arrayBuffer(),
      D.buildDocx([{ t: "p", text: "Plain" }]).arrayBuffer(),
    ]).then(([withImage, plainDoc]) => {
      const s = Buffer.from(withImage).toString("latin1");
      for (const part of [
        "word/media/image1.png",
        "word/_rels/document.xml.rels",
        'Extension="png"',
        'r:embed="rIdImg1"',
        'descr="A tape diagram"',
        'cx="5943600"',
      ])
        assert.ok(s.includes(part), part);
      const p = Buffer.from(plainDoc).toString("latin1");
      assert.ok(
        !p.includes("word/media") && !p.includes('Extension="png"') && !p.includes("xmlns:pic"),
      );
    });
  },
);

// ── gate ──
await t(
  "the student page and the code it loads are student paths; the builder is a teacher path",
  () => {
    for (const p of [
      "/models/",
      "/models/?m=abc",
      "/models/index.html",
      "/models/lib/views.js",
      "/models/lib/codec.js",
      "/models/models.css",
      "/algebra-balance-scale/balance-model.js",
      "/data/ewl/pocket-reference.json",
      "/assets/ewl/reference-icons.js",
      "/access-practice-lab/future-language/worlds/wk-sunny-garden",
    ])
      assert.equal(isTeacherSurface(p), false, p);
    assert.equal(isTeacherSurface("/teacher-tools/model-builder/"), true);
    const page = read("models/index.html");
    assert.ok(
      !/teacher/i.test([...page.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).join(" ")),
      "student page loads nothing from a teacher path",
    );
    for (const f of [
      "codec.js",
      "views.js",
      "render-svg.js",
      "ratio-model.js",
      "vocab-model.js",
      "equation-check.js",
      "export.js",
    ])
      assert.ok(!/from\s+["'][^"']*teacher/.test(read(`models/lib/${f}`)), f);
  },
);

console.log(`visual-model-builder: ${passed} checks passed.`);
