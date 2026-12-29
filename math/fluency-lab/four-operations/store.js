// Four Operations saved data. One small per-learner record of its own, plus the SAME tutor/progress records the
// lab already keeps (through shell/store.js recordPractice) for skills whose number ranges match a lab skill, so
// that work shows up in My Progress, spaced review and the mistake notebook. Nothing leaves the device.
import { profileKey } from "../family/fm2/profile-key.js";

export const KEY = "ewl-fluency-ops-v1";
const MAX_MISSED = 40;
const MODES = ["guided", "independent", "mixed", "fluency", "mistake", "strategy", "review"];
const count = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 100000) : 0);
const id = (v) => typeof v === "string" && /^[a-z0-9-]{1,30}$/.test(v);
const seed = (v) => Number.isInteger(v) && v >= 0 && v <= 0xffffffff;

export const emptyOps = () => ({ version: 1, skills: {}, missed: [], modes: {}, lessons: {}, facts: {}, reviewed: 0, contrast: false, resume: null });

export function cleanOps(value) {
  const clean = emptyOps();
  if (!value || typeof value !== "object" || value.version !== 1) return clean;
  for (const [key, r] of Object.entries(value.skills || {}))
    if (id(key) && r && typeof r === "object")
      clean.skills[key] = { tries: count(r.tries), right: count(r.right), helped: count(r.helped), at: Number(r.at) || 0 };
  clean.missed = (Array.isArray(value.missed) ? value.missed : []).filter((m) => m && id(m.skillId) && seed(m.seed)).map((m) => ({ skillId: m.skillId, seed: m.seed })).slice(0, MAX_MISSED);
  for (const mode of MODES) if (count(value.modes?.[mode])) clean.modes[mode] = count(value.modes[mode]);
  for (const key of Object.keys(value.lessons || {})) if (id(key) && value.lessons[key]) clean.lessons[key] = true;
  for (const op of ["addition", "subtraction", "multiplication", "division"])
    for (const [key, state] of Object.entries(value.facts?.[op] || {}).slice(0, 200))
      if (/^\d{1,2},\d{1,2}$/.test(key) && Array.isArray(state) && count(state[0]))
        (clean.facts[op] ||= {})[key] = [count(state[0]), Math.min(count(state[1]), count(state[0])), Math.min(count(state[2]), 9)];
  clean.reviewed = count(value.reviewed);
  clean.contrast = value.contrast === true;
  const s = value.resume;
  if (s && id(s.op) && MODES.includes(s.mode) && Array.isArray(s.queue) && s.queue.length && s.queue.length <= 20 && s.queue.every((q) => q && id(q.skillId) && seed(q.seed)) && Number.isInteger(s.index) && s.index >= 0 && s.index < s.queue.length)
    clean.resume = { op: s.op, mode: s.mode, skillId: id(s.skillId) ? s.skillId : s.queue[0].skillId, queue: s.queue.map((q) => ({ skillId: q.skillId, seed: q.seed })), index: s.index, right: Math.min(count(s.right), s.index + 1), firstTry: Math.min(count(s.firstTry), s.index + 1) };
  return clean;
}

export function loadOps(profile = 0) {
  try {
    return cleanOps(JSON.parse(localStorage.getItem(profileKey(KEY, profile)) || "null"));
  } catch {
    return emptyOps();
  }
}

export function saveOps(record, profile = 0) {
  try {
    localStorage.setItem(profileKey(KEY, profile), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

// One first try on one problem.
export function noteAnswer(record, skillId, { correct, helped, itemSeed }) {
  const r = record.skills[skillId] || { tries: 0, right: 0, helped: 0, at: 0 };
  r.tries += 1;
  if (correct) r.right += 1;
  if (helped) r.helped += 1;
  r.at = Date.now();
  record.skills[skillId] = r;
  if (!correct) {
    record.missed = [{ skillId, seed: itemSeed }, ...record.missed.filter((m) => m.skillId !== skillId || m.seed !== itemSeed)].slice(0, MAX_MISSED);
  }
}

export function noteReviewed(record, skillId, itemSeed) {
  const before = record.missed.length;
  record.missed = record.missed.filter((m) => m.skillId !== skillId || m.seed !== itemSeed);
  if (record.missed.length < before) record.reviewed += 1;
}

export function opTotals(record, skillIds) {
  let tries = 0;
  let right = 0;
  let practiced = 0;
  for (const skillId of skillIds) {
    const r = record.skills[skillId];
    if (!r?.tries) continue;
    practiced += 1;
    tries += r.tries;
    right += r.right;
  }
  return { tries, right, practiced, missed: record.missed.filter((m) => skillIds.includes(m.skillId)).length };
}
