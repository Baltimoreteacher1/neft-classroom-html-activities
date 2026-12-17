// Intonation Mirror page: /access-practice-lab/intonation-mirror[/<set id>][?s=<sentence number>]
// Hear a sentence, record your own on this device, and compare the shape of your voice with an authored guide line.
// No score, no rating, no pronunciation judgement (PLATFORM.md rules 1 and 3).
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { BASE, ensureStylesheet, html } from "../util.js";
import { loadSets } from "./data.js";
import { disposeAll, mirrorHTML, onMirrorClick, registerSentences } from "./mirror.js";

const PATH = `${BASE}/intonation-mirror`;

function pick(data, route) {
  const sets = data.sets || [];
  const set = sets.find((s) => s.id === route.id) || sets[0];
  const n =
    Number(new URLSearchParams(typeof location === "undefined" ? "" : location.search).get("s")) ||
    1;
  const index = Math.min(Math.max(1, Math.round(n)), set.sentences.length) - 1;
  return { sets, set, index, sentence: set.sentences[index] };
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  await ensureStylesheet("src/intonation/intonation.css");
  let data;
  try {
    data = await loadSets();
  } catch {
    return {
      title: "Intonation Mirror",
      html: html`<section class="panel empty-state">
        <h1>${I.T("Intonation Mirror", "Espejo de entonación")}</h1>
        <p>
          ${I.T("The practice sentences could not load. Check your connection and try again.", "Las oraciones de práctica no se pudieron cargar. Revisa tu conexión e inténtalo otra vez.")}
        </p>
      </section>`,
    };
  }
  const { sets, set, index, sentence } = pick(data, ctx.route || {});
  registerSentences(set.sentences);
  const href = (setId, i) => `${PATH}/${encodeURIComponent(setId)}${i ? `?s=${i + 1}` : ""}`;
  const total = set.sentences.length;
  return {
    title: I.S("Intonation Mirror", "Espejo de entonación"),
    html: html`<div class="im-page d-speaking">
      ${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/`],
        [I.S("Speaking", "Hablar"), `${BASE}/speak`],
        [I.S("Intonation Mirror", "Espejo de entonación"), null],
      ])}
      <header class="im-hero">
        <p class="eyebrow">
          ${I.T("Speaking practice · the music of English", "Práctica oral · la música del inglés")}
        </p>
        <h1>${I.T("Intonation Mirror", "Espejo de entonación")}</h1>
        <p class="im-lede">
          ${I.T(
            "Hear a sentence, say it yourself, and see the shape of your voice next to a guide line. It shows where your voice goes up and down. It is not a test, and every accent is welcome.",
            "Escucha una oración, dila tú y mira la forma de tu voz junto a una línea guía. Muestra dónde tu voz sube y baja. No es un examen y todos los acentos son bienvenidos.",
          )}
        </p>
      </header>
      <nav class="im-sets" aria-label="${I.S("Practice sets", "Grupos de práctica")}">
        <ul>
          ${sets.map(
            (s) =>
              html`<li>
                <a
                  class="im-set${s.id === set.id ? " is-current" : ""}"
                  href="${href(s.id, 0)}"
                  ${s.id === set.id ? html`aria-current="page"` : ""}
                  >${I.T(s.title.en, s.title.es)}</a
                >
              </li>`,
          )}
        </ul>
      </nav>
      <section class="panel im-stage" aria-labelledby="imSetTitle">
        <div class="im-stage-head">
          <div>
            <h2 id="imSetTitle">${I.T(set.title.en, set.title.es)}</h2>
            <p class="im-intro">${I.T(set.intro.en, set.intro.es)}</p>
          </div>
          <p class="im-count">
            ${I.T(`Sentence ${index + 1} of ${total}`, `Oración ${index + 1} de ${total}`)}
          </p>
        </div>
        ${mirrorHTML(I, sentence, "im-page")}
        <nav
          class="im-steps"
          aria-label="${I.S("Sentences in this set", "Oraciones de este grupo")}"
        >
          ${index > 0 ? html`<a class="btn btn-secondary" href="${href(set.id, index - 1)}"><span aria-hidden="true">←</span> ${I.T("Previous sentence", "Oración anterior")}</a>` : html`<span></span>`}
          <ol class="im-dots">
            ${set.sentences.map(
              (s, i) =>
                html`<li>
                  <a
                    href="${href(set.id, i)}"
                    ${i === index ? html`aria-current="step"` : ""}
                    aria-label="${I.S(`Sentence ${i + 1}: ${s.text}`, `Oración ${i + 1}: ${s.text}`)}"
                    >${i + 1}</a
                  >
                </li>`,
            )}
          </ol>
          ${index < total - 1 ? html`<a class="btn btn-primary" href="${href(set.id, index + 1)}">${I.T("Next sentence", "Siguiente oración")} <span aria-hidden="true">→</span></a>` : html`<span></span>`}
        </nav>
      </section>
      <details class="lp-disclosure im-about">
        <summary>${I.T("How the mirror works", "Cómo funciona el espejo")}</summary>
        <div class="lp-disclosure-body">
          <ul>
            <li>
              ${I.T("The guide line is written by a teacher for each sentence. The read-aloud voice says the sentence so you can hear it.", "La línea guía la escribió una maestra o un maestro para cada oración. La voz de lectura dice la oración para que la escuches.")}
            </li>
            <li>
              ${I.T("Your line is worked out on this device from your recording. Your voice is never sent anywhere, and your tries disappear when you leave the page.", "Tu línea se calcula en este dispositivo a partir de tu grabación. Tu voz nunca se envía a ningún lugar y tus intentos desaparecen al salir de la página.")}
            </li>
            <li>
              ${I.T("Both lines are measured from the middle of each voice, so a high voice and a low voice can be compared fairly.", "Las dos líneas se miden desde el centro de cada voz, así que una voz aguda y una grave se comparan de forma justa.")}
            </li>
            <li>
              ${I.T("Dots show the strong syllables: bigger dots are louder. The mirror does not grade you. It only shows the shape of your voice.", "Los puntos muestran las sílabas fuertes: los puntos más grandes suenan más fuerte. El espejo no te califica. Solo muestra la forma de tu voz.")}
            </li>
          </ul>
        </div>
      </details>
    </div>`,
  };
}

export async function onClick(e, ctx) {
  return onMirrorClick(e, i18nFor(ctx));
}

export function unmount() {
  disposeAll();
}
