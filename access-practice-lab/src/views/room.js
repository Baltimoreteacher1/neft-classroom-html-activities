// A skill room (one domain, one level): a big "Next activity" button, the
// level's skill strands as a folded list, and a tier picker. Replaces the old
// wall of 28 cards.
import { crumbsHTML, ringHTML, tierPickerHTML } from "../components.js";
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
import { CONTEXT_BANDS, compassTiles, constellation, pathToday } from "../room/studio.js";
import { dioramaMarkup } from "../room/diorama.js";
import { mountStudio, unmountStudio } from "../room/motion.js";
import { hydrateStudioWorkbenches, studioEmblemString, studioWorkbenchString, sweepStudioWorkbenches } from "../domain-studios/stage-3d.js";

// Context Lab entry per room (src/views/domain-lab.js).
const CONTEXT_LAB_DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
const CONTEXT_LAB_COPY = {
  Listening: ["Watch a school scene and listen: announcements, science demos, directions and group talk.", "Mira una escena de la escuela y escucha: anuncios, demostraciones, instrucciones y trabajo en grupo."],
  Speaking: ["Talk with a partner, turn by turn, and record yourself on this device.", "Habla con un compañero, turno por turno, y grábate en este dispositivo."],
  Reading: ["Read a text, then build a process diagram, timeline or cause-and-effect chain from it.", "Lee un texto y construye con él un diagrama de proceso, una línea de tiempo o una cadena de causa y efecto."],
  Writing: ["Plan with Writing Revolution moves, then write your own sentences and paragraphs.", "Planea con estrategias de Writing Revolution y escribe tus propias oraciones y párrafos."],
};

/** Each skill room is one of the four language studios (the same names as the home portals). */
const STUDIO_NAME = {
  Listening: ["The Sound Studio", "El estudio del sonido"],
  Reading: ["The Reading Atelier", "El taller de lectura"],
  Speaking: ["The Expression Studio", "El estudio de expresión"],
  Writing: ["The Composition Studio", "El estudio de composición"],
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
const KEY_USES = [
  ["Narrate", "narrar"],
  ["Inform", "informar"],
  ["Explain", "explicar"],
  ["Argue", "argumentar"],
];
const STAR = "M0-11L3.2-3.6 11-3.4 4.9 1.6 7 9.4 0 4.9-7 9.4-4.9 1.6-11-3.4-3.2-3.6Z";

/** "Your path today": Warm up, Main, Stretch. Steps come from the room's real activity list (src/room/studio.js). */
function pathHTML({ T, steps, domain, level, meta }) {
  const step = (s, i) => {
    const a = s.activity;
    const href = a ? activityHref(domain, level, a.id) : s.href;
    const title = a ? a.title : T(`Context Lab: ${meta.name}`, `Laboratorio en contexto: ${(meta.es || meta.name).toLowerCase()}`);
    const note =
      s.kind === "warm"
        ? s.review
          ? T("Replay one you finished", "Repite una que ya terminaste")
          : T("A quick one to get started", "Una corta para empezar")
        : s.kind === "main"
          ? s.done
            ? T("Done. You can try it again.", "Hecha. Puedes intentarla otra vez.")
            : T("Your next activity", "Tu próxima actividad")
          : a
            ? T("One more when you are ready", "Una más cuando quieras")
            : T("Use this skill in a school scene", "Usa esta destreza en una escena de la escuela");
    return html`<li class="path-step is-${s.kind}${s.done ? " is-done" : ""}">
      <a class="path-link" href="${href}">
        <span class="path-n" aria-hidden="true">${s.done ? icon("check") : i + 1}</span>
        <span class="path-text"
          ><span class="path-kicker">${T(...STEP_KICKER[s.kind])}${a?.time ? html` · <span class="path-time">${a.time}</span>` : ""}</span
          ><span class="path-title">${title}</span><span class="path-note">${note}</span
          >${s.done ? html`<span class="visually-hidden">${T("(done)", "(hecha)")}</span>` : ""}</span
        >${icon("arrow-right")}
      </a>
    </li>`;
  };
  return html`<section class="room-path d-${domain.toLowerCase()}" aria-labelledby="roomPathTitle">
    <div class="room-path-head">
      <h2 id="roomPathTitle">${T("Your path today", "Tu camino de hoy")}</h2>
      <p>${steps.length === 3 ? T("Three steps. Start with number 1.", "Tres pasos. Empieza con el número 1.") : T("Start with number 1.", "Empieza con el número 1.")}</p>
    </div>
    <ol class="path-steps">
      ${steps.map(step)}
    </ol>
  </section>`;
}

/** The skill map: one star per strand, filled as its activities are finished. The sentence carries the meaning. */
function skillMapHTML({ T, stats }) {
  const sky = constellation(stats);
  const n = sky.stars.length;
  if (n < 2) return "";
  const points = sky.stars.map((s) => `${s.x},${s.y}`).join(" ");
  const stars = sky.stars
    .map(
      (s, i) =>
        `<g class="sky-star is-${s.state}" style="--i:${i}" transform="translate(${s.x} ${s.y})"><circle class="sky-halo" r="15"/><path class="sky-shape" d="${STAR}"/></g>`,
    )
    .join("");
  return html`<div class="skill-map">
    <div class="skill-map-copy">
      <h2 class="skill-map-title">${icon("sparkle")} ${T("Your skill map", "Tu mapa de destrezas")}</h2>
      <p>
        ${T("Each star is one skill path below. It fills in as you finish its activities.", "Cada estrella es un camino de destrezas de abajo. Se llena a medida que terminas sus actividades.")}
        <strong class="skill-map-count">${T(`Lit: ${sky.lit} of ${n}`, `Encendidas: ${sky.lit} de ${n}`)}</strong>
      </p>
    </div>
    ${raw(`<svg class="skill-map-sky" viewBox="0 0 ${sky.width} ${sky.height}" aria-hidden="true" focusable="false"><polyline class="sky-path" points="${points}"/>${stars}</svg>`)}
  </div>`;
}

/** Four Studios compass: hop to the other rooms in this band; the current studio is marked, not linked. */
function compassHTML({ T, domain, band, tiles, hrefFor }) {
  const face = (t) => {
    const m = DOMAIN_META[t.domain];
    return html`<span class="compass-ico" aria-hidden="true">${icon(m.icon)}</span
      ><strong class="compass-name">${T(m.room, ROOM_ES[t.domain])}</strong
      ><span class="compass-why">${t.current ? T("You are here", "Estás aquí") : T(...t.why)}</span>`;
  };
  return html`<section class="room-compass" aria-labelledby="roomCompassTitle">
    <div class="compass-copy">
      <h2 id="roomCompassTitle">${T("Four studios, one world", "Cuatro estudios, un mundo")}</h2>
      <p>
        ${T("All four studios practice the same language uses:", "Los cuatro estudios practican los mismos usos del lenguaje:")}
        ${KEY_USES.map(([en, es]) => html`<span class="klu">${T(en, es)}</span> `)}
      </p>
      ${CONTEXT_BANDS.includes(band)
        ? html`<a class="btn compass-quest" href="${BASE}/four-domains?grades=${band}"
            >${T("Play the Four-Domain Quest", "Juega la Misión de los cuatro dominios")}${icon("arrow-right")}</a
          >`
        : ""}
    </div>
    <ul class="compass-tiles">
      ${tiles.map((t) =>
        t.current
          ? html`<li class="compass-tile d-${t.domain.toLowerCase()} is-current"><span class="compass-face" aria-current="page">${face(t)}</span></li>`
          : html`<li class="compass-tile d-${t.domain.toLowerCase()}"><a class="compass-face" href="${hrefFor(t.domain)}">${face(t)}</a></li>`,
      )}
    </ul>
    <p class="visually-hidden">${T(`You are in ${DOMAIN_META[domain].room}.`, `Estás en ${ROOM_ES[domain]}.`)}</p>
  </section>`;
}

export async function render(ctx) {
  // The studio layer (diorama, path today, skill map, compass) is used only in a skill room, so it
  // is a route stylesheet: the shell stays under its weight budget and other pages never fetch it.
  void ensureStylesheet("room-studio.css");
  void ensureStylesheet("domain-studios-3d.css");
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
  // A focus can empty a strand: leave it out rather than show "0/0".
  const strands = focus ? cats.filter((c) => c.activityIds.some((id) => byId.has(id))) : cats;

  const packetBase = `${band === "3-5" ? "g3-5-" : ""}${domain}-${level}`.replace(/\s+/g, "");
  // K–3 bands print their writing from each activity and have their own games on the early home.
  const skillGames = isEarlyBand(band) ? [] : GAMES.filter((game) => game.skills.includes(domain)).slice(0, 3);
  const isTeacher = readAudience() === "teacher";
  const isStudio = Boolean(STUDIO_NAME[domain]);
  const isDone = (id) => done.has(id);
  const stats = strands.map((c) => {
    const ids = c.activityIds.filter((id) => byId.has(id));
    return { done: ids.filter(isDone).length, total: ids.length };
  });
  const steps = isStudio
    ? pathToday({ list, isDone, main: next, stretch: CONTEXT_BANDS.includes(band) ? `${BASE}/domain-lab/${domain}?grades=${band}` : null })
    : [];
  const tiles = isStudio ? compassTiles(domain, Object.keys(domains)) : [];
  const hrefFor = (d) => `${roomHref(d, tierFor(ctx, d, domains[d].levels))}?grades=${band}`;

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
      <a class="teacher-experience-link${isTeacher ? "" : " is-student-hidden"}" href="${BASE}/teacher-experience/${encodeURIComponent(a.id)}?grades=${band}&domain=${domain}" aria-label="${S(`Teacher experience for ${a.title}`, `Experiencia docente para ${a.title}`)}">${T("Teach + create", "Enseñar + crear")} <span aria-hidden="true">↗</span></a>
    </li>`;
  };

  return {
    title: S(`${meta.room} · ${tier?.name || level}`, `${ROOM_ES[domain] || meta.room} · ${tier?.es || level}`),
    html: html`${crumbsHTML([
        [S("Home", "Inicio"), `${BASE}/`],
        [S("Students", "Estudiantes"), `${BASE}/students?grades=${band}`],
        [S(meta.room, ROOM_ES[domain]), null],
      ])}
      <section class="room-hero d-${domain.toLowerCase()}${isStudio ? " is-studio" : ""}">
        <div class="room-hero-copy">
          <p class="eyebrow">${T(`${bandLabel(band)}${tier ? ` · ${tier.name} support` : ""}`, `${bandEs(band)}${tier ? ` · apoyo: ${tier.es}` : ""}`)}</p>
          ${STUDIO_NAME[domain] ? html`<p class="room-studio visually-hidden"><span class="room-studio-mark" aria-hidden="true">${icon(meta.icon)}</span>${T(...STUDIO_NAME[domain])}</p>` : ""}
          <h1 tabindex="-1">${T(meta.room, ROOM_ES[domain])}</h1>
          <p class="lead">${L.info?.headline || L.studentGoal || data.description}</p>
          <a class="btn btn-primary btn-big btn-next" href="${activityHref(domain, level, next.id)}">
            <span class="btn-kicker">${doneCount ? T("Keep going", "Sigue adelante") : T("Start here", "Empieza aquí")}</span><span class="next-title">${next.title}</span>${icon("arrow-right")}
          </a>
        </div>
        <div class="room-hero-art">
          ${isStudio ? raw(studioEmblemString(domain, { progress: list.length ? doneCount / list.length : 0, stage: doneCount === list.length && list.length ? 3 : doneCount > 0 ? 1 : 0 })) : raw(dioramaMarkup(domain))}
          <div class="room-hero-progress" data-ring-key="${band}|${domain}|${level}|${focus || ""}" data-ring-done="${doneCount}">
            ${ringHTML(doneCount, list.length, { size: 64, label: S(`${doneCount} of ${list.length} done`, `${doneCount} de ${list.length} hechas`) })}
            <p><strong>${T(`${doneCount} of ${list.length}`, `${doneCount} de ${list.length}`)}</strong><span>${T("activities done at this level", "actividades hechas en este nivel")}</span></p>
            <span class="ring-cheer" data-ring-cheer role="status" hidden></span>
          </div>
        </div>
      </section>
      ${STUDIO_NAME[domain] ? raw(studioWorkbenchString(domain, { progress: list.length ? doneCount / list.length : 0, stage: doneCount === list.length && list.length ? 3 : doneCount > 0 ? 1 : 0 }, { i18n: I, compact: true, id: `ds3-room-${domain.toLowerCase()}` })) : ""}
      ${isStudio && steps.length ? pathHTML({ T, steps, domain, level, meta }) : ""}
      ${domain !== "Model-Test" ? html`<div class="room-options d-${domain.toLowerCase()}">
        <div>${tierPickerHTML(domain, level, (k) => roomHref(domain, k))}</div>
        ${band === "6-8" ? gradeFocusHTML(I, focus, { note: Boolean(focus) }) : ""}
      </div>` : ""}
      <div class="room-layout">
      <div class="room-main">
      ${isStudio ? skillMapHTML({ T, stats }) : ""}
      <section class="strands" aria-label="${S("All activities", "Todas las actividades")}">
        ${strands.map((c, idx) => {
          const acts = c.activityIds.map((id) => byId.get(id)).filter(Boolean);
          const n = acts.filter((a) => done.has(a.id)).length;
          return html`<details class="strand" style="--done:${acts.length ? n / acts.length : 0}" ${idx === 0 || strands.length <= 3 ? "open" : ""}>
            <summary>
              <span class="strand-title">${c.es ? T(c.title, c.es) : c.title}</span
              ><span class="strand-count">${n}/${acts.length}</span>
            </summary>
            ${c.desc ? html`<p class="strand-desc">${c.desc}</p>` : ""}
            <ol class="act-list">
              ${acts.map(row)}
            </ol>
          </details>`;
        })}
      </section>
      </div>
      <aside class="room-aside" aria-label="${S("Goals and printables", "Metas e impresiones")}">
        ${
          L.info?.canDo?.length
            ? html`<section class="aside-card">
                <h2>${icon("flag")} ${T("“I can…” goals", "Metas “Yo puedo…”")}</h2>
                <ul>
                  ${L.info.canDo.map((c) => html`<li>${c}</li>`)}
                </ul>
              </section>`
            : ""
        }
          ${CONTEXT_LAB_DOMAINS.includes(domain) ? html`<section class="panel context-lab-entry"><h2>${T("Practice in context", "Practica en contexto")}</h2><p>${T(CONTEXT_LAB_COPY[domain][0], CONTEXT_LAB_COPY[domain][1])}</p><a class="btn" href="${BASE}/domain-lab/${domain}">${T("Open the Context Lab", "Abrir el Laboratorio en contexto")}</a></section>` : ""}
          ${domain === "Listening" ? html`<section class="panel listening-clue-entry"><h2>${T("Listen for the Clue", "Escucha la pista")}</h2><p>${T("Hear a short passage, answer a question, and find the words that support your answer.", "Escucha un pasaje breve, responde una pregunta y encuentra las palabras que apoyan tu respuesta.")}</p><a class="btn" href="${BASE}/listen-for-clue">${T("Start clue rounds", "Empezar las rondas de pistas")}</a></section>` : ""}
        <details class="room-more-tools">
          <summary>${T("Printables & teacher tools", "Hojas para imprimir y herramientas docentes")}</summary>
          <div class="room-more-tools-body">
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
        </details>
      </aside>
      </div>
      ${isStudio && tiles.length > 1 ? compassHTML({ T, domain, band, tiles, hrefFor }) : ""}
      ${skillGames.length ? html`<section class="room-games" aria-labelledby="roomGamesTitle"><h2 id="roomGamesTitle">${T(`Games for ${domain}`, `Juegos para ${ROOM_ES[domain] || meta.room}`)}</h2><p>${T("Practice this skill with a short language game.", "Practica esta destreza con un juego breve de lenguaje.")}</p><div class="room-games-list">${skillGames.map((game) => html`<a class="btn" href="${BASE}/games/${game.id}?grades=${band}">${T(game.title[0], game.title[1])}${icon("arrow-right")}</a>`)}</div></section>` : ""}`,
  };
}

/** The studio's live layer (src/room/motion.js): pointer depth on the diorama and the ring celebration. */
export function mount(root, ctx) {
  hydrateStudioWorkbenches(root);
  const { S } = i18nFor(ctx);
  mountStudio(root, {
    cheerText: (n) => S(`+${n} done! Nice work.`, `¡+${n} ${n === 1 ? "hecha" : "hechas"}! Buen trabajo.`),
  });
}
export const unmount = () => { unmountStudio(); sweepStudioWorkbenches(); };

/** Room downloads (src/download/menu.js): the zip button, its progress line and Cancel. */
export const onClick = (e, ctx) => onDownloadClick(e, ctx);
