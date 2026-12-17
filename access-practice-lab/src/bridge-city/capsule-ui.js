// Bridge City keepsake rooms (flags memorable_time_capsule, memorable_my_year): /path/<band>/capsule, /year and /classbook.
// This file holds the capsule room and the room dispatcher. The printable books are in book.js, loaded only when asked for.
// Everything is drawn from what this device holds. Nothing here is fetched with a learner's words or sent anywhere.
import { announce, formatDate, html, icon, raw, todayISO } from "../util.js";
import { loadSeason, pathHref } from "./load.js";
import {
  checkSeal,
  capsuleOf,
  keepOpening,
  loadCapsule,
  saveCapsule,
  seal,
  seasonView,
  segments,
} from "./capsule.js";
import { loadCity } from "./state.js";
import { backHTML } from "./screens.js";
import { pick } from "./task-ui.js";

const marked = (text, spans) =>
  segments(text, spans).map((s) =>
    s.mark ? html`<mark class="ks-mark">${s.text}</mark>` : s.text,
  );
const WHY = {
  empty: ["Write one sentence first.", "Escribe primero una oración."],
  short: ["Write at least two words.", "Escribe al menos dos palabras."],
  long: [
    "Make it shorter: one sentence, up to 40 words.",
    "Hazla más corta: una oración, de hasta 40 palabras.",
  ],
  many: ["That is more than one sentence. Keep one.", "Eso es más de una oración. Deja una sola."],
};
export const sealMessage = (I, why) => I.S(...WHY[why]);

/** The sentences the learner wrote before `pair` (all of them, not only this season), for the "again" test. */
export function earlierTexts(progress, pair) {
  return Object.entries(progress?.done || {})
    .filter(([id, d]) => id !== pair?.id && d?.line && !d.spoken && String(d.t) < String(pair?.t))
    .map(([, d]) => d.line);
}

/** What the checker found, as a list a learner can read. Every line says where to look. */
export function diffHTML(I, diff) {
  if (diff.none)
    return html`<p>
      ${I.T("The checker found no difference it can name between these two sentences. It looked at link words, your longest sentence and the error patterns it knows. Read both aloud and decide for yourself.", "El revisor no encontró ninguna diferencia que pueda nombrar entre estas dos oraciones. Miró las palabras de enlace, tu oración más larga y los errores que conoce. Léelas en voz alta y decide tú.")}
    </p>`;
  const li = (it) => {
    if (it.kind === "link") {
      const w = it.words.map((x) => `“${x}”`).join(", ");
      return html`<li>
        ${it.words.length === 1 ? I.T(`A link word that was not in your first sentence: ${w}.`, `Una palabra de enlace que no estaba en tu primera oración: ${w}.`) : I.T(`Link words that were not in your first sentence: ${w}.`, `Palabras de enlace que no estaban en tu primera oración: ${w}.`)}
      </li>`;
    }
    if (it.kind === "longer")
      return html`<li>
        ${I.T(`Your longest sentence was ${it.from} words. Now it is ${it.to} words.`, `Tu oración más larga tenía ${it.from} palabras. Ahora tiene ${it.to} palabras.`)}
      </li>`;
    return html`<li>
      ${it.again ? I.T("The checker found this pattern in your first sentence and in an earlier sentence of yours, and does not find it in this one: ", "El revisor encontró este patrón en tu primera oración y en otra oración tuya anterior, y no lo encuentra en esta: ") : I.T("The checker found this pattern in your first sentence (marked) and does not find it in this one: ", "El revisor encontró este patrón en tu primera oración (marcado) y no lo encuentra en esta: ")}<span
        lang="en"
        >${it.name}</span
      >.
    </li>`;
  };
  return html`<ul class="ks-diff">
    ${diff.items.map(li)}
  </ul>`;
}

/** The two sentences side by side, with only the true differences marked. */
export function pairHTML(I, view, id) {
  const { pair, diff } = view;
  const first = diff.items.filter((i) => i.in === "before").flatMap((i) => i.spans);
  const mine = diff.items.filter((i) => i.in === "after").flatMap((i) => i.spans);
  return html`<div class="ks-pair">
      <figure class="ks-card">
        <figcaption>
          ${I.T("Your first sentence", "Tu primera oración")}
          <span class="bc-small"
            >· ${I.T("sealed", "sellada")} ${formatDate(pair.sealedAt.slice(0, 10))}</span
          >
        </figcaption>
        <blockquote lang="en">${marked(pair.first, first)}</blockquote>
      </figure>
      <figure class="ks-card">
        <figcaption>
          ${I.T("Your sentence on your own", "Tu oración por tu cuenta")}
          <span class="bc-small">· ${formatDate(pair.t.slice(0, 10))}</span>
        </figcaption>
        <blockquote lang="en">${marked(pair.mine, mine)}</blockquote>
      </figure>
    </div>
    <h3 id="${id}">${I.T("What the checker found", "Lo que encontró el revisor")}</h3>
    ${diffHTML(I, diff)}
    <p class="bc-small">
      ${I.T("It checks link words, your longest sentence and error patterns. It misses a lot, and it gives no score.", "Revisa palabras de enlace, tu oración más larga y patrones de error. Se le escapan muchas cosas y no da puntaje.")}
    </p>`;
}

const sealArt = raw(
  '<svg viewBox="0 0 96 72" role="img" aria-hidden="true" focusable="false"><rect x="4" y="12" width="88" height="56" rx="6" fill="#F7F4EC" stroke="#24323F" stroke-width="2.5"/><path d="M4 16l44 30 44-30" fill="none" stroke="#24323F" stroke-width="2.5" stroke-linejoin="round"/><circle cx="48" cy="46" r="11" fill="#C8643C" stroke="#24323F" stroke-width="2.5"/><path d="M43 46l3.5 3.5L53 42" fill="none" stroke="#F7F4EC" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
);

function sealForm(I, band) {
  return html`<form class="ks-seal" data-ks-seal="${band}" novalidate>
    <label for="ksText"
      ><strong>${I.T("One sentence about me", "Una oración sobre mí")}</strong></label
    >
    <p class="bc-small" id="ksHint">
      ${I.T("You can start with: I am … or I like … . Write it in English, in your own words.", "Puedes empezar con: I am … o I like … . Escríbela en inglés, con tus palabras.")}
    </p>
    <textarea
      id="ksText"
      name="text"
      rows="3"
      maxlength="240"
      lang="en"
      spellcheck="true"
      autocapitalize="sentences"
      aria-describedby="ksHint ksNote"
    ></textarea>
    <p role="status" id="ksNote" class="bc-small" data-ks-note></p>
    <p class="bc-go">
      <button class="btn btn-primary btn-big" type="submit">
        ${icon("check")} ${I.T("Seal it", "Sellarla")}
      </button>
    </p>
    <p class="bc-small">
      ${I.T("After you seal it, you cannot change it, and the page will not show it again until a season ends. It stays on this device. Nothing is sent anywhere.", "Después de sellarla no se puede cambiar, y la página no la muestra hasta que termine una temporada. Se queda en este dispositivo. No se envía a ningún lugar.")}
    </p>
  </form>`;
}

async function modesOf(band, season) {
  const eps = await loadSeason(band, season).catch(() => []);
  const map = new Map(eps.map((e) => [e.id, e.line.mode]));
  return (id) => map.get(id) || "";
}

/** The capsule room. Opening a season writes what it showed, so that pair never changes afterward. */
async function capsuleRoom(I, base) {
  const { band, calendar } = base;
  const head = html`${backHTML(I, band)}
    <h1 tabindex="-1" data-bc-focus>${I.T("Time capsule", "Cápsula del tiempo")}</h1>`;
  if (band === "k-1")
    return html`<div class="bc ks" data-band="${band}">
      ${head}
      <p>
        ${I.T("Time capsules start in Grade 2. They need a sentence you type, and Grades K–1 build sentences from word tiles instead.", "Las cápsulas del tiempo empiezan en 2.º grado. Necesitan una oración que se escribe, y en K–1 las oraciones se arman con fichas de palabras.")}
      </p>
    </div>`;
  const capsule = loadCapsule();
  const c = capsuleOf(capsule, band);
  if (!c)
    return html`<div class="bc ks" data-band="${band}">
      ${head}
      <p>
        ${I.T("Write one sentence about yourself and seal it. At the end of each season it opens next to a sentence you wrote on your own, and the checker names any real difference.", "Escribe una oración sobre ti y séllala. Al final de cada temporada se abre junto a una oración que escribiste por tu cuenta, y el revisor nombra cualquier diferencia real.")}
      </p>
      ${sealForm(I, band)}
    </div>`;
  const progress = loadCity().bands[band];
  const today = todayISO();
  let wrote = false;
  const blocks = [];
  for (const n of [1, 2, 3]) {
    const s = calendar.seasons[n - 1];
    const modeOf = c.opened[n] ? undefined : await modesOf(band, n);
    const view = seasonView(capsule, band, n, progress, today, { off: calendar.off, modeOf, earlier: (pair) => earlierTexts(progress, pair) });
    const title = html`<h2 id="ksS${n}">${I.T(`Season ${n}: ${s.name[0]}`, `Temporada ${n}: ${s.name[1]}`)}</h2>`;
    if (view.state === "open") {
      if (view.fresh && keepOpening(capsule, band, n, view)) wrote = true;
      blocks.push(html`<section class="ks-season" aria-labelledby="ksS${n}">${title}${pairHTML(I, view, `ksD${n}`)}</section>`);
    } else
      blocks.push(html`<section class="ks-season" aria-labelledby="ksS${n}">${title}<p>${view.state === "waiting" ? I.T(`Season ${n} is over. The capsule stays sealed until you write a sentence on your own after ${formatDate(c.t.slice(0, 10))}, in an episode that asks you to write. It does not run out.`, `La temporada ${n} terminó. La cápsula sigue sellada hasta que escribas una oración por tu cuenta después del ${formatDate(c.t.slice(0, 10))}, en un episodio que pida escribir. No se vence.`) : I.T(`It opens when Season ${n} ends.`, `Se abre cuando termine la temporada ${n}.`)}</p></section>`);
  }
  if (wrote) saveCapsule(capsule);
  return html`<div class="bc ks" data-band="${band}">
    ${head}
    <section class="ks-sealed" aria-labelledby="ksSealed">
      <div class="ks-envelope">${sealArt}</div>
      <div>
        <h2 id="ksSealed">${I.T("Your sentence is sealed", "Tu oración está sellada")}</h2>
        <p>
          ${I.T(`You sealed it on ${formatDate(c.t.slice(0, 10))}. It stays on this device and the page does not show it until a season opens it.`, `La sellaste el ${formatDate(c.t.slice(0, 10))}. Se queda en este dispositivo y la página no la muestra hasta que una temporada la abra.`)}
        </p>
      </div>
    </section>
    ${blocks}
    <p class="bc-go">
      <a class="btn" href="${pathHref(band, "year")}"
        >${I.T("My Year in Bridge City", "Mi año en Ciudad Puente")}</a
      >
    </p>
  </div>`;
}
/** Entry for city-path.js: the room's page body, or "" when the room is not ours. */
export async function keepsakeRoom(I, room, base, id) {
  if (room === "capsule") return capsuleRoom(I, base);
  const book = await import("./book.js");
  return room === "year" ? book.yearRoom(I, base) : book.classBookRoom(I, base, id);
}

/** Wires the seal form. Called from city-path.js mount(). */
export function mountKeepsakes(root, ctx, I) {
  const form = root.querySelector("[data-ks-seal]");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = new FormData(form).get("text");
    const ok = checkSeal(text);
    const note = form.querySelector("[data-ks-note]");
    if (!ok.ok) {
      note.textContent = sealMessage(I, ok.why);
      return;
    }
    const capsule = loadCapsule();
    if (!seal(capsule, form.dataset.ksSeal, ok.text)) return;
    saveCapsule(capsule);
    announce(I.S("Your sentence is sealed.", "Tu oración está sellada."));
    ctx.rerender();
  });
}
export { pick };
