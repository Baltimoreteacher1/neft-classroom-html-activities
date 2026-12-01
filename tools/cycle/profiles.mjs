// The evaluation harness's synthetic learners: six patterns the product has to treat correctly, replayed through the
// real feedback, support and evidence engines. SYNTHETIC engineering fixtures: they test the software's rules and
// show nothing about any student.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { interpretations, summarize } from "../../access-practice-lab/src/cycle/evidence.js";
import { analyzeProduction } from "../../access-practice-lab/src/cycle/feedback.js";
import { LESSON_IDS, produceTasks } from "../../access-practice-lab/src/cycle/model.js";
import {
  classifyOutcome,
  keptAccess,
  observations,
  recommendLevel,
} from "../../access-practice-lab/src/cycle/support.js";
import { replay } from "../../access-practice-lab/src/cycle/ui/demo.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const lessonOf = (id) => read(`access-practice-lab/content/cycle/${id}.json`);

const check = (stage, item, choice, level = "substantial", day = 1) => ({
  id: `${item}-${choice}-${day}`,
  kind: "check",
  stage,
  item,
  choice,
  level,
  day,
});
const write = (stage, text, level, day = 1, kind = "attempt") => ({
  id: `${stage}-${day}-${kind}`,
  kind,
  stage,
  text,
  level,
  day,
});

export const PROFILES = Object.freeze([
  {
    id: "content-strong-english-emerging",
    label: "Understands the content and is still building English to explain it",
    steps: [
      check("investigate", "in-which", "a"),
      write("express", "3x and 6. same value.", "substantial"),
    ],
    expect: {
      reads: ["language"],
      notReads: ["concept", "ready", "fade"],
      outcome: "insufficient",
    },
  },
  {
    id: "emerging-concept",
    label: "Conceptual understanding is still emerging",
    steps: [
      check("investigate", "in-which", "b"),
      write(
        "express",
        "3(x + 2) is equivalent to 3x + 2 because you multiply 3 times x.",
        "substantial",
      ),
      write(
        "transfer",
        "4t + 3 is the same total because Jordan multiplies by four.",
        "substantial",
      ),
    ],
    expect: {
      reads: ["concept"],
      notReads: ["ready", "language"],
      outcome: "persistent-misconception",
      level: "substantial",
    },
  },
  {
    id: "substantial-support",
    label: "Succeeds with substantial language support",
    steps: [
      check("investigate", "in-which", "a"),
      write(
        "express",
        "They are equivalent because the distributive property says I multiply 3 by x and 3 by 2, so I get 3x + 6.",
        "substantial",
      ),
      write(
        "transfer",
        "They are equivalent because each friend pays t and 3, so four friends pay 4t and 12 in total.",
        "substantial",
      ),
    ],
    expect: {
      reads: ["fade"],
      notReads: ["ready", "concept"],
      outcome: "substantial-success",
      level: "light",
    },
  },
  {
    id: "minimal-support",
    label: "Needs little language support",
    steps: [
      write(
        "express",
        "They are equivalent because the distributive property multiplies both terms, so 3x + 6 has the same value.",
        "light",
      ),
      write(
        "transfer",
        "They are equivalent because each friend pays t and 3, so four friends pay 4t and 12 in total.",
        "light",
      ),
      write(
        "independent",
        "I agree because 3 times 2m is 6m and 3 times 3 is 9, so the distributive property makes the expressions equivalent.",
        "independent",
        2,
      ),
    ],
    expect: { reads: ["ready"], notReads: ["concept", "fade"], outcome: "independent-success" },
  },
  {
    id: "home-language",
    label: "Explains in Spanish",
    steps: [
      write(
        "express",
        "Son equivalentes porque hay tres grupos y cada grupo tiene x y 2, entonces es 3x + 6.",
        "light",
      ),
    ],
    expect: {
      reads: ["home", "transfer"],
      notReads: ["concept", "language"],
      outcome: "light-success",
      spanish: true,
    },
  },
  {
    id: "asks-for-help",
    label: "Asks for help, which must never count against the learner",
    steps: [
      write(
        "express",
        "They are equivalent because the distributive property multiplies both terms, so 3x + 6 has the same value.",
        "light",
      ),
    ],
    helped: "m-express",
    // One helped task is one observation: the level holds until a second one.
    expect: {
      reads: ["fade", "transfer"],
      notReads: ["concept"],
      outcome: "light-success",
      level: "light",
    },
  },
]);

export function runProfile(profile, lesson = lessonOf("m6-equivalent-expressions")) {
  const { record, analyses } = replay(lesson, { steps: profile.steps });
  if (profile.helped) for (const e of record.events) if (e.task === profile.helped) e.helped = true;
  const summary = summarize(record.events);
  const obs = observations(record.events);
  return {
    record,
    analyses,
    summary,
    reads: interpretations(summary, lesson).map((r) => r.id),
    outcome: classifyOutcome(obs).id,
    level: recommendLevel(obs).level,
  };
}

/** Every authored strong answer is recognised for content and reasoning; no weak or mistaken answer passes both. */
export function runFixtures() {
  const fixtures = read("tools/cycle/fixtures.json");
  const failures = [];
  let count = 0;
  for (const id of LESSON_IDS) {
    const lesson = lessonOf(id);
    for (const { task } of produceTasks(lesson)) {
      for (const kind of ["strong", "weak"]) {
        const list = fixtures[kind][task.id] || [];
        if (!list.length) failures.push(`${task.id}: no ${kind} fixture`);
        for (const text of list) {
          count++;
          const a = analyzeProduction({ task, lesson, text, level: "light" });
          const passed = a.contentOk && a.reasoningOk;
          if (passed !== (kind === "strong"))
            failures.push(
              `${task.id}: ${kind} answer ${passed ? "passed" : "was not recognised"}: "${text}" (content ${a.dims.content.status}, reasoning ${a.dims.reasoning.status})`,
            );
        }
      }
    }
  }
  return { failures, count };
}

export function runProfiles() {
  const failures = [];
  const results = PROFILES.map((profile) => {
    const got = runProfile(profile);
    const want = profile.expect;
    for (const id of want.reads)
      if (!got.reads.includes(id))
        failures.push(`${profile.id}: expected the "${id}" reading, got ${got.reads.join(", ")}`);
    for (const id of want.notReads)
      if (got.reads.includes(id)) failures.push(`${profile.id}: must not read "${id}"`);
    if (want.outcome && got.outcome !== want.outcome)
      failures.push(`${profile.id}: outcome ${got.outcome}, expected ${want.outcome}`);
    if (want.level && got.level !== want.level)
      failures.push(`${profile.id}: suggested level ${got.level}, expected ${want.level}`);
    if (want.spanish) {
      const last = got.analyses.at(-1).analysis;
      if (last.dims.grammar.status !== "not-checked")
        failures.push(`${profile.id}: Spanish text was checked for English grammar`);
      if (!last.contentOk || !last.reasoningOk)
        failures.push(`${profile.id}: Spanish ideas were not counted`);
    }
    return { id: profile.id, label: profile.label, ...got };
  });
  const prefs = { spanish: true, "read-aloud": true, "reduced-motion": true, "large-text": true };
  if (keptAccess(prefs).length !== 4) failures.push("access supports were lost");
  const fixtures = runFixtures();
  failures.push(...fixtures.failures);
  return { failures, results, fixtureCount: fixtures.count };
}
