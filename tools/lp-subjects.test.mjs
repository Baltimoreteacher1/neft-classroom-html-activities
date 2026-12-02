// Learn English in every class (/subjects): the subject index is current, every authored string is bilingual,
// every frame set is complete, and every link a subject page prints opens something that exists.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const readJson = (p) => JSON.parse(readFileSync(join(LAB, p), "utf8"));
const { SUBJECTS, SUBJECT_IDS, deeperFor, mathSkillLinks, practiceHref, PRACTICE_KIND } =
  await import(join(LAB, "src/subjects/model.js"));
const { DEST_BY_ID } = await import(join(LAB, "src/sitemap.js"));
const index = readJson("content/subjects-index.json");
const BANDS = ["K", "1", "2-3", "3-5", "6-8"];

const pair = (p, where) => {
  assert.ok(Array.isArray(p) && p.length === 2, `${where}: [en, es]`);
  assert.ok(p[0]?.trim() && p[1]?.trim(), `${where}: English and Spanish`);
  assert.notEqual(p[0], p[1], `${where}: Spanish is not a copy of the English`);
};

test("the subject index is current", () => {
  execFileSync(process.execPath, [join(REPO_ROOT, "tools/generate-lp-subjects.mjs"), "--check"], {
    stdio: "pipe",
  });
});

test("four subjects, each fully bilingual with frames at three support choices for early and upper grades", () => {
  assert.deepEqual(
    SUBJECTS.map((s) => s.id),
    SUBJECT_IDS,
  );
  for (const s of SUBJECTS) {
    for (const k of ["name", "eld", "line"]) pair(s[k], `${s.id}.${k}`);
    assert.ok(s.uses.length >= 2, `${s.id}: two key language uses`);
    s.uses.forEach((u, i) => pair(u, `${s.id}.uses[${i}]`));
    for (const set of ["early", "upper"])
      for (const lv of ["A", "B", "C"]) {
        const frames = s.frames[set]?.[lv];
        assert.ok(frames?.length >= 2, `${s.id}.frames.${set}.${lv}: two frames`);
        frames.forEach((f, i) => {
          pair(f, `${s.id}.frames.${set}.${lv}[${i}]`);
          assert.match(
            f[0],
            /___/,
            `${s.id}.frames.${set}.${lv}[${i}]: an English frame has a blank`,
          );
          assert.match(
            f[1],
            /___/,
            `${s.id}.frames.${set}.${lv}[${i}]: a Spanish frame has a blank`,
          );
        });
      }
    assert.equal(s.home.length, 3, `${s.id}: three family questions`);
    s.home.forEach((q, i) => pair(q, `${s.id}.home[${i}]`));
  }
});

test("deeper places exist in the site map and are offered only for bands they serve", () => {
  for (const s of SUBJECTS) {
    for (const id of s.deeper)
      assert.ok(DEST_BY_ID[id], `${s.id}: deeper destination "${id}" is in src/sitemap.js`);
    for (const band of BANDS)
      for (const d of deeperFor(s, band, DEST_BY_ID))
        assert.ok(
          !d.bands?.length || d.bands.includes(band),
          `${s.id} ${band}: ${d.id} serves the band`,
        );
  }
});

test("every practice item and math skill links to content that exists", async () => {
  const studio = {
    speak: new Set(readJson("content/studio/speaking.json").tasks.map((t) => t.id)),
    write: new Set(readJson("content/studio/writing.json").tasks.map((t) => t.id)),
  };
  const { READING_BY_ID } = await import(join(LAB, "src/subject-reading/content.js"));
  const mls = new Set(readJson("content/mls/index.json").skills.map((s) => s.id));
  const { ENGINES } = await import(join(LAB, "src/mls/engines.js"));
  assert.ok(ENGINES["reading-lab"], "Math Literacy learn links open the Reading Lab engine");
  const bankDir = { K: "gK", 1: "g1", "2-3": "g2-3", "3-5": "g3-5", "6-8": "g6-8" };
  let n = 0;
  for (const band of BANDS)
    for (const s of SUBJECT_IDS) {
      const entry = index.bands[band][s];
      for (const it of entry.practice) {
        n++;
        assert.ok(PRACTICE_KIND[it.kind], `${band} ${s} ${it.id}: known kind ${it.kind}`);
        const href = practiceHref("/access-practice-lab", it, band);
        assert.match(
          href,
          /^\/access-practice-lab\/[^?]+\?grades=/,
          `${it.id}: lab link with a grade`,
        );
        if (it.kind === "speak" || it.kind === "write")
          assert.ok(studio[it.kind].has(it.id), `${it.id} is a ${it.kind} task`);
        if (it.kind === "reading") assert.ok(READING_BY_ID[it.id], `${it.id} is a subject reading`);
        if (it.kind === "mission") readJson(`content/missions/${it.id}.json`);
        if (it.kind === "cycle") readJson(`content/cycle/${it.id}.json`);
        if (it.kind === "activity") {
          const bank = readJson(`content/${bankDir[band]}/${it.domain}.json`);
          assert.ok(
            bank.levels[it.level]?.activities.some((a) => a.id === it.id),
            `${it.id} is in ${bankDir[band]}/${it.domain} level ${it.level}`,
          );
        }
      }
      for (const sk of entry.skills) {
        assert.ok(mls.has(sk.id), `${sk.id} is a Math Literacy skill`);
        assert.equal(s, "math", "skills appear on the math page only");
        assert.match(
          mathSkillLinks("/access-practice-lab", sk.id).family,
          /\/math-literacy\/family\//,
        );
      }
    }
  assert.ok(n >= 150, `the index lists the site's subject practice (found ${n})`);
  for (const s of SUBJECT_IDS)
    assert.ok(index.bands["6-8"][s].practice.length > 0, `grades 6-8 have ${s} practice`);
});

test("subject pages print no placeholder or proficiency claim", () => {
  const files = ["src/subjects/model.js", "src/subjects/cards.js", "src/views/subjects.js"];
  for (const f of files) {
    const text = readFileSync(join(LAB, f), "utf8");
    assert.doesNotMatch(text, /coming soon|próximamente|lorem|TODO/i, `${f}: no placeholder copy`);
    assert.doesNotMatch(
      text,
      /\bESOL\b/,
      `${f}: supports are never labelled ESOL on student pages`,
    );
  }
  const view = readFileSync(join(LAB, "src/views/subjects.js"), "utf8");
  assert.match(
    view,
    /does not measure a WIDA proficiency level/,
    "the hub says practice is not a proficiency measure",
  );
});
