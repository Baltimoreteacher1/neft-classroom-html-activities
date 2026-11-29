// Word Problem Lab: what a learner marks and writes is kept on this device only (the same settings store the Fluency player uses).
// No name, no account, nothing is sent. Records are cleaned on every read so a hand-edited value can never break the page.
import { openStorage } from "../acc/storage/access-db.js";
import { activeSlot } from "./fluency-progress.js";
import { cleanMarks } from "./wordlab-marks.js";

const VERSION = 1;
export const STEP_IDS = ["read1", "read2", "read3", "plan", "solve", "check", "write"];
export const emptyWork = () => ({
  version: VERSION,
  marks: { en: {}, es: {} },
  estimate: "",
  answer: "",
  tries: 0,
  hints: 0,
  solved: false,
  response: "",
  checks: {},
  step: "read1",
  retell: false,
});

const str = (v, cap) => (typeof v === "string" ? v.slice(0, cap) : "");
const int = (v, cap) => (Number.isInteger(v) && v >= 0 ? Math.min(v, cap) : 0);
/** A stored record to a safe one. `words` is { en: wordCount, es: wordCount } for the problem it belongs to. */
export function cleanWork(v, words = { en: 0, es: 0 }) {
  if (!v || v.version !== VERSION) return emptyWork();
  const checks = {};
  if (v.checks && typeof v.checks === "object")
    for (const [k, on] of Object.entries(v.checks).slice(0, 24))
      if (/^[a-z0-9-]{1,24}$/.test(k) && on === true) checks[k] = true;
  return {
    version: VERSION,
    marks: { en: cleanMarks(v.marks?.en, words.en), es: cleanMarks(v.marks?.es, words.es) },
    estimate: str(v.estimate, 40),
    answer: str(v.answer, 40),
    tries: int(v.tries, 99),
    hints: Math.min(3, int(v.hints, 3)),
    solved: v.solved === true,
    response: str(v.response, 2500),
    checks,
    step: STEP_IDS.includes(v.step) ? v.step : "read1",
    retell: v.retell === true,
  };
}

const writes = new Map();
/** The saved work for one set of word problems (a skill and a seed) for the active learner slot on this device. */
export async function wordsProgress({ skillId, seed }) {
  const db = await openStorage();
  const learner = `${await db.learnerId()}:${activeSlot()}`;
  const keyOf = (i) => `mls:words:v1:${learner}:${skillId}:${seed}:${i}`;
  return {
    persistent: db.persistent,
    async load(i, words) {
      await writes.get(keyOf(i))?.catch(() => {});
      return cleanWork(await db.settings.get(keyOf(i)), words);
    },
    save(i, work, words) {
      const key = keyOf(i);
      const snapshot = cleanWork(work, words);
      const pending = (writes.get(key) || Promise.resolve())
        .catch(() => {})
        .then(() => db.settings.set(key, snapshot));
      writes.set(key, pending);
      pending.finally(() => writes.get(key) === pending && writes.delete(key)).catch(() => {});
      return pending;
    },
  };
}
