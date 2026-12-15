// One printable page per lesson, its separate answer key, and the K to 8 scope and sequence.
import { printSheet } from "../print-sheet.js";
import { html } from "../util.js";
import { GRADES, makeSentence, markSentence, parseBuild, parseFix, parseMake, parseMark, parsePaint, parsePick, parseScene, parseTap, pickSentence, plain, ROLES, scrambled, shuffled, sortCards } from "./model.js";

const line = html`<p class="gp-pline"></p>`;
const head = (grade, lesson, extra) => html`<h1>${lesson.t[0]}</h1>
  <p>${grade.name[0]} · ${extra}</p>`;

export function printLesson(I, grade, lesson) {
  const two = (a, b) => (I.mode === "en" ? a : `${a} / ${b}`);
  const picks = (lesson.pick || []).map(parsePick);
  const fixes = (lesson.fix || []).map(parseFix);
  const marks = (lesson.mark?.s || []).map((s) => parseMark(s, lesson.mark.m));
  printSheet(html`<div class="gp-print">
    ${head(grade, lesson, html`${two("Name", "Nombre")}: ______________________ &nbsp; ${two("Date", "Fecha")}: ____________`)}
    <blockquote>
      <strong>${two(lesson.rule[0], lesson.rule[1])}</strong><br />
      ${lesson.show.map((s) => html`${plain(s)}<br />`)}
    </blockquote>
    <h2>1. ${two("Sort the words", "Clasifica las palabras")}</h2>
    <p class="gp-pbank">${shuffled(sortCards(lesson), lesson.id).map((c) => html`<span>${c.t}</span> `)}</p>
    <table>
      <thead><tr>${lesson.sort.b.map((b) => html`<th>${two(b[0], b[1])}</th>`)}</tr></thead>
      <tbody><tr>${lesson.sort.b.map(() => html`<td></td>`)}</tr></tbody>
    </table>
    <h2>2. ${two(`${lesson.tap[0][0]} Circle it.`, `${lesson.tap[0][1]} Enciérralo.`)}</h2>
    <ol>${lesson.tap.slice(1).map((s) => html`<li>${plain(s)}</li>`)}</ol>
    <h2>3. ${two("Write the words in order", "Escribe las palabras en orden")}</h2>
    <ol>${(lesson.build || []).map((s) => html`<li>${scrambled(parseBuild(s).words, s).join("  /  ")}${line}</li>`)}</ol>
    ${marks.length ? html`<h2>4. ${two(`Add the missing marks: ${[...lesson.mark.m].join("  ")}`, "Añade los signos que faltan")}</h2>
      <ol>${marks.map((m) => html`<li class="gp-pwide">${m.words.map((w) => w.t + w.rest).join("  ")}${m.cue[0] ? ` (${m.cue[0]})` : ""}</li>`)}</ol>` : ""}
    ${picks.length ? html`<h2>${marks.length ? 5 : 4}. ${two("Circle the best answer", "Encierra la mejor respuesta")}</h2>
      <ol>${picks.map((p) => (p.whole ? html`<li>${shuffled(p.options.map((_, i) => i), p.before).map((i) => html`<br />○ ${pickSentence(p, i)}`)}</li>` : html`<li>${plain(p.before)} ( ${shuffled(p.options, p.before + p.after).join("  /  ")} ) ${plain(p.after)}</li>`))}</ol>` : ""}
    ${fixes.length ? html`<h2>${marks.length ? 6 : 5}. ${two("Find the mistake. Write the sentence correctly.", "Encuentra el error. Escribe bien la oración.")}</h2>
      <ol>${fixes.map((f) => html`<li>${plain(`${f.before}${f.wrong}${f.after}`)}${line}</li>`)}</ol>` : ""}
    <h2>${two("Color or label the words", "Colorea o rotula las palabras")}</h2>
    <ol>${lesson.paint.map((s) => html`<li class="gp-pwide">${plain(s)}<br />${parsePaint(s).roles.map((r) => html`○ ${two(ROLES[r][0], ROLES[r][1])} &nbsp; `)}</li>`)}</ol>
    <h2>${two("Now you write", "Ahora escribe tú")}</h2>
    <p>${two(lesson.write.p[0], lesson.write.p[1])}</p>
    <p><em>${lesson.write.f.join("   ").replace(/___/g, "________")}</em></p>
    ${line}${line}${line}
  </div>`);
}

const ans = (l) => [
  ["Sort", l.sort.b.map((b, i) => `${b[0]}: ${l.sort.w[i].split(";").join(", ")}`)],
  ["Find", l.tap.slice(1).map((s) => parseTap(s).words.filter((w) => w.on).map((w) => plain(w.t)).join(", "))],
  ["Which picture", l.scene.map((s) => { const p = parseScene(s); return `${p.sentence} (${p.pics[0].alt[0]})`; })],
  ["Color the words", l.paint.map((s) => parsePaint(s).parts.filter((x) => x.role).map((x) => `${plain(x.t)} = ${ROLES[x.role][0]}`).join(", "))],
  ["Sentence maker (examples)", [l.make].map((r) => { const p = parseMake(r); return p.ok.slice(0, 4).map((o) => makeSentence(p, o)).join(" "); })],
  ["Order", (l.build || []).map((s) => parseBuild(s).answers.join(" or "))],
  ["Punctuation", (l.mark?.s || []).map((s) => markSentence(parseMark(s, l.mark.m)))],
  ["Best answer", (l.pick || []).map((s) => { const p = parsePick(s); return `${plain(pickSentence(p))} ${p.why[0]}`; })],
  ["Fix", (l.fix || []).map((s) => { const f = parseFix(s); return `${plain(`${f.before}${f.right}${f.after}`)} ${f.why[0]}`; })],
];
export function printKey(grade, lessons) {
  printSheet(html`<div class="gp-print">
    <h1>Grammar answer key</h1>
    <p>${grade.name[0]}. For teachers and families.</p>
    ${lessons.map((l) => html`<section class="gp-pkey"><h2>${l.t[0]} (${l.std})</h2>
      ${ans(l).filter(([, v]) => v.length).map(([n, v]) => html`<p><strong>${n}.</strong> ${v.map((x, i) => `${i + 1}) ${x}`).join("  ")}</p>`)}
      <p><strong>Sample writing.</strong> ${l.write.m}</p></section>`)}
  </div>`);
}
/** byGrade: { gK: [lessons], g1: [...] } */
export function printScope(byGrade) {
  printSheet(html`<div class="gp-print">
    <h1>Grammar scope and sequence, K to 8</h1>
    <p>Eight lessons in each grade. Codes are Common Core Language standards.</p>
    ${GRADES.map((g) => html`<section class="gp-pkey"><h2>${g.name[0]}</h2>
      <ol>${byGrade[g.key].map((l) => html`<li><strong>${l.t[0]}</strong> (${l.std}). ${l.can[0]}</li>`)}</ol></section>`)}
  </div>`);
}
