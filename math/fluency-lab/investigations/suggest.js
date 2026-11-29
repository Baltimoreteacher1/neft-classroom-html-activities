// Turns the pure next-step rule into what the student shell shows: labelled actions with links, using the tutor's own
// prerequisite graph and the curriculum path, and a "From your investigations" strip for the home screen. Classroom only.
import { getSkill } from "../problem-bank.js";
import { nextSkillAfter } from "../skill-path.js";
import { prerequisites } from "../tutor-engine.js";
import { titleOf } from "../shell/rec-view.js";
import { esc } from "./model-kit.js";
import { U, u } from "./copy.js";
import { attemptsFor, preferences } from "./evidence.js";
import { say } from "./engine.js";
import { nextStep } from "./next-step.js";
import { investigationsAtGrade } from "./registry.js";

const ref = (s) => (s ? { grade: s.grade, id: s.id } : null);
const known = (r) => (r ? getSkill(r.grade, r.id) && { ...getSkill(r.grade, r.id), grade: r.grade } : null);

/** `?grade=3&skill=mul-0-5&stage=practice` links the shell already understands (old query links keep working). */
export const hrefFor = (action, def) => {
  const s = action.skill ?? { grade: def.grade, id: def.skill };
  const stage = action.type === "resume" ? "try&investigate=1" : action.stage === "see" ? "learn" : (action.stage ?? "learn");
  return `?grade=${s.grade}&skill=${encodeURIComponent(s.id)}${stage === "learn" ? "" : `&stage=${stage}`}`;
};

/** A snapshot of one attempt in, a labelled suggestion out: { reason, primary, alternate }. */
export function suggestionFor(snapshot, def, lang) {
  const self = { grade: def.grade, id: def.skill };
  const skill = known(self);
  const prereq = skill ? prerequisites(skill)[0] : null;
  const after = skill ? nextSkillAfter(skill) : null;
  const prefs = preferences();
  const step = nextStep(snapshot, {
    self,
    prerequisite: ref(prereq),
    nextOnPath: ref(after),
    otherSetting: def.settings.length > 1,
    prefersSetting: (prefs.settings[def.id] ?? 0) > 0,
  });
  const label = (a) => {
    if (!a) return null;
    const title = a.skill ? titleOf(known(a.skill) ?? { ...a.skill, title: "" }) : "";
    const text =
      a.type === "practice"
        ? u("doPractice", lang)
        : a.type === "resume"
          ? u("doResume", lang)
          : a.type === "setting"
            ? u("doSetting", lang)
            : a.type === "learn"
              ? u(step.kind === "foundation" ? "nsFoundationNone" : "doLearn", lang)
              : u(a.review ? "nsFoundationDo" : "nsReadyDo", lang, { skill: title });
    return { ...a, label: text, href: a.type === "setting" ? null : hrefFor(a, def) };
  };
  return { kind: step.kind, reason: say(U[step.because], lang), primary: label(step.primary), alternate: label(step.alternate) };
}

/** The home-screen strip: the latest attempt per investigated skill of this grade, each with its honest next step. */
export function investigationStripHtml(grade, lang, { limit = 2 } = {}) {
  const rows = investigationsAtGrade(grade)
    .map((def) => ({ def, attempt: attemptsFor(`${def.grade}:${def.skill}`)[0] }))
    .filter((r) => r.attempt)
    .sort((a, b) => b.attempt.at - a.attempt.at)
    .slice(0, limit);
  if (!rows.length) return "";
  const items = rows
    .map(({ def, attempt }) => {
      const s = suggestionFor(attempt, def, lang);
      const skill = known({ grade: def.grade, id: def.skill });
      const link = (a, cls) => (a?.href ? `<a class="btn ${cls}" href="${esc(a.href)}" data-skill-link="${a.skill ? `${a.skill.grade}:${a.skill.id}` : `${def.grade}:${def.skill}`}">${esc(a.label)}</a>` : "");
      return `<li class="rec-card"><span class="rec-name">${esc(skill ? titleOf(skill) : def.skill)}</span><span class="rec-why">${esc(s.reason)}</span>${link(s.primary, "btn-secondary")}${link(s.alternate, "btn-link")}</li>`;
    })
    .join("");
  return `<section class="rec" aria-labelledby="rec-inv-title"><h2 class="rec-title" id="rec-inv-title">${esc(lang === "es" ? "De tus investigaciones" : "From your investigations")}</h2><ul class="rec-list">${items}</ul></section>`;
}
