// Mounts an investigation inside the student shell's Try stage: the learner's language and read-aloud choice, the
// device-only evidence record, the resumable run, and the shell's own navigation for next steps.
import { getSkill } from "../problem-bank.js";
import { readAloudOn } from "../shell/prefs.js";
import { activeProfile } from "../shell/store.js";
import { lang } from "../shell/words.js";
import { loadEvidence, notePreference, openAttempt, updateAttempt } from "./evidence.js";
import { mountInvestigation } from "./flow.js";
import { classRunStore } from "./run-store.js";
import { suggestionFor } from "./suggest.js";

/** One classroom attempt event from the flow → the evidence store (idempotent per attempt id). */
function record({ attemptId, def, key, setting, patch, open }) {
  if (open || !loadEvidence().attempts[attemptId]) openAttempt({ attemptId, def, key, setting });
  updateAttempt(attemptId, patch);
}

/**
 * @param {HTMLElement} host
 * @param {object} def the investigation definition
 * @param {{ skill: object, show: (stage: string) => void, go: Function, setting?: string }} env
 */
export function mountClassInvestigation(host, def, { skill, show, go, setting }) {
  const store = classRunStore(activeProfile().active, def.id);
  return mountInvestigation(host, def, {
    variant: "class",
    lang,
    store,
    setting,
    listen: readAloudOn(skill.grade),
    record,
    nextStepFor: (snapshot) => suggestionFor(snapshot, def, lang()),
    onPreference: (kind, name) => notePreference(kind, name),
    onAction(action) {
      const target = action.skill ? { ...getSkill(action.skill.grade, action.skill.id), grade: action.skill.grade } : skill;
      if (target.id === skill.id && target.grade === skill.grade) return show(action.stage === "practice" ? "practice" : action.stage === "see" ? "see" : "try");
      go("skill", { skill: target, stage: action.stage === "practice" ? "practice" : "see", push: true });
    },
    onExit: () => show("try"),
  });
}
