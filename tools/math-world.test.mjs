// Math World: the map data, the region models, saved-progress readers, recommendation rules and percent generators.
//   node tools/math-world.test.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { createStore } from "../assets/math-investigations/store.mjs";
import { MOTIFS } from "../assets/math-world/motifs.mjs";
import { buildSet, COUNT, checkTyped, toCard } from "../assets/math-world/practice-core.mjs";
import {
  allEvidence,
  lessonEvidence,
  PASSPORT,
  STUDIO_PREFIX,
} from "../assets/math-world/progress.mjs";
import { MAX_SUGGESTIONS, REVIEW_AFTER_MS, recommend } from "../assets/math-world/recommend.mjs";
import { LESSON_ORDER, REGIONS, regionById } from "../assets/math-world/regions.mjs";
import { build as buildReference, OUT as REFERENCE } from "../scripts/generate-math-world-data.mjs";
import { makeCopyFilter } from "../scripts/lib/copy-filter.mjs";
import { evaluate, falseClaims, numbersIn, rat, same } from "./lib/math-investigations-check.mjs";
import { loadStudio } from "./lib/studio-vm.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = (rel) => JSON.parse(readFileSync(join(ROOT, rel), "utf8"));
const ctx = loadStudio({ gen: true, viz: true });
vm.runInContext(readFileSync(join(ROOT, "assets/math-world/percent-gen.js"), "utf8"), ctx, {
  filename: "percent-gen.js",
});
const G = ctx.StudioGen;
const registry = json("data/math-studio/registry.json").lessons;
const { traps } = json("data/practice-studio/misconceptions.json");
let checks = 0;
const test = (name, fn) => {
  try {
    fn();
    checks++;
  } catch (error) {
    console.error(`✗ ${name}`);
    throw error;
  }
};

// ---- Map data -----------------------------------------------------------------------------------------------------------
test("every lesson in Units 2 to 9 is on the map exactly once", () => {
  const lessons = Object.values(registry)
    .map((l) => l.id)
    .filter((id) => !/^(1|10)-/.test(id))
    .sort();
  assert.deepEqual([...LESSON_ORDER].sort(), lessons);
  assert.equal(new Set(LESSON_ORDER).size, LESSON_ORDER.length);
});
test("Units 1 and 10 are not on the map", () =>
  assert.ok(!LESSON_ORDER.some((id) => /^(1|10)-/.test(id))));
test("every region has names, goals, a motif, generators and a model", () => {
  assert.equal(new Set(REGIONS.map((r) => r.id)).size, REGIONS.length);
  for (const r of REGIONS) {
    for (const k of ["name", "nameEs", "goal", "goalEs"]) assert.ok(r[k], `${r.id} ${k}`);
    assert.match(MOTIFS[r.id] || "", /aria-hidden="true"/, `${r.id} motif`);
    assert.ok(r.gens.length, r.id);
    for (const g of r.gens) assert.ok(G.has(g), `${r.id}: unknown generator ${g}`);
    assert.ok(r.toy.title && r.toy.titleEs && r.toy.controls.length, `${r.id} model`);
  }
});
test("every station link on the map is a real page", () => {
  const missing = [];
  for (const id of LESSON_ORDER) {
    const l = Object.values(registry).find((x) => x.id === id);
    for (const href of [l.lab?.href, l.route, l.practice?.regular, l.practice?.challenge].filter(
      Boolean,
    )) {
      const path = href.split(/[?#]/)[0];
      if (!existsSync(join(ROOT, path.endsWith("/") ? `${path}index.html` : path)))
        missing.push(`${id} ${href}`);
    }
  }
  assert.deepEqual(missing, []);
});

// ---- Region models: every slider position -------------------------------------------------------------------------------
const positions = (controls) =>
  controls.reduce(
    (sets, c) =>
      sets.flatMap((s) =>
        Array.from({ length: (c.max - c.min) / c.step + 1 }, (_, i) => ({
          ...s,
          [c.id]: c.min + i * c.step,
        })),
      ),
    [{}],
  );
for (const r of REGIONS)
  test(`${r.id}: the model is right at every slider position`, () => {
    for (const values of positions(r.toy.controls)) {
      const { spec, say } = r.toy.view(values);
      const at = `${r.id} ${JSON.stringify(values)}`;
      const svg = ctx.StudioViz.render(spec);
      assert.ok(svg && !/data-viz-error|NaN|undefined/.test(svg), `${at}: the figure did not draw`);
      for (const line of say)
        assert.ok(line && !/NaN|undefined|Infinity|-\d/.test(line), `${at}: ${line}`);
      assert.equal(
        numbersIn(say[0]),
        numbersIn(say[1]),
        `${at}: English and Spanish numbers differ`,
      );
      for (const line of say) assert.deepEqual(falseClaims(line), [], `${at}: ${line}`);
    }
  });
test("the statistics, coordinate and table claims match an independent calculation", () => {
  for (let x = 1; x <= 14; x++) {
    const { spec, say } = regionById("statistics-observatory").toy.view({ x });
    const sorted = [...spec.data].sort((a, b) => a - b);
    const mean = spec.data.reduce((a, b) => a + b, 0) / spec.data.length;
    assert.ok(say[0].startsWith(`Mean ${mean}. Median ${sorted[2]}.`), say[0]);
  }
  for (let h = 1; h <= 8; h++)
    for (const [hours, km] of regionById("rate-harbor").toy.view({ h }).spec.rows)
      assert.equal(km, 12 * hours);
  const drone = regionById("coordinate-city").toy;
  assert.match(drone.view({ x: -2, y: 3 }).say[0], /Quadrant II\./);
  assert.match(drone.view({ x: -2, y: -3 }).say[0], /Quadrant III\./);
  assert.match(drone.view({ x: 2, y: -3 }).say[0], /Quadrant IV\./);
  assert.match(drone.view({ x: 0, y: -3 }).say[0], /on an axis/);
  for (let m = 1; m <= 5; m++)
    for (const [x, y] of regionById("relationship-lighthouse").toy.view({ m }).spec.rows)
      assert.equal(y, m * x);
});

// ---- Percent generators ---------------------------------------------------------------------------------------------------
const PERCENT = [
  "percentOfWhole",
  "percentForms",
  "percentEstimate",
  "percentOfNumber",
  "percentFindWhole",
];
/** The right answer worked out again from the words of the question only (not from the generator's own numbers). */
function solve(id, q) {
  const n = q.replace(/\$/g, "").match(/\d+(?:\.\d+)?/g);
  if (id === "percentOfWhole") {
    const [a, b] = q.startsWith("One full set") ? [n[1], n[0]] : [n[0], n[1]];
    return evaluate(`${a} × 100 ÷ ${b}`);
  }
  if (id === "percentForms") {
    if (q.includes("as a percent")) return evaluate(`${n[0]} × 100 ÷ ${n[1]}`);
    return evaluate(`${n[0]} ÷ 100`);
  }
  if (id === "percentOfNumber")
    return q.includes("jacket")
      ? evaluate(`${n[0]} − ${n[1]} × ${n[0]} ÷ 100`)
      : evaluate(`${n[0]} × ${n[1]} ÷ 100`);
  return evaluate(`${n[0]} × 100 ÷ ${n[1]}`);
}
const answerValue = (s) => {
  const m = String(s).match(/^(\d+)\/(\d+)$/);
  return m ? evaluate(`${m[1]} ÷ ${m[2]}`) : evaluate(String(s));
};
for (const id of PERCENT)
  test(`${id}: 400 seeds at every level`, () => {
    for (let level = 1; level <= 4; level++) {
      const stems = new Set();
      const positionsSeen = [0, 0, 0, 0];
      for (let seed = 1; seed <= 400; seed++) {
        const it = G.make(id, level, seed);
        const at = `${id} level ${level} seed ${seed}: ${it.q}`;
        stems.add(it.q);
        assert.equal(G.registry[id].check(it), true, `${at}: check()`);
        assert.equal(
          JSON.stringify(it),
          JSON.stringify(G.make(id, level, seed)),
          `${at}: not repeatable`,
        );
        for (const k of ["q", "qEs", "x", "xEs"])
          assert.ok(it[k] && !/NaN|undefined/.test(it[k]), `${at}: ${k}`);
        assert.ok(it.h.length >= 2 && it.hEs.length === it.h.length, `${at}: hints`);
        assert.equal(numbersIn(it.q), numbersIn(it.qEs), `${at}: Spanish numbers differ`);
        for (const k of ["x", "xEs"]) assert.deepEqual(falseClaims(it[k]), [], `${at}: ${it[k]}`);
        if (it.k === "mc") {
          assert.equal(new Set(it.c).size, 4, `${at}: choices`);
          positionsSeen[it.a]++;
          it.c.forEach(
            (_, i) => i !== it.a && assert.ok(traps[it.tag[i]], `${at}: tag ${it.tag[i]}`),
          );
        } else {
          assert.ok(same(answerValue(it.a), solve(id, it.q)), `${at}: key ${it.a} is wrong`);
          for (const w of it.fw) {
            assert.ok(traps[w.tag], `${at}: tag ${w.tag}`);
            assert.ok(
              Math.abs(G.value(w.v) - G.value(it.a)) > 1e-9,
              `${at}: a named mistake is the answer`,
            );
          }
        }
      }
      assert.ok(stems.size >= 12, `${id} level ${level}: only ${stems.size} different questions`);
      const mc = positionsSeen.reduce((a, b) => a + b, 0);
      if (mc)
        assert.ok(
          Math.max(...positionsSeen) / mc < 0.4,
          `${id} level ${level}: answer position ${positionsSeen}`,
        );
    }
  });
test("rat is exact", () => assert.ok(same(rat(1n, 8n), evaluate("0.125"))));

// ---- Mixed practice -------------------------------------------------------------------------------------------------------
test("every region builds repeatable sets that grade correctly at every level", () => {
  for (const r of REGIONS)
    for (let level = 1; level <= 4; level++)
      for (let set = 1; set <= 3; set++) {
        const items = buildSet(G, r, level, set);
        assert.equal(items.length, COUNT);
        assert.equal(JSON.stringify(items), JSON.stringify(buildSet(G, r, level, set)));
        for (const item of items) {
          const card = toCard(item, "x");
          assert.ok(card.prompt && card.promptEs, `${r.id}: a question has no Spanish`);
          if (card.kind === "mc") assert.ok(card.choices[card.correct] !== undefined);
          else {
            assert.equal(
              checkTyped(G, card, card.answer).correct,
              true,
              `${r.id}: ${card.prompt} rejects its own key`,
            );
            assert.equal(checkTyped(G, card, "pizza").parsed, false);
            for (const w of card.slips)
              assert.equal(
                checkTyped(G, card, w.v).correct,
                false,
                `${r.id}: ${card.prompt} accepts ${w.v}`,
              );
          }
        }
      }
  const railway = regionById("ratio-railway");
  assert.notEqual(
    JSON.stringify(buildSet(G, railway, 2, 1)),
    JSON.stringify(buildSet(G, railway, 2, 2)),
  );
});

// ---- Saved progress -------------------------------------------------------------------------------------------------------
const memory = (start = {}) => {
  const data = new Map(Object.entries(start));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
};
test("missing, blocked and damaged storage all read as not started", () => {
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
  };
  for (const storage of [
    null,
    memory(),
    blocked,
    memory({
      [`${STUDIO_PREFIX}3-1`]: "{oops",
      [PASSPORT]: "null",
      "ewl:math-investigations:v1": "[]",
    }),
  ])
    assert.deepEqual(
      allEvidence(storage, ["3-1", "3-2"]).map((e) => e.level),
      ["none", "none"],
    );
});
test("Learning Lab, Practice Studio and investigation records are counted", () => {
  const storage = memory({
    [`${STUDIO_PREFIX}3-1`]: JSON.stringify({
      updatedAt: 5,
      practice: {
        items: {
          a: { attempts: 1, result: "independent" },
          b: { attempts: 3, result: "supported", tags: ["ratio-scaled-additively"] },
        },
      },
      reflect: { items: {} },
    }),
    [PASSPORT]: JSON.stringify({ v: 1, lessons: { "3-2": { p: [4, 10], c: [0, 8], g: 0 } } }),
  });
  createStore(storage, () => 50).put("3-3-a", {
    lesson: "3-3",
    trap: "ratio-scaled-additively",
    find: { attempts: 2, wrong: 1, result: "supported" },
    repair: {},
    transfer: {},
    explain: "",
  });
  const [one, two, three] = allEvidence(storage, ["3-1", "3-2", "3-3"]);
  assert.equal(one.level, "independent");
  assert.equal(one.independent, 1);
  assert.equal(one.supported, 1);
  assert.deepEqual(two.practice, [4, 10]);
  assert.equal(two.level, "exploring");
  assert.equal(three.openInvestigation, "3-3-a");
  assert.equal(three.tags["ratio-scaled-additively"], 1);
  assert.equal(three.level, "practicing");
});

// ---- Recommendation rules ---------------------------------------------------------------------------------------------------
const NOW = 100 * REVIEW_AFTER_MS;
const blank = (lesson) => lessonEvidence(null, lesson, { passport: {}, investigations: {} });
const ev = (lesson, patch) => ({ ...blank(lesson), updatedAt: NOW, ...patch });
const rules = (list) =>
  recommend(list, { now: NOW, names: traps }).map((s) => `${s.rule} ${s.lesson}`);
test("nothing saved: one place to start", () =>
  assert.deepEqual(rules([blank("2-1"), blank("2-2")]), ["start 2-1"]));
test("an unfinished investigation comes first", () => {
  const out = recommend(
    [
      ev("3-1", { level: "practicing", supported: 2 }),
      ev("3-3", { openInvestigation: "3-3-a", level: "exploring", started: true }),
    ],
    { now: NOW, names: traps },
  );
  assert.equal(out[0].rule, "continue");
  assert.ok(out[0].href.endsWith("?id=3-3-a"));
});
test("the same mix-up twice is named; once is not", () => {
  const tags = { "ratio-scaled-additively": 1 };
  assert.ok(!rules([ev("3-1", { tags, level: "exploring" })]).some((r) => r.startsWith("mix-up")));
  const out = recommend(
    [ev("3-1", { tags, level: "exploring" }), ev("3-3", { tags, level: "exploring" })],
    { now: NOW, names: traps },
  );
  assert.equal(out[0].rule, "mix-up");
  assert.match(out[0].reason[0], new RegExp(traps["ratio-scaled-additively"].name));
});
test("mostly helped work points to the step before, or to the model when that step is solid", () => {
  const help = { supported: 2, level: "practicing" };
  assert.deepEqual(rules([ev("3-1", { level: "none" }), ev("3-2", help)]), ["build-under 3-1"]);
  assert.deepEqual(
    rules([ev("3-1", { level: "independent", independent: 3 }), ev("3-2", help)])[0],
    "model 3-2",
  );
  assert.deepEqual(rules([ev("3-1", help)]), ["model 3-1"]);
  assert.deepEqual(rules([ev("3-1", { supported: 1, level: "practicing" })]), []);
});
test("a half-done set is offered again", () =>
  assert.deepEqual(rules([ev("3-1", { practice: [3, 10], level: "exploring" })]), [
    "practice 3-1",
  ]));
test("independent work: transfer while fresh, review after a week", () => {
  assert.deepEqual(rules([ev("3-1", { level: "independent", independent: 3 })]), ["transfer 3-1"]);
  assert.deepEqual(
    rules([
      ev("3-1", { level: "independent", independent: 3, updatedAt: NOW - REVIEW_AFTER_MS - 1 }),
    ]),
    ["review 3-1"],
  );
});
test("transfer leads to the challenge set, until that is done", () => {
  assert.deepEqual(rules([ev("3-1", { level: "transfer" })]), ["extension 3-1"]);
  assert.deepEqual(rules([ev("3-1", { level: "transfer", challenge: [8, 8] })]), []);
});
test("never more than three, never a lesson twice", () => {
  const many = LESSON_ORDER.slice(0, 12).map((l) =>
    ev(l, {
      openInvestigation: `${l}-a`,
      level: "exploring",
      tags: { "ratio-scaled-additively": 2 },
    }),
  );
  const out = recommend(many, { now: NOW, names: traps });
  assert.equal(out.length, MAX_SUGGESTIONS);
  assert.equal(new Set(out.map((s) => s.lesson)).size, out.length);
});
test("the rules never read speed or time on task", () => {
  const source = readFileSync(join(ROOT, "assets/math-world/recommend.mjs"), "utf8");
  assert.ok(
    !/elapsed|duration|seconds|speed\s*[:=]|setTimeout/i.test(source.replace(/^\/\/.*$/gm, "")),
  );
});

// ---- What the pages fetch must be published ------------------------------------------------------------------------------
test("the compiled reference file matches its sources", () => {
  assert.deepEqual(
    json(REFERENCE),
    buildReference(),
    "out of date: run node scripts/generate-math-world-data.mjs",
  );
});

// A file the build leaves out loads fine from the source tree and fails only on the live site, so ask the build's own rule.
test("every page, script and data file the new pages ask for is published", () => {
  const published = makeCopyFilter(ROOT);
  const pages = [
    "curriculum/math-world",
    "curriculum/math-world/practice",
    "curriculum/math-world/teacher-key",
    "curriculum/almost-right-lab/investigate",
    "curriculum/almost-right-lab/investigate/print",
  ];
  const wanted = new Set(pages.map((d) => `${d}/index.html`));
  for (const page of [...wanted])
    for (const [, url] of readFileSync(join(ROOT, page), "utf8").matchAll(
      /(?:src|href)="\/((?:assets|data|curriculum)\/[^"?#]+\.[a-z0-9]+)/g,
    ))
      wanted.add(url);
  for (const dir of ["assets/math-world", "assets/math-investigations"])
    for (const file of readdirSync(join(ROOT, dir))) {
      wanted.add(`${dir}/${file}`);
      for (const [, url] of readFileSync(join(ROOT, dir, file), "utf8").matchAll(
        /['"`]\/((?:assets|data)\/[^'"`?#$]+\.(?:json|js|mjs|css))['"`]/g,
      ))
        wanted.add(url);
    }
  for (let unit = 2; unit <= 9; unit++) wanted.add(`data/math-investigations/unit-${unit}.json`);
  assert.ok(wanted.has(REFERENCE), "the pages do not read the compiled reference file");
  for (const path of wanted) {
    // Fonts and hub styles are written into dist/ by the build itself.
    if (/^assets\/fonts\//.test(path)) continue;
    assert.ok(existsSync(join(ROOT, path)), `${path} does not exist`);
    const parts = path.split("/");
    parts.forEach((_, n) =>
      assert.ok(
        published(join(ROOT, ...parts.slice(0, n + 1))),
        `${path} is left out of the published site`,
      ),
    );
  }
});

console.log(
  `✓ math-world: ${checks} checks passed (${REGIONS.length} regions, ${LESSON_ORDER.length} lessons)`,
);
