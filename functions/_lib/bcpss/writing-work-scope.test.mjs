// Writing Lab "print or download this step": work.only limits the student's file to one step.
// No network. Detail objects are assembled from the seed + authored modules, as writing-print.test.mjs does.
import assert from "node:assert/strict";
import test from "node:test";
import { BCPSS_UNITS } from "../../../data/bcpss-curriculum-seed.mjs";
import { STUDIO_LOADERS, WRITING_LOADERS } from "../../../db/seeds/bcpss/v2/index.mjs";
import { renderStudioDocx } from "./studio-docx.js";
import { renderStudioPart } from "./studio-print-html.js";
import { sanitizeWork, WORK_SCOPES } from "./writing-work.js";

const unitById = new Map(BCPSS_UNITS.map((u) => [u.id, u]));
const ID = "g5-ela-u1";
const writing = (await WRITING_LOADERS[ID]()).default;
const studio = STUDIO_LOADERS[ID] ? (await STUDIO_LOADERS[ID]()).default : null;
const detail = { unit: unitById.get(ID), studio, writing };

const WORK = {
  notes: { t0: "ZQNOTE one" },
  bbs: { "0because": "ZQBBS because" },
  frag: { a0: "F", f0: "ZQFRAG fixed" },
  spo: { ts: "ZQTOPIC sentence", cs: "ZQCLOSE sentence" },
  draft: { text: "ZQDRAFT paragraph text here." },
  revise: { done: ["ZQCHECK ticked"], ideas: 2 },
  mpo: { thesis: "ZQTHESIS idea" },
  pub: { name: "Sam" },
};
const html = (only) =>
  renderStudioPart(detail, { part: "writing-work", level: "3_4", work: { ...WORK, ...(only ? { only } : {}) } });
const text = (h) => (typeof h === "string" ? h : new TextDecoder().decode(h));

test("sanitizeWork keeps a known scope and drops anything else", () => {
  for (const only of WORK_SCOPES) assert.equal(sanitizeWork({ only }).work.only, only);
  for (const bad of ["packet", "", 7, null, ["notes"], { a: 1 }, "__proto__"])
    assert.equal("only" in sanitizeWork({ only: bad }).work, false, `kept ${JSON.stringify(bad)}`);
  assert.equal("only" in sanitizeWork({ notes: { t0: "x" } }).work, false);
});

test("with no scope the file holds everything, as before", () => {
  const out = text(html());
  for (const mark of ["ZQNOTE", "ZQBBS", "ZQFRAG", "ZQTOPIC", "ZQDRAFT", "ZQCHECK", "ZQTHESIS"])
    assert.ok(out.includes(mark), `${mark} missing from the full file`);
});

const CONTENT = {
  notes: "ZQNOTE",
  bbs: "ZQBBS",
  frag: "ZQFRAG",
  spo: "ZQTOPIC",
  draft: "ZQDRAFT",
  revise: "ZQCHECK",
  mpo: "ZQTHESIS",
};
test("each scope prints its own step and none of the others", () => {
  for (const [only, mark] of Object.entries(CONTENT)) {
    const out = text(html(only));
    assert.ok(out.includes(mark), `${only}: own work missing`);
    for (const [other, otherMark] of Object.entries(CONTENT)) {
      if (other === only || (only === "revise" && other === "draft")) continue; // revise prints the paragraph too
      assert.ok(!out.includes(otherMark), `${only}: leaked ${other}`);
    }
    assert.ok(out.includes(writing.title.replace(/&/g, "&amp;")), `${only}: unit title missing`);
  }
});

test("a step with nothing written yet prints the step itself: its prompts and ruled lines", () => {
  const prompts = {
    expand: writing.expand[0].kernel,
    appos: writing.appositives[0].options[0],
    sub: writing.subordinate[0].stem,
  };
  for (const [only, prompt] of Object.entries(prompts)) {
    const out = text(html(only)).replace(/&amp;/g, "&");
    assert.ok(out.includes(prompt), `${only}: the step's own prompt is missing`);
    assert.ok(out.includes('class="ln"'), `${only}: no writing lines for an empty step`);
    assert.ok(!/undefined|\[object Object\]|NaN/.test(out.replace(/<style[\s\S]*?<\/style>/g, "")), `${only}: bad token`);
  }
});

test("the Word file builds for every scope", () => {
  for (const only of WORK_SCOPES) {
    const bytes = renderStudioDocx(detail, { part: "writing-work", wida: "3_4", work: { ...WORK, only } });
    assert.ok(bytes.length > 2000, `${only}: docx too small`);
    assert.equal(String.fromCharCode(bytes[0], bytes[1]), "PK", `${only}: not a zip`);
  }
});

console.log("writing-work-scope: all assertions passed");
