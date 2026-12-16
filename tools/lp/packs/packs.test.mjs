// Instructional packs: schema, the review gate, the answer-key leak test, exact arithmetic and the notes endpoint.
//   node --test tools/lp/packs/packs.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { handlePackNotes } from "../../../functions/_lib/workspace/pack-notes.js";
import { createWorkspace } from "../../../lp/assets/strategies/workspace-store.js";
import { collectBlocks } from "../../lib/lp-review-build.mjs";
import {
  isStudentKey,
  packCatalogBody,
  packIndex,
  packNotes,
  packNotesModule,
  packStudentBody,
  packTeacherBody,
} from "../site/packs.mjs";
import { makeT } from "../site/strategies.mjs";
import { loadPacks, loadProgressions, loadRefs, readPackFiles } from "./load.mjs";
import {
  checkHolds,
  isApproved,
  isPublished,
  isReleased,
  packHash,
  REVIEW_DIMENSIONS,
  reviewRows,
  validatePack,
  validatePackSet,
} from "./schema.mjs";
import { packErrors } from "./validate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const STRINGS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "tools/lp/data/i18n/ss-pack.json"), "utf8"),
).strings;
const { T, en } = makeT(STRINGS);
const raw = readPackFiles(ROOT).map((f) => f.pack);
const preview = loadPacks(ROOT, { preview: true });
const refs = loadRefs(ROOT);
const progressions = loadProgressions(ROOT);
const byId = (id) => raw.find((p) => p.id === id);
const errorsOf = (p) => validatePack(p, { refs, progressions });
/** A copy of a pack with one change made to it. */
const edit = (fn, id = "garden-plant-pick") => {
  const p = structuredClone(byId(id));
  // Drafts, so an edit under test is not also an out-of-date release.
  p.status = "candidate";
  delete p.release;
  fn(p);
  return p;
};
/** A copy with every review recorded by a (made-up) person on its current text. */
const approve = (p) => {
  const hash = packHash(p);
  const one = { reviewer: "Test Person", role: "Test reviewer", date: "2026-12-15", hash };
  return {
    ...p,
    status: "approved",
    reviews: Object.fromEntries(REVIEW_DIMENSIONS.map((d) => [d, { ...one }])),
  };
};

test("every pack file is valid and the two four-week plans are complete", () => {
  assert.deepEqual(packErrors(ROOT), []);
  assert.ok(raw.length >= 8);
});

test("the schema catches duplicate ids, missing activities, missing Spanish, false math and banned text", () => {
  const p = byId("garden-plant-pick");
  assert.match(validatePackSet([p, p], []).join(), /two packs use this id/);
  const cases = [
    [(x) => x.sessions[0].refs.push("no-such-activity"), /no activity has the id/],
    [(x) => delete x.title.es, /title.es: Spanish is missing/],
    [(x) => x.family.steps.es.pop(), /3 English items and 2 Spanish items/],
    [(x) => x.teacher.checks.push("1/4 = 2/6"), /is false/],
    [(x) => x.teacher.checks.push("about 5"), /cannot be read/],
    [(x) => (x.minutes += 1), /sum of the session minutes/],
    [(x) => (x.sessions[0].minutes = 25), /start of 10 to 15 minutes/],
    [(x) => x.teacher.sampleResponses.pop(), /sampleResponses/],
    [(x) => (x.topic.en += " <b>now</b>"), /contains HTML/],
    [(x) => (x.topic.en += " — now"), /em dash/],
    [(x) => (x.alignment[0].status = "verified"), /needs a person's alignment review/],
    [(x) => (x.vocabulary[0].icon = "unicorn"), /no picture named/],
    [(x) => (x.sessions[0].student.blocks[0].rows[0] = ["one cell"]), /one cell for each column/],
  ];
  for (const [fn, want] of cases) assert.match(errorsOf(edit(fn)).join("\n"), want);
  const map = edit((x) => {
    x.sessions[0].student.blocks[0].data.places[0].at = "Z9";
  }, "neighborhood-garden-map");
  assert.match(errorsOf(map).join(), /not on the map/);
});

test("status gate: a draft is never in production output", () => {
  const published = loadPacks(ROOT);
  assert.deepEqual(
    published.map((p) => p.id).sort(),
    raw
      .filter(isPublished)
      .map((p) => p.id)
      .sort(),
  );
  assert.equal(preview.length, raw.length);
  // The committed module is what production imports: the published packs, and nothing else.
  const committed = fs.readFileSync(
    path.join(ROOT, "functions/_lib/workspace/pack-notes.generated.js"),
    "utf8",
  );
  for (const p of raw) assert.equal(committed.includes(`"${p.id}"`), isPublished(p), p.id);
});

test("a release is the site owner's decision on this exact text, and never counts as a review", () => {
  const draft = edit((x) => {
    x.status = "candidate";
    delete x.release;
  });
  assert.equal(isPublished(draft), false);
  const p = {
    ...draft,
    status: "released",
    release: { by: "site-owner", date: "2026-12-16", hash: packHash(draft) },
  };
  assert.equal(isReleased(p), true);
  assert.deepEqual(errorsOf(p), []);
  assert.equal(isApproved(p), false);
  assert.ok(reviewRows(p).every((r) => r.state === "pending"));
  // The page says which checks are still open, instead of the draft banner.
  const page = String(packTeacherBody({ ...p, links: {} }, T, en));
  assert.match(page, /native Spanish speaker have not reviewed/);
  assert.doesNotMatch(page, /Draft: not reviewed/);
  for (const fn of [
    (x) => (x.title.es += "."),
    (x) => (x.release.by = "someone"),
    (x) => (x.release.date = "2026-02-31"),
    (x) => delete x.release,
  ]) {
    const bad = structuredClone(p);
    fn(bad);
    assert.equal(isPublished(bad), false);
    assert.match(errorsOf(bad).join(), /release:/);
  }
});

test("approval needs every review, by a person, on this exact text", () => {
  const ok = approve(byId("garden-plant-pick"));
  assert.equal(isApproved(ok), true);
  assert.deepEqual(errorsOf(ok), []);
  assert.equal(isApproved({ ...ok, status: "candidate" }), false);
  for (const d of REVIEW_DIMENSIONS) {
    const { [d]: _gone, ...rest } = ok.reviews;
    assert.equal(isApproved({ ...ok, reviews: rest }), false, `${d} missing`);
  }
  // Any edit, teacher notes included, makes every review stale.
  for (const fn of [
    (x) => (x.title.es += "."),
    (x) => (x.teacher.answerKey[0].a += "."),
    (x) => (x.revision = 99),
  ]) {
    const changed = structuredClone(ok);
    fn(changed);
    assert.equal(isApproved(changed), false);
    assert.ok(reviewRows(changed).every((r) => r.state === "changed"));
  }
  for (const reviewer of ["Claude", "GPT-5", "an AI model", ""]) {
    const bad = structuredClone(ok);
    bad.reviews.spanish.reviewer = reviewer;
    assert.equal(isApproved(bad), false);
    assert.match(errorsOf(bad).join(), /reviews.spanish/);
  }
  const badDate = structuredClone(ok);
  badDate.reviews.rights.date = "2026-02-31";
  assert.equal(isApproved(badDate), false);
});

/** Every teacher text of 25+ characters, whole and by sentence, so a partial leak is caught too. */
function teacherTexts(p) {
  const out = new Set();
  const walk = (v) => {
    if (typeof v === "string") {
      for (const s of [v, ...v.split(/(?<=[.?!:])\s+/)]) if (s.length >= 25) out.add(s.trim());
    } else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(p.teacher);
  return [...out];
}
const plain = (s) =>
  s
    .replace(/\\u003c/g, "<")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

test("no teacher text reaches a student page, a teacher page, the catalog, the index or the review files", async () => {
  const reviewBlocks = async () =>
    (
      await collectBlocks({
        read: (f) => fs.readFileSync(path.join(ROOT, f), "utf8"),
        list: (d) =>
          fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).sort() : [],
      })
    ).filter((b) => b.group === "packs");
  const before = process.env.LP_PREVIEW;
  delete process.env.LP_PREVIEW;
  assert.equal(
    (await reviewBlocks()).length,
    raw.filter(isPublished).length,
    "the public review queue lists no draft pack",
  );
  process.env.LP_PREVIEW = "1";
  const review = await reviewBlocks();
  if (before === undefined) delete process.env.LP_PREVIEW;
  else process.env.LP_PREVIEW = before;
  assert.equal(review.length, raw.length);
  const shared = plain(
    [
      String(packCatalogBody(preview, T, en)),
      JSON.stringify(packIndex(preview)),
      JSON.stringify(review.map((b) => b.pairs)),
    ].join("\n"),
  );
  let checked = 0;
  for (const p of preview) {
    const pages = plain(`${packTeacherBody(p, T, en)}\n${packStudentBody(p, T)}`);
    for (const s of teacherTexts(p)) {
      checked++;
      assert.ok(!pages.includes(s), `${p.id} page has teacher text: ${s}`);
      assert.ok(!shared.includes(s), `${p.id} catalog, index or review file has: ${s}`);
    }
  }
  assert.ok(checked > 400, `only ${checked} teacher texts checked`);
  // Control: the same check does find a leak.
  const leaky = structuredClone(preview[0]);
  leaky.preview.sample.en = leaky.teacher.answerKey[1].a;
  const page = plain(String(packTeacherBody(leaky, T, en)));
  assert.ok(teacherTexts(leaky).some((s) => page.includes(s)));
});

test("pages: draft banner, no inline style or script, unique ids, and only student strings for students", () => {
  for (const { release: _r, ...own } of preview) {
    const p = { ...own, status: "candidate" };
    const student = String(packStudentBody(p, T));
    const teacher = String(packTeacherBody(p, T, en));
    for (const page of [student, teacher]) {
      assert.match(page, /Draft: not reviewed by a person/);
      assert.doesNotMatch(page, /\sstyle=|\son[a-z]+=/);
      const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length, `${p.id} has repeated ids`);
    }
    assert.doesNotMatch(student, /<script/);
    for (const [, k] of student.matchAll(/data-i18n="([^"]+)"/g)) assert.ok(isStudentKey(k), k);
    for (const s of p.sessions) assert.ok(student.includes(`id="${s.id}"`));
  }
  const approved = { ...approve(byId("garden-plant-pick")), links: {} };
  assert.doesNotMatch(String(packStudentBody(approved, T)), /Draft/);
  assert.match(String(packCatalogBody([], T, en)), /No pack has been approved yet/);
  assert.match(String(packCatalogBody([], T, en)), /\/strategies\/find\//);
});

test("strings: both languages, no em dash, and every key the page scripts use", () => {
  for (const [k, v] of Object.entries(STRINGS)) {
    assert.ok(v.en?.trim() && v.es?.trim(), k);
    assert.doesNotMatch(v.en + v.es, /—/, k);
  }
  const files = ["lp/assets/strategies/pages"].flatMap((d) =>
    (fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)) : [])
      .filter((f) => /^(packs?|pk-.*)\.js$/.test(f))
      .map((f) => path.join(ROOT, d, f)),
  );
  assert.ok(files.length >= 6);
  for (const f of files)
    for (const [k] of fs.readFileSync(f, "utf8").matchAll(/ss\.pack\.[A-Za-z0-9.-]*[A-Za-z0-9]/g))
      assert.ok(
        STRINGS[k] || Object.keys(STRINGS).some((x) => x.startsWith(`${k}.`)),
        `${f}: ${k}`,
      );
  const student = fs.readFileSync(
    files.find((f) => f.endsWith("pk-student.js")),
    "utf8",
  );
  for (const [k] of student.matchAll(/ss\.pack\.[A-Za-z0-9.]*[A-Za-z0-9]/g))
    assert.ok(isStudentKey(k) || k === "ss.pack.st", k);
});

test("index rows have the agreed shape, and ids a week plan can store", () => {
  const rows = packIndex(preview);
  assert.deepEqual(
    Object.keys(rows[0]),
    "id rev status t g subj klu dom min sessions u s".split(" "),
  );
  const ws = createWorkspace(null);
  for (const r of rows) {
    ws.toggleFavorite(`pack:${r.id}`);
    assert.ok(ws.state.favorites.includes(`pack:${r.id}`));
    ws.update((s) => {
      s.plans = [
        {
          id: "p",
          items: [{ id: "i", kind: "pack", ref: r.id, rev: r.rev, session: r.sessions[0].id }],
        },
      ];
    });
    assert.equal(ws.state.plans[0].items[0].session, "s1");
  }
});

/* ---------- arithmetic, worked again from the student data and not from the author's statements ---------- */

const block = (p, sid, kind, n = 0) =>
  p.sessions.find((s) => s.id === sid).student.blocks.filter((b) => b.kind === kind)[n];
const num = (s) => Number(String(s).replace(/[^\d.]/g, ""));
const keyText = (p, sid, i = 0) => p.teacher.answerKey.filter((a) => a.session === sid)[i].a;

test("checkHolds is exact", () => {
  assert.equal(checkHolds("1/3 + 1/6 = 1/2"), true);
  assert.equal(checkHolds("0.1 + 0.2 = 0.3"), true);
  assert.equal(checkHolds("1/3 < 0.3333"), false);
});

test("garden dates and plant cards", () => {
  const p = byId("garden-plant-pick");
  const days = (m, d) => (Date.UTC(2027, m - 1, d) - Date.UTC(2027, 3, 20)) / 864e5;
  assert.equal(days(6, 12), 53);
  assert.equal(days(5, 24), 34);
  const [lettuce, radish, tomato] = block(p, "s1", "table").rows.map((r) => num(r[1]));
  assert.ok(tomato > 53 && lettuce < 53 && radish < 34 && lettuce > 34);
  assert.equal(53 - radish, 23);
});

test("fraction beds", () => {
  const p = byId("garden-beds-fractions");
  const [a, b] = block(p, "s1", "diagram").data.bars;
  assert.ok((b.parts - b.filled) * a.parts < (a.parts - a.filled) * b.parts, "Bed A has more left");
  const [small, large] = block(p, "s4", "table").rows.map((r) => {
    const [n, d] = r[2].split("/").map(Number);
    return (num(r[1]) * n) / d;
  });
  assert.deepEqual([small, large], [20, 30]);
});

test("map distances match the answer key", () => {
  const p = byId("neighborhood-garden-map");
  const at = Object.fromEntries(block(p, "s1", "diagram").data.places.map((x) => [x.mark, x.at]));
  const xy = (sq) => [sq.charCodeAt(0), Number(sq[1])];
  const walk = (m, n) => {
    const [a, b] = [xy(m), xy(n)];
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  };
  const rows = ["1", "2", "3"].map((l) => ["S", "H", "W"].map((x) => walk(at[l], at[x])));
  assert.deepEqual(rows, [
    [3, 2, 4],
    [2, 3, 3],
    [7, 4, 2],
  ]);
  assert.equal(keyText(p, "s2", 1), rows.map((r, i) => `Lot ${i + 1}: ${r.join(", ")}.`).join(" "));
  const fits = rows.map(([s, h, w]) => [h <= 2, w <= 3, s <= 3]);
  assert.deepEqual(fits, [
    [true, false, true],
    [false, true, true],
    [false, true, false],
  ]);
  assert.equal(walk("B4", at[1]), 1);
  assert.equal(walk("F4", at[3]), 1);
  // Mr. Bell's walk: 3 east and 1 north of the school is the library; 3 south of it is the water tap.
  const [sx, sy] = xy(at.S);
  assert.deepEqual([sx + 3, sy - 1], xy(at.L));
  assert.deepEqual([sx + 3, sy + 2], xy(at.W));
});

test("compost heights fall by less each time", () => {
  const h = block(byId("compost-system"), "s1", "table").rows.map((r) => num(r[1]));
  assert.deepEqual(
    h.slice(1).map((x, i) => h[i] - x),
    [8, 7, 5, 4],
  );
});

test("barrel rates", () => {
  const p = byId("rain-barrel-rates");
  const rates = block(p, "s1", "table").rows.map((r) => num(r[2]) / num(r[1]));
  assert.deepEqual(rates, [4.5, 4, 4.5]);
  assert.deepEqual([90 / rates[0], 90 / rates[1]], [20, 22.5]);
  const d = block(p, "s4", "table").rows.map((r) => r.map(num));
  assert.equal((d[1][1] - d[0][1]) / (d[1][0] - d[0][0]), 3);
  assert.equal((d[2][1] - d[1][1]) / (d[2][0] - d[1][0]), 3);
});

test("runoff trays", () => {
  const rows = block(byId("where-rain-goes"), "s1", "table").rows.map((r) => r.map(num));
  assert.deepEqual(
    rows.map((r) => r[1] - r[2]),
    [780, 520, 60],
  );
  assert.deepEqual(
    rows.map((r) => (r[2] * 100) / r[1]),
    [22, 48, 94],
  );
});

test("flood reports by count and for every 100 homes", () => {
  const rows = block(byId("flood-map-decision"), "s2", "table").rows;
  const per = rows.map((r) => (num(r[2]) * 100) / num(r[1]));
  assert.deepEqual(per.slice(1), [4, 5, 5]);
  assert.equal(per[0].toFixed(1), "0.7");
  assert.equal(Math.max(...rows.map((r) => num(r[2]))), num(rows[1][2]));
});

/* ---------- the notes endpoint ---------- */

test("notes: only a published id answers, and odd ids are refused", async () => {
  const notes = packNotes([byId("garden-plant-pick")]);
  const ok = await handlePackNotes({ body: { id: "garden-plant-pick" }, notes });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.notes.answerKey.length);
  const live = await handlePackNotes({ body: { id: "garden-plant-pick" } });
  assert.equal(live.status, isPublished(byId("garden-plant-pick")) ? 200 : 404);
  assert.equal((await handlePackNotes({ body: { id: "compost-system" }, notes })).status, 404);
  for (const id of ["__proto__", "constructor", "../x", "", 7, null, "a".repeat(80)])
    assert.ok(
      [400, 404].includes((await handlePackNotes({ body: { id }, notes })).status),
      String(id),
    );
  assert.equal((await handlePackNotes({ body: null, notes })).status, 400);
});
