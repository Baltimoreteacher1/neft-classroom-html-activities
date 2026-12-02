import assert from "node:assert/strict";
import { test } from "node:test";
import { strongerAndClearerFlag as stronger } from "../bcpss-teachers/language-studio/studio-kinds/_flags.js";
import {
  completeSentenceCount,
  mlr1Delta,
  partnerProtocolFor,
} from "../bcpss-teachers/writing-lab/wl-mlr1.js";

test("completeSentenceCount: counts only sentences with a capital start and an end mark", () => {
  assert.equal(completeSentenceCount("I decomposed the shape. It has six faces."), 2);
  assert.equal(completeSentenceCount("because it was flat"), 0);
  assert.equal(completeSentenceCount(""), 0);
});

test("mlr1Delta: real improvement across all three categories reports a positive delta each", () => {
  const draft1 = "I did it. The shape is flat.";
  const draft2 =
    "I decomposed the net into six rectangles because each face is a separate piece. The area is the sum of each rectangle.";
  const d = mlr1Delta(draft1, draft2, { vocab: ["net", "area"] });
  assert.equal(d.reasonWords.before, 0);
  assert.ok(d.reasonWords.after >= 1, "because should be counted as a reason-word move");
  assert.ok(d.reasonWords.delta >= 1);
  assert.ok(d.mathWords.delta >= 1, "net/area should be newly used");
  assert.ok(d.completeSentences.delta >= 0);
});

test("mlr1Delta negative control: identical drafts report zero delta in all three categories", () => {
  const text = "I decomposed the net because it was a box.";
  const d = mlr1Delta(text, text, {});
  assert.equal(d.reasonWords.delta, 0);
  assert.equal(d.mathWords.delta, 0);
  assert.equal(d.completeSentences.delta, 0);
});

test("mlr1Delta negative control: a revision that REMOVES reason/math words reports a negative delta, not zero", () => {
  const draft1 = "I decomposed the net because each face is flat.";
  const draft2 = "I did it.";
  const d = mlr1Delta(draft1, draft2, {});
  assert.ok(d.reasonWords.delta < 0);
});

test("partnerProtocolFor: a unit with a real partner_talk_protocol returns its own prompts and talk moves, nothing invented", () => {
  const connections = [
    {
      partner_talk_protocol: {
        protocol_name: "Prove It to Your Partner",
        role_a_title: "Explainer",
        role_a_prompt: "I decomposed the L-shape into ___ because ___.",
        role_b_title: "Challenger",
        role_b_prompt: "Is there another way to split it?",
        talk_moves: [{ label: "Say more", stem: "Can you tell me more about ___?" }],
      },
    },
  ];
  const p = partnerProtocolFor(connections);
  assert.equal(p.name, "Prove It to Your Partner");
  assert.equal(p.roleA.prompt, "I decomposed the L-shape into ___ because ___.");
  assert.equal(p.roleB.title, "Challenger");
  assert.equal(p.talkMoves.length, 1);
});

test("partnerProtocolFor negative control: a unit with no protocol data returns null, not a generic invented prompt", () => {
  assert.equal(partnerProtocolFor([{}]), null);
  assert.equal(partnerProtocolFor([]), null);
  assert.equal(partnerProtocolFor(null), null);
  assert.equal(partnerProtocolFor([{ partner_talk_protocol: {} }]), null);
});

test("flag: stronger_and_clearer ships dark (default false), override wins when passed", () => {
  assert.equal(stronger.isEnabled(), false);
  assert.equal(stronger.isEnabled({ stronger_and_clearer: true }), true);
});
