import { sequenceEntryHTML } from "../sequence/entry.js";
// Early learners' home (/early?grades=K|1|2-3) and its pages:
//   /early            the band home: Pepita and the audio-first switch, a sticky quick-jump bar, "Start here" doors
//                     (Play a mix, Listen, Read, Talk, Write, Phonics, Play), My Wonder Garden, then grouped pages
//                     (Phonics, Read, Write, Subjects, Together), practice by skill and the folded studios list.
//                     Sections live in early-hub-parts.js, the page list and its grouping in early-hub-data.js.
//   /early/<page>     a page module from src/early/pages.js
// It is also what "/" renders while a K–3 band is chosen (src/main.js), so the lab's home link, the band switch
// and shared ?grades= links all land here.
import { audioFirstOn, BAND_INFO, EARLY_BANDS } from "../bands.js";
import { bandSwitchHTML } from "../components.js";
import { bandDomains } from "../content.js";
import { guideSVG } from "../early/scenes.js";
import { i18nFor } from "../i18n.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { announce, ensureStylesheet, html, icon, raw, storage } from "../util.js";
import { jumpInHTML } from "../quick-start.js";
import { audienceHTML, continueShortcuts } from "./home-audience.js";
import { museumEntryHTML } from "./museum-entry.js";
import { resourceHubStripHTML } from "../platform/views/resourceHub.js";
import { extrasFor, HOME_GROUPS } from "./early-hub-data.js";
import {
  doorTilesHTML,
  groupHTML,
  lensPanelHTML,
  navHTML,
  progressHTML,
  skillsHTML,
  startHTML,
  studiosHTML,
  subjectsHTML,
  watchSections,
} from "./early-hub-parts.js";

export { extrasFor };

const LENSES = [
  ["kids", "sparkle", "For Kids: Play & Listen", "Para niños: Jugar y escuchar"],
  ["families", "families", "For Families: At Home", "Para familias: En casa"],
  ["teachers", "teacher", "For Teachers: Class & Stations", "Para docentes: Clase y estaciones"],
];

let page = null; // the page module while /early/<page> is open
let stopSpy = () => {}; // stops the quick-jump section watcher
let lens = "kids"; // "kids" | "families" | "teachers"

async function pageModule(id) {
  if (!id) return null;
  const pages = await import("../early/pages.js");
  return pages.PAGES[id] || null;
}

function readJson(key) {
  try {
    return JSON.parse(storage.get(key) || "{}") || {};
  } catch {
    return {};
  }
}

function gardenProgress(band) {
  const ph = readJson("accessPracticeLab:v1:early-phonics");
  const plants = Object.entries(ph)
    .filter(([k]) => k === band || k.startsWith(`${band}:`))
    .reduce((n, [, v]) => n + (Array.isArray(v?.done) ? v.done.length : 0), 0);
  const words = (readJson("accessPracticeLab:v1:early-words").said || []).length;
  const sight = (readJson("accessPracticeLab:v1:early-sight")[band] || []).length;
  const ry = readJson("accessPracticeLab:v1:early-rhyme");
  const rhymes =
    Object.values(ry.rhymes || {}).reduce((n, arr) => n + (Array.isArray(arr) ? arr.length : 0), 0) +
    (Array.isArray(ry.syllables) ? ry.syllables.length : 0);
  const worlds = (readJson("accessPracticeLab:v1:early-discover").done || []).length;
  return { plants, words, sight, rhymes, worlds };
}

async function homeHTML(ctx, I) {
  const band = ctx.band;
  const info = BAND_INFO[band];
  const on = audioFirstOn(ctx.prefs, band);
  const domains = await bandDomains(band);
  const extras = extrasFor(band);
  const q = `?grades=${info.picker}`;
  const tiles = await jumpInHTML(ctx, I, { heading: false, extraTiles: doorTilesHTML(I, band) });
  const prog = gardenProgress(band);
  const groupOf = (id) => HOME_GROUPS.find((g) => g.id === id);
  await Promise.all([ensureStylesheet("early-hub.css"), ensureStylesheet("museum-entry.css")]);

  // Same top of page as the Grades 3–8 home (its heading is the page h1, so this band heading is an h2): the four audience doors, then the band's practice.
  return {
    title: I.S(`${info.label} practice`, `Práctica de ${info.labelEs}`),
    html: html`${audienceHTML(I, { grades: info.picker, shortcuts: continueShortcuts({ band: info.picker }) })}${sequenceEntryHTML(I, { band })}<section class="early-home ehub" aria-labelledby="earlyTitle">
      <header class="panel early-hero ehub-hero">
        <div class="early-hero-guide">${raw(guideSVG())}</div>
        <div class="ehub-hero-text">
          <p class="eyebrow">
            ${I.T("Early learners · Language practice", "Primeros grados · Práctica del lenguaje")}
          </p>
          <h2 id="earlyTitle" tabindex="-1">
            ${I.T(`${info.label}: listen, talk, read and write`, `${info.labelEs}: escucha, habla, lee y escribe`)}
          </h2>
          <p class="lead">
            ${band === "K"
              ? I.T(
                  "Do Kindergarten practice with a grown-up. Hear picture stories and rhymes. Play sound games. Use word cards. Talk about science and math.",
                  "Haz la práctica de kínder con un adulto. Escucha cuentos con dibujos y rimas. Juega con los sonidos. Usa tarjetas de palabras. Habla de ciencias y matemáticas.",
                )
              : I.T(
                  "Pepita reads every direction out loud. Tap a picture to answer. Visit the science and math worlds. Build your own sentences.",
                  "Pepita lee cada instrucción en voz alta. Toca un dibujo para contestar. Visita los mundos de ciencias y matemáticas. Forma tus propias oraciones.",
                )}
          </p>
          ${bandSwitchHTML(
            band,
            EARLY_BANDS.filter((available) => ctx.bands.includes(available)),
            { i18n: I },
          )}
          <p class="early-setting">
            <button type="button" class="btn btn-primary" data-early-welcome>
              ${icon("volume")} ${I.T("Hear Pepita welcome you", "Escuchar a Pepita")}
            </button>
            <button
              type="button"
              class="btn ${on ? "btn-primary" : ""}"
              data-early-audio
              aria-pressed="${on}"
            >
              ${icon("volume")}
              ${on
                ? I.T("Audio-first mode: on", "Modo de audio primero: activado")
                : I.T("Audio-first mode: off", "Modo de audio primero: desactivado")}
            </button>
            <span class="fine"
              >${I.T(
                "You hear the directions. You tap pictures to answer. You can listen again any time.",
                "Oyes las instrucciones. Tocas dibujos para contestar. Puedes escuchar otra vez cuando quieras.",
              )}</span
            >
          </p>
        </div>
      </header>

      ${navHTML(I)}

      ${startHTML(I, band, tiles)}

      <div class="ehub-lenses early-lenses" role="group" aria-label="${I.S("Who is exploring?", "¿Quién está explorando?")}">
        ${LENSES.map(
          ([key, ico, en, es]) => html`<button
            type="button"
            class="btn small ${lens === key ? "btn-primary" : ""}"
            data-early-lens="${key}"
            aria-pressed="${lens === key}"
          >
            ${icon(ico)} ${I.T(en, es)}
          </button>`,
        )}
      </div>

      ${lensPanelHTML(lens, band, q, I)}
      ${progressHTML(I, prog)}
      ${groupHTML(I, groupOf("phonics"), extras, q)}
      ${groupHTML(I, groupOf("read"), extras, q)}
      ${groupHTML(I, groupOf("write"), extras, q)}
      ${subjectsHTML(I, groupOf("subjects"), extras, q)}
      ${groupHTML(I, groupOf("together"), extras, q)}
      ${skillsHTML(I, band, domains)}
      ${studiosHTML(I, resourceHubStripHTML(band, ctx.prefs.tlpPillar || "All"), (ctx.prefs.tlpPillar || "All") !== "All")}
      <p class="fine early-honest">
        ${I.T(
          "This is practice. Nothing here is a WIDA score, level or test result. Your work stays on this device.",
          "Esto es práctica. Nada aquí es un puntaje, un nivel ni un resultado de prueba de WIDA. Tu trabajo se queda en este dispositivo.",
        )}
      </p>
    </section>
    ${museumEntryHTML(I, band)}`,
  };
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  if (!EARLY_BANDS.includes(ctx.band))
    return {
      title: I.S("Early learners", "Primeros grados"),
      html: html`<section class="panel empty-state">
        <h1 tabindex="-1">${I.T("Choose your grade", "Elige tu grado")}</h1>
        <p>
          ${I.T(
            "This home is for Kindergarten, Grade 1 and Grades 2–3.",
            "Esta página es para kínder, 1.º grado y grados 2–3.",
          )}
        </p>
        ${bandSwitchHTML(
          ctx.band,
          EARLY_BANDS.filter((available) => ctx.bands.includes(available)),
          { i18n: I },
        )}
      </section>`,
    };
  // /family with a K–3 band opens the K–2 family activities (src/main.js routes it here).
  page =
    ctx.route.view === "early"
      ? await pageModule(ctx.route.id)
      : ctx.route.view === "family"
        ? await pageModule("family")
        : null;
  if (page) {
    await ensureStylesheet("phonics-studio.css");
    return page.render(ctx, I);
  }
  return homeHTML(ctx, I);
}

export function onClick(e, ctx) {
  const pillarBtn = e.target.closest?.("[data-tlp-pillar]");
  if (pillarBtn) {
    ctx.setPrefs({ tlpPillar: pillarBtn.dataset.tlpPillar });
    ctx.rerender({ keepFocus: true });
    return true;
  }
  const I = i18nFor(ctx);
  if (e.target.closest("[data-early-audio]")) {
    const on = !audioFirstOn(ctx.prefs, ctx.band);
    ctx.setPrefs({ audioFirst: { ...(ctx.prefs.audioFirst || {}), [ctx.band]: on } });
    announce(
      on
        ? I.S("Audio-first mode is on.", "El modo de audio primero está activado.")
        : I.S("Audio-first mode is off.", "El modo de audio primero está desactivado."),
    );
    ctx.rerender();
    return true;
  }
  const lensBtn = e.target.closest("[data-early-lens]");
  if (lensBtn) {
    lens = lensBtn.dataset.earlyLens || "kids";
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-early-welcome]")) {
    const line =
      I.mode === "es"
        ? "Hola, soy Pepita. Toca cualquier juego o cuento para escuchar, hablar, leer y aprender juntos."
        : "Hi! I am Pepita. Tap any story, game, or subject world below to listen, talk, read, and grow.";
    speak(line, { lang: I.mode === "es" ? "es-US" : "en-US", rate: ctx.prefs.rate || 0.85, persona: "guide" });
    return true;
  }
  return page?.onClick?.(e, ctx, I) ?? false;
}
export function mount(root, ctx) {
  if (!page) import("../bridge-city/path-card.js").then((m) => m.mountPathCard(root, i18nFor(ctx), ctx.band, root.querySelector("h1")?.closest("header, section") || root.firstElementChild)).catch(() => {});
  stopSpy();
  if (page) return page.mount?.(root, ctx, i18nFor(ctx));
  stopSpy = watchSections(root);
}
export const unmount = () => {
  stopSpy();
  stopSpeech();
  page?.unmount?.();
};
export const onInput = (e, ctx) => page?.onInput?.(e, ctx, i18nFor(ctx));
export const onChange = (e, ctx) => page?.onChange?.(e, ctx, i18nFor(ctx));
