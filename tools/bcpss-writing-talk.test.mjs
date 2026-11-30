// Writing Lab talk-and-plan steps: the `counter` content contract (every argue unit), the counterargument and oral
// coaches (one next move, never a rewrite or a model answer), the sticker codec, and that every print path carries
// the new steps: blank packet, answer key, teacher guide, the student's own file (HTML + Word) and one-step downloads.
//   node --test tools/bcpss-writing-talk.test.mjs
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describe, test } from "node:test";
import JSZip from "jszip";
import { counterCoach, oralCoach, revisedFrom } from "../bcpss-teachers/writing-lab/wl-coach.js";
import { BCPSS_UNITS } from "../data/bcpss-curriculum-seed.mjs";
import { validateWriting } from "../db/seeds/bcpss/v2/writing-schema.mjs";
import { getUnitDetail } from "../functions/_lib/bcpss/db.js";
import { renderStudioDocx } from "../functions/_lib/bcpss/studio-docx.js";
import { renderStudioPart } from "../functions/_lib/bcpss/studio-print-html.js";
import { sanitizeWork, WORK_SCOPES } from "../functions/_lib/bcpss/writing-work.js";
import {
  decodeStickers,
  encodeStickers,
  stickerLines,
  TALK_STEPS,
  talkApplies,
} from "../shared/bcpss/writing-talk.js";

const DIR = new URL("../db/seeds/bcpss/v2/writing/", import.meta.url);
const IDS = readdirSync(DIR)
  .filter((f) => f.endsWith(".mjs"))
  .map((f) => f.replace(".mjs", ""));
const byId = new Map(BCPSS_UNITS.map((u) => [u.id, u]));
const load = async (id) => (await import(new URL(`${id}.mjs`, DIR).href)).default;
const LEVELS = ["l1_2", "l3_4", "l5_6"];
const clone = (o) => structuredClone(o);

describe("counter content contract", () => {
  test("every argue unit carries a valid counter; no other genre does", async () => {
    let argue = 0;
    for (const id of IDS) {
      const w = await load(id);
      if (w.genre === "argue") {
        argue++;
        assert.ok(w.counter, `${id}: argue unit without counter`);
        assert.deepEqual(validateWriting(byId.get(id), w), [], id);
      } else assert.equal(w.counter, undefined, `${id}: counter on a ${w.genre} unit`);
    }
    assert.equal(argue, 46, "argue-unit count changed: author a counter for the new unit");
  });

  test("the field stays optional and the validator catches each broken shape", async () => {
    const unit = byId.get("g6-math-u1");
    const w = await load("g6-math-u1");
    const without = clone(w);
    delete without.counter;
    assert.deepEqual(validateWriting(unit, without), [], "counter is optional");
    const broken = (patch) => {
      const x = clone(w);
      patch(x);
      return validateWriting(unit, x).join("\n");
    };
    assert.match(
      broken((x) => (x.genre = "explain")),
      /only argue units/,
    );
    assert.match(
      broken((x) => (x.counter.opposing = "Some people say volume is better.")),
      /write the view itself/,
    );
    assert.match(
      broken((x) => (x.counter.evidence = ["This is a whole sentence with an end mark."])),
      /key-word notes/,
    );
    assert.match(
      broken((x) => (x.counter.model.l3_4 = "Paint covers the outside. Surface area is 108.")),
      /name the other side/,
    );
    assert.match(
      broken((x) => (x.counter.model.l1_2 = "Some people say volume.")),
      /turn back/,
    );
    assert.match(
      broken((x) => (x.counter.lesson = "Z")),
      /not a lessons\[\]\.id/,
    );
    assert.match(
      broken((x) => delete x.counter.model.l5_6),
      /counter\.model/,
    );
  });
});

describe("counterargument coach", () => {
  const ctx = {
    level: "l3_4",
    evidence: ["paint covers outside faces only", "SA = 108 sq cm"],
    vocab: ["surface area"],
  };
  test("names one next move in order: claim, other side, answer back, evidence, join, concession, turn", () => {
    const steps = [
      [{}, "claim"],
      [{ claim: "Use surface area for paint." }, "opp"],
      [{ claim: "Use surface area for paint.", opp: "Use surface area for paint." }, "opp"],
      [{ claim: "Use surface area for paint.", opp: "Volume is better for the box." }, "reb"],
      [
        {
          claim: "Use surface area for paint.",
          opp: "Volume is better for the box.",
          reb: "That is not right at all.",
        },
        "reb",
      ],
      [
        {
          claim: "Use surface area for paint.",
          opp: "Volume is better.",
          reb: "Paint covers the outside faces only.",
        },
        "join",
      ],
      [
        {
          claim: "a b c",
          opp: "Volume is better.",
          reb: "It is 108 sq cm.",
          join: "Paint is used on a box when we paint it.",
        },
        "join",
      ],
    ];
    for (const [plan, step] of steps)
      assert.equal(counterCoach(plan, ctx).step, step, JSON.stringify(plan));
    const noTurn = counterCoach(
      {
        claim: "Use surface area.",
        opp: "Volume is better.",
        reb: "It is 108 sq cm.",
        join: "Some people say volume is better and 108 is the area.",
      },
      ctx,
    );
    assert.match(noTurn.msg, /But or However/);
    const done = counterCoach(
      {
        claim: "Use surface area.",
        opp: "Volume is better.",
        reb: "It is 108 sq cm.",
        join: "Some people say volume is better. However, paint covers 108 sq cm outside.",
      },
      ctx,
    );
    assert.equal(done.step, "done");
    assert.equal(done.tone, "ok");
    const stretch = counterCoach(
      {
        claim: "Use surface area.",
        opp: "Volume is better.",
        reb: "It is 108 sq cm.",
        join: "Although volume is bigger, the 108 sq cm outside is what paint covers.",
      },
      { ...ctx, level: "l5_6" },
    );
    assert.equal(stretch.step, "done", "an Although-opening sentence needs no but/however");
  });

  test("never reveals a model or rewrites the student, and is deterministic, for every argue unit", async () => {
    for (const id of IDS) {
      const w = await load(id);
      if (!w.counter) continue;
      const c = w.counter;
      const plans = [
        {},
        { claim: "My claim is here." },
        { claim: "My claim is here.", opp: "They say another thing." },
        { claim: "My claim is here.", opp: "They say another thing.", reb: "No that is wrong." },
        { claim: "My claim is here.", opp: "They say another thing.", reb: c.evidence[0] },
        {
          claim: "My claim is here.",
          opp: "They say another thing.",
          reb: c.evidence[0],
          join: "words and more words here",
        },
      ];
      for (const level of LEVELS)
        for (const plan of plans) {
          const a = counterCoach(plan, { level, evidence: c.evidence });
          assert.deepEqual(
            a,
            counterCoach(plan, { level, evidence: c.evidence }),
            `${id} deterministic`,
          );
          for (const secret of [c.model[level], c.opposing, c.rebuttal, c.claim, ...c.evidence])
            assert.ok(!a.msg.includes(secret), `${id} ${level}: coach revealed "${secret}"`);
          for (const mine of Object.values(plan))
            assert.ok(!a.msg.includes(mine), `${id}: coach echoed student text`);
          assert.ok(
            !/\b(score|points?|grade|correct answer)\b/i.test(a.msg),
            `${id}: scoring language`,
          );
        }
    }
  });
});

describe("oral rehearsal coach", () => {
  test("say first, then write, then change something, then mechanics", () => {
    assert.equal(oralCoach({}).step, "say");
    assert.equal(oralCoach({ said: "the frog jumps high" }).step, "write");
    assert.equal(
      oralCoach({ said: "the frog jumps high", text: "The frog jumps high!" }).step,
      "write",
    );
    assert.match(
      oralCoach({ said: "the frog jumps high", text: "the frog jumps high" }).msg,
      /Change one thing/,
    );
    assert.match(
      oralCoach({ said: "the frog jumps high", text: "the green frog jumps high" }).msg,
      /capital letter/,
    );
    const ok = oralCoach({ said: "the frog jumps high", text: "The green frog jumps high." });
    assert.equal(ok.step, "done");
    assert.ok(!ok.msg.includes("green"), "never echoes or rewrites the student's sentence");
  });
  test("revisedFrom ignores case and punctuation, needs a real word change", () => {
    assert.equal(revisedFrom("the frog jumps", "The frog jumps."), false);
    assert.equal(revisedFrom("the frog jumps", "The frog jumps far."), true);
    assert.equal(revisedFrom("the frog jumps", ""), false);
  });
});

describe("talk step copy", () => {
  test("which units show which step", async () => {
    const argue = await load("g6-math-u1");
    const explain = (await Promise.all(IDS.map(load))).find((w) => w.genre === "explain");
    assert.ok(talkApplies("counter", argue, "6"));
    assert.ok(!talkApplies("counter", explain, "6"));
    assert.ok(
      talkApplies("pic", explain, "K") &&
        talkApplies("pic", explain, "2") &&
        !talkApplies("pic", explain, "3"),
    );
    assert.ok(talkApplies("oral", explain, "8"));
    for (const k of Object.keys(TALK_STEPS))
      assert.equal(TALK_STEPS[k].es.length, 3, `${k} Spanish`);
  });
  test("sticker codec round-trips and refuses bad input", () => {
    const list = [
      { w: "frog", s: 4 },
      { w: "pond", s: 8 },
    ];
    assert.deepEqual(decodeStickers(encodeStickers(list)), list);
    assert.deepEqual(decodeStickers(["9:x", "a:b", 7, "4:"]), []);
    assert.deepEqual(stickerLines(list), ["frog — center", "pond — bottom right"]);
    assert.equal(decodeStickers(Array.from({ length: 12 }, (_, k) => `${k % 9}:w${k}`)).length, 6);
  });
});

const docxXml = async (bytes) =>
  (await JSZip.loadAsync(bytes)).file("word/document.xml").async("string");

describe("print, Word and PDF carry the new steps", () => {
  test("blank packet and answer key: steps appear only where they apply; the key fills the model", async () => {
    for (const id of IDS) {
      const { detail } = await getUnitDetail({}, id);
      const w = detail.writing;
      const early = ["K", "1", "2"].includes(String(detail.unit.grade));
      for (const lv of ["1_2", "3_4", "5_6"]) {
        const packet = renderStudioPart(detail, { part: "writing", level: lv });
        assert.equal(
          packet.includes("Answer the Other Side"),
          Boolean(w.counter),
          `${id} ${lv} counter page`,
        );
        assert.equal(packet.includes("Draw and Tell"), early, `${id} ${lv} picture page`);
        assert.ok(packet.includes("Say It, Then Write It"), `${id} ${lv} oral page`);
        if (w.counter)
          assert.ok(
            !packet.includes(w.counter.model[`l${lv}`]),
            `${id}: blank packet leaks the model`,
          );
      }
      if (w.counter) {
        const key = renderStudioPart(detail, { part: "writing", level: "3_4", answerKey: true });
        assert.ok(key.includes(w.counter.model.l3_4), `${id}: answer key fills the counter model`);
      }
    }
  });

  test("teacher guide keeps the counter models in their own labelled section", async () => {
    const { detail } = await getUnitDetail({}, "g6-math-u1");
    const html = renderStudioPart(detail, { part: "writing-key", level: "3_4" });
    assert.ok(html.includes("Talk and plan steps"));
    assert.ok(html.includes("teacher key (models, not shown to students)"));
    for (const l of LEVELS)
      assert.ok(html.includes(detail.writing.counter.model[l].slice(0, 40)), l);
    const { detail: k } = await getUnitDetail({}, "gk-ela-u1");
    const kh = renderStudioPart(k, { part: "writing-key", level: "1_2" });
    assert.ok(kh.includes("Draw and Tell") && !kh.includes("Answer the Other Side"));
  });

  test("the student's own file prints their words (HTML and Word), never a model", async () => {
    const { detail } = await getUnitDetail({}, "gk-sci-u4");
    const raw = {
      counter: { claim: "CLAIM-ME", opp: "OPP-ME", reb: "REB-ME", join: "JOIN-ME" },
      pic: { scene: "park", st: ["4:litter", "8:recycle"], tell: "TELL-ME", paper: true },
      oral: { said: "SAID-ME", text: "TEXT-ME", told: true },
      draft: { text: "Draft." },
    };
    const work = sanitizeWork(raw).work;
    assert.deepEqual(work.pic.st, ["4:litter", "8:recycle"], "sanitizer keeps the stickers");
    for (const lv of ["1_2", "3_4", "5_6"]) {
      const html = renderStudioPart(detail, { part: "writing-work", level: lv, work });
      for (const s of [
        "CLAIM-ME",
        "OPP-ME",
        "REB-ME",
        "JOIN-ME",
        "TELL-ME",
        "SAID-ME",
        "TEXT-ME",
        "litter — center",
        "recycle — bottom right",
      ])
        assert.ok(html.includes(s), `${lv}: ${s}`);
      for (const l of LEVELS)
        assert.ok(!html.includes(detail.writing.counter.model[l]), `${lv}: model leaked`);
    }
    const xml = await docxXml(
      renderStudioDocx(detail, { part: "writing-work", wida: "1_2", work }),
    );
    for (const s of ["JOIN-ME", "TELL-ME", "TEXT-ME"]) assert.ok(xml.includes(s), `docx ${s}`);
    // A Lab with no talk-step work adds no empty talk pages to "all my work".
    const plain = renderStudioPart(detail, {
      part: "writing-work",
      level: "3_4",
      work: { draft: { text: "x" } },
    });
    assert.ok(!plain.includes("Answer the Other Side") && !plain.includes("Say It, Then Write It"));
  });

  test("one-step downloads cover the new steps, and the essay plan carries the counter paragraph", async () => {
    for (const k of ["counter", "pic", "oral"]) assert.ok(WORK_SCOPES.includes(k), k);
    const { detail } = await getUnitDetail({}, "g6-math-u1");
    const only = (o, extra = {}) =>
      renderStudioPart(detail, {
        part: "writing-work",
        level: "3_4",
        work: sanitizeWork({ only: o, ...extra }).work,
      });
    const oral = only("oral", { oral: { said: "SAID-ONE" }, counter: { claim: "NOT-HERE" } });
    assert.ok(oral.includes("SAID-ONE") && !oral.includes("NOT-HERE"));
    assert.ok(
      only("counter").includes("My answer back"),
      "an empty step prints its page to write on",
    );
    const mpo = only("mpo", { mpo: { thesis: "T", ctr: "CTR-ME" } });
    assert.ok(mpo.includes("CTR-ME") && mpo.includes("Counterargument paragraph"));
    const packet = renderStudioPart(detail, { part: "writing", level: "5_6" });
    assert.ok(packet.includes("Counterargument paragraph"));
  });
});
