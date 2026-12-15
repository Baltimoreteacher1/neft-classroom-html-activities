// The two sample interactive lessons (/practice/lesson/…) and any run of them saved on this device. The lesson player
// saves each run as `lp:lesson:<id>` = { id, rev, at, path, answers }. Only the samples have an address of their own: a
// lesson a teacher shared lives in its link, so it is reopened from that link and is never listed here.
// These pages exist on thelanguagepage.com only, so every caller passes `here` (src/brand.js isLanguagePage()).
import { isLanguagePage } from "../brand.js";
import { safeJson, storage } from "../util.js";

export const SAMPLE_LESSONS = Object.freeze([
  {
    id: "same-taste",
    picks: ["6-8"],
    grade: ["Grade 6", "6.º grado"],
    name: ["Same taste, bigger batch", "El mismo sabor, más cantidad"],
  },
  {
    id: "puddle",
    picks: ["2-3"],
    grade: ["Grades 2–3", "2.º a 3.º grado"],
    name: ["Where did the puddle go?", "¿Adónde se fue el charco?"],
  },
]);
export const sampleHref = (id) => `/practice/lesson/${id}/`;

/** The samples for one grade pick, or both when no grade is chosen. Empty away from The Language Page. */
export const samplesFor = (pick = "", here = isLanguagePage()) =>
  here ? SAMPLE_LESSONS.filter((l) => !pick || l.picks.includes(pick)) : [];

/** A started, unfinished sample lesson on this device, or null. Saved text is untrusted: only its shape is read. */
export function openSampleRun({ read = (k) => storage.get(k), here = isLanguagePage() } = {}) {
  if (!here) return null;
  for (const lesson of SAMPLE_LESSONS) {
    const run = safeJson(read(`lp:lesson:${lesson.id}`), null);
    if (!run || run.id !== lesson.id || run.at === "end") continue;
    const started =
      (Array.isArray(run.path) && run.path.length > 0) ||
      (run.answers && typeof run.answers === "object" && Object.keys(run.answers).length > 0);
    if (started) return lesson;
  }
  return null;
}
