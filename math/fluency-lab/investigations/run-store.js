// Where a half-finished investigation waits so a refresh can resume it. The run holds moves and closed choices only:
// no typed answers, no names. The classroom flow keeps it per learner on the device; the family flow keeps it only for
// this tab (sessionStorage), so a shared family device is never left with another person's half-finished activity.
import { profileKey } from "../family/fm2/profile-key.js";

const RUN = "ewl-investigation-run-v1";
const FIELDS = ["v", "defId", "variant", "attemptId", "step", "setting", "mode", "predict", "moves", "reason", "transfer", "strategy", "chips"];

const clean = (raw) => {
  if (!raw || typeof raw !== "object" || raw.v !== 1) return null;
  const out = {};
  for (const f of FIELDS) if (f in raw) out[f] = raw[f];
  if (!Array.isArray(out.moves)) out.moves = [];
  out.moves = out.moves.filter((m) => typeof m === "string" && m.length < 24).slice(0, 200);
  return out;
};

function storeOn(area, name) {
  return {
    get() {
      try {
        return clean(JSON.parse(area().getItem(name) || "null"));
      } catch {
        return null;
      }
    },
    set(run) {
      try {
        area().setItem(name, JSON.stringify(run));
      } catch {
        /* storage blocked: the activity still works, it just will not resume */
      }
    },
    clear() {
      try {
        area().removeItem(name);
      } catch {
        /* nothing to clear */
      }
    },
  };
}

/** Classroom: one resumable run per learner and investigation. */
export const classRunStore = (profile, defId) => storeOn(() => localStorage, `${profileKey(RUN, profile)}:${defId}`);
/** Only this tab, under a scope ("family", "mls"): a shared device is never left holding a half-finished activity. */
export const sessionRunStore = (scope, defId) => storeOn(() => sessionStorage, `${RUN}:${scope}:${defId}`);
/** Family: only this tab. */
export const familyRunStore = (defId) => sessionRunStore("family", defId);
