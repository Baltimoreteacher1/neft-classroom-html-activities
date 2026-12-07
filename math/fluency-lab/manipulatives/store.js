// Device storage for the hands-on models page, using the Fluency Lab's own per-learner approach (the same
// profileKey + activeProfile rule as MathSense and Math Reality) and the same evidence hand-off every lab skill uses
// (tutor-engine recordAnswer). Nothing leaves the browser.
//
// Problems are never stored, only their seed and level: a problem is rebuilt from the model's generator, so a
// tampered record can at worst open a different valid problem. A saved manipulative state is kept only if the model
// can still draw it.
import { profileKey } from "../family/fm2/profile-key.js";
import { modelById, MODELS } from "../manip/registry.js";
import { rngFrom } from "../manip/core.js";
import { activeProfile } from "../reality/storage.js";
import { emptyTutor, findSkill, recordAnswer, sanitizeTutor } from "../tutor-engine.js";

export const KEY = "fluencyManipulatives:v1";
const TUTOR_KEY = "ewl-fluency-tutor-v2";
const STAGES = ["predict", "build", "explain"];
const MAX_SENTENCES = 20;

const storageOf = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
const count = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
const shortText = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

export const emptyRecord = () => ({
  version: 1,
  open: MODELS[0].id,
  grade: 0,
  models: {},
  sentences: [],
});
export const paramsOf = (model, work) => model.generate(rngFrom(work.seed), work.level);
export const freshWork = (model, level, seed) => {
  const work = {
    level,
    seed,
    stage: "predict",
    prediction: {},
    answer: {},
    attempts: 0,
    hints: 0,
    solved: 0,
    done: false,
  };
  return { ...work, state: model.init(paramsOf(model, work)) };
};

// A saved state must have exactly the shape the model's own starting state has (same keys, same kinds of value,
// small whole numbers), or it is replaced by a fresh one.
function sameShape(ref, value) {
  if (typeof ref === "number") return Number.isInteger(value) && value >= 0 && value <= 2000;
  if (typeof ref === "boolean") return typeof value === "boolean";
  if (Array.isArray(ref)) {
    if (!Array.isArray(value) || value.length > 12) return false;
    if (ref.length && value.length !== ref.length) return false;
    return value.every((v) => (ref.length ? sameShape(ref[0], v) : Number.isInteger(v) && v >= 0 && v < 12));
  }
  if (ref && typeof ref === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const keys = Object.keys(ref);
    if (!keys.length) return Object.entries(value).every(([k, v]) => /^\d+-\d+$/.test(k) && typeof v === "string" && v.length <= 7);
    return Object.keys(value).length === keys.length && keys.every((k) => k in value && sameShape(ref[k], value[k]));
  }
  return false;
}

function drawable(model, params, state) {
  if (!sameShape(model.init(params), state)) return false;
  try {
    const scene = model.scene(params, state);
    return (
      Array.isArray(scene.items) &&
      scene.items.every((it) =>
        ["x", "y", "w", "h"].every((k) => !(k in it) || Number.isFinite(it[k])),
      )
    );
  } catch {
    return false;
  }
}

function cleanWork(model, raw) {
  if (!raw || typeof raw !== "object") return null;
  const level =
    Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= model.levels ? raw.level : 1;
  const seed = Number.isInteger(raw.seed) && raw.seed >= 0 && raw.seed < 2 ** 32 ? raw.seed : 1;
  const base = freshWork(model, level, seed);
  const params = paramsOf(model, base);
  const flat = (obj) =>
    Object.fromEntries(
      Object.entries(obj && typeof obj === "object" ? obj : {})
        .filter(([k, v]) => /^\w{1,12}$/.test(k) && typeof v === "string")
        .map(([k, v]) => [k, v.slice(0, 12)]),
    );
  const state =
    raw.state && typeof raw.state === "object" && drawable(model, params, raw.state)
      ? raw.state
      : base.state;
  return {
    ...base,
    state,
    stage: STAGES.includes(raw.stage) ? raw.stage : "predict",
    prediction: flat(raw.prediction),
    answer: flat(raw.answer),
    attempts: count(raw.attempts, 999),
    hints: count(raw.hints, 3),
    solved: count(raw.solved, 9999),
    done: raw.done === true,
  };
}

export function sanitize(saved) {
  const base = emptyRecord();
  if (!saved || typeof saved !== "object" || saved.version !== 1) return base;
  const models = {};
  for (const [id, raw] of Object.entries(
    saved.models && typeof saved.models === "object" ? saved.models : {},
  )) {
    const model = modelById(id);
    const work = model && cleanWork(model, raw);
    if (work) models[id] = work;
  }
  return {
    version: 1,
    open: modelById(saved.open) ? saved.open : base.open,
    grade: [0, 1, 2, 3, 4].includes(saved.grade) ? saved.grade : 0,
    models,
    sentences: (Array.isArray(saved.sentences) ? saved.sentences : [])
      .filter(
        (s) =>
          s &&
          typeof s.text === "string" &&
          s.text.trim() &&
          Number.isFinite(s.at) &&
          modelById(s.model),
      )
      .slice(-MAX_SENTENCES)
      .map((s) => ({ at: s.at, model: s.model, text: shortText(s.text.trim(), 400) })),
  };
}

export function load(profile = activeProfile(), storage = storageOf()) {
  try {
    const raw = storage?.getItem(profileKey(KEY, profile));
    return raw ? sanitize(JSON.parse(raw)) : emptyRecord();
  } catch {
    return emptyRecord();
  }
}

// Returns false when the device refuses the write, so the page can say so instead of failing silently.
export function save(record, profile = activeProfile(), storage = storageOf()) {
  try {
    storage.setItem(profileKey(KEY, profile), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

// One checked answer into the learner's evidence record. The first check of a problem with no hint is independent;
// a retry or a hinted check is supported, so it cannot lift independent mastery.
export function recordEvidence(
  { model, work, correct },
  profile = activeProfile(),
  storage = storageOf(),
  now = Date.now(),
) {
  const skill = findSkill(model.skills[work.level - 1]);
  if (!skill || !storage) return false;
  try {
    const key = profileKey(TUTOR_KEY, profile);
    const saved = storage.getItem(key);
    const tutor = sanitizeTutor(saved ? JSON.parse(saved) : emptyTutor());
    recordAnswer(
      tutor,
      skill,
      {
        correct,
        independent: work.attempts === 0 && work.hints === 0,
        level: work.level,
        strategyTags: ["visual"],
        sig: `manip:${model.id}:${work.seed}:${work.attempts}`,
      },
      now,
    );
    storage.setItem(key, JSON.stringify(tutor));
    return true;
  } catch {
    return false;
  }
}

export { activeProfile as profileId };
