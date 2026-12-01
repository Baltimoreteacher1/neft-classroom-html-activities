// F3: Say It — a math speaking ladder.
//
// access-practice-lab/src/views/voice-ladder.js already implements a three-step speaking ladder
// (words -> sentences -> extended talk) for general picture scenes, backed by a static
// content/voice-lab.js LADDERS array, a recorder (device-local only, no SpeechRecognition, no
// upload -- recorder.js's isRecording is a local UI flag) and a model-student playback for
// self-comparison, never a score. O10 found no math equivalent. This module builds the SAME
// three-step shape from a Situation (situation.js) instead of a hand-authored picture scene, so a
// view layer can render it with voice-ladder.js's own sub-components unchanged.
//
// Step 1 (words): name the known quantities.
// Step 2 (sentences): state the relationship in one sentence.
// Step 3 (tell more): explain the full reasoning, including what makes an answer reasonable.
//
// Model lines are built ONLY from the Situation's own fields (never invented facts about the
// problem) and are English-only until a bilingual speaker review exists -- never fabricating a
// Spanish line is the same rule F4's bridge cards gate on.
import { situationFor } from "./situation.js";

function knownPhrase(known) {
  if (!known?.length) return "the numbers in the problem";
  return known.map((k) => `${k.value}${k.label ? ` ${k.label}` : ""}`).join(" and ");
}

export function sayItLadderFor(skillId, familyId, params = {}, opts = {}) {
  const { problem, situation, source } = situationFor(familyId, params, opts);
  const known = knownPhrase(situation.known);
  const steps = [
    {
      prompt: "Say the numbers in this problem and what each one tells you.",
      frame: "I know ___.",
      model: { name: "Model", line: `I know ${known}.` },
    },
    {
      prompt: "Say one sentence about how the quantities are related.",
      frame: "The ___ stays the same because ___.",
      model: {
        name: "Model",
        line: situation.relationship || "The relationship stays the same across the whole problem.",
      },
    },
    {
      prompt: "Explain your full reasoning, including how you know your answer makes sense.",
      frame: "I found ___ because ___. A reasonable answer ___.",
      model: {
        name: "Model",
        line: `${problem.work?.[0] || "I worked through each step in order."} ${situation.reasonable || ""}`.trim(),
      },
    },
  ];
  return {
    id: `say-it:${skillId}:${problem.spec ? JSON.stringify(problem.spec).slice(0, 40) : "p"}`,
    skillId,
    title: situation.happening || "Say it",
    visual: problem.visual || null,
    problem,
    source,
    steps,
    notes: [
      "Device text-to-speech may read the prompt aloud; recording is local to the device for self-comparison only. Nothing is scored or sent off-device.",
    ],
  };
}
