// A skill room (one domain, one level): ONE "Start here" button, a three-step path (Warm up, Main, Stretch), the
// level's skills as a numbered list (first unfinished one open), and everything else folded under "More".
import { crumbsHTML, ringHTML } from "../components.js";
import { bandDomains, loadDomain, ordered } from "../content.js";
import { activityStatus } from "../practice-plan.js";
import { loadRecord } from "../store.js";
import { i18nFor } from "../i18n.js";
import { BASE, DOMAIN_META, TIERS, bandLabel, ensureStylesheet, html, icon, raw, tierFor } from "../util.js";
import { bandLabelEs, isEarlyBand } from "../bands.js";
import { GAMES } from "../games/registry.js";
import { activeGradeFocus, byGradeFocus, gradesLabel } from "../grade-focus.js";
import { gradeFocusHTML } from "../grade-focus-ui.js";
import { downloadMenuHTML, onDownloadClick } from "../download/menu.js";
import { readAudience } from "../audience.js";
import { CONTEXT_BANDS, pathToday } from "../room/studio.js";
import { mountCelebration, unmountCelebration } from "../room/motion.js";

// Context Lab entry per room (src/views/domain-lab.js).
const CONTEXT_LAB_DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
const CONTEXT_LAB_COPY = {
  Listening: ["Watch a school scene. Listen to what people say.", "Mira una escena de la escuela. Escucha lo que dicen las personas."],
  Speaking: ["Talk with a partner. Take turns. Record yourself on this device.", "Habla con un compañero. Tomen turnos. Grábate en este dispositivo."],
  Reading: ["Read a text. Then make a picture of the steps, the timeline, or the cause and effect.", "Lee un texto. Luego haz un dibujo de los pasos, la línea de tiempo o la causa y el efecto."],
  Writing: ["Plan with Writing Revolution moves, then write your own sentences and paragraphs.", "Planea con estrategias de Writing Revolution y escribe tus propias oraciones y párrafos."],
};

const TYPE_LABEL = {
  multipleChoice: "Choose",
  multiSelect: "Choose all",
  sort: "Sort",
  order: "Put in order",
  cloze: "Fill in",
  hotText: "Find evidence",
  constructed: "Your answer",
  worksheet: "Printable",
};

const TYPE_LABEL_ES = {
  multipleChoice: "Elige",
  multiSelect: "Elige todas",
  sort: "Clasifica",
  order: "Ordena",
  cloze: "Completa",
  hotText: "Busca evidencia",
  constructed: "Tu respuesta",
  worksheet: "Para imprimir",
};
/** Spanish room names; the English names live in DOMAIN_META. */
export const ROOM_ES = {
  Listening: "Práctica de escuchar",
  Reading: "Práctica de leer",
  Speaking: "Práctica de hablar",
  Writing: "Práctica de escribir",
  "Model-Test": "Preguntas de prueba modelo",
};
const bandEs = (band) => bandLabelEs(band);

export function activityHref(domain, level, id) {
  if (domain === "Model-Test") {
    const [cluster, band, lv] = level.split("-");
    return `${BASE}/Model-Test/${cluster}-${band}/${lv}/${id}`;
  }
  return `${BASE}/${domain}/${level}/${id}`;
}
export function roomHref(domain, level) {
  if (domain === "Model-Test") {
    const [cluster, band, lv] = level.split("-");
    return `${BASE}/Model-Test/${cluster}-${band}/${lv}`;
  }
  return `${BASE}/${domain}/${level}`;
}

const STEP_KICKER = {
  warm: ["Warm up", "Calentamiento"],
  main: ["Main", "Principal"],
  stretch: ["Stretch", "Reto"],
};

/** The three steps for today, plain and numbered. The first one not done carries the "Start here" badge. */
function pathHTML({ T, S, steps, now, domain, level, meta }) {
  const item = (s, i) => {
    const a = s.activity;
    const href = a ? activityHref(domain, level, a.id) : s.href;
    const title = a ? a.title : T(`Context Lab: ${meta.name}`, `Laboratorio en contexto: ${(meta.es || meta.name).toLowerCase()}`);
    const note = a
      ? s.done
        ? T("Done. You can do it again.", "Hecha. Puedes repetirla.")
        : a.time || ""
      : T("A school scene to try", "Una escena de la escuela para probar");
    const here = s === now;
    return html`<li class="rm-step${s.done ? " is-done" : ""}${here ? " is-now" : ""}">
      <a class="rm-step-link" href="${href}"${here ? raw(' aria-current="step"') : ""}>
        <span class="rm-n" aria-hidden="true">${s.done ? icon("check") : i + 1}</span>
        <span class="rm-step-text"
          ><span class="rm-kicker">${T(...STEP_KICKER[s.kind])}${here ? html` · <strong>${T("Start here", "Empieza aquí")}</strong>` : ""}</span
          ><span class="rm-step-title">${title}</span
          >${note ? html`<span class="rm-step-note">${note}</span>` : ""}${s.done ? html`<span class="visually-hidden">${T("(done)", "(hecha)")}</span>` : ""}</span
        >${icon("arrow-right")}
      </a>
    </li>`;
  };
  return html`<ol class="rm-steps" aria-label="${S("Your three steps", "Tus tres pasos")}">${steps.map(item)}</ol>`;
}

/** The compact support-level picker: three big links, no explainer. */
function tierRowHTML({ T, S, domain, level }) {
  return html`<nav class="rm-tiers" aria-label="${S("Choose your practice support", "Elige tu apoyo de práctica")}">
    <span class="rm-opt-label" aria-hidden="true">${T("Support", "Apoyo")}</span>
    ${Object.keys(TIERS).map(
      (k) => html`<a class="rm-tier${k === level ? " is-current" : ""}" href="${roomHref(domain, k)}"${k === level ? raw(' aria-current="page"') : ""}>${T(TIERS[k].name, TIERS[k].es)}</a>`,
    )}
  </nav>`;
}

export async function render(ctx) {
  void ensureStylesheet("room-studio.css");
  const { domain } = ctx.route;
  const band = ctx.band;
  const I = i18nFor(ctx);
  const { T, S } = I;
  const domains = await bandDomains(band);
  if (!domains[domain])
    return {
      title: S(domain, DOMAIN_META[domain]?.es),
      html: html`<section class="panel">
        <h1 tabindex="-1">${T(domain, DOMAIN_META[domain]?.es)}</h1>
        <p>${T(`This skill is not available for ${bandLabel(band)} yet.`, `Esta destreza aún no está disponible para ${bandEs(band).toLowerCase()}.`)}</p>
        <p><a class="btn" href="${BASE}/">${T("Back to the lab", "Volver al laboratorio")}</a></p>
      </section>`,
    };
  const levels = domains[domain].levels;
  let level = ctx.route.level;
  if (!levels[level]) level = tierFor(ctx, domain, levels);
  else if (domain !== "Model-Test" && ctx.prefs.tiers?.[domain] !== level)
    ctx.setPrefs({ tiers: { ...ctx.prefs.tiers, [domain]: level } });
  const data = await loadDomain(band, domain);
  const L = data.levels[level];
  const record = loadRecord(band, domain, level);
  const done = new Set(record.complete);
  const all = ordered(L);
  // Grades 6-8 only: a Grade 6, 7 or 8 focus lists the activities written for it plus the ones that suit every grade.
  const focus = activeGradeFocus(ctx.prefs, band);
  const list = byGradeFocus(all, focus);
  const next = list.find((a) => !done.has(a.id)) || list[0] || all[0];
  const meta = DOMAIN_META[domain];
  const tier = TIERS[level];
  const doneCount = list.filter((a) => done.has(a.id)).length;
  const byId = new Map(list.map((a) => [a.id, a]));
  const cats = (L.categories || []).length
    ? L.categories
    : [{ id: "all", title: "All activities", es: "Todas las actividades", activityIds: list.map((a) => a.id) }];
  const listed = new Set(cats.flatMap((c) => c.activityIds));
  const extra = list.filter((a) => !listed.has(a.id));
  if (extra.length)
    cats.push({ id: "more", title: "More practice", es: "Más práctica", activityIds: extra.map((a) => a.id) });
  // A focus can empty a skill: leave it out rather than show "0 of 0".
  const skills = (focus ? cats.filter((c) => c.activityIds.some((id) => byId.has(id))) : cats).map((c) => {
    const acts = c.activityIds.map((id) => byId.get(id)).filter(Boolean);
    return { c, acts, n: acts.filter((a) => done.has(a.id)).length };
  });
  const openIdx = Math.max(0, skills.findIndex((k) => k.n < k.acts.length));

  const packetBase = `${band === "3-5" ? "g3-5-" : ""}${domain}-${level}`.replace(/\s+/g, "");
  // K–3 bands print their writing from each activity and have their own games on the early home.
  const skillGames = GAMES.filter((game) => game.obj[band] && game.skills.includes(domain)).slice(0, 3);
  const isTeacher = readAudience() === "teacher";
  const hasPath = CONTEXT_LAB_DOMAINS.includes(domain);
  const labHref = `${BASE}/domain-lab/${domain}?grades=${band}`;
  const steps = hasPath
    ? pathToday({ list, isDone: (id) => done.has(id), main: next, stretch: CONTEXT_BANDS.includes(band) ? labHref : null })
    : [];
  const now = steps.find((s) => !s.done) || steps.find((s) => s.kind === "main");
  const startAct = now?.activity || next;
  const startHref = now && !now.activity ? now.href : activityHref(domain, level, startAct.id);
  const startTitle = now && !now.activity ? T(`Context Lab: ${meta.name}`, `Laboratorio en contexto: ${(meta.es || meta.name).toLowerCase()}`) : startAct.title;
  const roomName = T(meta.room, ROOM_ES[domain]);

  const row = (a) => {
    const savedStatus = activityStatus(record, a.id);
    const status = savedStatus === "done" ? "done" : savedStatus === "new" ? "new" : "tried";
    return html`<li class="act-row is-${status}">
      <a class="act-main-link" href="${activityHref(domain, level, a.id)}">
        <span class="act-status" aria-hidden="true">${status === "done" ? icon("check") : status === "tried" ? icon("pin") : ""}</span>
        <span class="act-glyph" aria-hidden="true">${icon(meta.icon)}</span>
        <span class="act-title">${a.title}</span>
        <span class="act-meta">${TYPE_LABEL[a.type] ? html`<span class="act-type">${T(TYPE_LABEL[a.type], TYPE_LABEL_ES[a.type])}</span> ` : ""}${a.time ? html`<span class="act-time">${a.time}</span> ` : ""}${band === "6-8" && gradesLabel(a.grades) ? html`<span class="act-grade">${T(...gradesLabel(a.grades))}</span>` : ""}</span>
        <span class="visually-hidden"
          >${status === "done" ? T("(done)", "(hecha)") : status === "tried" ? T("(started)", "(empezada)") : ""}</span
        >
      </a>
      ${isTeacher ? html`<a class="teacher-experience-link" href="${BASE}/teacher-experience/${encodeURIComponent(a.id)}?grades=${band}&domain=${domain}" aria-label="${S(`Teach + create: ${a.title}`, `Enseñar + crear: ${a.title}`)}">${T("Teach + create", "Enseñar + crear")} <span aria-hidden="true">↗</span></a>` : ""}
    </li>`;
  };

  const skill = ({ c, acts, n }, idx) => {
    const name = c.es ? T(c.title, c.es) : c.title;
    const first = acts.find((a) => !done.has(a.id)) || acts[0];
    const state = n === acts.length ? "done" : n ? "going" : "new";
    const verb = state === "done" ? T("Do again", "Repetir") : state === "going" ? T("Continue", "Continuar") : T("Start", "Empezar");
    return html`<li class="rm-skill is-${state}" style="--done:${acts.length ? n / acts.length : 0}">
      <div class="rm-skill-row">
        <span class="rm-n" aria-hidden="true">${state === "done" ? icon("check") : idx + 1}</span>
        <div class="rm-skill-text">
          <h3 class="rm-skill-name">${name}</h3>
          <p class="rm-skill-count">${T(`${n} of ${acts.length} done`, `${n} de ${acts.length} hechas`)}</p>
        </div>
        <a class="btn rm-skill-go" href="${activityHref(domain, level, first.id)}">${verb}<span class="visually-hidden">: ${name}</span></a>
      </div>
      <details class="rm-skill-acts" ${idx === openIdx ? "open" : ""}>
        <summary>${T("See the activities", "Ver las actividades")}</summary>
        ${c.desc ? html`<p class="strand-desc">${c.desc}</p>` : ""}
        <ol class="act-list">
          ${acts.map(row)}
        </ol>
      </details>
    </li>`;
  };

  const more = html`<details class="rm-more">
    <summary>${T(`More for ${meta.name}`, `Más para ${(meta.es || meta.name).toLowerCase()}`)}</summary>
    <div class="rm-more-body">
      ${CONTEXT_LAB_DOMAINS.includes(domain) ? html`<section class="aside-card context-lab-entry"><h2>${T("Practice in context", "Practica en contexto")}</h2><p>${T(CONTEXT_LAB_COPY[domain][0], CONTEXT_LAB_COPY[domain][1])}</p><a class="btn" href="${BASE}/domain-lab/${domain}">${T("Open the Context Lab", "Abrir el Laboratorio en contexto")}</a></section>` : ""}
      ${domain === "Listening" ? html`<section class="aside-card listening-clue-entry"><h2>${T("Listen for the Clue", "Escucha la pista")}</h2><p>${T("Listen to a short text. Answer a question. Then find the words that helped you.", "Escucha un texto corto. Responde una pregunta. Luego busca las palabras que te ayudaron.")}</p><a class="btn" href="${BASE}/listen-for-clue">${T("Start clue rounds", "Empezar las rondas de pistas")}</a></section>` : ""}
      ${skillGames.length ? html`<section class="aside-card room-games" aria-labelledby="roomGamesTitle"><h2 id="roomGamesTitle">${T(`Games for ${domain}`, `Juegos para ${ROOM_ES[domain] || meta.room}`)}</h2><p>${T("Practice this skill with a short language game.", "Practica esta destreza con un juego breve de lenguaje.")}</p><div class="room-games-list">${skillGames.map((game) => html`<a class="btn" href="${BASE}/games/${game.id}?grades=${band}">${T(game.title[0], game.title[1])}${icon("arrow-right")}</a>`)}</div></section>` : ""}
      <section class="aside-card">
        <h2>${icon("library")} ${T("Build a practice set", "Crea un conjunto de práctica")}</h2>
        <p class="fine">${T("Search every activity and choose your own set.", "Busca entre todas las actividades y elige tu propio conjunto.")}</p>
        <a class="btn" href="${BASE}/library?grades=${band}&domain=${domain}&level=${level}">${T("Search activities", "Buscar actividades")}${icon("arrow-right")}</a>
      </section>
      ${downloadMenuHTML(ctx, "room", { band, domain, level, ids: list.map((a) => a.id) })}
      ${isEarlyBand(band) ? "" : html`<section class="aside-card packet-downloads" aria-labelledby="packetHeading">
        <h2 id="packetHeading">${icon("print")} ${T("Take this practice to paper", "Lleva esta práctica al papel")}</h2>
        <p class="fine">${T(`Illustrated activities, clear directions, and room to respond. Student edition · ${bandLabel(band)}.`, `Actividades ilustradas, instrucciones claras y espacio para responder. Edición para estudiantes · ${bandEs(band)}.`)}</p>
        <div class="row-actions"><a class="btn" href="${BASE}/printables/${packetBase}.html">${T("Preview & print", "Vista previa e imprimir")}</a><a class="btn" href="${BASE}/printables/${packetBase}.docx" download>${T("Download Word packet", "Descargar paquete en Word")}</a></div>
      </section>`}
    </div>
  </details>`;

  return {
    title: S(`${meta.room} · ${tier?.name || level}`, `${ROOM_ES[domain] || meta.room} · ${tier?.es || level}`),
    html: html`${crumbsHTML([
        [S("Home", "Inicio"), `${BASE}/`],
        [S("Students", "Estudiantes"), `${BASE}/students?grades=${band}`],
        [S(meta.room, ROOM_ES[domain]), null],
      ])}
      <div class="rm d-${domain.toLowerCase()}">
        <header class="rm-head">
          <div class="rm-head-copy">
            <p class="eyebrow">${T(`${bandLabel(band)}${tier ? ` · ${tier.name} support` : ""}`, `${bandEs(band)}${tier ? ` · apoyo: ${tier.es}` : ""}`)}</p>
            <h1 tabindex="-1"><span class="rm-ico" aria-hidden="true">${icon(meta.icon)}</span>${roomName}</h1>
          </div>
          <div class="room-hero-progress" data-ring-key="${band}|${domain}|${level}|${focus || ""}" data-ring-done="${doneCount}">
            ${ringHTML(doneCount, list.length, { size: 64, label: S(`${doneCount} of ${list.length} done`, `${doneCount} de ${list.length} hechas`) })}
            <p><strong>${T(`${doneCount} of ${list.length}`, `${doneCount} de ${list.length}`)}</strong><span>${T("activities done", "actividades hechas")}</span></p>
            <span class="ring-cheer" data-ring-cheer role="status" hidden></span>
          </div>
        </header>
        ${["Listening", "Reading"].includes(domain) ? html`<details class="helpers"><summary>${T("Optional tools while you practice", "Herramientas opcionales para practicar")}</summary><div class="helper-body"><p>${T("Open an activity to use Pictures, Plan, Draw, Words, or Notes. Choose the tools that help you. Your notes and drawings stay on this device.", "Abre una actividad para usar Imágenes, Plan, Dibujar, Palabras o Notas. Elige las herramientas que te ayuden. Tus notas y dibujos se quedan en este dispositivo.")}</p></div></details>` : ""}
        <section class="rm-start" aria-labelledby="rmStartTitle">
          <h2 id="rmStartTitle" class="visually-hidden">${T("Start here", "Empieza aquí")}</h2>
          <a class="btn btn-primary btn-big btn-next rm-go" href="${startHref}">
            <span class="btn-kicker">${doneCount ? T("Keep going", "Sigue adelante") : T("Start here", "Empieza aquí")}</span><span class="next-title">${startTitle}</span>${icon("arrow-right")}
          </a>
          ${steps.length ? pathHTML({ T, S, steps, now, domain, level, meta }) : ""}
        </section>
        ${domain !== "Model-Test" ? html`<div class="rm-options">
          ${tierRowHTML({ T, S, domain, level })}
          ${band === "6-8" ? gradeFocusHTML(I, focus, { note: Boolean(focus) }) : ""}
        </div>` : ""}
        ${domain === "Writing" ? grammarCardHTML(T, band) : ""}
        <section class="rm-skills" aria-labelledby="rmSkillsTitle">
          <h2 id="rmSkillsTitle">${T("All skills, in order", "Todas las destrezas, en orden")}</h2>
          <ol class="rm-skill-list">
            ${skills.map(skill)}
          </ol>
        </section>
        ${L.info?.canDo?.length
          ? html`<details class="rm-goals">
              <summary>${icon("flag")} ${T("“I can…” goals", "Metas “Yo puedo…”")}</summary>
              <ul>
                ${L.info.canDo.map((c) => html`<li>${c}</li>`)}
              </ul>
            </details>`
          : ""}
        ${more}
      </div>`,
  };
}

/** The K-8 grammar program (src/grammar/) has its own card in the Writing room, for every grade. */
const grammarCardHTML = (T, band) => html`<section class="rm-grammar" aria-labelledby="rmGrammarTitle">
  <p class="rm-grammar-art" aria-hidden="true"><span class="is-n">${T("noun", "sustantivo")}</span><span class="is-v">${T("verb", "verbo")}</span><span class="is-a">${T("adjective", "adjetivo")}</span></p>
  <div>
    <h2 id="rmGrammarTitle">${T("Grammar", "Gramática")}</h2>
    <p>${T("Eight short lessons for your grade. See how a sentence works. Practice it. Then write your own.", "Ocho lecciones cortas para tu grado. Mira cómo funciona una oración. Practícala. Luego escribe la tuya.")}</p>
  </div>
  <a class="btn btn-primary" href="${BASE}/grammar?grades=${band}">${T("Open grammar", "Abrir gramática")} ${icon("arrow-right")}</a>
</section>`;

/** The ring celebration (src/room/motion.js) after progress goes up during this visit. */
export function mount(root, ctx) {
  const { S } = i18nFor(ctx);
  mountCelebration(root, {
    cheerText: (n) => S(`+${n} done! Nice work.`, `¡+${n} ${n === 1 ? "hecha" : "hechas"}! Buen trabajo.`),
  });
}
export const unmount = () => unmountCelebration();

/** Room downloads (src/download/menu.js): the zip button, its progress line and Cancel. */
export const onClick = (e, ctx) => onDownloadClick(e, ctx);
