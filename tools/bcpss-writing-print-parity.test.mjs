// Writing Lab: what PRINTS must match what the STEP SHOWS, for every unit x level x step (162 units x 3 levels x 10 steps).
//   node --test tools/bcpss-writing-print-parity.test.mjs
// The on-screen steps (bcpss-teachers/writing-lab/wl-steps-*.js) and the printed pages (functions/_lib/bcpss/studio-doc-writing*.js)
// read their directions and labels from shared/bcpss/writing-step-copy.js. This proves the printed step carries every prompt,
// label and pre-filled sentence start the screen shows, in the blank packet AND in a student's own file (empty and filled in).
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describe, test } from "node:test";
import { getUnitDetail } from "../functions/_lib/bcpss/db.js";
import { renderStudioPart } from "../functions/_lib/bcpss/studio-print-html.js";
import {
  ASK,
  appositiveOwn,
  bbsLabel,
  bbsLead,
  CONJ,
  expandJoin,
  FRAG_FIX_LABEL,
  MPO_CONCLUSION_LABEL,
  MPO_THESIS_LABEL,
  mpoBodyLabel,
  noteChoices,
  RULES,
  reviseChecks,
  subOwn,
} from "../shared/bcpss/writing-step-copy.js";

const UNITS = readdirSync(new URL("../db/seeds/bcpss/v2/writing/", import.meta.url))
  .filter((f) => f.endsWith(".mjs") && !f.startsWith("_"))
  .map((f) => f.replace(".mjs", ""));
const LEVELS = ["l1_2", "l3_4", "l5_6"];
const decode = (h) =>
  h
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ");
// Inline markup (bold, italic) splits text into runs, so compare with whitespace removed.
const flat = (s) => s.replace(/\s+/g, "");
const ruleText = (parts) => parts.map(([s]) => s).join("");

/** Everything the screen shows for one step at one level, as strings the print must contain. */
function screenShows(w, level, step) {
  const need = [];
  switch (step) {
    case "notes":
      need.push(w.source.title, ...w.notes.map((n) => n.sentence));
      if (level === "l1_2")
        w.notes.forEach((_, k) => need.push(...noteChoices(w.notes, k).map((o) => o.t)));
      break;
    case "bbs":
      for (const x of w.bbs) {
        need.push(x.kernel);
        for (const conj of CONJ) {
          if (level === "l1_2") need.push(x[conj.c]);
          else need.push(bbsLabel(conj), bbsLead(level, x.kernel, conj.c));
        }
      }
      break;
    case "expand":
      for (const e of w.expand) {
        need.push(e.kernel, expandJoin(level).label);
        for (const q of Object.keys(e.parts)) need.push(ASK[q]);
      }
      break;
    case "frag":
      need.push(ruleText(RULES.frag), ...w.fragments.map((f) => f.text));
      break;
    case "appos":
      need.push(ruleText(RULES.appos));
      for (const a of w.appositives) {
        need.push(...a.options);
        if (level !== "l1_2")
          need.push(appositiveOwn(level, a.noun).label, appositiveOwn(level, a.noun).lead);
      }
      break;
    case "sub":
      need.push(ruleText(RULES.sub));
      for (const s of w.subordinate) {
        need.push(s.stem);
        if (level === "l5_6") need.push(subOwn(level, s.conjunction, s.stem).label);
      }
      break;
    case "spo":
      need.push(
        w.prompt[level],
        w.spo.topic[level].replace(/[[\]]/g, ""),
        ...w.spo.details.map(() => ""),
      );
      break;
    case "revise":
      need.push(...reviseChecks(w.revise, level));
      break;
    case "mpo":
      if (w.mpo)
        need.push(
          MPO_THESIS_LABEL,
          MPO_CONCLUSION_LABEL,
          ...w.mpo.paragraphs.map((_, k) => mpoBodyLabel(k + 1)),
        );
      break;
    default:
  }
  return need.filter(Boolean);
}
const STEPS = ["notes", "bbs", "expand", "frag", "appos", "sub", "spo", "draft", "revise", "mpo"];
const missing = (out, need) =>
  need.filter((s) => !flat(out).includes(flat(s.replace(/\[|\]/g, ""))));

describe("printed Writing Lab steps match the screen", () => {
  test("a step printed on its own (nothing written yet) shows what the step shows", async () => {
    for (const id of UNITS) {
      const { detail } = await getUnitDetail({}, id);
      for (const level of LEVELS) {
        for (const step of STEPS) {
          const out = decode(
            renderStudioPart(detail, {
              part: "writing-work",
              level: level.slice(1),
              work: { only: step },
            }),
          );
          const gone = missing(out, screenShows(detail.writing, level, step));
          assert.deepEqual(
            gone,
            [],
            `${id} ${level} ${step}: the screen shows text the print lacks`,
          );
        }
      }
    }
  });

  test("the blank packet carries the same prompts for each step (K-2 paper keeps two items per step)", async () => {
    for (const id of UNITS) {
      const { detail } = await getUnitDetail({}, id);
      const early = ["K", "1", "2"].includes(String(detail.unit.grade));
      for (const level of LEVELS) {
        const out = decode(renderStudioPart(detail, { part: "writing", level: level.slice(1) }));
        for (const step of STEPS) {
          let w = detail.writing;
          if (early)
            w = {
              ...w,
              bbs: w.bbs.slice(0, 2),
              expand: w.expand.map((e) => ({
                ...e,
                parts: Object.fromEntries(Object.entries(e.parts).slice(0, 2)),
              })),
            };
          const gone = missing(out, screenShows(w, level, step)).filter(
            (s) => !(early && step === "expand" && s === expandJoin(level).label && false),
          );
          assert.deepEqual(gone, [], `${id} ${level} ${step}: packet lacks text the screen shows`);
        }
      }
    }
  });

  test("a student's typed answers print with the sentence start the screen put in the box", async () => {
    const { detail } = await getUnitDetail({}, UNITS[0]);
    const w = detail.writing;
    const work = {
      only: "bbs",
      bbs: { "0because": "ZQEND one", "0but": "ZQEND two", "0so": "ZQEND three" },
    };
    const core = decode(renderStudioPart(detail, { part: "writing-work", level: "3_4", work }));
    assert.ok(
      core.includes(`${w.bbs[0].kernel} because ZQEND one`),
      "Core prints the start of the sentence with the ending",
    );
    assert.ok(core.includes(`${w.bbs[0].kernel} so ZQEND three`));
    const stretch = decode(renderStudioPart(detail, { part: "writing-work", level: "5_6", work }));
    assert.ok(
      stretch.includes("ZQEND one") && !stretch.includes(`${w.bbs[0].kernel} because ZQEND one`),
      "Stretch prints the whole sentence the student wrote",
    );
  });

  test("unsupported placeholders never print", async () => {
    const { detail } = await getUnitDetail({}, UNITS[0]);
    for (const level of ["1_2", "3_4", "5_6"]) {
      const out = decode(
        renderStudioPart(detail, {
          part: "writing-work",
          level,
          work: { frag: { a0: "F" }, appos: { p0: "zz" }, bbs: { m0: { so: true } } },
        }),
      );
      assert.ok(!/undefined|\[object Object\]|NaN/.test(out), `${level}: bad token`);
    }
  });
});
