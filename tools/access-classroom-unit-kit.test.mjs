// Unit Teaching Kit (access-teacher/classroom/unit-kit.js + unit-kit-view.js): the classroom teacher page turns each
// BCPSS unit's authored activities into three ready-to-teach lessons, activity previews, answer keys and printable
// materials. Swept over EVERY unit, because the kit only chooses and orders authored content and a unit whose content
// has an unusual shape is exactly where a chooser goes wrong silently (an empty lesson, a reused activity, a lesson
// that runs past a class period, an answer printed on a student page).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  answerKeyOf,
  buildLessonPlans,
  CHECK_MINUTES,
  frameCard,
  KIND_INFO,
  MAX_ACTIVITY_MINUTES,
  numberedActivities,
  partnerMaterials,
  previewOf,
  studioLink,
  WARMUP_MINUTES,
  wordCards,
} from "../access-teacher/classroom/unit-kit.js";
import {
  esc,
  kitPanelHTML,
  lessonSteps,
  printHTML,
  TABS,
} from "../access-teacher/classroom/unit-kit-view.js";
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { getUnitDetail } from "../functions/_lib/bcpss/db.js";

const details = [];
for (const u of BCPSS_UNITS) {
  const { detail } = await getUnitDetail({}, u.id);
  details.push(detail);
}

test("the sweep covers every BCPSS unit, and every unit has authored activities", () => {
  assert.ok(details.length >= 160, `swept ${details.length} units`);
  for (const d of details) assert.ok(numberedActivities(d.studio).length >= 10, d.unit.id);
});

test("every unit gets three lessons that fit a 45-minute block, use each activity once, and keep the rest as extras", () => {
  for (const d of details) {
    const id = d.unit.id;
    const acts = numberedActivities(d.studio);
    const { lessons, extras } = buildLessonPlans(d.studio);
    assert.equal(lessons.length, 3, `${id}: three lessons`);
    const used = lessons.flatMap((l) => l.steps.map((s) => s.n));
    assert.equal(new Set(used).size, used.length, `${id}: no activity is used twice`);
    assert.deepEqual(
      [...used, ...extras.map((e) => e.n)].sort((a, b) => a - b),
      acts.map((a) => a.n),
      `${id}: lessons + extras = every activity`,
    );
    for (const l of lessons) {
      assert.ok(l.steps.length >= 2, `${id}/${l.id}: at least two activities`);
      const actMin = l.steps.reduce((n, s) => n + s.minutes, 0);
      assert.ok(actMin <= MAX_ACTIVITY_MINUTES, `${id}/${l.id}: ${actMin} activity minutes`);
      assert.equal(
        l.minutes,
        WARMUP_MINUTES + actMin + CHECK_MINUTES,
        `${id}/${l.id}: time adds up`,
      );
      assert.ok(l.minutes <= 45, `${id}/${l.id}: ${l.minutes} min`);
      assert.ok(
        l.warmup?.title && l.check?.title && l.check.prompt,
        `${id}/${l.id}: warm-up and check`,
      );
      // Each step points at the same activity the Language Studio opens for ?a=<n>.
      for (const s of l.steps)
        assert.equal(s.title, d.studio.activities[s.n - 1].title, `${id} a=${s.n}`);
    }
    if (acts.some((a) => a.kind === "write_scaffold"))
      assert.ok(
        lessons[2].steps.some((s) => s.kind === "write_scaffold"),
        `${id}: the writing lesson ends with the paragraph`,
      );
    assert.equal(
      lessons[2].check.kind,
      "exit",
      `${id}: lesson 3 closes with the authored exit ticket`,
    );
    assert.equal(lessons[2].check.prompt, d.studio.exit_ticket.prompt);
  }
});

test("every activity in every unit has a teacher preview, and every kind is named", () => {
  for (const d of details)
    for (const a of numberedActivities(d.studio)) {
      assert.ok(KIND_INFO[a.kind], `${d.unit.id} a=${a.n}: kind "${a.kind}" has a teacher label`);
      const p = previewOf(a);
      assert.ok(p.count && (p.lines.length || p.read), `${d.unit.id} a=${a.n} (${a.kind}) preview`);
    }
});

test("answer keys are the authored answers, and every activity with right answers has one", () => {
  const OPEN = new Set(["talk_cards"]);
  for (const d of details)
    for (const a of numberedActivities(d.studio)) {
      const key = answerKeyOf(a);
      if (OPEN.has(a.kind)) assert.equal(key.length, 0);
      else assert.ok(key.length, `${d.unit.id} a=${a.n} (${a.kind}) has a key`);
      const p = a.payload;
      if (a.kind === "quiz" || a.kind === "error_analysis")
        p.items.forEach((it, i) => assert.equal(key[i].a, String(it.options[it.answer]).trim()));
      if (a.kind === "cloze") p.answers.forEach((ans, i) => assert.equal(key[i].a, ans.trim()));
      if (a.kind === "match") p.pairs.forEach((x, i) => assert.equal(key[i].a, x.r.trim()));
    }
});

test("student print pages carry no answers; teacher pages are marked", () => {
  for (const d of details) {
    const plans = buildLessonPlans(d.studio);
    const exit = printHTML("exit", { detail: d, plans });
    assert.ok(exit.includes(esc(d.studio.exit_ticket.prompt)), `${d.unit.id}: exit prompt`);
    assert.ok(
      !exit.includes(esc(d.studio.exit_ticket.model)),
      `${d.unit.id}: exit ticket hides the model`,
    );
    for (const k of Object.values(d.studio.exit_ticket.rubric))
      assert.ok(!exit.includes(esc(k)), `${d.unit.id}: exit ticket hides the rubric`);
    const words = printHTML("words", { detail: d, plans });
    for (const w of wordCards(d.studio))
      assert.ok(words.includes(esc(w.term)), `${d.unit.id}: card ${w.term}`);
    assert.ok(!/ukp-tag">Teacher/.test(words + exit + printHTML("frames", { detail: d, plans })));
    for (const part of ["plans", "key", "notes"])
      assert.match(
        printHTML(part, { detail: d, plans }),
        /ukp-tag">Teacher/,
        `${d.unit.id}: ${part} is a teacher page`,
      );
    // Partner cards: an info gap prints each side's own facts, never the other side's.
    for (const g of partnerMaterials(d.studio).gaps)
      for (const side of g.sides)
        for (const n of side.needs) assert.ok(!side.has.some((f) => f.k === n));
    assert.ok(frameCard(d.studio).levels.length === 3, `${d.unit.id}: three frame levels`);
  }
});

test("links carry the unit, activity and support level and nothing else", () => {
  assert.equal(studioLink("g6-math-u1"), "/bcpss-teachers/language-studio/?unit=g6-math-u1");
  assert.equal(
    studioLink("g6-math-u1", 3, "l5_6"),
    "/bcpss-teachers/language-studio/?unit=g6-math-u1&a=3&level=l5_6",
  );
  assert.equal(
    studioLink("g6-math-u1", 3, "bogus"),
    "/bcpss-teachers/language-studio/?unit=g6-math-u1&a=3",
  );
});

test("the panel escapes authored text and renders every tab", () => {
  const d = structuredClone(details[0]);
  d.unit.unit_title = '<img src=x onerror="alert(1)">';
  d.studio.activities[0].title = "<script>alert(1)</script>";
  const plans = buildLessonPlans(d.studio);
  for (const { id: tab } of TABS)
    for (let lesson = 0; lesson < 3; lesson++)
      for (let step = 0; step < 5; step++) {
        const html = kitPanelHTML({
          detail: d,
          plans,
          state: { tab, level: "", lesson, step, builders: true },
        });
        assert.ok(!html.includes("<script>") && !html.includes("<img src=x"), tab);
        assert.match(html, /role="tablist"/);
      }
});

test("a lesson runs one step at a time: warm-up, every activity in order, then the check", () => {
  for (const d of details) {
    const plans = buildLessonPlans(d.studio);
    plans.lessons.forEach((l, lesson) => {
      const steps = lessonSteps(l);
      assert.deepEqual(
        steps.map((s) => s.kind),
        ["warmup", ...l.steps.map(() => "activity"), "check"],
      );
      assert.equal(
        steps.reduce((n, s) => n + s.minutes, 0),
        l.minutes,
        `${d.unit.id}: step minutes add up`,
      );
      steps.forEach((s, step) => {
        const html = kitPanelHTML({
          detail: d,
          plans,
          state: { tab: TABS[0].id, level: "", lesson, step },
        });
        assert.equal((html.match(/id="ukStepH"/g) || []).length, 1);
        assert.equal((html.match(/aria-current="step"/g) || []).length, 1);
        if (s.activity) assert.ok(html.includes(esc(studioLink(d.unit.id, s.activity.n))));
      });
    });
  }
});

test("the classroom page loads the kit styles and keeps the print container outside main", () => {
  const html = readFileSync(
    new URL("../access-teacher/classroom/index.html", import.meta.url),
    "utf8",
  );
  assert.match(html, /\/access-teacher\/classroom\/unit-kit\.css/);
  assert.match(html, /\/bcpss-teachers\/assign\.css/);
  assert.ok(html.indexOf('id="ukPrint"') > html.indexOf("</main>"), "#ukPrint sits after </main>");
});
