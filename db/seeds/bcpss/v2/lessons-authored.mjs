// Hand-authored lesson companions (source: "authored"). A unit listed here overrides the generated drafts.
// Each file: db/seeds/bcpss/v2/lessons-authored/<unitId>.mjs -> export default { version: 1, unit_id, source: "authored", lessons: [...] }.
// A file may set `partial: true` and carry only some of the unit's lessons: those replace the generated drafts with the
// same id, and every other lesson stays a draft. Lesson ids never change either way.
export const AUTHORED_LOADERS = {
  "g1-ela-u2": () => import("./lessons-authored/g1-ela-u2.mjs"),
  "g3-ela-u1": () => import("./lessons-authored/g3-ela-u1.mjs"),
  "g6-math-u2": () => import("./lessons-authored/g6-math-u2.mjs"),
  "g8-sci-u1": () => import("./lessons-authored/g8-sci-u1.mjs"),
  "g8-ss-u1": () => import("./lessons-authored/g8-ss-u1.mjs"),
};
