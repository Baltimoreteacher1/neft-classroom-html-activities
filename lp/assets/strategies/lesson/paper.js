// The paper version of a lesson: the same steps and words for students with no device, and a separate teacher key.
// Pure strings with everything escaped, so the page, the downloaded file and the site build can all use it.
import { parseNumber, round } from "./ratio.js";
import { speaker } from "./strings.js";

// Worked answers, for the teacher's own page and for tests. Never imported by the player.
export const fmtNum = (n) => String(round(n));
/** The correct amount for a transfer problem. */
export function solve(scene) {
  const give = parseNumber(scene.give);
  const [p, q] = scene.world.base;
  return give ? round(scene.ask === "b" ? (give * q) / p : (give * p) / q) : null;
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tx = (t, lang, tag = "p") => `<${tag} lang="en">${esc(t?.en)}</${tag}>${lang === "es" && t?.es ? `<${tag} lang="es" class="lx-es">${esc(t.es)}</${tag}>` : ""}`;
const lines = (n) => `<div class="lxp-lines" aria-hidden="true">${"<span></span>".repeat(n)}</div>`;
const list = (items, lang, cls) => (items.length ? `<ul class="${cls}">${items.map((i) => `<li>${tx(i, lang, "span")}</li>`).join("")}</ul>` : "");

function recipe(world, lang) {
  const n = (p) => [world[p].unit[lang] || world[p].unit.en, world[p].name[lang] || world[p].name.en].filter(Boolean).join(lang === "es" ? " de " : " of ");
  const blanks = "<td></td>".repeat(4);
  return `<table class="lxp-table"><tr><th scope="row">${esc(n("a"))}</th><td>${fmtNum(world.base[0])}</td>${blanks}</tr><tr><th scope="row">${esc(n("b"))}</th><td>${fmtNum(world.base[1])}</td>${blanks}</tr></table>`;
}

function body(s, lesson, lang, say) {
  switch (s.kind) {
    case "read": return `<div class="lxp-read">${s.passage.map((p) => tx(p, lang)).join("")}</div>`;
    case "predict": return `${s.claim ? `<blockquote lang="en">${esc(s.claim)}</blockquote>` : ""}${list(s.choices.map((c) => c.text), lang, "lxp-boxes")}`;
    case "model": return recipe(lesson.world, lang);
    case "claim": return `${list(s.frames, lang, "lxp-frames")}${lines(2)}${recipe(lesson.world, lang)}`;
    case "groups": return `${recipe(lesson.world, lang)}${list(s.choices.map((c) => c.text), lang, "lxp-boxes")}`;
    case "sort": return `<table class="lxp-table"><tr>${s.bins.map((b) => `<th scope="col">${tx(b.name, lang, "span")}</th>`).join("")}</tr><tr class="lxp-tall">${s.bins.map(() => "<td></td>").join("")}</tr></table>${list(s.cards.map((c) => c.text), lang, "lxp-cut")}`;
    case "sequence": return list(s.cards.map((c) => c.text), lang, "lxp-order");
    case "explain": return `${list(s.frames, lang, "lxp-frames")}<p>${esc(say("first"))}</p>${lines(3)}${list(s.checks, lang, "lxp-boxes")}<p>${esc(say("second"))}</p>${lines(4)}`;
    case "apply": return `${s.open ? list(s.frames, lang, "lxp-frames") : recipe(s.world, lang)}${lines(3)}`;
    default: return `<p lang="en">${esc(s.name?.en)}</p><p>${esc(s.href ? `thelanguagepage.com${s.href}` : "")}</p>`;
  }
}
/** Student pages from a student copy. Branch steps print as choices the teacher can hand out. */
export function studentPaper(student, lang = "en") {
  const say = speaker(lang);
  return `<article class="lxp"><h1 lang="en">${esc(student.title.en)}</h1>${student.goal.en ? tx(student.goal, lang) : ""}<ol class="lxp-steps">${student.scenes.map((s) => `<li><h2>${tx(s.title, lang, "span")}</h2>${tx(s.prompt, lang)}${body(s, student, lang, say)}</li>`).join("")}</ol></article>`;
}
/** The teacher's page: purpose, what to look for, notes, and worked answers. Printed or opened separately, never shared. */
export function teacherPaper(lesson, T) {
  const answer = (s) => {
    if (s.kind === "apply" && !s.open && s.world.kind === "ratio") return `${fmtNum(solve(s))} ${esc([s.world[s.ask].unit.en, s.world[s.ask].name.en].filter(Boolean).join(" of "))}`;
    if (s.kind === "model" && lesson.world.kind === "ratio") return [2, 3, 4].map((k) => lesson.world.base.map((n) => fmtNum(n * k)).join(" : ")).join(", ");
    if (s.kind === "groups") return esc(s.choices.find((c) => c.id === s.answer)?.text.en || "");
    if (s.kind === "sequence") return s.cards.map((c, i) => `${i + 1}. ${esc(c.text.en)}`).join("<br>");
    if (s.kind === "sort") return s.cards.map((c) => `${esc(c.text.en)}: ${esc(s.bins.find((b) => b.id === c.bin)?.name.en || T("open"))}`).join("<br>");
    if (s.kind === "explain") return esc(s.example?.en || "");
    return "";
  };
  return `<article class="lxp lxp-key"><h1>${esc(lesson.title.en)}: ${esc(T("key"))}</h1><p><strong>${esc(T("goal"))}</strong> ${esc(lesson.goal.en)}</p>${lesson.language.en ? `<p><strong>${esc(T("language"))}</strong> ${esc(lesson.language.en)}</p>` : ""}${lesson.teacher.misconception ? `<p><strong>${esc(T("mistake"))}</strong> ${esc(lesson.teacher.misconception)}</p>` : ""}<ol class="lxp-steps">${lesson.scenes.map((s) => `<li><h2>${esc(s.title.en)} (${s.minutes} min)</h2><p>${esc(s.teacher.purpose)}</p><p><strong>${esc(T("look"))}</strong> ${esc(s.teacher.evidence)}</p>${s.teacher.notes ? `<p>${esc(s.teacher.notes)}</p>` : ""}${answer(s) ? `<p><strong>${esc(T("answer"))}</strong> ${answer(s)}</p>` : ""}</li>`).join("")}</ol></article>`;
}
