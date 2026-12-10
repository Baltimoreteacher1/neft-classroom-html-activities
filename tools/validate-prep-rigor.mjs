#!/usr/bin/env node
// ACCESS Prep rigor gate: the prep activities (content/g<band>/<Domain>.json) and the skill builders
// (content/prep/*.json) are held to the same item-writing rules as the WIDA Practice Tests
// (tools/validate-wida-practice.mjs is the source of the thresholds; nothing is restated here).
//
//   - Selected response (multipleChoice, multiSelect, and every question in the skill builders):
//       the key is the single longest choice on at most RIGOR.longestKeyMax of items per file;
//       on level B/C items the key is copied word for word from the text on at most RIGOR.verbatimKeyMax;
//       level B/C items (grades 2 and up) have no throwaway short choice;
//       every wrong choice carries feedback that says why it is wrong (the tests' rationale).
//   - Stimulus: a Listening script or Reading passage carries PREP_SCALE of the practice tests' folder minimum
//     for the same level and grade cluster (one task, not a folder of four or five).
//   - Speaking and Writing: a level C task asks for reasoning (the tests' PL 5 rule) and its top model answer is
//     at least PREP_SCALE of the tests' top sample length.
//
//   node tools/validate-prep-rigor.mjs            gate (exit 1 on any finding)
//   node tools/validate-prep-rigor.mjs --report   per-file numbers plus every finding
//   node tools/validate-prep-rigor.mjs g6-8/Reading   one file (path under content/)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTENT_DIR } from "./lib/access-lab-content.mjs";
import { MIN_WORDS, normText, RIGOR, SW_MIN, wordsIn } from "./validate-wida-practice.mjs";

/** A prep activity is one task; a test folder holds four or five, so the stimulus floor is scaled. */
export const PREP_SCALE = 0.5;
/** Content band -> practice-test grade cluster whose numbers apply (K has no word floors in the tests). */
export const CLUSTER = { K: null, 1: "1", "2-3": "2-3", "3-5": "4-5", "6-8": "6-8" };
const BANDS = ["K", "1", "2-3", "3-5", "6-8"];
const DOMAINS = ["Listening", "Reading", "Speaking", "Writing"];
const REASONING =
  /\b(why|because|explain|reason|convince|persuade|compare|contrast|predict|what would happen|evidence|agree|disagree|best|should|which .* better)\b/i;

const asList = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const textOf = (x) =>
  asList(x)
    .map((p) => (typeof p === "string" ? p : p?.text || p?.line || ""))
    .join(" ");

/** Rolling counts for the per-file ratios. */
function tally() {
  return { n: 0, longest: 0, hi: 0, verbatim: 0 };
}

/**
 * Option rules for one selected-response item.
 * @param item {options, answer|answers, distractorFeedback?, why-per-option?}
 * @param hay the stimulus the student reads or hears
 * @param high level B/C (the tests' PL 3+)
 * @param shortRule apply the throwaway-short-choice rule
 */
export function checkChoices(
  item,
  { hay, high, shortRule, where, t, errs, needFeedback = true, alwaysShort = false },
) {
  const opts = asList(item.options).map((o) => (typeof o === "string" ? { id: o, text: o } : o));
  if (opts.length < 2) return;
  const keys = asList(item.answers?.length ? item.answers : item.answer);
  const keyOpts = opts.filter((o) => keys.includes(o.id));
  if (!keyOpts.length) return;
  const lens = opts.map((o) => String(o.text ?? "").length);
  const max = Math.max(...lens);
  // A set of word or label choices ("cause and effect", "compare") has no length cue to remove.
  const labels = opts.every((o) => wordsIn(o.text) <= 3);
  if (keyOpts.length === 1 && !labels) {
    t.n += 1;
    const k = String(keyOpts[0].text ?? "").length;
    if (k === max && lens.filter((x) => x === max).length === 1) t.longest += 1;
  }
  if (high) {
    t.hi += 1;
    const h = normText(hay);
    if (keyOpts.some((o) => wordsIn(o.text) >= 2 && h.includes(normText(o.text)))) t.verbatim += 1;
  }
  if (
    shortRule &&
    (high || alwaysShort) &&
    !labels &&
    lens.some((x) => x < max * RIGOR.shortOptionRatio)
  )
    errs.push(
      `${where}: a level B/C item has a throwaway short choice (under ${Math.round(RIGOR.shortOptionRatio * 100)}% of the longest)`,
    );
  if (needFeedback) {
    const fb = item.distractorFeedback || {};
    const missing = opts.filter(
      (o) => !keys.includes(o.id) && !String(fb[o.id] || o.why || "").trim(),
    );
    if (missing.length)
      errs.push(
        `${where}: wrong choice(s) ${missing.map((o) => o.id).join(", ")} have no feedback saying why`,
      );
  }
}

function ratioErrors(where, t) {
  const errs = [];
  if (t.n && t.longest / t.n > RIGOR.longestKeyMax)
    errs.push(
      `${where}: the right answer is the longest choice on ${t.longest}/${t.n} items (${Math.round((100 * t.longest) / t.n)}%, max ${RIGOR.longestKeyMax * 100}%)`,
    );
  if (t.hi && t.verbatim / t.hi > RIGOR.verbatimKeyMax)
    errs.push(
      `${where}: on level B/C items the right answer is copied word for word from the text on ${t.verbatim}/${t.hi} (${Math.round((100 * t.verbatim) / t.hi)}%, max ${RIGOR.verbatimKeyMax * 100}%)`,
    );
  return errs;
}

/** Domain activity file: content/g<band>/<Domain>.json. */
export function checkDomainFile(data, band, domain) {
  const errs = [];
  const t = tally();
  const cluster = CLUSTER[band];
  const key = domain.toLowerCase();
  for (const [level, lv] of Object.entries(data?.levels || {})) {
    const high = level === "B" || level === "C";
    for (const a of lv.activities || []) {
      const where = `g${band}/${domain}/${a.id}`;
      const stim = key === "listening" ? textOf(a.script) : textOf(a.passage);
      if (a.type === "multipleChoice" || a.type === "multiSelect") {
        checkChoices(a, {
          hay: `${stim} ${textOf(a.prompt)}`,
          high,
          shortRule: band !== "K" && band !== "1",
          where,
          t,
          errs,
        });
        const floor = cluster && MIN_WORDS[key]?.[level]?.[cluster];
        const min = floor ? Math.round(floor * PREP_SCALE) : 0;
        if (min && stim.trim() && wordsIn(stim) < min)
          errs.push(
            `${where}: a level ${level} ${key === "listening" ? "script" : "passage"} needs at least ${min} words, has ${wordsIn(stim)}`,
          );
      }
      if (a.type === "constructed" && level === "C" && (key === "speaking" || key === "writing")) {
        if (!REASONING.test(`${a.prompt || ""} ${a.directions || ""}`))
          errs.push(
            `${where}: a level C ${key} task must ask for reasoning (why, explain, compare, convince, evidence...)`,
          );
        const top = String(a.models?.C || "");
        const full =
          cluster &&
          (key === "speaking" ? SW_MIN.speakTopSample[cluster] : SW_MIN.writeTopAnchorBC[cluster]);
        const min = full ? Math.round(full * PREP_SCALE) : 0;
        if (min && top && wordsIn(top) < min)
          errs.push(
            `${where}: the level C model answer needs at least ${min} words, has ${wordsIn(top)}`,
          );
      }
    }
  }
  return { errs: [...errs, ...ratioErrors(`g${band}/${domain}`, t)], t };
}

const NOT_STIMULUS = new Set([
  "questions",
  "options",
  "answer",
  "answers",
  "why",
  "model",
  "sentence",
]);

/** Skill builder file: content/prep/<slug>.json. Every {options, answer} object in a set is a question. */
export function checkPrepFile(data, slug) {
  const errs = [];
  const t = tally();
  for (const [band, sets] of Object.entries(data || {})) {
    for (const set of asList(sets)) {
      // The stimulus a student reads or hears: the set minus its questions, answers, feedback and model sentences
      // (a model must equal its filled-in builder, so searching it would flag every blank by construction).
      const hay = JSON.stringify(set, (k, v) => (NOT_STIMULUS.has(k) ? undefined : v));
      const visit = (node, path) => {
        if (Array.isArray(node)) return node.forEach((x, i) => visit(x, `${path}[${i}]`));
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node.options) && (node.answer != null || node.answers)) {
          // Skill builders explain the answer in one `why` line; that line must name why the others fail.
          // A sentence-building blank (`.parts[n]`) is not a comprehension question: its answer must match the
          // model sentence and may cite a scene fact on purpose, so only the choice-quality rules apply to it.
          const blank = /\.parts\[\d+\]$/.test(path);
          checkChoices(node, {
            hay,
            high: !blank,
            shortRule: true,
            alwaysShort: true,
            where: `prep/${slug}/${band}/${set.id}${path}`,
            t,
            errs,
            needFeedback: false,
          });
          return;
        }
        for (const [k, v] of Object.entries(node)) visit(v, `${path}.${k}`);
      };
      visit(set, "");
    }
  }
  return { errs: [...errs, ...ratioErrors(`prep/${slug}`, t)], t };
}

/** Each detector must fire on a broken fixture and stay quiet on a sound one, or the sweep means nothing. */
function selfTest() {
  const passage = [
    "Students can save water at school. They turn off the faucet and report leaks right away.",
  ];
  const item = (over) => ({
    id: "x",
    type: "multipleChoice",
    passage,
    options: [
      { id: "a", text: "Students can save water at school." },
      { id: "b", text: "The school is putting new sinks in every hallway." },
      { id: "c", text: "Leaks are fixed only by the custodian after school." },
    ],
    answer: "a",
    distractorFeedback: { b: "No sinks are mentioned.", c: "Students report leaks." },
    ...over,
  });
  const file = (acts, level = "B") => ({ levels: { [level]: { activities: acts } } });
  const fired = (data, re, domain = "Reading") =>
    checkDomainFile(data, "6-8", domain).errs.some((e) => re.test(e));
  const cases = [
    [fired(file([item()]), /copied word for word/), "verbatim key"],
    [fired(file([item({ distractorFeedback: {} })]), /no feedback/), "missing distractor feedback"],
    [
      fired(
        file([item({ options: [...item().options.slice(0, 2), { id: "c", text: "Pens." }] })]),
        /throwaway/,
      ),
      "throwaway choice",
    ],
    [fired(file([item()], "C"), /needs at least \d+ words/), "short passage"],
    [
      fired(
        file(
          [
            {
              id: "w",
              type: "constructed",
              prompt: "Tell about your day.",
              models: { C: "I went." },
            },
          ],
          "C",
        ),
        /must ask for reasoning/,
        "Writing",
      ),
      "level C task without reasoning",
    ],
    [
      !fired(
        file(
          [
            item({
              options: [
                { id: "a", text: "Students can help the school use less water." },
                { id: "b", text: "The school is putting new sinks in every hallway." },
                { id: "c", text: "Only the custodian may report a leaking faucet." },
              ],
            }),
          ],
          "A",
        ),
        /copied|throwaway|no feedback|longest/,
      ),
      "a sound item passes",
    ],
  ];
  const broken = cases.filter(([ok]) => !ok).map(([, name]) => name);
  if (broken.length) {
    console.error(`validate-prep-rigor: detector self-test failed: ${broken.join(", ")}`);
    process.exit(1);
  }
}

function run(args) {
  selfTest();
  const report = args.includes("--report");
  const only = args.find((a) => !a.startsWith("--"));
  const out = [];
  const rows = [];
  for (const band of BANDS)
    for (const domain of DOMAINS) {
      const rel = `g${band}/${domain}`;
      if (only && only !== rel) continue;
      const data = JSON.parse(readFileSync(join(CONTENT_DIR, `${rel}.json`), "utf8"));
      const { errs, t } = checkDomainFile(data, band, domain);
      out.push(...errs);
      rows.push([rel, t, errs.length]);
    }
  for (const f of readdirSync(join(CONTENT_DIR, "prep")).filter((f) => f.endsWith(".json"))) {
    const slug = f.replace(/\.json$/, "");
    if (only && only !== `prep/${slug}`) continue;
    const { errs, t } = checkPrepFile(
      JSON.parse(readFileSync(join(CONTENT_DIR, "prep", f), "utf8")),
      slug,
    );
    out.push(...errs);
    rows.push([`prep/${slug}`, t, errs.length]);
  }
  if (!rows.length) {
    console.error("validate-prep-rigor: swept zero files");
    process.exit(1);
  }
  if (report) {
    for (const [rel, t, e] of rows)
      console.log(
        `${rel.padEnd(26)} items ${String(t.n).padStart(3)}  longest-key ${String(t.n ? Math.round((100 * t.longest) / t.n) : 0).padStart(3)}%  verbatim(B/C) ${String(t.hi ? Math.round((100 * t.verbatim) / t.hi) : 0).padStart(3)}%  findings ${e}`,
      );
    for (const e of out) console.log(`  ${e}`);
  }
  if (out.length) {
    if (!report) for (const e of out.slice(0, 60)) console.error(`✗ ${e}`);
    console.error(`validate-prep-rigor: ${out.length} finding(s) across ${rows.length} files`);
    process.exit(1);
  }
  console.log(`validate-prep-rigor: ${rows.length} files meet the practice-test item rules`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) run(process.argv.slice(2));
