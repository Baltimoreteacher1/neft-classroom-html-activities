// Family Moments: one talk, right now, wherever the family already is.
// Research used: Dual Capacity-Building (capabilities + confidence, not schoolwork-as-deficit);
// IES REL family-and-caregiver activities (everyday settings, home language first);
// home-language family engagement associated with vocabulary growth (Spanish FEAs).
// This module invents no scores, timers, or accounts. Talk stamps stay on this device.
import { BASE, announce, copyText, html, icon, safeJson, storage } from "../util.js";
import { placeThumbHTML, sceneStageHTML, turnIndexForSpot } from "./family-scenes.js";

export { sceneHTML } from "./family-scenes.js";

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
    spot: typeof raw.spot === "string" ? raw.spot : "",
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
    spots: Array.isArray(loc.spots) ? loc.spots : [],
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

function chip(kind, id, pressed, label, hint, place = "") {
  return html`<button
    type="button"
    class="fam-moment-chip${place ? " fam-moment-chip--scene" : ""}"
    data-fam-moment-${kind}="${id}"
    aria-pressed="${pressed ? "true" : "false"}"
  >
    ${place ? placeThumbHTML(place) : ""}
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
  const spots = loc?.spots || [];
  const activeSpot = spots.some((s) => s.id === state.spot) ? state.spot : "";
  const activeTurn = turnIndexForSpot(spots, activeSpot, model.turns.length, model.minutes);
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
        ${(catalog.places || []).map((p) => chip("place", p.id, p.id === model.place, pair(I, p.label), pair(I, p.hint), p.id))}
      </div>
    </fieldset>
    <fieldset class="fam-moment-mins">
      <legend>${I.T("How long do you have?", "¿Cuánto tiempo tienen?")}</legend>
      <div class="fam-moment-chip-row" role="group">
        ${MINUTE_CHOICES.map((n) => chip("mins", String(n), n === model.minutes, I.T(`${n} minutes`, `${n} minutos`), ""))}
      </div>
    </fieldset>
    <article class="fam-moment-card fam-moment-card--scene">
      <div class="fam-moment-left">
      ${sceneStageHTML(I, {
        place: model.place,
        spots,
        activeSpot,
        minutes: model.minutes,
        label: model.label,
      })}
      <p class="fam-moment-stage-hint fine">
        ${I.T("Tap something in the room to open a talk turn.", "Toque algo en la escena para abrir un turno de conversación.")}
      </p>
      <div
        class="fam-moment-spot-chips"
        role="group"
        aria-label="${I.T("Objects to talk about", "Objetos para conversar")}"
      >
        ${spots.map(
          (s) =>
            html`<button
              type="button"
              class="fam-moment-spot-chip${s.id === activeSpot ? " fam-moment-spot-chip--on" : ""}"
              data-fam-moment-spot="${s.id}"
              aria-pressed="${s.id === activeSpot ? "true" : "false"}"
            >
              ${pair(I, s.label)}
            </button>`,
        )}
      </div>
      </div>
      <div class="fam-moment-right">
      <p class="fam-moment-klu">
        <span>${I.T("School language move", "Uso del lenguaje en la escuela")}</span> ${model.klu}
      </p>
      <ol class="fam-moment-turns">
        ${model.turns.map(
          (t, n) =>
            html`<li
              class="fam-moment-turn${activeTurn === n ? " fam-moment-turn--active" : activeSpot && activeTurn !== n ? " fam-moment-turn--quiet" : ""}"
              ${activeTurn === n ? "data-fam-moment-turn-active" : ""}
            >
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

let momentsLumaHooks = null;

export function mountMoments(root, luma) {
  const section = root?.querySelector?.("[data-fam-moments]");
  if (!section) return;
  momentsLumaHooks?.abort?.();
  const ac = new AbortController();
  momentsLumaHooks = ac;
  const mood = (state) => luma?.set?.(state);
  for (const el of section.querySelectorAll("[data-fam-moment-spot]")) {
    el.addEventListener("pointerenter", () => mood("encouraging"), { signal: ac.signal });
    el.addEventListener("pointerleave", () => mood("idle"), { signal: ac.signal });
    el.addEventListener("focus", () => mood("pointing"), { signal: ac.signal });
    el.addEventListener("blur", () => mood("idle"), { signal: ac.signal });
  }
}

export function unmountMoments() {
  momentsLumaHooks?.abort?.();
  momentsLumaHooks = null;
}

export function onFamilyMomentsClick(e, ctx) {
  const spot = e.target.closest("[data-fam-moment-spot]");
  if (spot) {
    saveMomentState({ spot: spot.dataset.famMomentSpot });
    ctx.rerender();
    return true;
  }
  const place = e.target.closest("[data-fam-moment-place]");
  if (place) {
    saveMomentState({ place: place.dataset.famMomentPlace, spot: "" });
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
