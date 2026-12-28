// What this device already knows about each lesson, read from the stores three tools keep themselves. Read only:
// nothing here writes, and nothing leaves the page.
//   ewl:math-studio:v1:<lesson>     Learning Lab (Practice HTML): every practice and reflect record
//   neft_studio_passport_v1         Practice Studios: items done per lesson (practice and challenge)
//   ewl:math-investigations:v1      mistake investigations
import { KEY as INVESTIGATIONS, parse, summarize } from '../math-investigations/store.mjs';

export const STUDIO_PREFIX = 'ewl:math-studio:v1:';
export const PASSPORT = 'neft_studio_passport_v1';
export const LEVELS = ['none', 'exploring', 'practicing', 'independent', 'transfer'];

const read = (storage, key) => {
  try {
    const v = JSON.parse(storage?.getItem(key) || 'null');
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
};
const pair = (v) => (Array.isArray(v) && v.every(Number.isFinite) ? v : [0, 0]);

export function lessonEvidence(storage, lesson, shared = readShared(storage)) {
  const e = { lesson, independent: 0, supported: 0, revealed: 0, started: false, practice: [0, 0], challenge: [0, 0], openInvestigation: '', investigationsDone: 0, transfer: false, tags: {}, updatedAt: 0 };
  const tag = (t) => {
    if (t) e.tags[t] = (e.tags[t] || 0) + 1;
  };
  const studio = read(storage, STUDIO_PREFIX + lesson);
  if (studio) {
    for (const group of [studio.practice?.items, studio.reflect?.items])
      for (const [id, rec] of Object.entries(group || {})) {
        if (!rec) continue;
        if (rec.attempts > 0 || rec.result) e.started = true;
        if (rec.result && ['independent', 'supported', 'revealed'].includes(rec.result)) e[rec.result]++;
        if (group === studio.reflect?.items && /transfer/i.test(id) && rec.result === 'independent') e.transfer = true;
        for (const t of rec.tags || []) tag(t);
      }
    if (studio.visited?.length) e.started = true;
    e.updatedAt = Number(studio.updatedAt) || 0;
  }
  const stamp = shared.passport[lesson];
  if (stamp) {
    e.practice = pair(stamp.p);
    e.challenge = pair(stamp.c);
    if (e.practice[0] > 0 || e.challenge[0] > 0) e.started = true;
  }
  for (const [id, rec] of Object.entries(shared.investigations)) {
    if (!id.startsWith(`${lesson}-`)) continue;
    const s = summarize(rec);
    const touched = [rec.find, rec.repair, rec.transfer].some((r) => r && (r.attempts > 0 || r.result || r.hints > 0)) || s.explained;
    if (!touched) continue;
    e.started = true;
    e.updatedAt = Math.max(e.updatedAt, s.updatedAt);
    if (s.complete) e.investigationsDone++;
    else e.openInvestigation = id;
    if (s.transferIndependent) e.transfer = true;
    e.supported += s.supported;
    e.independent += [rec.find, rec.repair, rec.transfer].filter((r) => r?.result === 'independent').length;
    // A wrong try or a worked example on the finding step is evidence of this particular mix-up.
    if (rec.find?.wrong > 0 || rec.find?.result === 'revealed') tag(rec.trap);
  }
  return { ...e, level: levelOf(e) };
}

export function levelOf(e) {
  if (e.transfer) return 'transfer';
  if (e.independent > 0 && e.independent >= e.supported + e.revealed) return 'independent';
  const setDone = e.practice[1] > 0 && e.practice[0] >= e.practice[1];
  if (e.supported + e.revealed + e.independent > 0 || setDone) return 'practicing';
  return e.started ? 'exploring' : 'none';
}

export function readShared(storage) {
  let raw = null;
  try {
    raw = storage?.getItem(INVESTIGATIONS);
  } catch {
    /* blocked storage reads as empty */
  }
  return { passport: read(storage, PASSPORT)?.lessons || {}, investigations: parse(raw).state.items };
}

export function allEvidence(storage, lessons) {
  const shared = readShared(storage);
  return lessons.map((l) => lessonEvidence(storage, l, shared));
}
