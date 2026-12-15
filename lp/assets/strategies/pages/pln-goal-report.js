// Student-friendly goal report for printing: nickname only, the goal as "I can...", what went well and the next
// step in plain words. No levels, ratings or scores. Spanish is optional and marked as a draft.
import { nextStep } from "../engine.js";
import { esc, today } from "../ui.js";
import { tl } from "./pln-routines.js";

const lowerFirst = (s) =>
  /^[A-Z][a-z]/.test(s) && !/^I\b/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const strip = (s) =>
  String(s || "")
    .trim()
    .replace(/[.\s]+$/, "");

/** The goal in the student's words for one language. */
export function iCan(goal, lang) {
  if (goal.starter) {
    const en = tl(goal.starter, "en");
    const es = tl(goal.starter, "es");
    if (goal.text === en || goal.text === es)
      return { text: tl(goal.starter, lang), translated: true };
  }
  const text = strip(goal.text);
  if (lang === "en")
    return {
      text: /^i can\b/i.test(text) ? `${text}.` : `I can ${lowerFirst(text)}.`,
      translated: true,
    };
  if (/^puedo\b/i.test(text)) return { text: `${text}.`, translated: true };
  return {
    text: /^i can\b/i.test(text) ? `${text}.` : `I can ${lowerFirst(text)}.`,
    translated: false,
  };
}

/** Rated evidence only: practice entries never move a goal. */
export const rated = (goal) => ({
  ...goal,
  evidence: (goal.evidence || []).filter((e) => e.rating),
});

function wentWell(goal) {
  const good = rated(goal)
    .evidence.filter((e) => e.rating !== "not-yet")
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  return good ? good.feedback || good.note || "" : "";
}

function block(goal, student, lang) {
  const L = (k, p) => tl(`ss.pln.goal.r.${k}`, lang, p);
  const g = iCan(goal, lang);
  const step = nextStep(rated(goal), today()).key.split(".").pop();
  const well = wentWell(goal);
  return `<section class="pln-report-block" lang="${lang}">
<h2>${esc(L("title", { name: student.alias }))}</h2>
<h3>${esc(L("goal"))}</h3>
<p class="pln-report-goal">${g.translated ? "" : `<span class="muted">${esc(L("goalEn"))}</span> `}<span lang="${g.translated ? lang : "en"}">${esc(g.text)}</span></p>
<h3>${esc(L("well"))}</h3>
<p>${well ? `<span>${esc(well)}</span>` : esc(L("wellNone"))}</p>
<h3>${esc(L("next"))}</h3>
<p>${esc(L(`step.${step}`))}</p>
<p class="muted">${esc(L("foot"))}</p>
${lang === "es" ? `<p class="ss-sheet-draft">${esc(L("draft"))}</p>` : ""}
</section>`;
}

export function reportHtml(goal, student, withSpanish) {
  return `<article class="ss-sheet pln-report">${block(goal, student, "en")}${withSpanish ? block(goal, student, "es") : ""}</article>`;
}
