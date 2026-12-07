// Luma's guided family demonstrations (lp/assets/luma/demos.js, demo-art.js) and their wiring into Luma.
//   node --test tools/luma-demos.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const ROOT = new URL("../", import.meta.url);
const D = await import("../lp/assets/luma/demos.js");
const { demoArt, ART_NAMES } = await import("../lp/assets/luma/demo-art.js");
const c = await import("../lp/assets/luma/contract.js");
const k = await import("../lp/assets/luma/knowledge.js");
const { PRACTICE_INDEX } = await import("../lp/assets/luma/practice-index.generated.js");

/** A route answers in this repo: an LP page (lp/<path>/index.html) or the Practice Lab SPA. */
function resolves(route) {
  const path = D.routePath(route);
  if (path.startsWith("/access-practice-lab/"))
    return existsSync(new URL("access-practice-lab/index.html", ROOT));
  if (path.startsWith("/math/")) return existsSync(new URL(`${path.slice(1)}index.html`, ROOT));
  return existsSync(new URL(`lp${path}index.html`, ROOT));
}

test("six demos, each valid: en+es everywhere, 2-8 steps, a known widget and picture", () => {
  assert.deepEqual(
    D.DEMOS.map((d) => d.id),
    ["access", "domains", "levels", "home", "navigate", "scores"],
  );
  for (const d of D.DEMOS) {
    assert.deepEqual(D.validateDemo(d), [], d.id);
    for (const s of d.steps)
      assert.ok(ART_NAMES.includes(s.art.name), `${d.id}/${s.id} art ${s.art.name}`);
  }
});

test("validateDemo rejects what the player must never play", () => {
  const good = D.DEMOS[0];
  const step = good.steps[0];
  const bad = (steps) => D.validateDemo({ ...good, steps });
  assert.ok(bad([{ ...step, mood: "listening" }, step]).length, "a state a demo must not claim");
  assert.ok(bad([{ ...step, mood: "pointing" }, step]).length, "pointing with nothing to tap");
  assert.ok(
    bad([{ ...good.steps[3], mood: "explaining" }, step]).length,
    "a widget without pointing",
  );
  assert.ok(bad([{ ...step, say: { en: "Hi" } }, step]).length, "missing Spanish");
  assert.ok(
    bad([{ ...step, links: [{ route: "/nope/", label: { en: "x", es: "y" } }] }, step]).length,
    "unknown route",
  );
  assert.ok(bad([step]).length, "one step");
  assert.ok(D.validateDemo({ id: "Bad Id" }).length);
});

test("the avatar state of every step follows what the step does", () => {
  for (const d of D.DEMOS)
    for (const s of d.steps) {
      assert.ok(D.DEMO_MOODS.includes(s.mood) && c.isAvatarState(s.mood), `${d.id}/${s.id}`);
      assert.equal(
        s.mood === "pointing",
        Boolean(s.widget),
        `${d.id}/${s.id}: pointing iff something to tap`,
      );
    }
  // Each demo explains first and ends by encouraging the family to act.
  for (const d of D.DEMOS) {
    assert.equal(d.steps[0].mood, "explaining", d.id);
    assert.equal(d.steps.at(-1).mood, "encouraging", d.id);
  }
});

test("every link in every demo is a route Luma may open and it exists in the repo", () => {
  for (const d of D.DEMOS)
    for (const s of d.steps)
      for (const l of s.links || []) {
        assert.ok(D.linkable(l.route), `${d.id}/${s.id}: ${l.route} not in ROUTE_ALLOW`);
        assert.ok(resolves(l.route), `${d.id}/${s.id}: ${l.route} has no page`);
      }
});

test("the picker returns 2-3 real activities for every grade band and skill", () => {
  for (const band of D.BAND_KEYS)
    for (const dom of D.DOMAIN_KEYS) {
      const out = D.pickActivities(band, dom);
      assert.ok(out.length >= 2 && out.length <= 3, `${band}/${dom}: ${out.length}`);
      assert.equal(new Set(out.map((a) => a.route)).size, out.length, "no duplicates");
      for (const a of out) {
        assert.ok(D.linkable(a.route), `${a.route} not allowlisted`);
        assert.ok(resolves(a.route), `${a.route} has no page`);
        assert.ok(a.label.en && a.label.es, a.route);
      }
    }
  // Grades 2-8 lead with the practice page for exactly that grade and skill, with the index's real numbers.
  const [first] = D.pickActivities("4-5", "reading");
  const row = PRACTICE_INDEX.find((r) => r.grade === "4-5" && r.domain === "reading");
  assert.equal(first.route, row.route);
  assert.match(first.note.en, new RegExp(`^${row.sets} short sets`));
  assert.equal(D.pickActivities("k-1", "writing")[0].route, "/practice/early-primary/");
  assert.equal(D.pickActivities("6-8", "speaking")[1].route, "/access-practice-lab/family-start");
  assert.equal(
    D.pickActivities("2-3", "writing")[1].route,
    "/access-guide/families/resources/?grade=2-3",
  );
  assert.deepEqual(D.pickActivities("9-12", "reading"), []);
  assert.deepEqual(D.pickActivities("2-3", "math"), []);
});

test("sample report: composites use the guide's weights; levels read as level + progress", () => {
  const s = D.estimateComposites(D.SAMPLE_LEVELS);
  // 0.35*3.6 + 0.35*2.8 + 0.15*4.2 + 0.15*3.1 = 3.335
  assert.equal(s.overall, 3.3);
  assert.equal(s.oral, 3.7); // (4.2 + 3.1) / 2 = 3.65
  assert.equal(s.literacy, 3.2);
  assert.equal(s.comprehension, 3.8); // 0.7*3.6 + 0.3*4.2 = 3.78
  for (const w of Object.values(D.COMPOSITE_WEIGHTS))
    assert.equal(Math.round(Object.values(w).reduce((a, b) => a + b, 0) * 100), 100);
  assert.equal(D.estimateComposites({ ...D.SAMPLE_LEVELS, writing: 7 }), null);
  assert.equal(D.estimateComposites({ listening: 2 }), null);
  assert.deepEqual(D.readLevel(3.6), { level: 3, progress: 0.6 });
  assert.deepEqual(D.readLevel(6), { level: 6, progress: 0 });
  assert.equal(D.readLevel(0.5), null);
  assert.deepEqual(D.strongestAndLowest(D.SAMPLE_LEVELS), {
    strongest: "listening",
    lowest: "writing",
  });
  assert.equal(D.strongestAndLowest({ listening: 1 }), null);
  // The report part about levels uses the same example the guide page does, and it is true.
  const lv = D.REPORT_PARTS.find((p) => p.id === "level").text.en;
  assert.match(lv, /3\.6 means level 3/);
  assert.equal(D.readLevel(3.6).level, 3);
});

test("content never names one child's level and states the Maryland rule as the site does", () => {
  const all = JSON.stringify(D.DEMOS) + JSON.stringify(D.REPORT_PARTS) + JSON.stringify(D.LEVELS);
  assert.doesNotMatch(all, /your child (is|scored) (at )?(a )?level \d/i);
  assert.match(all, /Overall score of 4\.5 or higher/);
  // Every made-up number is labelled as made up where it appears.
  for (const d of D.DEMOS)
    for (const s of d.steps)
      if (s.art.name === "bars" || s.art.name === "report")
        assert.match(`${s.say.en} ${s.art.name}`, /made-up|report/, `${d.id}/${s.id}`);
  assert.equal(D.LEVELS.length, 6);
  for (const lv of D.LEVELS) assert.ok(lv.plain.en && lv.plain.es && lv.plain.en !== lv.plain.es);
});

test("home routines: a try-tonight card for every skill and moment, in both languages", () => {
  for (const d of D.DOMAIN_KEYS)
    for (const m of D.MOMENT_KEYS) {
      const r = D.ROUTINES[d][m];
      assert.ok(r.en && r.es && r.en !== r.es, `${d}/${m}`);
      assert.ok(r.en.split(/\s+/).length <= 16, `${d}/${m} is short`);
    }
  const home = D.demoById("home");
  assert.deepEqual(
    home.steps.filter((s) => s.widget?.kind === "moments").map((s) => s.widget.domain),
    D.DOMAIN_KEYS,
  );
});

test("family Spanish speaks to the family as ustedes, never usted or tú", () => {
  const es = [];
  const walk = (o) => {
    if (o && typeof o === "object") {
      if (typeof o.es === "string") es.push(o.es);
      for (const v of Object.values(o)) walk(v);
    }
  };
  walk(D.DEMOS);
  walk(D.ROUTINES);
  walk(D.REPORT_PARTS);
  walk(D.DOMAIN_DETAILS);
  // Imperatives and verbs addressed to one adult. Quoted lines to the child (inside “ ”) are exempt.
  const singular =
    /\busted\b|(^|[.!?:]\s+)(Elija|Toque|Pregunte|Lea|Escriba|Hable|Diga|Pruebe|Lleve|Elige|Toca|Pregunta)\b/;
  for (const s of es) assert.doesNotMatch(s.replace(/“[^”]*”/g, ""), singular, s);
});

test("pictures: every art spec draws an aria-hidden SVG, and labels follow the language", () => {
  for (const d of D.DEMOS)
    for (const s of d.steps)
      for (const lang of ["en", "es"]) {
        const svg = demoArt(s.art, lang);
        assert.match(svg, /^<svg [^>]*aria-hidden="true"/, `${d.id}/${s.id}`);
        assert.doesNotMatch(svg, /undefined|NaN/, `${d.id}/${s.id} ${lang}`);
      }
  assert.match(demoArt({ name: "domains", active: "reading" }, "es"), /Leer/);
  assert.match(demoArt({ name: "journey", active: 4 }), /data-stop="4"><circle [^>]*r="19"/);
  assert.equal(demoArt({ name: "nope" }), "");
  // Labels are escaped, never markup.
  assert.doesNotMatch(demoArt({ name: "bars", values: { listening: "<b>" } }), /<b>/);
});

test("Luma can open every demo: action type, validator, chips, intents", async () => {
  assert.ok(c.ACTION_TYPES.includes("demo"));
  assert.deepEqual(
    c.validateAction({ type: "demo", demo: "levels", x: 1 }, { demos: D.DEMO_IDS }),
    {
      type: "demo",
      demo: "levels",
    },
  );
  assert.equal(c.validateAction({ type: "demo", demo: "nope" }, { demos: D.DEMO_IDS }), null);
  assert.equal(c.validateAction({ type: "demo", demo: "<x>" }), null);
  const { actionLabel } = await import("../lp/assets/luma/settings.js");
  for (const id of D.DEMO_IDS) {
    assert.match(actionLabel({ type: "demo", demo: id }, "en", "en"), /^Step by step: /);
    assert.match(actionLabel({ type: "demo", demo: id }, "es", "es"), /^Paso a paso: /);
  }
  // Every demo is offered by at least one reviewed answer, within the five chips the panel shows.
  const offered = new Set();
  for (const it of k.INTENTS)
    (it.actions || []).slice(0, 5).forEach((a) => a.type === "demo" && offered.add(a.demo));
  assert.deepEqual([...offered].sort(), [...D.DEMO_IDS].sort());
  assert.equal(k.match("step by step guide")?.id, "guided-tours");
  assert.equal(k.match("guias paso a paso")?.id, "guided-tours");
  // The panel registers the stage module and the families page builds the entry point from the same data.
  const panel = readFileSync(new URL("lp/assets/luma/panel.js", ROOT), "utf8");
  assert.match(panel, /a\.type === "demo"\) state\.module = playDemo\(/);
  const page = readFileSync(new URL("lp/access-guide/families/index.html", ROOT), "utf8");
  for (const id of D.DEMO_IDS) assert.ok(page.includes(`data-luma-demo="${id}"`), id);
  assert.match(page, /data-luma-demo-stage/);
});
