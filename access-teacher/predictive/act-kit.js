// Today's lesson kit for one flagged group: the focus, three to five authored sentence frames, a short sequence of
// real activities with links, an exit check and the teacher moves. Built only from existing authored content:
// instruction.js (objective, success criteria, model-guided-independent moves), act-recommend.js (frames, sentence
// sets, talk prompts, lab activities, BCPSS unit). It never writes new teaching text; where authored content for a
// domain or grade is thin, it says so in `thin`.
import { languageObjectiveFor, recommendOne } from "./instruction.js";
import { bandForGrade } from "./practice.js";
import { kluOf, suggest } from "./act-recommend.js";

const MINUTES = { warm: 5, practice: 10, apply: 8, exit: 2 };
const link = (it) => (it?.href ? { title: it.title, href: it.href } : null);
const first = (rec) => rec?.item;
const uniq = (xs) => [...new Set(xs.filter(Boolean))];

/**
 * @param {{ domain: string, level: number|null, grade: any, klu?: string|null, unit?: {id: string}|null,
 *   sources?: object, groupName?: string }} args
 */
export function buildKit({ domain, level = null, grade = null, klu = null, unit = null, sources = {}, groupName = "" }) {
  const band = bandForGrade(grade);
  const recs = suggest({ idBase: "kit", domain, level, grade, klu, unit, sources });
  const of = (kind) => recs.find((r) => r.kind === kind);
  const core = recommendOne({ grade, domain, level: Number.isFinite(level) ? level : null, klu: klu || null });
  const thin = [];

  const frameRec = of("frames");
  const frames = frameRec
    ? uniq([frameRec.item, ...frameRec.alternatives].flatMap((i) => i.detail)).slice(0, 5)
    : [];
  if (frames.length < 3)
    thin.push(`Only ${frames.length} authored sentence frame${frames.length === 1 ? "" : "s"} exist for ${kluOf(klu)} at this band and support stage.`);
  if (!sources.sentencePack) thin.push("The Sentence building pack did not load, so its frames are missing.");
  else if (sources.sentencePack.reviewStatus === "automated-checks-only")
    thin.push("The Sentence building pack is marked automated checks only; a teacher has not reviewed its wording.");

  const talk = first(of("talk"));
  const twr = first(of("twr"));
  const practice = [of("practice")?.item, ...(of("practice")?.alternatives || [])].filter(Boolean);
  const practicePicks = practice.filter((i) => i.kind === "practice").slice(0, 2);
  if (["Speaking", "Listening"].includes(domain) && !talk)
    thin.push(`No Talk Table prompt exists for ${kluOf(klu)} at band ${band}.`);
  if (["Writing", "Reading"].includes(domain) && !twr)
    thin.push(`No sentence-writing set is available for band ${band} at this support stage.`);
  if (practicePicks.length < 2)
    thin.push(`Only ${practicePicks.length} lab activit${practicePicks.length === 1 ? "y matches" : "ies match"} this domain, support stage and band.`);
  if (["K", "1", "2-3"].includes(band) && domain === "Reading")
    thin.push("Sentence-writing sets are limited for early grades; the kit leans on frames and lab activities.");

  const routine = core.strategy.routines[0];
  const warm = talk
    ? { what: `Ask: ${talk.detail[0]} ${talk.detail[1] ? `Follow up: ${talk.detail[1]}` : ""}`.trim(), links: [link(talk)] }
    : { what: `Read the frames aloud together, then have each student say one about ${domain.toLowerCase()} practice.`, links: [] };
  const apply = twr
    ? { what: `Work the sentence set, then ask for one sentence of their own. ${twr.detail[0] || ""}`.trim(), links: [link(twr)] }
    : unit
      ? { what: "Use the unit's Language Studio for the apply step.", links: [link(of("bcpss")?.item)] }
      : { what: core.strategy.sequence[1].what, links: [] };
  const sequence = [
    { phase: "Warm-up", minutes: MINUTES.warm, ...warm },
    {
      phase: "Practice",
      minutes: MINUTES.practice,
      what: practicePicks.length ? "Students work these activities with the frames in view." : core.strategy.sequence[1].what,
      links: practicePicks.map(link),
    },
    { phase: "Apply", minutes: MINUTES.apply, ...apply },
  ].map((s) => ({ ...s, links: s.links.filter(Boolean) }));

  const exitText = twr?.detail[1]
    ? `Each student answers: ${twr.detail[1]}`
    : talk?.detail[1]
      ? `Each student answers the follow-up aloud: ${talk.detail[1]}`
      : `Check against the success criteria: ${core.confirmWith}`;
  return {
    title: `Today's lesson kit${groupName ? `: ${groupName}` : ""}`,
    domain,
    level: Number.isFinite(level) ? level : null,
    band,
    klu: kluOf(klu),
    kluChosen: Boolean(klu),
    focus: core.focus.label,
    objective: languageObjectiveFor(core, ""),
    successCriteria: core.successCriteria,
    frames,
    sequence,
    exitCheck: { minutes: MINUTES.exit, text: exitText, links: [link(twr || talk)].filter(Boolean) },
    moves: [
      routine ? `${routine.label}: ${routine.steps.join(" ")}` : null,
      ...core.strategy.sequence.map((s) => `${s.phase}: ${s.what}`),
    ].filter(Boolean),
    thin,
    unit: unit?.id || null,
  };
}
