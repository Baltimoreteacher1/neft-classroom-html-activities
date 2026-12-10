// Print-ready HTML for the Family–Teacher Conference Kit (rendered to PDF by Playwright).
// Letter pages: 1 Get ready · Scores and grades · Ask the teacher (2 pages) · Notes at the meeting · Talk with your child (2) · Our plan · My turn (child page).
// English on top, Spanish underneath. Type is larger for K–3 (the model's `early` flag).
import { qrSvg, siteUrl } from "../site/qr.mjs";
import { NOT_SURE, PLACEMENTS, SCORE_COPY as SC, SCORE_SUBJECTS } from "./scores.mjs";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const both = (o, cls = "") =>
  `<span class="en ${cls}">${esc(o.en)}</span><span class="es ${cls}">${esc(o.es)}</span>`;

const CSS = `
@page{size:letter;margin:.45in .55in .62in}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1f2d3a;font-size:var(--fs);line-height:1.38;--fs:10.4pt}
body.early{--fs:11pt}
.en{display:block;color:#1f2d3a}
.es{display:block;color:#4f5b66;font-size:.88em;margin-top:1px}
.page{break-after:page;page-break-after:always}
.page:last-child{break-after:auto;page-break-after:auto}
.banner{display:flex;gap:16px;align-items:stretch;background:#17324d;color:#fff;border-radius:14px;overflow:hidden;margin-bottom:12px}
.banner .txt{padding:16px 6px 16px 20px;flex:1;display:flex;flex-direction:column;justify-content:center}
.kick{margin:0 0 4px;font-size:8pt;letter-spacing:.09em;text-transform:uppercase;color:#9ce0dd;font-weight:700}
.banner h1{margin:0;font-size:21pt;line-height:1.1;color:#fff}
.banner .h1es{margin:3px 0 0;color:#cfe9e7;font-size:12pt;font-weight:600}
.badge{display:inline-block;align-self:flex-start;margin-top:9px;background:#f2c15b;color:#17324d;font-weight:800;font-size:10.5pt;padding:4px 12px;border-radius:14px;line-height:1.3}
.banner img{width:2.2in;object-fit:cover;display:block}
.banner .qr{flex:none;align-self:center;background:#fff;border-radius:10px;padding:5px 5px 4px;text-align:center;width:1.12in}
.banner .qr svg{display:block;width:100%;height:auto}
.banner .qr .en,.banner .qr .es{color:#17324d;font-size:7pt;font-weight:700;line-height:1.15}
.banner .qr .es{font-weight:500;margin:0}
.slim{display:flex;align-items:center;gap:12px;background:#17324d;color:#fff;border-radius:12px;padding:10px 16px;margin-bottom:10px}
.slim svg{flex:none;width:44px;height:44px}
.slim h2{margin:0;font-size:15pt;color:#fff;line-height:1.15}
.slim .en{color:#fff}
.slim .es{color:#cfe9e7;font-size:10pt}
.hint{background:#fdf5e2;border-left:4px solid #d99b26;border-radius:6px;padding:6px 11px;margin:0 0 10px}
.h3{margin:12px 0 6px;font-size:12.5pt;color:#17324d;font-weight:800;break-after:avoid}
.h3 .es{font-weight:500;font-size:.78em;color:#0b6e6a}
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:6px}
.step{border:1.5px solid #d6cfc0;border-radius:12px;padding:9px 8px 8px;text-align:center;background:#fff;break-inside:avoid;position:relative}
.step svg{width:44px;height:44px;display:block;margin:0 auto 3px}
.step .n{position:absolute;top:6px;left:7px;background:#17324d;color:#fff;font-weight:800;font-size:9.5pt;width:20px;height:20px;border-radius:50%;line-height:20px}
.step b{display:block;color:#17324d;font-size:1.02em}
.step .t{margin-top:3px;font-size:.88em}
.step .t .es{font-size:.9em}
.fields{display:grid;grid-template-columns:1fr 1fr;gap:6px 16px}
.field{break-inside:avoid}
.field .lbl{font-weight:700;color:#17324d;font-size:.9em;min-height:2.75em}
.field .lbl .es{font-weight:500;color:#4f5b66;font-size:.9em}
.field .wr{border-bottom:1.4px solid #8f8777;height:27px}
.field .wr.tall{height:46px;background:repeating-linear-gradient(transparent 0 21px,#cfc8b7 21px 22px)}
.chips{display:grid;grid-template-columns:1fr 1fr;gap:3px 14px}
.chip{display:flex;gap:8px;align-items:flex-start;break-inside:avoid}
.box{flex:none;width:14px;height:14px;border:1.8px solid #0b6e6a;border-radius:3px;background:#fff;margin-top:2px}
body.early .box{width:18px;height:18px;border-width:2.2px;border-radius:4px;margin-top:1px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:9px;align-items:start}
.card .q{font-size:.95em}
.rights{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}
.moments.one{grid-template-columns:1fr}
.card{border:1.5px solid #d6cfc0;border-radius:12px;padding:9px 11px;background:#fff;break-inside:avoid}
.card.tint-teal{border-color:#0b6e6a;background:#f1f9f8}
.card.tint-amber{border-color:#d99b26;background:#fffaf0}
.sh{display:flex;gap:9px;align-items:center;margin-bottom:6px}
.sh svg{flex:none;width:42px;height:42px}
.sh h4{margin:0;font-size:1.06em;color:#17324d;line-height:1.2}
.sh h4 .es{color:#0b6e6a;font-weight:600;font-size:.82em}
.q{display:flex;gap:7px;align-items:flex-start;margin:0 0 5px}
.q .es{font-size:.84em}
.noteline{margin-top:4px}
.noteline .lbl{font-size:.74em;font-weight:700;color:#4f5b66}
.noteline .wr{border-bottom:1.2px solid #8f8777;height:19px}
.moments{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.moment{display:flex;gap:9px;align-items:flex-start;border:1.5px solid #d6cfc0;border-radius:12px;padding:8px 10px;background:#fff;break-inside:avoid}
.moment svg{flex:none;width:40px;height:40px}
.try{margin-top:3px;font-size:.85em;color:#0b6e6a;font-weight:700}
.try .es{font-weight:500;color:#4f5b66}
.srow{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px dashed #d6cfc0;break-inside:avoid}
.srow:last-child{border-bottom:0}
.srow svg{flex:none;width:42px;height:42px}
.srow .ask{font-weight:700;color:#17324d}
.srow .ask .es{font-weight:500;color:#2f4252}
.listen{margin-top:3px;font-size:.88em;color:#0b6e6a}
.listen b{color:#0b6e6a}
.listen .es{color:#4f5b66}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.list{margin:0;padding:0;list-style:none;display:grid;gap:6px}
.list li{display:flex;gap:8px;align-items:flex-start;break-inside:avoid}
.dot{flex:none;width:7px;height:7px;border-radius:50%;background:#0b6e6a;margin-top:6px}
.feel{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:8px 0 14px}
.feel div{text-align:center}
.feel svg{width:78px;height:78px;display:block;margin:0 auto 3px}
.feel .ring{width:88px;height:88px;border:2px dashed #b9b19d;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center}
.draw{border:2.5px dashed #8f8777;border-radius:16px;height:3.5in;margin:8px 0 12px;position:relative}
.draw svg{position:absolute;right:12px;bottom:10px;width:58px;height:58px;opacity:.9}
.starter{margin:0 0 10px}
.starter .wr{border-bottom:1.4px solid #8f8777;height:30px}
.starter .lbl{font-weight:700;color:#17324d}
.meet{margin:0 0 10px;break-inside:avoid}
.askcols{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
.askcol{display:grid;gap:10px}
.list2{grid-template-columns:1fr 1fr;column-gap:14px}
.fields3{grid-template-columns:1fr 1fr 1fr}
.quick{display:flex;flex-wrap:wrap;gap:6px 16px;margin:4px 0 8px;font-size:.92em}
.quick .es{font-size:.86em;color:#4f5b66}
.quick .box{display:inline-block;vertical-align:-2px}
.lbl-sm{margin-top:6px;font-size:.84em;font-weight:700;color:#17324d}
.foot{margin-top:10px;font-size:8pt;color:#4f5b66;text-align:center}
.place{display:flex;gap:8px;align-items:flex-start;break-inside:avoid}
.pdot{flex:none;width:13px;height:13px;border-radius:50%;border:1.5px solid #17324d;margin-top:2px}
.pdot.green{background:#1b7a4b}.pdot.amber{background:#f2c15b}.pdot.coral{background:#f2765a}
.place .mean{font-size:.88em;color:#2f4252}
.place .mean .es{font-size:.92em}
`;

export function renderConferenceHtml(m, { pic, gradeArt }) {
  const flow = m.flow
    .map(
      (f, i) =>
        `<div class="step"><span class="n">${i + 1}</span>${pic(f.icon)}<b>${both(f.title)}</b><div class="t">${both(f.text)}</div></div>`,
    )
    .join("");

  const field = (en, es, tall = false) =>
    `<div class="field"><div class="lbl"><span class="en">${esc(en)}</span><span class="es">${esc(es)}</span></div><div class="wr${tall ? " tall" : ""}"></div></div>`;

  const chips = m.strengths
    .map((c) => `<div class="chip"><span class="box"></span><div>${both(c)}</div></div>`)
    .join("");

  const slim = (icon, title) => `<div class="slim">${pic(icon)}<h2>${both(title)}</h2></div>`;

  const subjectCard = (s) => `<section class="card">
  <div class="sh">${pic(s.id)}<h4>${esc(s.name.en)} <span class="es" style="display:inline">· ${esc(s.name.es)}</span></h4></div>
  ${s.questions.map((q) => `<div class="q"><span class="box"></span><div>${both(q)}</div></div>`).join("")}
</section>`;
  // Two columns balanced by question count, so one tall subject never leaves a half-empty page.
  const askGrid = (list) => {
    const cols = [[], []];
    const h = [0, 0];
    for (const s of [...list].sort((a, b) => b.questions.length - a.questions.length)) {
      const i = h[0] <= h[1] ? 0 : 1;
      cols[i].push(s);
      h[i] += s.questions.length + 1.5;
    }
    const col = (c) =>
      `<div class="askcol">${list
        .filter((s) => c.includes(s))
        .map(subjectCard)
        .join("")}</div>`;
    return `<div class="askcols">${col(cols[0])}${col(cols[1])}</div>`;
  };
  const phrasesCard = `<div class="card tint-teal" style="margin-top:10px"><div class="h3" style="margin-top:0">Phrases you can point to during the meeting <span class="es" style="display:inline">· Frases para señalar durante la reunión</span></div><ul class="list list2">${m.phrases.map((p) => `<li><span class="dot"></span><div>${both(p)}</div></li>`).join("")}</ul></div>`;
  const ownQuestions = `<div class="card" style="margin-top:10px"><h4 style="margin:0 0 2px;color:#17324d">My own questions <span class="es" style="display:inline">· Mis propias preguntas</span></h4><div class="field"><div class="wr tall" style="height:70px;background:repeating-linear-gradient(transparent 0 22px,#cfc8b7 22px 23px)"></div></div></div>`;

  const quickRow = `<div class="quick">${m.quickAnswers.map((a) => `<span><span class="box"></span> ${esc(a.en)} <span class="es" style="display:inline">· ${esc(a.es)}</span></span>`).join("")}</div>`;
  const teacherBox = `<section class="card meet">
  <div class="fields fields3">${field("Teacher", "Maestro(a)")}${field("Subject or role", "Materia o función")}${m.cues.map((c) => field(c.en, c.es)).join("")}</div>
  <div class="lbl-sm">${both({ en: "How is my child doing?", es: "¿Cómo le va a mi hijo(a)?" })}</div>${quickRow}
</section>`;
  const moments = (list) =>
    `<div class="moments${list.length % 2 ? " one" : ""}">${list
      .map(
        (q) =>
          `<div class="moment">${pic(q.icon)}<div><div class="ask">${both(q.ask)}</div>${
            q.try
              ? `<div class="try">${esc(m.labels.try.en)} <span style="font-weight:500;color:#1f2d3a">${esc(q.try.en)}</span><span class="es">${esc(m.labels.try.es)} ${esc(q.try.es)}</span></div>`
              : ""
          }</div></div>`,
      )
      .join("")}</div>`;

  const talkRow = (t) => {
    const s = m.subjects.find((x) => x.id === t.subject);
    return `<div class="srow">${pic(t.subject)}<div><div class="ask"><span style="color:#0b6e6a;font-size:.82em;text-transform:uppercase;letter-spacing:.04em">${esc(s.name.en)} · ${esc(s.name.es)}</span>${both(t.ask)}</div><div class="listen"><b>${esc(m.labels.listen.en)}</b> ${esc(t.listen.en)}<span class="es"><b>${esc(m.labels.listen.es)}</b> ${esc(t.listen.es)}</span></div></div></div>`;
  };
  // Scores and grades: write the i-Ready placements and the class grade, read what they mean, pick questions.
  const placeBoxes = [...PLACEMENTS, NOT_SURE]
    .map(
      (p) =>
        `<span><span class="box"></span> ${p.tone ? `<span class="pdot ${p.tone}" style="display:inline-block;width:9px;height:9px;margin:0 2px -1px 0"></span>` : ""}${esc(p.en)} <span class="es" style="display:inline">· ${esc(p.es)}</span></span>`,
    )
    .join("");
  const scoreCard = (
    sub,
  ) => `<section class="card"><h4 style="margin:0 0 4px;color:#17324d">${esc(sub.en)} <span class="es" style="display:inline">· ${esc(sub.es)}</span></h4>
  <div class="quick" style="display:grid;gap:1px;margin:2px 0 4px">${placeBoxes}</div><div class="field"><div class="lbl" style="min-height:0">${esc(SC.score.en)} <span class="es" style="display:inline">· ${esc(SC.score.es)}</span></div><div class="wr" style="height:20px"></div></div></section>`;
  // A touch smaller type than the other pages so the whole score page stays on one sheet.
  const scoresPage = `<section class="page" style="font-size:9.3pt">
  ${slim("star", SC.title)}
  <div class="hint" style="padding:4px 10px;margin-bottom:8px">${both(SC.hint)}</div>
  <div class="grid2">${SCORE_SUBJECTS.map(scoreCard).join("")}</div>
  <div class="fields" style="grid-template-columns:1fr;margin-top:6px">${field(SC.classGrade.en, SC.classGrade.es)}</div>
  <div class="card tint-teal" style="margin-top:10px"><div class="h3" style="margin-top:0">${esc(SC.meaningTitle.en)} <span class="es" style="display:inline">· ${esc(SC.meaningTitle.es)}</span></div>
    <div class="quick" style="margin:0 0 4px">${SC.legend.map((l) => `<span><span class="pdot ${l.tone}" style="display:inline-block;width:11px;height:11px;margin:0 3px -2px 0"></span><b>${esc(l.en)}</b> <span class="es" style="display:inline">· ${esc(l.es)}</span></span>`).join("")}</div>
    <ul class="list list2" style="margin-top:4px;font-size:.86em;gap:3px 14px">${SC.facts.map((f) => `<li><span class="dot"></span><div>${both(f)}</div></li>`).join("")}</ul>
  </div>
  <div class="h3">${esc(SC.questionsTitle.en)} <span class="es" style="display:inline">· ${esc(SC.questionsTitle.es)}</span></div>
  <div class="chips">${SC.questions.map((q) => `<div class="chip"><span class="box"></span><div>${both(q)}</div></div>`).join("")}</div>
  <div class="fields" style="grid-template-columns:1fr;margin-top:6px">${field(SC.teacherSaid.en, SC.teacherSaid.es)}</div>
</section>`;
  const talkSplit = Math.ceil(m.talk.subjects.length / 2);

  const feelRow = (ring) =>
    `<div class="feel">${m.feelings
      .map(
        (f) =>
          `<div>${ring ? `<div class="ring">${pic(`face-${f.id}`)}</div>` : pic(`face-${f.id}`)}<b>${esc(f.en)}</b><span class="es">${esc(f.es)}</span></div>`,
      )
      .join("")}</div>`;

  const childBody = m.child.draw
    ? `<div class="h3">${both(m.child.draw)}</div><div class="draw">${pic("pencil")}</div>`
    : "";
  const starters = m.child.starters
    .map(
      (s) =>
        `<div class="starter"><div class="lbl">${esc(s.en)} <span class="es" style="display:inline;font-weight:500">${esc(s.es)}</span></div><div class="wr"></div></div>`,
    )
    .join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(m.title.en)} · ${esc(m.grade.short)}</title><style>${CSS}</style></head>
<body class="${m.early ? "early" : "upper"}">

<section class="page">
  <header class="banner"><div class="txt"><p class="kick">The Language Page · Family Resources</p><h1>${esc(m.title.en)}</h1><p class="h1es">${esc(m.title.es)}</p><span class="badge">${esc(m.grade.label.en)} · ${esc(m.grade.label.es)}</span></div><div class="qr">${qrSvg(siteUrl(`/access-guide/families/conference-guide/?grade=${m.grade.id}`), { label: "QR code for the online conference kit", size: 92 })}<span class="en">Scan for the online kit</span><span class="es">Escanee para el kit en línea</span></div><img src="${gradeArt}" alt=""></header>
  <div class="h3">Your conference in 4 steps <span class="es" style="display:inline">· Su conferencia en 4 pasos</span></div>
  <div class="steps">${flow}</div>
  <div class="h3">Conference details <span class="es" style="display:inline">· Datos de la conferencia</span></div>
  <div class="fields">${field("Child's first name or nickname (optional)", "Nombre o apodo (opcional)")}${field("Teacher(s)", "Maestro(s)")}${field("Date & time", "Fecha y hora")}${field("Free interpreter needed? Which language?", "¿Necesita intérprete gratuito? ¿Qué idioma?")}</div>
  <div class="h3">What makes my child shine <span class="es" style="display:inline">· Lo que hace brillar a mi hijo o hija</span></div>
  <div class="chips">${chips}</div>
  <div class="fields" style="margin-top:8px">${field("What works well at home / interests", "Qué funciona bien en casa / intereses", true)}${field("My #1 goal or question today", "Mi meta o pregunta #1 hoy", true)}</div>
</section>

${scoresPage}

<section class="page">
  ${slim("share", { en: "Ask the teacher", es: "Pregunte al maestro" })}
  <div class="hint">${both({ en: "Check 3 to 5 questions that matter most. You do not need to ask them all.", es: "Marque de 3 a 5 preguntas que más le importen. No necesita hacerlas todas." })}</div>
  ${askGrid(m.subjects.slice(0, 3))}
</section>

<section class="page">
  ${slim("share", { en: "Ask the teacher (continued)", es: "Pregunte al maestro (continuación)" })}
  ${askGrid(m.subjects.slice(3))}${ownQuestions}
</section>

<section class="page">
  ${slim("pencil", { en: "Notes at the meeting", es: "Notas en la reunión" })}
  <div class="hint">${both({ en: "One box per teacher. Check a quick answer and write a few words.", es: "Un recuadro por maestro. Marque una respuesta rápida y escriba unas palabras." })}</div>
  ${[0, 1].map(() => teacherBox).join("")}${phrasesCard}
</section>

<section class="page">
  ${slim("faces", m.labels.title)}
  <div class="hint">${both(m.talk.intro)}</div>
  <div class="h3">${both(m.labels.before)}</div>${moments(m.talk.before)}
  <div class="h3">${both(m.labels.subjects)}</div>${m.talk.subjects.slice(0, talkSplit).map(talkRow).join("")}
</section>

<section class="page">
  ${slim("faces", { en: `${m.labels.title.en} (continued)`, es: `${m.labels.title.es} (continuación)` })}
  ${m.talk.subjects.slice(talkSplit).map(talkRow).join("")}
  <div class="h3">${both(m.labels.after)}</div>${moments(m.talk.after)}
</section>

<section class="page">
  ${slim("plan", { en: "Our plan", es: "Nuestro plan" })}
  <div class="h3">Fill out together before you leave <span class="es" style="display:inline">· Llenen juntos antes de salir</span></div>
  <div class="fields">${field("1 thing the school or teacher will do", "1 cosa que hará la escuela o el maestro", true)}${field("1 simple thing we will try at home (10 min)", "1 cosa sencilla que probaremos en casa (10 min)", true)}${field("Best way to stay in touch", "Mejor forma de comunicarnos")}${field("Follow-up date", "Fecha de seguimiento")}</div>
  <div class="card tint-amber" style="margin-top:12px"><div class="h3" style="margin-top:0">What to bring <span class="es" style="display:inline">· Qué llevar</span></div><ul class="list">${m.bring.map((b) => `<li><span class="box"></span><div>${both(b)}</div></li>`).join("")}</ul></div>
  <div class="card" style="margin-top:10px"><div class="h3" style="margin-top:0">Your rights <span class="es" style="display:inline">· Sus derechos</span></div><ul class="list rights">${m.rights.map((r) => `<li><span class="dot"></span><div>${both(r.title)}</div></li>`).join("")}</ul><div class="foot" style="text-align:left">thelanguagepage.com/access-guide/families/resources/</div></div>
  <div class="h3">More notes <span class="es" style="display:inline">· Más notas</span></div>
  <div class="field"><div class="wr tall" style="height:120px;background:repeating-linear-gradient(transparent 0 27px,#cfc8b7 27px 28px)"></div></div>
</section>

<section class="page">
  ${slim("star", m.child.title)}
  <div class="hint">${both(m.child.intro)}</div>
  <div class="h3">${both(m.child.feelingAsk)}</div>${feelRow(true)}
  ${childBody}${starters}
  <div class="foot">Free, original family resource from <strong>thelanguagepage.com</strong> · Spanish is a draft awaiting native-speaker review · Not affiliated with WIDA.</div>
</section>
</body></html>`;
}
