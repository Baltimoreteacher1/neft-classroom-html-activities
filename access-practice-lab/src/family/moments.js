// Family Moments: one talk, right now, wherever the family already is.
// Research used: Dual Capacity-Building (capabilities + confidence, not schoolwork-as-deficit);
// IES REL family-and-caregiver activities (everyday settings, home language first);
// home-language family engagement associated with vocabulary growth (Spanish FEAs).
// This module invents no scores, timers, or accounts. Talk stamps stay on this device.
import { BASE, announce, copyText, html, icon, safeJson, storage } from "../util.js";

const STORE_KEY = "accessPracticeLab:v1:family-moments";
export const PLACE_IDS = ["dinner", "walk", "car", "chores", "bedtime", "waiting"];
export const MINUTE_CHOICES = [2, 5, 10];

const asDate = (d) => {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const pair = (I, o) => (o && typeof o === "object" ? I.T(o.en, o.es) : "");

export function loadMomentState() {
  const raw = safeJson(storage.get(STORE_KEY), {}) || {};
  return {
    place: PLACE_IDS.includes(raw.place) ? raw.place : "",
    minutes: MINUTE_CHOICES.includes(Number(raw.minutes)) ? Number(raw.minutes) : 5,
    talked: raw.talked && typeof raw.talked === "object" ? raw.talked : {},
  };
}

export function saveMomentState(patch) {
  const next = { ...loadMomentState(), ...patch };
  storage.set(STORE_KEY, JSON.stringify(next));
  return next;
}

/**
 * One talk for a place, time, date and grade band. Pure: the catalog is family-moments.json.
 * 2 minutes = first turn only; 5 = three turns; 10 = three turns plus the English bridge.
 */
export function pickMoment(catalog, { place, minutes = 5, date = new Date(), band = "3-5" } = {}) {
  const places = catalog?.places || [];
  const loc = places.find((p) => p.id === place) || places[0];
  if (!loc?.variants?.length) return null;
  const mins = MINUTE_CHOICES.includes(Number(minutes)) ? Number(minutes) : 5;
  const i = hash(`${loc.id}:${band}:${asDate(date)}`) % loc.variants.length;
  const variant = loc.variants[i];
  const turns = mins === 2 ? variant.turns.slice(0, 1) : variant.turns.slice(0, 3);
  return {
    place: loc.id,
    klu: loc.klu,
    picture: loc.picture,
    label: loc.label,
    hint: loc.hint,
    know: loc.know,
    minutes: mins,
    variantId: variant.id,
    turns,
    bridge: mins >= 5 ? variant.bridge : "",
    grownup: variant.grownup,
    stampKey: `${asDate(date)}:${loc.id}:${variant.id}:${mins}`,
  };
}

export function shareText(model) {
  if (!model) return "";
  const turns = model.turns.map((t, n) => `${n + 1}. ${t.en}\n   ${t.es}`).join("\n");
  const bridge = model.bridge ? `\nEnglish start: ${model.bridge}` : "";
  return `${model.label.en} / ${model.label.es} · ${model.minutes} min\n${model.know.en}\n${model.know.es}\n\n${turns}${bridge}\n\nAny language is welcome. Practice, not a grade.`;
}

const picture = (name) => `${BASE}/pictures/${name}`;

function chip(kind, id, pressed, label, hint, thumb = "") {
  return html`<button
    type="button"
    class="fam-moment-chip${thumb ? " fam-moment-chip--scene" : ""}"
    data-fam-moment-${kind}="${id}"
    aria-pressed="${pressed ? "true" : "false"}"
  >
    ${thumb ? html`<img src="${picture(thumb)}" alt="" width="96" height="64" decoding="async" />` : ""}
    <span>
      <strong>${label}</strong>
      ${hint ? html`<span>${hint}</span>` : ""}
    </span>
  </button>`;
}

export function momentCardHTML(I, catalog, band, date = new Date()) {
  const state = loadMomentState();
  const place = state.place || "dinner";
  const model = pickMoment(catalog, { place, minutes: state.minutes, date, band });
  if (!model) return "";
  const talked = Boolean(state.talked[model.stampKey]);
  const loc = (catalog.places || []).find((p) => p.id === model.place);
  return html`<section
    class="fam-moments panel"
    id="famMoments"
    aria-labelledby="famMomentsTitle"
    data-fam-moments
  >
    <p class="eyebrow">${I.T("Start here · no login", "Empiecen aquí · sin cuenta")}</p>
    <h2 id="famMomentsTitle">${I.T("A talk for right now", "Una conversación para ahora")}</h2>
    <p class="lead">
      ${I.T("Tap where you are. Talk in any language. English is optional.", "Toque dónde están. Conversen en cualquier idioma. El inglés es opcional.")}
    </p>
    <p class="fam-moment-know">${pair(I, model.know)}</p>
    <fieldset class="fam-moment-places">
      <legend>${I.T("Where are you?", "¿Dónde están?")}</legend>
      <div class="fam-moment-chip-row" role="group">
        ${(catalog.places || []).map((p) => chip("place", p.id, p.id === model.place, pair(I, p.label), pair(I, p.hint), p.picture))}
      </div>
    </fieldset>
    <fieldset class="fam-moment-mins">
      <legend>${I.T("How long do you have?", "¿Cuánto tiempo tienen?")}</legend>
      <div class="fam-moment-chip-row" role="group">
        ${MINUTE_CHOICES.map((n) => chip("mins", String(n), n === model.minutes, I.T(`${n} minutes`, `${n} minutos`), ""))}
      </div>
    </fieldset>
    <article class="fam-moment-card">
      <figure class="fam-moment-visual fam-moment-visual--${model.place}">
        <img
          src="${picture(loc?.picture || "ds/family-home.svg")}"
          alt=""
          width="720"
          height="360"
          decoding="async"
        />
        <figcaption>
          ${pair(I, model.label)} · ${I.T(`${model.minutes} minutes`, `${model.minutes} minutos`)}
        </figcaption>
      </figure>
      <p class="fam-moment-klu">
        <span>${I.T("School language move", "Uso del lenguaje en la escuela")}</span> ${model.klu}
      </p>
      <ol class="fam-moment-turns">
        ${model.turns.map(
          (t, n) =>
            html`<li class="fam-moment-turn">
              <span class="fam-moment-n" aria-hidden="true">${n + 1}</span>
              <div>
                <p class="fam-moment-q">${pair(I, t)}</p>
                <div class="fam-prompt-audio">
                  ${!I.spanish ? html`<button type="button" class="ghost small" data-say="${t.en}">${I.T("Listen in English", "Escuchar en inglés")}</button>` : ""}
                  ${I.spanish || I.bilingual ? html`<button type="button" class="ghost small" data-say-es="${t.es}">${I.T("Listen in Spanish", "Escuchar en español")}</button>` : ""}
                </div>
              </div>
            </li>`,
        )}
      </ol>
      ${
        model.bridge
          ? html`<p class="fam-moment-bridge">
              <strong>${I.T("Optional English start:", "Comienzo opcional en inglés:")}</strong>
              <span lang="en">${model.bridge}</span>
            </p>`
          : ""
      }
      <p class="fam-moment-grown">
        <strong>${I.T("You", "Usted")}</strong> ${pair(I, model.grownup)}
      </p>
      <p class="fam-moment-status" role="status">
        ${talked ? I.T("You talked. That is the whole win.", "Conversaron. Eso es el logro.") : ""}
      </p>
      <pre class="visually-hidden" data-fam-moment-share>${shareText(model)}</pre>
      <div class="fam-cta">
        <button
          type="button"
          class="btn btn-primary"
          data-fam-moment-talked="${model.stampKey}"
          aria-pressed="${talked ? "true" : "false"}"
        >
          ${icon("check")}
          ${talked ? I.T("We talked", "Hablamos") : I.T("We talked about this", "Hablamos de esto")}
        </button>
        <button type="button" class="btn" data-fam-moment-copy>
          ${I.T("Copy to text a grown-up", "Copiar para enviar por mensaje")}
        </button>
        <a class="btn" href="${BASE}/family/today?grades=${encodeURIComponent(band)}"
          >${I.T("Full 10-minute plan", "Plan completo de 10 minutos")}</a
        >
      </div>
    </article>
  </section>`;
}

export async function momentsCardHTML(I, band, date = new Date()) {
  try {
    const res = await fetch(`${BASE}/content/family-moments.json`, { cache: "no-cache" });
    if (!res.ok) return "";
    return momentCardHTML(I, await res.json(), band, date);
  } catch {
    return "";
  }
}

export function onFamilyMomentsClick(e, ctx) {
  const place = e.target.closest("[data-fam-moment-place]");
  if (place) {
    saveMomentState({ place: place.dataset.famMomentPlace });
    ctx.rerender();
    return true;
  }
  const mins = e.target.closest("[data-fam-moment-mins]");
  if (mins) {
    saveMomentState({ minutes: Number(mins.dataset.famMomentMins) });
    ctx.rerender();
    return true;
  }
  const talked = e.target.closest("[data-fam-moment-talked]");
  if (talked) {
    const state = loadMomentState();
    const key = talked.dataset.famMomentTalked;
    const next = { ...state.talked };
    if (next[key]) delete next[key];
    else next[key] = true;
    saveMomentState({ talked: next });
    const msg = next[key]
      ? ctx.prefs?.lang === "es"
        ? "Conversación guardada en este dispositivo. No es una calificación."
        : "Conversation saved on this device. Not a grade."
      : "";
    if (msg) announce(msg);
    ctx.rerender();
    return true;
  }
  if (e.target.closest("[data-fam-moment-copy]")) {
    const share = e.target.closest("[data-fam-moments]")?.querySelector("[data-fam-moment-share]");
    copyText(share?.textContent?.trim() || "");
    announce(
      ctx.prefs?.lang === "es" ? "Copiado para enviar por mensaje." : "Copied to share by text.",
    );
    return true;
  }
  return false;
}
