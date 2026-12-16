// Markup for the curator challenge (The Artwork You Can't See). View parts only: what each piece shows is decided in
// src/art-museum/curator-model.js, what is saved in curator-state.js, and events are wired in art-museum-curator.js.
import { artSVG } from "../art-museum/art.js";
import { creditLine, creditOf, CURATOR_TITLES } from "../art-museum/curator-catalog.js";
import { SECONDS } from "../art-museum/curator-data.js";
import {
  describe,
  detailOf,
  PLACES,
  planFor,
  readBack,
  reasonsFor,
  RELS,
  sentences,
  SIZES,
  sizeEs,
  sizeTarget,
} from "../art-museum/curator-model.js";
import { detailIcon, drawingSVG, relIcon } from "../art-museum/raised-drawing.js";
import { recorderHTML } from "../components.js";
import { isRecording } from "../recorder.js";
import { BASE, html, raw } from "../util.js";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const isPhoto = (id) => Boolean(creditOf(id));
/** The artwork itself, never recolored. A photo of the real work, or the tour's own drawing. */
export const artMarkup = (id, { alt = "", eager = false } = {}) =>
  isPhoto(id)
    ? `<img src="${BASE}/masterworks/${id}.webp" alt="${alt.replace(/"/g, "&quot;")}" width="${CURATOR_TITLES[id].w || 1100}" height="${CURATOR_TITLES[id].h || 740}" decoding="async" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} />`
    : artSVG(id, alt ? { label: alt } : {});

export function creditHTML(I, id) {
  const t = CURATOR_TITLES[id];
  const c = creditOf(id);
  if (!c) return html`<span>${I.T(creditLine(id, "en"), creditLine(id, "es"))}</span>`;
  return html`<span><strong>${I.T(t.title.en, t.title.es)}</strong>. ${t.artist}, ${I.T(t.year.en, t.year.es)}. ${I.T(t.medium.en, t.medium.es)}.
    <a href="${c.source}" target="_blank" rel="noopener">${c.license === "CC0" ? "CC0" : I.T("Public domain", "Dominio público")}, Wikimedia Commons</a></span>`;
}

const SOUND = raw('<svg class="cu-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>');
const LENS = raw('<svg class="cu-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.2 15.2 20 20M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>');
const hear = (I, text, es, label) =>
  html`<button type="button" class="cu-hear" data-say="${text}" aria-label="${label || I.S("Hear it", "Escuchar")}">${SOUND}</button>${I.mode === "en" || !es ? "" : html`<button type="button" class="cu-hear" data-say-es="${es}" aria-label="${I.S(`${label || "Hear it"} in Spanish`, `${label || "Escuchar"} en español`)}">${SOUND}<span aria-hidden="true">ES</span></button>`}`;

/** The framed artwork. Pins are numbered like the evidence list; both do the same thing. */
export function stageHTML(I, work, entry, { pins = false } = {}) {
  const t = CURATOR_TITLES[work.id];
  return html`<figure class="cu-stage">
    <div class="cu-frame">
      ${raw(artMarkup(work.id, { alt: I.S(`${t.title.en}. The evidence list describes each part.`, `${t.title.es}. La lista de evidencia describe cada parte.`), eager: true }))}
      ${
        pins
          ? work.details.map(
              (d, i) =>
                html`<button type="button" class="cu-pin" style="left:${d.pos[0]}%;top:${d.pos[1]}%" data-cu-find="${d.id}" data-key="pin-${d.id}" aria-pressed="${String(entry.seen.includes(d.id))}" aria-label="${I.S(`${i + 1}: ${d.np.en}`, `${i + 1}: ${d.np.es}`)}"><span aria-hidden="true">${i + 1}</span></button>`,
            )
          : ""
      }
    </div>
    <figcaption class="cu-credit">${creditHTML(I, work.id)}
      <button type="button" class="cu-zoom" data-cu-zoom data-key="zoom">${LENS} ${I.T("Zoom in", "Ampliar")}</button>
    </figcaption>
  </figure>`;
}

/** The evidence in words: the same facts the picture gives, in the same order as the pins. */
export function evidenceHTML(I, work, entry, { find = false, icons = false } = {}) {
  return html`<ol class="cu-evidence">
    ${work.details.map((d, i) => {
      const on = entry.seen.includes(d.id);
      return html`<li class="cu-ev${on && find ? " is-on" : ""}" data-cu-ev="${d.id}">
        <span class="cu-ev-n" aria-hidden="true">${i + 1}</span>
        ${icons ? html`<span class="cu-ev-icon">${raw(detailIcon(d))}</span>` : ""}
        <div class="cu-ev-copy">
          <h3 lang="en">${I.TARGET(cap(d.np.en), cap(d.np.es))}</h3>
          <p>${I.T(d.say.en, d.say.es)}</p>
        </div>
        <div class="cu-ev-do">
          ${hear(I, `${cap(d.np.en)}. ${d.say.en}`, `${cap(d.np.es)}. ${d.say.es}`, I.S(`Hear about ${d.np.en}`, `Escuchar sobre ${d.np.es}`))}
          ${find ? html`<button type="button" class="cu-found" data-cu-find="${d.id}" data-key="find-${d.id}" aria-pressed="${String(on)}" aria-label="${on ? I.S(`Found ✓: ${d.np.en}`, `Encontrado ✓: ${d.np.es}`) : I.S(`I found it: ${d.np.en}`, `Lo encontré: ${d.np.es}`)}">${on ? I.T("Found ✓", "Encontrado ✓") : I.T("I found it", "Lo encontré")}</button>` : ""}
        </div>
      </li>`;
    })}
  </ol>`;
}

export function factsHTML(I, work) {
  const list = (k, en, es) => html`<div><h3>${I.T(en, es)}</h3><ul>${work.facts[k].map((f) => html`<li>${I.T(f.en, f.es)}</li>`)}</ul></div>`;
  return html`<div class="cu-facts">
    ${list("known", "What we know", "Lo que sabemos")} ${list("ideas", "What people think", "Lo que la gente piensa")}
    ${list("unknown", "What the picture cannot tell us", "Lo que la imagen no nos dice")}
  </div>`;
}

// ── the builder ─────────────────────────────────────────────────────────────────────────────────────────────────────
function choices(I, o) {
  return html`<fieldset class="cu-slot${o.asked ? " is-asked" : ""}${o.unsure ? " is-unsure" : ""}" data-cu-slot="${o.slot}">
    <legend>${o.legend}${o.unsure ? html` <em>${I.T("Check this one", "Revisa esta")}</em>` : ""}</legend>
    <div class="cu-choices">
      ${o.options.map(
        (x) => html`<label class="cu-choice${x.icon ? " has-icon" : ""}${x.off ? " is-off" : ""}">
          <input type="radio" name="cu-${o.slot}" value="${x.id}" data-cu-pick="${o.slot}" data-key="${o.slot}-${x.id}" ${o.value === x.id ? raw("checked") : ""} ${x.off ? raw("disabled") : ""} />
          ${x.icon ? raw(x.icon) : ""}<span lang="en">${I.TARGET(x.en, x.es)}${o.gloss && I.mode === "en" ? html`<small lang="es">${x.es}</small>` : ""}</span>
        </label>`,
      )}
    </div>
  </fieldset>`;
}

/** One choice group. `view` = { asked, unsure, icons, gloss }. */
export function slotHTML(I, work, band, s, slot, view) {
  const details = (not) => work.details.map((d) => ({ id: d.id, en: d.np.en, es: d.np.es, off: not.includes(d.id), icon: view.icons ? detailIcon(d) : "" }));
  const a = detailOf(work, s.a);
  const A = a ? a.np : { en: "it", es: "eso" };
  const base = { slot, value: s[slot], asked: view.asked === slot, unsure: view.unsure.includes(slot), gloss: view.gloss };
  if (slot === "a") return choices(I, { ...base, legend: I.T("What will you describe?", "¿Qué vas a describir?"), options: details([]) });
  if (slot === "rel")
    return choices(I, { ...base, legend: I.T(`Where ${a?.np.pl ? "are" : "is"} ${A.en}?`, `¿Dónde ${a?.np.pl ? "están" : "está"} ${A.es}?`), options: planFor(band).rels.map((r) => ({ id: r, en: RELS[r].en, es: RELS[r].es, icon: view.icons ? relIcon(r) : "" })) });
  if (slot === "b")
    return choices(I, { ...base, legend: s.rel ? I.T(`${cap(RELS[s.rel].en)} what?`, `¿${cap(RELS[s.rel].es)} qué?`) : I.T("Next to which part?", "¿Con qué parte lo comparas?"), options: details([s.a]) });
  if (slot === "size") {
    const opts = Object.entries(SIZES).map(([id, x]) => ({ id, en: x.en, es: a ? sizeEs(id, a) : x.es }));
    return html`${choices(I, { ...base, legend: I.T(`How big ${a?.np.pl ? "do" : "does"} ${A.en} look?`, `¿De qué tamaño se ve ${A.es}?`), options: planFor(band).early ? opts.filter((x) => x.id !== "same") : opts })}
    ${planFor(band).first.includes("vs") && s.size ? choices(I, { ...base, slot: "vs", value: sizeTarget(s), asked: false, unsure: false, legend: I.T(`${cap(SIZES[s.size].en)} what?`, `¿${cap(SIZES[s.size].es)} qué?`), options: details([s.a]).map((x) => ({ ...x, icon: "" })) }) : ""}`;
  }
  if (slot === "at") return choices(I, { ...base, legend: I.T(`Where in the picture ${a?.np.pl ? "are" : "is"} ${A.en}?`, `¿En qué parte de la imagen ${a?.np.pl ? "están" : "está"} ${A.es}?`), options: Object.entries(PLACES).map(([id, x]) => ({ id, en: x.en, es: x.es })) });
  if (slot === "because") return choices(I, { ...base, legend: I.T("How can you tell?", "¿Cómo lo sabes?"), options: reasonsFor(work, s).map((x) => ({ id: x.id, en: `because ${x.en}`, es: `porque ${x.es}` })) });
  return choices(I, { ...base, legend: I.T(`What ${a?.np.pl ? "do" : "does"} ${A.en} look like?`, `¿Cómo ${a?.np.pl ? "son" : "es"} ${A.es}?`), options: a ? [{ id: "yes", en: a.lookShort.en, es: a.lookShort.es }, { id: "", en: "I will leave this out for now", es: "Por ahora no lo digo" }] : [] });
}

export function sentenceHTML(I, work, s, { es = false } = {}) {
  const full = describe(work, s);
  const ready = Boolean(s.a && s.rel && s.b);
  return html`<div class="cu-words">
    <p class="cu-words-k">${I.T("Your words to Imani", "Tus palabras para Imani")}</p>
    <p class="cu-words-en" lang="en">${sentences(work, s).map((x) => html`<span>${x.en}</span> `)}</p>
    ${es || I.mode !== "en" ? html`<p class="cu-words-es" lang="es">${full.es}</p>` : ""}
    ${ready ? hear(I, full.en, full.es, I.S("Hear my words", "Escuchar mis palabras")) : ""}
  </div>`;
}

// ── drawings ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** One raised-line drawing with the same content in words under it. */
export function drawingHTML(I, work, s, { title, words = true } = {}) {
  const lines = readBack(work, s);
  const text = lines.map((x) => I.S(x.en, x.es)).join(" ");
  return html`<figure class="cu-film">
    <figcaption>${title}</figcaption>
    ${raw(drawingSVG(work, s, text))}
    ${words ? html`<ul class="cu-back">${lines.map((x) => html`<li>${I.T(x.en, x.es)}</li>`)}</ul>` : ""}
  </figure>`;
}

/** The part of the original both details are in. Cropped, never recolored, and the crop is recorded in the caption. */
export function cropHTML(I, work, s) {
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  if (!a || !b) return "";
  const l = Math.min(a.box[0], b.box[0]);
  const t = Math.min(a.box[1], b.box[1]);
  const w = Math.max(a.box[0] + a.box[2], b.box[0] + b.box[2]) - l;
  const h = Math.max(a.box[1] + a.box[3], b.box[1] + b.box[3]) - t;
  const meta = CURATOR_TITLES[work.id];
  const ar = (meta.w || 400) / (meta.h || 300);
  return html`<figure class="cu-film cu-source">
    <figcaption>${I.T("The artwork: look again", "La obra: mira otra vez")}</figcaption>
    <div class="cu-crop" style="aspect-ratio:${((w * ar) / h).toFixed(3)}">
      <div style="width:${(10000 / w).toFixed(2)}%;left:${((-100 * l) / w).toFixed(2)}%;top:${((-100 * t) / h).toFixed(2)}%">${raw(artMarkup(work.id, { alt: I.S(`The artwork, cropped to ${a.np.en} and ${b.np.en}`, `La obra, recortada para mostrar ${a.np.es} y ${b.np.es}`) }))}</div>
    </div>
    <p class="cu-fine">${I.T("This is one part of the artwork. We did not change the colors.", "Esta es una parte de la obra. No cambiamos los colores.")}</p>
  </figure>`;
}

/** The evidence for the two chosen parts, in words, under the comparison. */
export const pairEvidenceHTML = (I, work, s) =>
  html`<ul class="cu-back">${[s.a, s.b].map((id) => detailOf(work, id)).map((d) => html`<li><strong>${I.T(cap(d.np.en), cap(d.np.es))}:</strong> ${I.T(d.say.en, d.say.es)}</li>`)}</ul>`;

// ── label ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const p = (en, es) => ({ en, es });
export const FIELD_COPY = Object.freeze({
  link: { head: p("Why do these two belong together?", "¿Por qué van juntas estas dos obras?"), frame: p("Both artworks have ___. I know because I see ___.", "Las dos obras tienen ___. Lo sé porque veo ___.") },
  same: { head: p("What is the same? Use what you see in both works.", "¿En qué se parecen? Usa lo que ves en las dos."), frame: p("In the first one I see ___. In the second one I see ___. Both show ___.", "En la primera veo ___. En la segunda veo ___. Las dos muestran ___.") },
  different: { head: p("What is different?", "¿En qué se diferencian?"), frame: p("In the first one ___, but in the second one ___.", "En la primera ___, pero en la segunda ___.") },
  observe: { head: p("What can anyone check in the artwork?", "¿Qué puede comprobar cualquiera en la obra?"), frame: p("I see ___. It is ___ the ___.", "Veo ___. Está ___ de ___.") },
  interpret: { head: p("What do you think it means? Say why.", "¿Qué crees que significa? Di por qué."), frame: p("This makes me think ___ because ___. Someone else might think ___.", "Esto me hace pensar ___ porque ___. Otra persona podría pensar ___.") },
});

export function fieldHTML(I, f, value, { frames, chips = [] }) {
  const c = FIELD_COPY[f];
  return html`<div class="cu-field">
    <label for="cu-${f}">${I.T(c.head.en, c.head.es)}</label>
    ${frames ? html`<p class="cu-frame-line" lang="en">${I.TARGET(c.frame.en, c.frame.es)}</p>` : ""}
    <textarea id="cu-${f}" data-cu-field="${f}" data-key="field-${f}" rows="3" maxlength="600" spellcheck="true">${value}</textarea>
    ${chips.length ? html`<div class="cu-chips" role="group" aria-label="${I.S("Evidence you can add", "Evidencia que puedes agregar")}">${chips.map((x, i) => html`<button type="button" data-cu-add="${f}" data-cu-text="${x.en}" data-key="add-${f}-${i}" lang="en">+ ${x.en}</button>`)}</div>` : ""}
  </div>`;
}

export function pairPickHTML(I, work, entry, { both = false } = {}) {
  const l = entry.label;
  const pick = SECONDS[l.pair];
  return html`<fieldset class="cu-slot">
      <legend>${I.T("Choose a second artwork to hang next to it", "Elige una segunda obra para colgar al lado")}</legend>
      <div class="cu-pairs">
        ${work.seconds.map((id) => html`<label class="cu-pair">
          <input type="radio" name="cu-pair" value="${id}" data-cu-pair data-key="pair-${id}" ${l.pair === id ? raw("checked") : ""} />
          <span class="cu-pair-art">${isPhoto(id) ? html`<img src="${BASE}/masterworks/thumbs/${id}.webp" alt="" width="210" height="150" loading="lazy" decoding="async" />` : raw(artSVG(id))}</span>
          <span class="cu-pair-copy"><strong>${I.T(CURATOR_TITLES[id].title.en, CURATOR_TITLES[id].title.es)}</strong> ${SECONDS[id].evidence.map((x) => html`<small>${I.T(x.en, x.es)}</small>`)}</span>
        </label>`)}
      </div>
    </fieldset>
    ${
      both && pick
        ? html`<fieldset class="cu-slot"><legend>${I.T("What do both pictures have?", "¿Qué tienen las dos imágenes?")}</legend>
            <div class="cu-choices">${pick.both.map((x) => html`<label class="cu-choice"><input type="radio" name="cu-both" value="${x.id}" data-cu-both data-key="both-${x.id}" ${l.both === x.id ? raw("checked") : ""} /><span lang="en">${I.TARGET(x.en, x.es)}</span></label>`)}</div>
          </fieldset>`
        : ""
    }`;
}

/** The museum label as it would hang on the wall. The same markup prints. */
export function labelCardHTML(I, work, entry, parts) {
  const ids = [work.id, entry.label.pair].filter(Boolean);
  return html`<article class="cu-label" aria-label="${I.S("My museum label", "Mi etiqueta del museo")}">
    <div class="cu-label-arts" data-n="${ids.length}">${ids.map((id) => html`<figure>${raw(artMarkup(id, { eager: true }))}<figcaption>${I.T(CURATOR_TITLES[id].title.en, CURATOR_TITLES[id].title.es)}</figcaption></figure>`)}</div>
    ${parts.map((x) => html`<section><h3>${I.T(x.head.en, x.head.es)}</h3><p>${x.text}</p></section>`)}
    <div class="cu-label-credits">${ids.map((id) => html`<p>${creditHTML(I, id)}</p>`)}</div>
  </article>`;
}

export function rehearseHTML(I, key) {
  return html`<p class="cu-fine">${I.T("Say your words out loud. Then listen. Your recording stays in this tab. It is never sent. You can skip this.", "Di tus palabras en voz alta. Luego escucha. Tu grabación se queda en esta pestaña. Nunca se envía. Puedes saltar esto.")}</p>
    ${recorderHTML(key, { i18n: I, recording: isRecording(key) })}`;
}
