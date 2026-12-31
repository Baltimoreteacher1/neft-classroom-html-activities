// Content model and HTML renderers for the Four Operations packets.

import { CONTENT } from "../../math/fluency-lab/four-operations/content.js";
import {
  errorTask,
  LEVELS,
  makeSet,
  OP_NAME,
  pick,
  rng,
  SLIPS,
  shuffle,
  skillById,
} from "../../math/fluency-lab/four-operations/core.js";

// Teaching order inside each packet. The first set carries picture support where the numbers are small.
export const PLAN = {
  addition: [
    ["add-10", "add-20", "add-100"],
    ["add-multi", "add-decimals", "add-fractions"],
    ["add-decimals", "add-fractions", "add-integers"],
  ],
  subtraction: [
    ["sub-10", "sub-20", "sub-100"],
    ["sub-multi", "sub-decimals", "sub-fractions"],
    ["sub-decimals", "sub-fractions", "sub-integers"],
  ],
  multiplication: [
    ["mul-groups"],
    ["mul-facts-5", "mul-facts-9", "mul-1digit", "mul-2digit", "mul-fractions"],
    ["mul-2digit", "mul-decimals", "mul-integers"],
  ],
  division: [
    ["div-share"],
    ["div-facts", "div-remainder", "div-long"],
    ["div-2digit", "div-decimal-quotient", "div-decimal-divisor", "div-fractions", "div-integers"],
  ],
};
const STRATEGY = {
  addition: [0, 1, 3],
  subtraction: [0, 2, 3],
  multiplication: [0, 1, 2],
  division: [0, 2, 4],
};

const STORY = {
  addition: (a, b, es) =>
    es
      ? `Maya tiene ${a} calcomanías y consigue ${b} más. ¿Cuántas tiene ahora?`
      : `Maya has ${a} stickers and gets ${b} more. How many does she have now?`,
  subtraction: (a, b, es) =>
    es
      ? `Había ${a} libros en el estante. Se prestaron ${b}. ¿Cuántos quedan?`
      : `There were ${a} books on the shelf. ${b} were borrowed. How many are left?`,
  multiplication: (a, b, es) =>
    es
      ? `Hay ${a} bolsas con ${b} naranjas en cada una. ¿Cuántas naranjas hay en total?`
      : `There are ${a} bags with ${b} oranges in each. How many oranges are there?`,
  division: (a, b, es) =>
    es
      ? `Se reparten ${a} lápices por igual en ${b} mesas. ¿Cuántos lápices recibe cada mesa?`
      : `${a} pencils are shared equally among ${b} tables. How many pencils does each table get?`,
};

export const WORDS = {
  en: {
    packet: "Practice and review",
    name: "Name",
    date: "Date",
    directionsH: "Directions",
    directions: [
      "Read each problem.",
      "Show your thinking in the space.",
      "Write your answer on the line.",
      "Check: does your answer make sense?",
    ],
    review: "Review a strategy",
    part: "Part",
    picture: "Start with a picture",
    warm: "Warm up",
    practice: "Practice",
    grow: "Keep growing",
    stories: "Story problems",
    mistake: "Find the mistake",
    mistakeHelp: "Each answer below is wrong. Write what happened. Then solve it correctly.",
    studentWrote: "A student wrote",
    think: "Explain your thinking",
    thinkHelp: "Choose one answer. Then finish the sentence.",
    because: "I chose this because ____________________.",
    goal: "My goal",
    goalLine: "Circle one:  1 I need help   2 I am getting it   3 I can do it   4 I can teach it",
    next: "Next I will practice ____________________.",
    work: "Show your work",
    answer: "Answer",
    remainder: "Write remainders like 7 R 2.",
    check: "Check",
    hint: "Hint",
    again: "Clear all",
    right: "Correct!",
    retry: "Not yet. Try again, or open a hint.",
    empty: "Type an answer first.",
    score: "right",
    print: "Print",
    fix: "Correct answer",
  },
  es: {
    packet: "Práctica y repaso",
    name: "Nombre",
    date: "Fecha",
    directionsH: "Instrucciones",
    directions: [
      "Lee cada problema.",
      "Muestra cómo pensaste en el espacio.",
      "Escribe tu respuesta en la línea.",
      "Revisa: ¿tiene sentido tu respuesta?",
    ],
    review: "Repasa una estrategia",
    part: "Parte",
    picture: "Empieza con un dibujo",
    warm: "Calentamiento",
    practice: "Práctica",
    grow: "Sigue creciendo",
    stories: "Problemas con cuentos",
    mistake: "Encuentra el error",
    mistakeHelp:
      "Cada respuesta de abajo está mal. Escribe qué pasó. Luego resuelve correctamente.",
    studentWrote: "Un estudiante escribió",
    think: "Explica tu pensamiento",
    thinkHelp: "Elige una respuesta. Luego completa la oración.",
    because: "Elegí esta porque ____________________.",
    goal: "Mi meta",
    goalLine:
      "Encierra uno:  1 Necesito ayuda   2 Voy entendiendo   3 Puedo hacerlo   4 Puedo enseñarlo",
    next: "Ahora practicaré ____________________.",
    work: "Muestra tu trabajo",
    answer: "Respuesta",
    remainder: "Escribe los residuos así: 7 R 2.",
    check: "Comprobar",
    hint: "Pista",
    again: "Borrar todo",
    right: "¡Correcto!",
    retry: "Todavía no. Inténtalo otra vez o abre una pista.",
    empty: "Primero escribe una respuesta.",
    score: "correctas",
    print: "Imprimir",
    fix: "Respuesta correcta",
  },
};

export function buildPacket(op, levelId, lang) {
  const t = (x) => pick(x, lang);
  const w = WORDS[lang];
  const level = LEVELS[levelId - 1];
  const skills = PLAN[op][levelId - 1].map(skillById);
  const seed =
    1000 * (["addition", "subtraction", "multiplication", "division"].indexOf(op) + 1) + levelId;
  const used = [];
  const take = (skill, count, offset) => {
    const set = makeSet([skill], count, seed + offset, used);
    used.push(...set.map((i) => i.prompt));
    return set;
  };
  const sections = [];
  // A single small-number skill holds only 16 facts: keep some back for the story and mistake parts.
  const per = skills.length === 1 ? 4 : 6;
  const picture = take(skills[0], 4, 1);
  sections.push({
    title: levelId === 1 ? w.picture : w.warm,
    sub: t(skills[0].title),
    items: picture,
    picture: levelId === 1,
  });
  const rest = skills.slice(1).length ? skills.slice(1) : skills;
  const half = Math.ceil(rest.length / 2);
  const spread = (list, total, offset) =>
    list.flatMap((skill, i) => take(skill, Math.ceil(total / list.length), offset + i * 11));
  sections.push({
    title: w.practice,
    sub: rest
      .slice(0, half)
      .map((s) => t(s.title))
      .join(" · "),
    items: spread(rest.slice(0, half), per, 100),
  });
  const later = rest.slice(half).length ? rest.slice(half) : rest.slice(-1);
  sections.push({
    title: w.grow,
    sub: later.map((s) => t(s.title)).join(" · "),
    items: spread(later, per, 200),
  });
  // Stories use whole, positive numbers only.
  const storySkill =
    levelId === 1
      ? skills.at(-1)
      : skillById(
          {
            addition: "add-100",
            subtraction: "sub-100",
            multiplication: "mul-facts-9",
            division: "div-facts",
          }[op],
        );
  const stories = take(storySkill, 2, 300).map((i) => ({
    ...i,
    story: STORY[op](i.a, i.b, lang === "es"),
  }));
  const r = rng(seed + 400);
  const mistakes = shuffle([...skills, ...skills], r)
    .flatMap((skill, i) => {
      const found = [];
      for (const it of take(skill, 3, 500 + i * 13)) {
        const task = errorTask(it, r);
        if (task) found.push({ ...it, wrong: task.wrong, code: task.code });
      }
      // One per skill, or both when the packet has a single skill.
      return found.slice(0, skills.length === 1 ? 2 : 1);
    })
    .slice(0, 2);
  const content = CONTENT[op];
  const strategy = content.strategies[STRATEGY[op][levelId - 1]];
  const checks =
    op === "division" && levelId === 3
      ? [content.checks[4], content.checks[5]]
      : [content.checks[(levelId - 1) % 4], content.checks[levelId % 4]];
  return {
    op,
    level,
    lang,
    w,
    t,
    title: `${t(OP_NAME[op])} · ${t(level.name)}`,
    key: content.key,
    idea: content.idea,
    strategy,
    sections,
    stories,
    mistakes,
    checks,
    remainder: skills.some((s) => s.id === "div-remainder"),
  };
}

export const esc = (v) =>
  String(v).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

// Dots for small whole-number problems: an array, or two counter kinds (solid and ring, readable in grayscale).
export function dots(it) {
  const row = (n, cls) => `<i class="${cls}"></i>`.repeat(n);
  if (it.op === "multiplication")
    return `<div class="dots">${Array(it.a)
      .fill(`<span>${row(it.b, "s")}</span>`)
      .join("")}</div>`;
  if (it.op === "division")
    return `<div class="dots"><span class="wrap">${row(it.a, "s")}</span></div>`;
  if (!Number.isInteger(it.a) || it.a > 30) return "";
  if (it.op === "addition")
    return `<div class="dots"><span class="wrap">${row(it.a, "s")}</span><span class="wrap">${row(it.b, "o")}</span></div>`;
  return `<div class="dots"><span class="wrap">${row(it.a, "o")}</span></div>`;
}

const CSS = `*{box-sizing:border-box}body{font-family:Lexend,"Atkinson Hyperlegible",Arial,sans-serif;color:#24323f;line-height:1.45;margin:0;font-size:12.5pt}
h1{color:#17324d;font-size:20pt;margin:0 0 4pt}h2{color:#17324d;font-size:14pt;border-bottom:2px solid #1fa6a2;padding-bottom:2pt;margin:16pt 0 8pt;break-after:avoid}
.sub{margin:0 0 6pt;font-size:10.5pt}.meta{display:flex;gap:24pt;margin:8pt 0}.meta span{flex:1;border-bottom:1px solid #24323f}
.box{border:1.5px solid #17324d;border-radius:8pt;padding:8pt 12pt;break-inside:avoid}
ol.problems{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:10pt}
ol.problems>li{border:1px solid #6b7a8c;border-radius:8pt;padding:8pt;break-inside:avoid;min-width:0}
.q{font-size:15pt;font-weight:700;margin:0}.work{height:74pt}.line{margin-top:6pt}.line span{display:inline-block;width:110pt;border-bottom:1px solid #24323f}
.dots{margin:6pt 0;display:flex;flex-direction:column;gap:3pt}.dots span{display:flex;gap:3pt}.dots .wrap{flex-wrap:wrap}.dots i{width:10pt;height:10pt;border-radius:50%;border:1.5pt solid #17324d;display:inline-block}.dots i.s{background:#17324d}
.lines{height:36pt;background:repeating-linear-gradient(transparent 0 17pt,#8d9aab 17pt 18pt)}
.break{break-before:page}ul.plain{list-style:"○  ";padding-left:18pt;margin:4pt 0}.think p{margin:4pt 0}.think h2{margin:10pt 0 6pt}`;

const problemsHtml = (items, extra) =>
  `<ol class="problems">${items.map((it) => `<li>${extra(it)}</li>`).join("")}</ol>`;

const intro = (
  p,
) => `<div class="box"><h2 style="margin-top:0">${esc(p.w.directionsH)}</h2><ul>${p.w.directions.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>${p.remainder ? `<p>${esc(p.w.remainder)}</p>` : ""}</div>
<h2>${esc(p.w.review)}: ${esc(p.t(p.strategy.name))}</h2><div class="box"><p>${esc(p.t(p.idea))}</p><p><strong>${esc(p.t(p.strategy.idea))}</strong></p><p class="q">${esc(p.t(p.strategy.problem))}</p><ol>${p.strategy.steps.map((s) => `<li>${esc(p.t(s))}</li>`).join("")}</ol></div>`;

const thinking = (p) =>
  `<div class="think"><h2>${esc(p.w.think)}</h2><p class="sub">${esc(p.w.thinkHelp)}</p>${p.checks
    .map(
      (c) =>
        `<div class="box" style="margin-bottom:8pt"><p><strong>${esc(p.t(c.q))}</strong></p><ul class="plain">${c.choices.map((x) => `<li>${esc(p.t(x))}</li>`).join("")}</ul><p>${esc(p.w.because)}</p></div>`,
    )
    .join("")}<h2>${esc(p.w.goal)}</h2><p>${esc(p.w.goalLine)}</p><p>${esc(p.w.next)}</p></div>`;

export function printHtml(p) {
  const write = `<div class="work" aria-label="${esc(p.w.work)}"></div><div class="line">${esc(p.w.answer)}: <span></span></div>`;
  return `<!doctype html><html lang="${p.lang}"><head><meta charset="utf-8"><title>${esc(p.title)}</title><style>${CSS}</style></head><body><main>
<h1>${esc(p.title)}</h1><p class="sub">${esc(p.w.packet)} · EduWonderLab</p><div class="meta">${esc(p.w.name)}: <span></span>${esc(p.w.date)}: <span></span></div>
${intro(p)}
${p.sections.map((s, i) => `<section${i === 0 ? ' class="break"' : ""}><h2>${esc(p.w.part)} ${i + 1}: ${esc(s.title)}</h2><p class="sub">${esc(s.sub)}</p>${problemsHtml(s.items, (it) => `<p class="q">${esc(it.question)}</p>${s.picture ? dots(it) : ""}${write}`)}</section>`).join("")}
<section><h2>${esc(p.w.part)} 4: ${esc(p.w.stories)}</h2>${problemsHtml(p.stories, (it) => `<p>${esc(it.story)}</p>${write}`)}</section>
<section class="break"><h2>${esc(p.w.part)} 5: ${esc(p.w.mistake)}</h2><p class="sub">${esc(p.w.mistakeHelp)}</p>${problemsHtml(p.mistakes, (it) => `<p>${esc(p.w.studentWrote)}:</p><p class="q">${esc(it.prompt)} = ${esc(it.wrong)}</p><div class="lines"></div><div class="line">${esc(p.w.answer)}: <span></span></div>`)}</section>
<section>${thinking(p)}</section></main></body></html>`;
}

// The downloadable web page checks answers without printing them: only a hash of each answer travels with it.
// Keep `norm` and `hash` identical to the copies inside SCRIPT below.
export const norm = (raw) => {
  const s = String(raw).trim().replace(/[−–]/g, "-").replace(/\s+/g, " ");
  const r = /^(\d[\d,]*) ?[rR] ?(\d+)$/.exec(s);
  if (r) return `r${Number(r[1].replace(/,/g, ""))},${Number(r[2])}`;
  const m = /^(-)?(\d+) (\d+)\/(\d+)$/.exec(s);
  const f = /^(-?\d+) ?\/ ?(\d+)$/.exec(s);
  let v;
  if (m) v = (m[1] ? -1 : 1) * (Number(m[2]) + Number(m[3]) / Number(m[4]));
  else if (f) v = Number(f[1]) / Number(f[2]);
  else {
    const c = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)
      ? s.replace(/,/g, "")
      : s.replace(/^(-?\d+),(\d{1,2})$/, "$1.$2");
    v = /^-?(\d+(\.\d*)?|\.\d+)$/.test(c) ? Number(c) : NaN;
  }
  return Number.isFinite(v) ? `n${Math.round(v * 1e6)}` : "";
};
export const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};

const SCRIPT = `const norm=${norm.toString()};const hash=${hash.toString()};
const rows=[...document.querySelectorAll("[data-h]")],score=document.getElementById("score");
function tally(){score.textContent=rows.filter(r=>r.dataset.ok==="1").length+" / "+rows.length+" "+document.body.dataset.score}
rows.forEach((row,i)=>{const input=row.querySelector("input"),out=row.querySelector(".out");
row.querySelector("[data-check]").onclick=()=>{const v=norm(input.value);if(!input.value.trim()){out.textContent=document.body.dataset.empty;return}
const ok=hash(i+":"+v)===row.dataset.h;row.dataset.ok=ok?"1":"0";out.textContent=(ok?"✓ "+document.body.dataset.right:"✗ "+document.body.dataset.retry);tally()};
input.addEventListener("keydown",e=>{if(e.key==="Enter")row.querySelector("[data-check]").click()});
const hint=row.querySelector("[data-hint]");hint.onclick=()=>{const p=row.querySelector(".hint"),list=JSON.parse(hint.dataset.hint),n=Math.min(Number(p.dataset.n||0)+1,list.length);p.dataset.n=n;p.textContent=list.slice(0,n).join(" ")}});
document.getElementById("clear").onclick=()=>{rows.forEach(r=>{r.querySelector("input").value="";r.querySelector(".out").textContent="";r.querySelector(".hint").textContent="";r.querySelector(".hint").dataset.n=0;delete r.dataset.ok});tally()};
document.getElementById("print").onclick=()=>print();tally();`;

export function packetHtml(p) {
  let n = 0;
  const field = (it, label) => {
    const i = n++;
    return `<div data-h="${hash(`${i}:${norm(it.answer)}`)}"><label for="a${i}">${esc(p.w.answer)}<span class="sr"> ${esc(label)}</span></label> <input id="a${i}" autocomplete="off"> <button type="button" data-check>${esc(p.w.check)}</button> <button type="button" data-hint="${esc(JSON.stringify([p.t(it.hint1), p.t(it.hint2)]))}">${esc(p.w.hint)}</button><p class="out" role="status"></p><p class="hint" role="status"></p></div>`;
  };
  return `<!doctype html><html lang="${p.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.title)}</title><style>${CSS}
body{background:#f7f4ec;font-size:1.05rem}main{max-width:52rem;margin:0 auto;padding:1.2rem}.box,ol.problems>li{background:#fff}
ol.problems{grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr))}input{font:inherit;width:8rem;padding:.4rem;min-height:44px;border:2px solid #6b7a8c;border-radius:6px}
button{font:inherit;min-height:44px;padding:.4rem .9rem;border:2px solid #17324d;border-radius:8px;background:#fff;color:#17324d;cursor:pointer}button[data-check]{background:#17324d;color:#fff}
:focus-visible{outline:3px solid #1fa6a2;outline-offset:2px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.out,.hint{margin:.4rem 0 0}.hint{color:#6b4700}.bar{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}
@media print{button,.bar{display:none}body{background:#fff;font-size:12pt}}</style></head>
<body data-right="${esc(p.w.right)}" data-retry="${esc(p.w.retry)}" data-empty="${esc(p.w.empty)}" data-score="${esc(p.w.score)}"><main>
<h1>${esc(p.title)}</h1><p class="sub">${esc(p.w.packet)} · EduWonderLab</p><p class="bar"><strong id="score" role="status"></strong><button type="button" id="clear">${esc(p.w.again)}</button><button type="button" id="print">${esc(p.w.print)}</button></p>
${intro(p)}
${p.sections.map((s, i) => `<section><h2>${esc(p.w.part)} ${i + 1}: ${esc(s.title)}</h2><p class="sub">${esc(s.sub)}</p>${problemsHtml(s.items, (it) => `<p class="q">${esc(it.question)}</p>${s.picture ? `<div aria-hidden="true">${dots(it)}</div>` : ""}${field(it, it.prompt)}`)}</section>`).join("")}
<section><h2>${esc(p.w.part)} 4: ${esc(p.w.stories)}</h2>${problemsHtml(p.stories, (it) => `<p>${esc(it.story)}</p>${field(it, it.prompt)}`)}</section>
<section><h2>${esc(p.w.part)} 5: ${esc(p.w.mistake)}</h2><p class="sub">${esc(p.w.mistakeHelp)}</p>${problemsHtml(p.mistakes, (it) => `<p>${esc(p.w.studentWrote)}:</p><p class="q">${esc(it.prompt)} = ${esc(it.wrong)}</p>${field(it, it.prompt)}`)}</section>
<section>${thinking(p)}</section></main><script>${SCRIPT}</script></body></html>`;
}

export function keyRows(p) {
  const groups = p.sections.map((s, i) => ({
    title: `Part ${i + 1}: ${s.title}`,
    rows: s.items.map((it) => ({ q: it.prompt, a: it.answer, how: it.steps.map(p.t).join(" ") })),
  }));
  groups.push({
    title: "Part 4: Story problems",
    rows: p.stories.map((it) => ({
      q: it.story,
      a: it.answer,
      how: `${it.prompt} = ${it.answer}.`,
    })),
  });
  groups.push({
    title: "Part 5: Find the mistake",
    rows: p.mistakes.map((it) => ({
      q: `${it.prompt} = ${it.wrong}`,
      a: it.answer,
      how: `Likely slip: ${p.t(SLIPS[it.code].name)}. ${it.steps.map(p.t).join(" ")}`,
    })),
  });
  groups.push({
    title: "Explain your thinking",
    rows: p.checks.map((c) => ({ q: p.t(c.q), a: p.t(c.choices[c.answer]), how: p.t(c.why) })),
  });
  return groups;
}

export const keyHtml = (p) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Teacher answer key: ${esc(p.title)}</title><style>${CSS}table{width:100%;border-collapse:collapse;font-size:10.5pt}th,td{border:1px solid #6b7a8c;padding:4pt;text-align:left;vertical-align:top}tr{break-inside:avoid}</style></head><body><main>
<h1>Teacher answer key: ${esc(p.title)}</h1><p><strong>For teachers. Do not hand out.</strong> The English and Spanish packets use the same problems.</p>
${keyRows(p)
  .map(
    (g) =>
      `<h2>${esc(g.title)}</h2><table><thead><tr><th scope="col">Problem</th><th scope="col">Answer</th><th scope="col">Solution</th></tr></thead><tbody>${g.rows.map((r) => `<tr><td>${esc(r.q)}</td><td><strong>${esc(r.a)}</strong></td><td>${esc(r.how)}</td></tr>`).join("")}</tbody></table>`,
  )
  .join("")}</main></body></html>`;
