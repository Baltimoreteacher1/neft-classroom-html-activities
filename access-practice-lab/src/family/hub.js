// Family home ("Family Corner"): a simple structure for parents, many with limited English (Joel, 2026-12-08: "a
// simple, easy to use structure"). Top to bottom: title, language and one big "Practice with my child" button; the
// "5 minutes tonight" card (what to do today); "Choose what to do" (four big cards); "Talk together at home"; and one
// "More for families" list. Every other authored block (the three steps, practice by skill, the recommended session,
// the weekly challenge, talk cards, teacher note, missions, recap, tips, progress, reminders) stays whole but folded
// behind one summary line, so a parent sees a few clear choices instead of sixteen sections and repeated buttons.
// Every link goes to a family page, never a student catalog or a teacher tool.
import { bandRows, loadEsGuide, loadFamilyHelp, loadRoad, loadShared } from "../content.js";
import { langSwitchHTML } from "../i18n.js";
import { allRecords } from "../store.js";
import {
  ART,
  BASE,
  DOMAIN_META,
  bandLabel,
  html,
  icon,
  testingWindowPhase,
  todayISO,
} from "../util.js";
import {
  audioGuideHTML,
  mountAudioGuide,
  onFamilyGuideClick,
  unmountAudioGuide,
} from "./audio-guide.js";
import { weeklyChallenge } from "./engage.js";
import { kitSectionHTML } from "./kit.js";
import { challengeHTML } from "./progress.js";
import { sessionMinutes, sessionOptions, playlistHref, typicalMinutes } from "./plan.js";
import { getFamily } from "./state.js";
import { summarize } from "./summary.js";
import {
  SKILLS,
  crumbs,
  gradeSwitch,
  longDate,
  skillArt,
  skillIcon,
  skillName,
  voicesL,
} from "./ui.js";
import { award, getEngagement, saveEngagement, weekKey } from "../engagement.js";
import { familyTourHost } from "../family-tour-host.js";
import { maker } from "../brand.js";

const ATLAS = `${BASE}/pictures/atlas`;
const QUAD = html`<span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
/** Scene art that degrades: a tinted frame with fixed proportions holds the place until (or if) the picture loads. */
const sceneImg = (name, w, h, eager = false) =>
  html`<img
    src="${ATLAS}/${name}.svg"
    alt=""
    width="${w}"
    height="${h}"
    loading="${eager ? "eager" : "lazy"}"
    decoding="async"
  />`;
const STOP_ART = ["aud-family", "tool-playlist", "state-complete"];
const tipIcon = (name) => icon(name === "microphone" ? "record" : name || "info");
const promptReadHTML = (I, en, es) =>
  html`<div class="fam-prompt-audio">
    ${!I.spanish ? html`<button type="button" class="ghost small" data-say="${en}">${I.L("hub.quest.listen.en")}</button>` : ""}${I.spanish || I.bilingual ? html`<button type="button" class="ghost small" data-say-es="${es}">${I.L("hub.quest.listen.es")}</button>` : ""}
  </div>`;

function skillCards(I, rows, options, band) {
  return html`<ul class="fam-skill-cards">
    ${SKILLS.map((d) => {
      const plan = options.oneSkill[d];
      const href = plan.length
        ? playlistHref(plan, `${DOMAIN_META[d].name} practice`, band)
        : `${BASE}/family/practice?grades=${band}`;
      return html`<li class="d-${d.toLowerCase()}">
        <img src="${skillArt(d)}" alt="" width="480" height="360" loading="lazy" decoding="async" />
        <div class="fam-two">
          <h3>${skillName(I, d)}</h3>
          <p>${I.L(`hub.skill.${d}`)}</p>
          <p class="fine">${I.L("hub.skill.time", { min: typicalMinutes(rows, d) })}</p>
          <a class="btn btn-room" href="${href}"
            >${I.L("hub.skill.start")}<span class="visually-hidden"> ${skillName(I, d)}</span
            >${icon("arrow-right")}</a
          >
        </div>
      </li>`;
    })}
  </ul>`;
}

function progressPreview(I, summary, band) {
  if (!summary.hasWork) return html`<p>${I.L("hub.progress.empty")}</p>`;
  return html`<ul class="fam-mini-stats">
      <li><strong>${summary.completed}</strong><span>${I.L("prog.counts.completed")}</span></li>
      <li><strong>${summary.dayCount}</strong><span>${I.L("prog.days")}</span></li>
      ${SKILLS.map((d) => html`<li class="d-${d.toLowerCase()}"><strong>${summary.byDomain[d].completed}</strong><span>${skillName(I, d)}</span></li>`)}
    </ul>
    <a href="${BASE}/family/progress?grades=${band}"
      >${I.L("hub.progress.link")} ${icon("arrow-right")}</a
    >`;
}

/** A folded group: one plain summary line; the authored content opens underneath. Nothing is deleted, only tucked away. */
// Which folds a family opened, so a re-render (a talk-card filter, "We talked about this", the weekly challenge) keeps
// them open. Per tab only; nothing is stored.
const openFolds = new Set();
let foldsWired = false;
function wireFolds() {
  if (foldsWired || typeof document === "undefined") return;
  foldsWired = true;
  document.addEventListener(
    "toggle",
    (e) => {
      const key = e.target?.dataset?.famFold;
      if (!key) return;
      if (e.target.open) openFolds.add(key);
      else openFolds.delete(key);
    },
    true,
  );
}
// `hint` is one plain line under the fold's title, so a folded block still says what is inside it. Without it the
// closed list read as a wall of bare labels (2026-12-12).
const fold = (key, summary, body, { open = false, id = "", hint = "" } = {}) =>
  body
    ? html`<details
        class="fam-fold fam-fold--${key}"
        data-fam-fold="${key}"
        ${id ? html`id="${id}"` : ""}
        ${open || openFolds.has(key) ? "open" : ""}
      >
        <summary
          >${summary}${hint ? html`<span class="fam-fold-hint">${hint}</span>` : ""}</summary
        >
        <div class="fam-fold-body">${body}</div>
      </details>`
    : "";

export async function render(ctx, I, extras = {}) {
  const band = ctx.band;
  const [rows, help, shared, es, road] = await Promise.all([
    bandRows(band),
    loadFamilyHelp(),
    loadShared().catch(() => ({})),
    loadEsGuide(),
    loadRoad(),
  ]);
  const family = getFamily(ctx.prefs);
  const engage = getEngagement(ctx.prefs);
  const questDone = engage.questWeek === weekKey() && engage.questDone;
  const encouragement = {
    proud: I.S(
      "I’m proud of the way you kept trying.",
      "Me enorgullece que hayas seguido intentando.",
    ),
    keepgoing: I.S(
      "Your ideas are worth sharing. Keep going.",
      "Tus ideas merecen ser compartidas. Sigue adelante.",
    ),
    strategy: I.S(
      "I noticed you used a helpful strategy today.",
      "Noté que usaste una estrategia útil hoy.",
    ),
  }[engage.encouragement];
  const options = sessionOptions({ rows, band, minutes: family.minutes, tiers: ctx.prefs.tiers });
  const summary = summarize(
    allRecords().filter((r) => r.band === band),
    new Map(rows.map((r) => [r.id, r])),
    es,
  );
  const reco = options.recommended;
  const challenge = weeklyChallenge(road?.[band], allRecords(), todayISO());
  const continuePlan = options.continue.length ? options.continue : options.history ? reco : [];
  const win = shared.testWindow;
  const phase = testingWindowPhase(win);
  const date = (iso) => longDate(I, iso);
  const setupHref = `${BASE}/family/start?grades=${band}`;
  const steps = html`<ol class="fam-three fam-path-list">
      ${(help?.steps || []).map(
        (step, n) =>
          html`<li class="fam-stop">
            <span class="fam-num" aria-hidden="true">${n + 1}</span>
            <div class="fam-stop-art" aria-hidden="true">
              ${sceneImg(STOP_ART[n] || STOP_ART[0], 640, 400)}
            </div>
            <div class="fam-stop-copy fam-two">
              <h3>${I.TO(step.title)}</h3>
              <p>${I.TO(step.text)}</p>
            </div>
          </li>`,
      )}
    </ol>
    <p class="fam-grade-line">${gradeSwitch(band, ctx.bands)}</p>`;
  const recoHTML = reco.length
    ? html`<p class="fam-basis ${options.history ? "is-history" : "is-start"}">
          ${I.L(options.history ? "hub.reco.basis.history" : "hub.reco.basis.start")}
        </p>
        ${options.retrievalCount ? html`<p class="fine">${I.L("hub.reco.retrieval")}</p>` : ""}
        <ol class="plan-preview">
          ${reco.map(
            (r) =>
              html`<li>
                <span class="plan-dot d-${r.domain.toLowerCase()}">${skillIcon(r.domain)}</span
                ><span
                  ><span lang="en">${r.title}</span
                  ><span class="fine"
                    >${skillName(I, r.domain)} ·
                    ${I.L("common.minutes", { n: sessionMinutes([r]) })}</span
                  ></span
                >
              </li>`,
          )}
        </ol>
        <a class="btn btn-primary" href="${playlistHref(reco, I.LS("plan.recommended"), band)}"
          >${I.L("hub.reco.start")} —
          ${I.L("hub.reco.size", { n: reco.length, min: sessionMinutes(reco) })}${icon("arrow-right")}</a
        >`
    : html`<p>${I.L("hub.reco.empty")}</p>`;
  const quest = html`<p>${I.L("hub.quest.lead")}</p>
    <h3>${I.L("chal.heading")}</h3>
    ${challengeHTML(I, challenge, band)}
    <div class="fam-quest-roles">
      <article>
        <h3>${I.L("hub.quest.adult")}</h3>
        <p>${I.L("hub.quest.adult.prompt")}</p>
        ${promptReadHTML(I, "What detail helped you choose that answer?", "¿Qué detalle te ayudó a elegir esa respuesta?")}
      </article>
      <article>
        <h3>${I.L("hub.quest.child")}</h3>
        <p>${I.L("hub.quest.child.prompt")}</p>
        ${promptReadHTML(I, "Point to a clue and explain how it helped.", "Señala una pista y explica cómo te ayudó.")}
      </article>
    </div>
    <p class="fine">${I.L("hub.quest.independent")}</p>
    <div class="fam-cta">
      ${
        questDone
          ? html`<p class="goal-done" role="status">${I.L("hub.quest.done")}</p>
              <button type="button" class="btn" data-print>${I.L("hub.quest.print")}</button>`
          : html`<button type="button" class="btn btn-primary" data-family-quest>
                ${I.L("hub.quest.complete")}</button
              ><button type="button" class="btn" data-independent-quest>
                ${I.L("hub.quest.independent.complete")}
              </button>`
      }<a
        class="btn"
        href="${continuePlan.length ? playlistHref(continuePlan, I.LS("plan.recommended"), band) : `${BASE}/family/practice?grades=${band}`}"
        data-quest-independent
        >${I.L("hub.quest.independent.action")}</a
      >
    </div>`;
  const settings = html`<section class="fam-encourage-settings" aria-labelledby="famEncourageTitle">
      <h3 id="famEncourageTitle">${I.L("hub.encourage.choose")}</h3>
      <p>${I.L("hub.encourage.note")}</p>
      <label class="field"
        ><span>${I.L("hub.encourage.choose")}</span
        ><select data-family-encouragement>
          <option value="">${I.L("hub.encourage.none")}</option>
          <option value="proud" ${engage.encouragement === "proud" ? "selected" : ""}>
            ${I.L("hub.encourage.proud")}
          </option>
          <option value="keepgoing" ${engage.encouragement === "keepgoing" ? "selected" : ""}>
            ${I.L("hub.encourage.keepgoing")}
          </option>
          <option value="strategy" ${engage.encouragement === "strategy" ? "selected" : ""}>
            ${I.L("hub.encourage.strategy")}
          </option>
        </select></label
      >
    </section>
    <section class="fam-reminders" aria-labelledby="famReminderTitle">
      <h3 id="famReminderTitle">${I.L("hub.reminder.title")}</h3>
      <p>${I.L("hub.reminder.explain")}</p>
      <fieldset>
        <legend>${I.L("hub.reminder.days")}</legend>
        ${[1, 2, 3, 4, 5, 6, 0].map((d) => html`<label><input type="checkbox" data-reminder-day="${d}" ${engage.reminder.days.includes(d) ? "checked" : ""} /> ${I.L(`hub.reminder.day.${d}`)}</label>`)}
      </fieldset>
      <label class="field"
        ><span>${I.L("hub.reminder.time")}</span
        ><input
          type="time"
          min="${engage.reminder.quiet ? "07:00" : "00:00"}"
          max="${engage.reminder.quiet ? "21:00" : "23:59"}"
          value="${engage.reminder.time}"
          data-reminder-time /></label
      ><label class="check-row"
        ><input type="checkbox" data-reminder-quiet ${engage.reminder.quiet ? "checked" : ""} />
        ${I.L("hub.reminder.quiet")}</label
      >
      <div class="fam-cta">
        <button type="button" class="btn btn-primary" data-reminder-enable>
          ${engage.reminder.enabled ? I.L("hub.reminder.enabled") : I.L("hub.reminder.enable")}</button
        ><button type="button" class="btn" data-reminder-off>${I.L("hub.reminder.off")}</button>
      </div>
      <p class="fine" data-reminder-status role="status">${I.L("hub.reminder.tabonly")}</p>
    </section>`;
  const tips = html`<ul class="fam-tip-grid">
    ${(help?.tips || []).map(
      (tip) =>
        html`<li>
          <span class="fam-tile">${tipIcon(tip.icon)}</span>
          <div class="fam-two">
            <h3>${I.TO(tip.title)}</h3>
            <p>${I.TO(tip.body)}</p>
          </div>
        </li>`,
    )}
  </ul>`;
  // One short list of other family pages. Help and progress are already big cards above, and the "5 minutes tonight"
  // card links the ten-minute plan, so they are not repeated here.
  // Grouped so a long list reads as three short ones (ES-REVIEW: group headings are a machine-assisted Spanish draft).
  const tourLink = familyTourHost()
    ? [
        [
          `${BASE}/family-tour/?grades=${band}&lang=${I.spanish ? "es" : "en"}`,
          "road",
          I.T(
            "Take the Family Tour (new to The Language Page?)",
            "Hacer el recorrido familiar (¿es su primera vez en The Language Page?)",
          ),
        ],
      ]
    : [];
  const moreGroups = [
    {
      title: I.T("Practice and play", "Práctica y juegos"),
      links: [
        [`${BASE}/family/practice?grades=${band}#finder`, "library", I.L("hub.more.choose")],
        [`${BASE}/games?grades=${band}`, "play", I.T("Try a language game", "Prueba un juego de lenguaje")],
        [`${BASE}/flashcards?grades=${band}`, "words", I.L("hub.more.cards")],
        [
          `${BASE}/early/family?grades=1`,
          "families",
          I.T(
            "Younger children (K–Grade 2): family talk-and-play",
            "Niños más pequeños (kínder a 2.º): hablar y jugar en familia",
          ),
        ],
        [
          `${BASE}/early/story?grades=K`,
          "reading",
          I.T("Kindergarten Story Time (read together)", "Hora del cuento de kínder (lean juntos)"),
        ],
      ],
    },
    {
      title: I.T("Understand and explore", "Entender y explorar"),
      links: [
        [`${BASE}/family/understand?grades=${band}`, "info", I.L("nav.family.understand")],
        [`${BASE}/family/trip?grades=${band}`, "road", I.L("trip.cta")],
        ...tourLink,
      ],
    },
    {
      title: I.T("Your device", "Su dispositivo"),
      links: [
        [`${BASE}/family/save?grades=${band}`, "save", I.L("hub.more.save")],
        [setupHref, "settings", I.L("hub.more.setup")],
      ],
    },
  ];
  // Talk-at-home pieces: each authored block stays whole, folded behind one summary line.
  // ES-REVIEW: the one-line hints below are a machine-assisted Spanish draft with no native review (same status as
  // the rest of the family Spanish). The titles are the existing authored copy.
  const talk = [
    fold("quest", I.L("hub.quest.title"), quest, {
      hint: I.T("One question for you. One for your child.", "Una pregunta para usted. Una para su hijo o hija."),
    }),
    fold("note", I.T("A note from your teacher", "Una nota de su maestro o maestra"), extras.note, {
      hint: I.T("A short note your teacher wrote for you.", "Una nota breve que escribió su maestro o maestra."),
    }),
    fold(
      "missions",
      I.T("Continue the family missions", "Continuar las misiones en familia"),
      extras.cont,
      { hint: I.T("The next mission from class, with talk steps.", "La próxima misión de clase, con pasos para conversar.") },
    ),
    fold(
      "pathway",
      I.T("Your child’s pathway: talk about it", "La ruta de su hijo o hija: conversen"),
      extras.talk,
      { hint: I.T("The goals from class, in plain words.", "Las metas de clase, en palabras sencillas.") },
    ),
    fold(
      "toolkit",
      I.T("Kitchen-table talk cards", "Tarjetas de conversación para la mesa"),
      extras.toolkit,
      { hint: I.T("Cards and guides you can print.", "Tarjetas y guías para imprimir.") },
    ),
    fold(
      "prompt",
      I.T("Talk about an English prompt at home", "Conversen en casa sobre una pregunta en inglés"),
      extras.copilot,
      { hint: I.T("Questions to ask about any school task.", "Preguntas para cualquier tarea escolar.") },
    ),
    fold(
      "recap",
      I.T("What your child explored (curiosity recap)", "Lo que exploró su hijo o hija (resumen)"),
      extras.recap,
      { hint: I.T("The places your child visited in the lab.", "Los lugares que visitó su hijo o hija en el laboratorio.") },
    ),
  ];
  return {
    title: I.S("Families", "Familias"),
    html: html`${crumbs(I)}
      <section class="fam-hero atlas-band--warm d-writing" aria-labelledby="famTitle">
        <div class="fam-hero-copy">
          <p class="atlas-eyebrow">${QUAD} ${I.L("hub.eyebrow")}</p>
          <h1 id="famTitle" class="atlas-display" tabindex="-1">${voicesL(I, "hub.title")}</h1>
          <p class="atlas-lede">${voicesL(I, "hub.lead", {}, { tag: false })}</p>
          <div class="fam-lang">
            <p class="fam-lang-label" id="famLangLabel">${I.L("hub.lang.heading")}</p>
            ${langSwitchHTML(I.mode, { large: true, idPrefix: "hub" })}
            <p class="fine">${I.L("hub.lang.note")}</p>
          </div>
          <div class="fam-cta">
            <a class="btn btn-primary btn-big" href="#famMoments"
              >${I.T("Talk for 2 minutes", "Conversar 2 minutos")}${icon("arrow-right")}</a
            >
            <ul
              class="fam-alt-actions"
              aria-label="${I.S("Other ways to start", "Otras formas de empezar")}"
            >
              <li>
                <button type="button" class="fam-quiet" data-fam-who="together">
                  ${I.L("hub.cta.together")}
                </button>
              </li>
              <li>
                <button type="button" class="fam-quiet" data-fam-who="independent">
                  ${I.L("hub.cta.independent")}
                </button>
              </li>
              ${continuePlan.length ? html`<li><a class="fam-quiet" href="${playlistHref(continuePlan, "Continue", band)}">${I.L("hub.cta.continue")}</a></li>` : ""}
            </ul>
          </div>
          ${
            phase
              ? html`<aside class="fam-window">
                  <span class="fam-window-ico">${icon("calendar")}</span>
                  <div>
                    <span class="window-kicker">${I.L("hub.window.label")}</span
                    ><strong>${date(win.start)} – ${date(win.end)}</strong
                    ><span>${I.L("hub.window.note")}</span>
                  </div>
                </aside>`
              : ""
          }
        </div>
        <div class="fam-hero-art">
          <img
            src="${BASE}/pictures/premium/family-reading.svg"
            alt=""
            width="720"
            height="480"
            decoding="async"
            aria-hidden="true"
          />
          <div class="fam-luma-companion" data-fam-luma-host role="img"
            aria-label="${I.S("Luma, your family guide", "Luma, su guía para familias")}"
          ></div>
        </div>
      </section>

      ${audioGuideHTML(I)}
      ${extras.moments || extras.tonight || ""}
      ${extras.moments && extras.tonight ? extras.tonight : ""}
      ${kitSectionHTML(I, extras.kit)}
      <section class="fam-section" aria-labelledby="famChooseTitle">
        <h2 id="famChooseTitle">${I.T("Choose what to do", "Elijan qué hacer")}</h2>
        <p class="fam-section-lede">
          ${I.T("Five ways to start. Each one takes a few minutes.", "Cinco formas de empezar. Cada una toma unos minutos.")}
        </p>
        <nav
          class="fam-primary-doors"
          aria-label="${I.S("Family actions", "Acciones para la familia")}"
        >
          <a
            class="fam-door-card"
            data-fam-action="start"
            href="${BASE}/family/practice?grades=${band}"
          >
            <span class="fam-door-scene" aria-hidden="true"
              >${sceneImg("scene-speaking", 480, 270)}</span
            >
            <span class="fam-door-ico" aria-hidden="true">${icon("play")}</span>
            <span>
              <strong>${I.T("Start an Activity", "Empezar una actividad")}</strong>
              <span
                >${I.T("Short 5-to-10-minute language activities for home.", "Actividades breves de 5 a 10 minutos para el hogar.")}</span
              >
            </span>
          </a>
          <a
            class="fam-door-card"
            data-fam-action="read"
            href="${BASE}/reading-room?grades=${band}"
          >
            <span class="fam-door-scene" aria-hidden="true"
              >${sceneImg("scene-reading", 480, 300)}</span
            >
            <span class="fam-door-ico" aria-hidden="true">${icon("reading")}</span>
            <span>
              <strong>${I.T("Read Together", "Leer juntos")}</strong>
              <span
                >${I.T("Explore illustrated stories and talk about them.", "Exploren cuentos ilustrados y conversen sobre ellos.")}</span
              >
            </span>
          </a>
          <a class="fam-door-card" data-fam-action="help" href="${BASE}/family/help?grades=${band}">
            <span class="fam-door-scene" aria-hidden="true"
              >${sceneImg("scene-home", 480, 300)}</span
            >
            <span class="fam-door-ico" aria-hidden="true">${icon("help")}</span>
            <span>
              <strong>${I.T("Help in My Language", "Ayuda en mi idioma")}</strong>
              <span
                >${I.T("Simple tips and questions in English and Spanish.", "Consejos sencillos y preguntas en inglés y español.")}</span
              >
            </span>
          </a>
          <a
            class="fam-door-card"
            data-fam-action="progress"
            href="${BASE}/family/progress?grades=${band}"
          >
            <span class="fam-door-scene" aria-hidden="true"
              >${sceneImg("aud-family", 480, 300)}</span
            >
            <span class="fam-door-ico" aria-hidden="true">${icon("growth")}</span>
            <span>
              <strong>${I.T("See Progress", "Ver el progreso")}</strong>
              <span
                >${I.T("See what your child practiced on this device.", "Vea lo que practicó su hijo o hija en este dispositivo.")}</span
              >
            </span>
          </a>
          <a
            class="fam-door-card fam-door-card--featured"
            data-fam-action="conference"
            href="/access-guide/families/conference-guide/"
          >
            <span class="fam-door-scene" aria-hidden="true"
              >${sceneImg("scene-families", 720, 360)}</span
            >
            <span>
              <span class="fam-door-ico" aria-hidden="true">${icon("conversation")}</span>
              <strong>${I.T("Conference kit", "Kit para la conferencia")}</strong>
              <span
                >${I.T("Questions, notes, and a plan for the meeting — on your phone.", "Preguntas, notas y un plan para la reunión, en su teléfono.")}</span
              >
            </span>
          </a>
        </nav>
        ${fold("reco", I.L("hub.reco.heading"), recoHTML, {
          hint: I.T(
            "Picked from what your child did last time.",
            "Elegido según lo que practicó su hijo o hija la última vez.",
          ),
        })}
        ${fold(
          "skills",
          html`${I.L("hub.skills.heading")} <span class="fine">· ${bandLabel(band)}</span>`,
          html`<p class="fine">${I.L("hub.skills.lead")}</p>
            ${skillCards(I, rows, options, band)}`,
          { hint: I.T("Listening, reading, speaking, writing.", "Escuchar, leer, hablar, escribir.") },
        )}
      </section>

      <section class="fam-section" aria-labelledby="famTalkTitle">
        <h2 id="famTalkTitle">${I.T("Talk together at home", "Conversen juntos en casa")}</h2>
        <p>
          ${I.T("Pick one idea. Talk in any language your family uses.", "Elijan una idea. Conversen en el idioma que usen en casa.")}
        </p>
        ${encouragement ? html`<p class="fam-encouragement" aria-label="${I.L("hub.encourage.heading")}"><span class="eyebrow">${I.L("hub.encourage.heading")}</span> <span lang="${I.spanish ? "es" : "en"}">“${encouragement}”</span></p>` : ""}
        ${talk}
      </section>

      <section class="fam-section fam-more" aria-labelledby="famMoreTitle">
        <h2 id="famMoreTitle">${I.L("hub.more.heading")}</h2>
        <p class="fam-section-lede">
          ${I.T("Printables, practice and settings.", "Materiales para imprimir, práctica y ajustes.")}
        </p>
        <div class="fam-more-groups">
          ${moreGroups.map(
            (g, i) => html`<section class="fam-more-group" aria-labelledby="famMoreG${i}">
              <h3 id="famMoreG${i}">${g.title}</h3>
              <ul class="fam-links">
                ${g.links.map(([href, ic, label]) => html`<li><a href="${href}">${icon(ic)} ${label}</a></li>`)}
              </ul>
            </section>`,
          )}
        </div>
        ${fold(
                "steps",
                I.T(
                  "How family practice works: three steps",
                  "Cómo funciona la práctica en familia: tres pasos",
                ),
                steps,
                {
                  open: !(extras.moments || extras.tonight),
                  id: "famSteps",
                  hint: I.T("Three short steps. Start with step one.", "Tres pasos cortos. Empiecen por el paso uno."),
                },
              )}
        ${fold("tips", I.L("hub.tips.heading"), tips, {
          hint: I.T("Four things to say at the table.", "Cuatro frases para decir en la mesa."),
        })}
        ${fold("progress", I.L("hub.progress.heading"), progressPreview(I, summary, band), {
          hint: I.T("What your child practiced on this device.", "Lo que practicó su hijo o hija en este dispositivo."),
        })}
        ${fold("settings", I.L("hub.settings.more"), settings, {
          hint: I.T("Words to use, and a quiet reminder.", "Palabras para usar y un recordatorio discreto."),
        })}
        <p class="fine">${I.L("hub.disclaimer")}</p>
      </section>`,
  };
}

export function onClick(e, ctx) {
  if (onFamilyGuideClick(e, ctx)) return true;
  const S = (en, es) =>
    ctx.prefs.lang === "es" ? es : ctx.prefs.lang === "bi" ? `${en} / ${es}` : en;
  if (e.target.closest("[data-family-quest], [data-independent-quest]")) {
    saveEngagement(ctx, { questWeek: weekKey(), questDone: true });
    award(ctx, `family-quest:${weekKey()}`, 2, "Family quest participation");
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-reminder-enable]")) {
    const status = document.querySelector("[data-reminder-status]");
    if (!("Notification" in window)) {
      if (status)
        status.textContent = S(
          "Notifications are not supported in this browser. The family planner remains available.",
          "Este navegador no admite notificaciones. El plan familiar sigue disponible.",
        );
      return true;
    }
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        saveEngagement(ctx, { reminder: { ...getEngagement(ctx.prefs).reminder, enabled: true } });
        scheduleReminder(ctx);
        ctx.rerender();
      } else if (status)
        status.textContent = S(
          "Permission was not granted. Reminders are off; the planner still works.",
          "No se concedió el permiso. Los recordatorios están apagados; el plan sigue funcionando.",
        );
    });
    return true;
  }
  if (e.target.closest("[data-reminder-off]")) {
    saveEngagement(ctx, { reminder: { ...getEngagement(ctx.prefs).reminder, enabled: false } });
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-print]")) {
    window.print();
    return true;
  }
  const who = e.target.closest("[data-fam-who]");
  if (!who) return false;
  const family = getFamily(ctx.prefs);
  ctx.setPrefs({ family: { ...family, who: who.dataset.famWho } });
  ctx.navigate(
    `${BASE}/family/${family.done || family.skipped ? "practice" : "start"}?grades=${ctx.band}`,
  );
  return true;
}

export function onChange(e, ctx) {
  const state = getEngagement(ctx.prefs);
  if (e.target.matches("[data-family-encouragement]")) {
    saveEngagement(ctx, { encouragement: e.target.value });
    ctx.rerender();
    return;
  }
  if (e.target.matches("[data-reminder-day]")) {
    const day = Number(e.target.dataset.reminderDay);
    const days = new Set(state.reminder.days);
    e.target.checked ? days.add(day) : days.delete(day);
    saveEngagement(ctx, { reminder: { ...state.reminder, days: [...days].sort() } });
  }
  if (e.target.matches("[data-reminder-time]"))
    saveEngagement(ctx, { reminder: { ...state.reminder, time: e.target.value } });
  if (e.target.matches("[data-reminder-quiet]"))
    saveEngagement(ctx, { reminder: { ...state.reminder, quiet: e.target.checked } });
}

let hubLuma = null;
export function mount(root, ctx) {
  wireFolds();
  mountAudioGuide(root, ctx);
  const reminder = getEngagement(ctx.prefs).reminder;
  if (reminder.enabled && "Notification" in window && Notification.permission === "granted")
    scheduleReminder(ctx);
  const host = root?.querySelector?.("[data-fam-luma-host]");
  if (host && !hubLuma) {
    import("/lp/assets/luma/avatar.js")
      .then(({ mountAvatar }) => {
        if (!host.isConnected) return;
        hubLuma = mountAvatar(host, { size: 112, title: "Luma" });
        hubLuma.set("greeting");
        setTimeout(() => hubLuma?.set("idle"), 2000);
        for (const card of root.querySelectorAll(".fam-door-card, [data-fam-who]")) {
          card.addEventListener("pointerenter", () => hubLuma?.set("encouraging"));
          card.addEventListener("pointerleave", () => hubLuma?.set("idle"));
          card.addEventListener("focus", () => hubLuma?.set("pointing"));
        }
        import("./moments.js")
          .then(({ mountMoments }) => mountMoments(root, hubLuma))
          .catch(() => {});
      })
      .catch(() => {});
  }
}

export function unmount() {
  unmountAudioGuide();
  import("./moments.js").then(({ unmountMoments }) => unmountMoments()).catch(() => {});
  hubLuma?.destroy();
  hubLuma = null;
}

let reminderTimer;
function scheduleReminder(ctx) {
  if (reminderTimer) return;
  reminderTimer = window.setInterval(() => {
    const reminder = getEngagement(ctx.prefs).reminder;
    const now = new Date();
    if (
      !reminder.enabled ||
      Notification.permission !== "granted" ||
      !reminder.days.includes(now.getDay())
    )
      return;
    const selected = reminder.time.split(":").map(Number);
    if (reminder.quiet && (now.getHours() < 7 || now.getHours() >= 21)) return;
    if (now.getHours() !== selected[0] || now.getMinutes() !== selected[1]) return;
    const stamp = `${todayISO(now)}:${reminder.time}`;
    if (sessionStorage.getItem("ewl-family-reminder") === stamp) return;
    sessionStorage.setItem("ewl-family-reminder", stamp);
    const spanish = ctx.prefs.lang === "es";
    new Notification(spanish ? `Práctica familiar de ${maker()}` : `${maker()} family practice`, {
      body: spanish
        ? "Hay una práctica breve y opcional cuando le venga bien a su familia."
        : "A short optional practice moment is ready when it works for your family.",
    });
  }, 30000);
}
