// WIDA Data Studio "Act and assign": the recommender (score pattern -> existing resources, with the rule that fired),
// that every emitted link resolves to a real route or file, accept / edit / dismiss persistence, the assignment
// payload against the class contract, undo, and Today's lesson kit. Synthetic profiles only; authored content is read
// from the repo's own files, so a renamed or deleted resource fails here.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { DEST_BY_ID } from "../access-practice-lab/src/sitemap.js";
import { STRATEGIES } from "../access-practice-lab/src/twr/registry.js";
import { FRAMES } from "../access-teacher/classroom/frames.js";
import {
  assignableItems,
  describePlan,
  planAssignment,
  sendAssignment,
  undoAssignment,
} from "../access-teacher/predictive/act-assign.js";
import { decide, decisionFor, effective } from "../access-teacher/predictive/act-decisions.js";
import { buildKit } from "../access-teacher/predictive/act-kit.js";
import {
  FRAMES_PAGE,
  patternOf,
  suggest,
  suggestForRecord,
} from "../access-teacher/predictive/act-recommend.js";
import { getActSources, setActSources } from "../access-teacher/predictive/act-sources.js";
import { demoClass } from "../access-teacher/predictive/demo.js";
import { contextFrom } from "../access-teacher/predictive/doc-ast.js";
import { buildDocument } from "../access-teacher/predictive/doc-model.js";
import { TEMPLATE_BY_ID } from "../access-teacher/predictive/doc-templates.js";
import { setActivityIndex } from "../access-teacher/predictive/practice.js";
import { LIMITS, validateSettings } from "../shared/class-platform/contract.js";

const root = new URL("../", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const LAB = "access-practice-lab/content";
const index = read(`${LAB}/index.json`);
const talk = read(`${LAB}/talk-table.json`);
const sentencePack = read(`${LAB}/packs/sentence-building.json`);
const registry = read("data/bcpss-curriculum-registry.json");
const mainJs = readFileSync(new URL("access-practice-lab/src/main.js", root), "utf8");
setActivityIndex(index);

const BANDS = ["K", "1", "2-3", "3-5", "6-8"];
const GRADE = { K: "K", 1: 1, "2-3": 2, "3-5": 4, "6-8": 6 };
const twr = {};
for (const band of BANDS)
  for (const s of Object.values(STRATEGIES)) {
    const f = `${LAB}/twr/${band}/${s.slug}.json`;
    if (s.bands.includes(band) && existsSync(new URL(f, root))) twr[`${band}/${s.slug}`] = read(f);
  }
const UNIT = { id: "g6-ela-u1" };
const detail = {
  [UNIT.id]: {
    esol_pack: {
      ladder: {
        tiers: {
          "1_2": { frames: ["I see ___."] },
          "3_4": { frames: ["The author shows ___ by ___."] },
          "5_6": { frames: ["___ suggests ___ because ___."] },
        },
      },
    },
  },
};
const sources = { talk, sentencePack, twr, units: {}, details: detail };

const record = (levels, grade = 6) => ({
  studentId: "stu-1",
  assessmentId: "a1",
  grade,
  domains: Object.fromEntries(Object.entries(levels).map(([d, level]) => [d, { level }])),
});
const allItems = (recs) => recs.flatMap((r) => [r.item, ...r.alternatives]);

/* ── recommender ─────────────────────────────────────────────────────────── */

test("score pattern maps to a support stage and a plain rule", () => {
  assert.equal(patternOf("Writing", 1.8).stage, "A");
  assert.equal(patternOf("Writing", 3.1).stage, "B");
  assert.equal(patternOf("Writing", 4.6).stage, "C");
  const g = patternOf("Speaking", 1.5, { Listening: 3, Reading: 3.2, Speaking: 1.5, Writing: 1.8 });
  assert.ok(g.gap > 1.4);
  assert.equal(
    patternOf("Reading", 1.5, { Listening: 3, Reading: 1.5, Speaking: 1.5, Writing: 1.8 }).gap,
    0,
  );
});

test("a low Speaking and Writing profile gets frames, talk, writing set and practice with a visible why", () => {
  const recs = suggestForRecord(
    record({ Listening: 3, Speaking: 1.5, Reading: 3.2, Writing: 1.8 }),
    { sources },
  );
  const by = (d, k) => recs.find((r) => r.domain === d && r.kind === k);
  const talkRec = by("Speaking", "talk");
  assert.equal(talkRec.rule.id, "A-production-gap");
  assert.match(talkRec.why, /Speaking is reported at 1\.5/);
  assert.match(talkRec.why, /above Speaking and Writing/);
  assert.equal(talkRec.item.ref.type, "talk");
  assert.deepEqual(by("Speaking", "frames").item.detail, FRAMES.explain["38"].more);
  const w = by("Writing", "twr");
  assert.equal(w.item.ref.slug, "sentence-sense");
  assert.ok(w.alternatives.length >= 1);
  assert.ok(by("Writing", "practice").item.assign);
  for (const r of recs) assert.ok(r.why.length > 20 && r.summary);
});

test("a high Writing level moves to paragraph work and the expanding support choice", () => {
  const recs = suggest({ idBase: "s", domain: "Writing", level: 4.6, grade: 6, sources });
  assert.equal(recs.find((r) => r.kind === "twr").item.ref.slug, "paragraph-parts");
  assert.equal(recs[0].rule.id, "C-stage");
  assert.deepEqual(recs.find((r) => r.kind === "frames").item.detail, FRAMES.explain["38"].own);
});

test("without a chosen Key Language Use the default is used and said so", () => {
  const r = suggest({ idBase: "s", domain: "Writing", level: 2, grade: 6, sources })[0];
  assert.match(r.why, /No Key Language Use was chosen/);
  assert.doesNotMatch(
    suggest({ idBase: "s", domain: "Writing", level: 2, grade: 6, klu: "Argue", sources })[0].why,
    /No Key Language Use/,
  );
});

test("a chosen BCPSS unit adds unit frames and assignable unit items", () => {
  const recs = suggest({ idBase: "s", domain: "Writing", level: 3, grade: 6, unit: UNIT, sources });
  assert.equal(recs.find((r) => r.kind === "frames").item.ref.type, "unit-frames");
  const b = recs.find((r) => r.kind === "bcpss");
  assert.deepEqual(b.item.assign.id, "su:g6-ela-u1");
  assert.ok(b.alternatives.some((a) => a.assign.id === "wl:g6-ela-u1"));
  assert.match(b.rule.text, /Gr 6 ELA U1/);
});

test("missing authored content yields fewer items, never invented ones", () => {
  const recs = suggest({ idBase: "s", domain: "Speaking", level: 2, grade: 6, sources: {} });
  assert.ok(!recs.some((r) => r.kind === "talk"));
  assert.ok(recs.some((r) => r.kind === "frames"));
});

/* ── every link resolves ─────────────────────────────────────────────────── */

function resolves(item) {
  const { ref, href } = item;
  assert.ok(href?.startsWith("/"), `${item.key} href is app-relative`);
  switch (ref.type) {
    case "frames":
      assert.equal(href, FRAMES_PAGE);
      assert.ok(existsSync(new URL("access-teacher/classroom/index.html", root)));
      assert.equal(FRAMES[ref.use][ref.band][ref.level].length, 3);
      break;
    case "pack": {
      assert.ok(existsSync(new URL(`${LAB}/packs/${ref.id}.json`, root)));
      assert.ok(sentencePack.functions.some((f) => f.function === ref.fn));
      assert.equal(href, `/access-practice-lab/packs/${ref.id}`);
      assert.match(mainJs, /packs:/);
      break;
    }
    case "unit-frames":
      assert.ok(registry.units.some((u) => u.id === ref.unit));
      assert.ok(existsSync(new URL("bcpss-teachers/language-studio/index.html", root)));
      break;
    case "twr": {
      const sets = read(`${LAB}/twr/${ref.band}/${ref.slug}.json`).sets;
      assert.ok(STRATEGIES[ref.slug].bands.includes(ref.band));
      assert.ok(sets.some((s) => s.id === ref.set));
      assert.ok(href.startsWith(`/access-practice-lab/twr/${ref.slug}/${ref.set}?grades=`));
      assert.match(mainJs, /twr:/);
      break;
    }
    case "talk":
      assert.ok(DEST_BY_ID["talk-table"]);
      assert.ok(talk.bands[ref.band][ref.klu].some((t) => t.id === ref.id));
      assert.ok(href.startsWith("/access-practice-lab/talk-table?grades="));
      break;
    case "activity": {
      const rows = index.bands[ref.band].domains[ref.domain].levels[ref.level].activities;
      assert.ok(rows.some((r) => r[0] === ref.id));
      assert.ok(href.startsWith("/access-practice-lab/"));
      assert.equal(item.assign.id, ref.id);
      break;
    }
    case "site":
      assert.ok(DEST_BY_ID[ref.id], `site map has ${ref.id}`);
      break;
    case "bcpss":
      assert.ok(registry.units.some((u) => u.id === ref.unit));
      assert.ok(href.startsWith("/bcpss-teachers/"));
      assert.ok(existsSync(new URL(`${href.split("?")[0].slice(1)}index.html`, root)));
      break;
    default:
      assert.fail(`unknown ref type ${ref.type}`);
  }
  if (item.assign) {
    const v = validateSettings({ assignments: [{ ...item.assign, due: null }] }, "language");
    assert.ok(v.ok, `${item.key} assignment passes the class contract: ${v.error}`);
    assert.equal(
      v.settings.assignments[0].path,
      item.assign.path,
      `${item.key} path survives validation`,
    );
  }
}

test("every emitted recommendation link resolves to a real route, file or content row", () => {
  let n = 0;
  const unitFor = (band) => ({
    id: `g${band === "K" ? "k" : GRADE[band] === 2 ? 2 : GRADE[band]}-ela-u1`,
  });
  for (const band of BANDS)
    for (const domain of ["Listening", "Speaking", "Reading", "Writing"])
      for (const level of [1.2, 3.1, 5])
        for (const klu of [null, "Narrate", "Inform", "Argue"]) {
          const unit = unitFor(band);
          const src = { ...sources, details: { [unit.id]: detail[UNIT.id] } };
          for (const it of allItems(
            suggest({ idBase: "t", domain, level, grade: GRADE[band], klu, unit, sources: src }),
          )) {
            resolves(it);
            n++;
          }
        }
  assert.ok(n > 500, `checked ${n} items`);
});

/* ── accept / edit / dismiss ─────────────────────────────────────────────── */

test("accept, edit text, change target and dismiss persist through a save and reload", () => {
  const rec = suggest({ idBase: "s", domain: "Writing", level: 1.8, grade: 6, sources })[1];
  assert.equal(rec.kind, "twr");
  const state = {};
  decide(state, rec.id, { status: "accepted" }, new Date("2026-12-02T10:00:00Z"));
  decide(state, rec.id, { text: "  Use this on   Tuesday with the whole group.  " });
  const alt = rec.alternatives[0];
  decide(state, rec.id, { targetKey: alt.key });
  const reloaded = JSON.parse(JSON.stringify(state));
  const eff = effective(rec, decisionFor(reloaded, rec.id));
  assert.equal(eff.status, "accepted");
  assert.equal(eff.summary, "Use this on Tuesday with the whole group.");
  assert.equal(eff.item.key, alt.key);
  assert.equal(eff.alternatives[0].key, rec.item.key);
  assert.ok(eff.edited);
  decide(reloaded, rec.id, { status: "dismissed" });
  assert.equal(effective(rec, decisionFor(reloaded, rec.id)).status, "dismissed");
  decide(reloaded, rec.id, { status: null, text: "", targetKey: null });
  assert.equal(decisionFor(reloaded, rec.id), null);
});

test("a saved target that is no longer offered is ignored", () => {
  const rec = suggest({ idBase: "s", domain: "Writing", level: 1.8, grade: 6, sources })[1];
  const eff = effective(rec, { targetKey: "twr:6-8:not-offered", status: "accepted" });
  assert.equal(eff.item.key, rec.item.key);
  assert.ok(!eff.edited);
});

/* ── assignment payload, limit, undo ─────────────────────────────────────── */

const practiceItems = () =>
  allItems(suggest({ idBase: "s", domain: "Reading", level: 2, grade: 6, sources })).filter(
    (i) => i.assign,
  );

test("assignment payload carries only id, title, path and due, and passes the class contract", () => {
  const items = practiceItems().slice(0, 2);
  const plan = planAssignment({ current: [], items, due: "2026-12-10", today: "2026-12-02" });
  assert.ok(plan.ok);
  assert.equal(plan.add.length, 2);
  for (const a of plan.add) assert.deepEqual(Object.keys(a).sort(), ["due", "id", "path", "title"]);
  assert.equal(plan.add[0].due, "2026-12-10");
  assert.ok(validateSettings({ assignments: plan.list }, "language").ok);
  const text = describePlan(plan, { code: "ABC234", title: "Period 3" });
  assert.match(text.heading, /Add 2 assignments to Period 3 \(ABC234\)/);
  assert.match(text.who, /Every student/);
  assert.equal(text.lines.length, 2);
});

test("duplicates are skipped, the 30 limit is refused rather than trimmed, bad dates are refused", () => {
  const items = practiceItems().slice(0, 3);
  const have = [{ id: items[0].assign.id, title: "x", path: "/a", due: null }];
  const plan = planAssignment({ current: have, items });
  assert.deepEqual(plan.already, [items[0].assign.title]);
  assert.equal(plan.add.length, 2);
  const full = Array.from({ length: LIMITS.maxAssignments - 1 }, (_, i) => ({
    id: `old-${i}`,
    title: "o",
    path: "/a",
    due: null,
  }));
  const over = planAssignment({ current: full, items });
  assert.equal(over.error, "over-limit");
  assert.equal(over.list.length, full.length);
  assert.equal(planAssignment({ current: [], items, due: "12/10/2026" }).error, "invalid-due");
  assert.equal(
    planAssignment({ current: [], items, due: "2026-11-01", today: "2026-12-02" }).error,
    "invalid-due",
  );
  assert.equal(planAssignment({ current: have, items: [items[0]] }).error, "nothing-new");
  assert.equal(assignableItems([...items, ...items]).length, 3);
});

test("send re-reads the class, keeps existing assignments, and undo removes only what was added", async () => {
  let stored = [
    {
      id: "keep-1",
      title: "Keep",
      path: "/access-practice-lab/Reading/A/keep-1",
      due: null,
      attempts: 2,
    },
  ];
  const saved = [];
  const deps = {
    load: async () => ({ ok: true, assignments: stored }),
    save: async (_cls, list) => {
      assert.ok(validateSettings({ assignments: list }, "language").ok);
      saved.push(list);
      stored = list;
      return { ok: true };
    },
  };
  const cls = { code: "ABC234", passcode: "X" };
  const items = practiceItems().slice(0, 2);
  const sent = await sendAssignment(cls, { items, due: "", today: "2026-12-02" }, deps);
  assert.ok(sent.ok);
  assert.equal(stored.length, 3);
  assert.equal(stored[0].attempts, 2, "existing assignment is untouched");
  stored = [...stored, { id: "teacher-added", title: "T", path: "/a", due: null }];
  const undone = await undoAssignment(cls, sent.added, deps);
  assert.deepEqual([undone.ok, undone.removed], [true, 2]);
  assert.deepEqual(
    stored.map((a) => a.id),
    ["keep-1", "teacher-added"],
  );
  assert.deepEqual(await undoAssignment(cls, sent.added, deps), { ok: true, removed: 0 });
  const failing = await sendAssignment(cls, { items: [] }, deps);
  assert.equal(failing.error, "nothing-new");
});

/* ── Today's lesson kit ──────────────────────────────────────────────────── */

test("the lesson kit is built from authored content and its links resolve", () => {
  const kit = buildKit({ domain: "Writing", level: 1.8, grade: 6, sources, groupName: "Group 1" });
  assert.ok(kit.frames.length >= 3 && kit.frames.length <= 5);
  assert.equal(kit.sequence.length, 3);
  assert.ok(kit.exitCheck.text.length > 10);
  assert.ok(kit.moves.length >= 3 && kit.objective.startsWith("Students will"));
  const all = [...kit.sequence.flatMap((s) => s.links), ...kit.exitCheck.links];
  assert.ok(all.length >= 2);
  const known = new Set(
    allItems(suggest({ idBase: "kit", domain: "Writing", level: 1.8, grade: 6, sources })).map(
      (i) => i.href,
    ),
  );
  for (const l of all) assert.ok(known.has(l.href), `${l.href} comes from a recommendation`);
  assert.match(kit.thin.join(" "), /automated checks only/);
});

test("the kit says when authored content is thin", () => {
  const kit = buildKit({ domain: "Speaking", level: 2, grade: 6, sources: {} });
  assert.ok(kit.thin.some((t) => /did not load/.test(t)));
  assert.ok(kit.thin.some((t) => /No Talk Table prompt/.test(t)));
  assert.ok(kit.exitCheck.text.length > 10);
});

test("the Document Studio template builds the kit and prints thin-content warnings", () => {
  const tpl = TEMPLATE_BY_ID["inst-lesson-kit"];
  assert.ok(tpl && tpl.subject === "group" && tpl.domain);
  const students = demoClass();
  const ws = { students, today: new Date("2024-05-15T12:00:00Z"), mode: "demo", state: {} };
  const ctx = contextFrom(ws, {
    kind: "class",
    studentIds: students.slice(0, 6).map((s) => s.id),
    groupName: "Group 1",
    domain: "Writing",
    origin: "https://thelanguagepage.com",
  });
  const before = getActSources();
  try {
    setActSources({});
    const empty = buildDocument(tpl, ctx);
    assert.ok(empty.blocks.some((b) => b.type === "callout" && /Thin content/.test(b.text)));
    setActSources(sources);
    const doc = buildDocument(tpl, ctx);
    const tables = doc.blocks.filter((b) => b.type === "table");
    assert.equal(tables.length, 1);
    assert.ok(tables[0].rows.some((r) => /thelanguagepage\.com\/access-practice-lab\//.test(r[3])));
    assert.ok(!doc.meta.sections.includes("groupRoster"), "roster stays off by default");
  } finally {
    setActSources(before);
  }
});
