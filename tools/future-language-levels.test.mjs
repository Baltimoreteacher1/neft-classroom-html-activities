// Leveled ESOL supports in the Future Language Lab (access-practice-lab/src/future-language/level-supports.js).
// Every mission, at every level, must have frames that fit the level, a word bank with short definitions, and a
// model answer that the mission's OWN engine accepts. A model that fails its mission would teach the wrong thing.
// Run with FL_LEVEL_MODELS=<file.json> to check a draft set of models without touching the module.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  evaluateResponse,
  normalize,
  parseLanguageActions,
  runSimulationModel,
} from "../access-practice-lab/src/future-language/action-engine.js";
import {
  ALL_MISSIONS,
  INVALID_MISSIONS,
} from "../access-practice-lab/src/future-language/catalog.js";
import { LEVEL_MODELS as MODULE_MODELS } from "../access-practice-lab/src/future-language/level-models.js";
import {
  connectorsFor,
  levelSupportFor,
} from "../access-practice-lab/src/future-language/level-supports.js";

const draft = process.env.FL_LEVEL_MODELS;
const MODELS = draft ? JSON.parse(fs.readFileSync(draft, "utf8")) : MODULE_MODELS;
const only = draft ? new Set(Object.keys(MODELS)) : null;
const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);
const words = (t) => normalize(t).split(" ").filter(Boolean).length;
const bi = (o) =>
  o && typeof o.en === "string" && o.en.trim() && typeof o.es === "string" && o.es.trim();

assert.equal(INVALID_MISSIONS.length, 0, "catalog has invalid missions");
assert.equal(ALL_MISSIONS.length, 71, "mission count changed");

for (const m of ALL_MISSIONS) {
  if (only && !only.has(m.id)) continue;
  // Frames change with the level.
  if (!only) {
    const [t1, t2, t3] = [1, 2, 3].map((t) => levelSupportFor(m, t));
    if (!t1.frames.length) fail(m.id, "no Level 1–2 frames");
    if (t2.frames.length < 2) fail(m.id, "fewer than 2 Level 3–4 starters");
    if (t2.frames.some((f) => /_{2,}/.test(f.en) || !/…$/.test(f.en)))
      fail(m.id, "a Level 3–4 starter has a blank or is not a starter");
    if (t3.frames.length < 3) fail(m.id, "fewer than 3 Level 5–6 connectors");
    const sig = (s) => s.frames.map((f) => f.en).join("|");
    if (sig(t1) === sig(t2) || sig(t2) === sig(t3))
      fail(m.id, "frames do not change between levels");
    if (t1.wordBank.length < 3 || t1.wordBank.some((w) => !bi(w.def) || w.def.en.length > 140))
      fail(m.id, "word bank missing or definitions too long");
  }
  const lm = MODELS[m.id];
  if (!lm) {
    fail(m.id, "no level models");
    continue;
  }
  for (const k of ["l12", "l34", "l56"]) {
    if (!bi(lm[k])) fail(m.id, `${k} model is not bilingual`);
    else if (lm[k].en.trim() === lm[k].es.trim())
      fail(m.id, `${k} Spanish is a copy of the English`);
  }
  if (!bi(lm.l12) || !bi(lm.l34) || !bi(lm.l56)) continue;
  const total = m.rubric.contentConcepts.length;
  for (const k of ["l34", "l56"]) {
    const ev = evaluateResponse(lm[k].en, m);
    if (ev.actions.misconceptions.length) fail(m.id, `${k} model trips a misconception`);
    if (ev.actions.triggeredActions.length < total)
      fail(m.id, `${k} model misses: ${ev.actions.missingActions.map((a) => a.id).join(", ")}`);
  }
  // A model may not state a number its mission never gives (an invented fact on an evidence card).
  // A simulation model names its slider settings (lm.sim); the numbers it may state are those settings and what the
  // simulation actually outputs at them. A number that is the sum or difference of two given numbers is allowed.
  const { vocabulary: _v, ...facts } = m;
  if (m.modelId && !lm.sim) fail(m.id, "simulation mission model needs its slider settings (sim)");
  const simOut = m.modelId && lm.sim ? runSimulationModel(m.modelId, lm.sim) : null;
  const missionText = JSON.stringify([facts, lm.sim || null, simOut]).replace(/,(?=\d{3})/g, "");
  const given = (missionText.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const isGiven = (n) =>
    new RegExp(`(^|[^\\d.])${n.replace(".", "\\.")}(?![\\d])`).test(missionText) ||
    given.some(
      (a) =>
        a >= 100 && given.some((b) => b >= 100 && (a - b === Number(n) || a + b === Number(n))),
    );
  for (const k of ["l12", "l34", "l56"])
    for (const n of lm[k].en.replace(/,(?=\d{3})/g, "").match(/\d+(?:\.\d+)?/g) || [])
      if (!isGiven(n)) fail(m.id, `${k} model states ${n}, which the mission never gives`);
  const a12 = parseLanguageActions(lm.l12.en, m);
  if (a12.misconceptions.length) fail(m.id, "l12 model trips a misconception");
  if (a12.triggeredActions.length < Math.ceil(total / 2))
    fail(
      m.id,
      `l12 model meets ${a12.triggeredActions.length}/${total} goals (needs ${Math.ceil(total / 2)})`,
    );
  const [w12, w34, w56] = [lm.l12.en, lm.l34.en, lm.l56.en].map(words);
  if (!(w12 < w34 && w34 <= w56))
    fail(m.id, `model lengths should grow by level (${w12}/${w34}/${w56})`);
  if (w12 > 22) fail(m.id, `l12 model too long for Levels 1–2 (${w12} words)`);
  const conn = connectorsFor(m).map((c) => normalize(c.en.split("…")[0]));
  if (!conn.some((c) => new RegExp(`\\b${c}\\b`).test(normalize(lm.l56.en))))
    fail(m.id, "l56 model uses none of its level's connectors");
}
if (!only)
  for (const id of Object.keys(MODELS))
    if (!ALL_MISSIONS.some((m) => m.id === id)) fail(id, "model for a mission that does not exist");

if (failures.length) {
  console.error(`FAIL future-language-levels: ${failures.length}\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `PASS future-language-levels: ${only ? only.size : ALL_MISSIONS.length} missions × 3 levels`,
);
