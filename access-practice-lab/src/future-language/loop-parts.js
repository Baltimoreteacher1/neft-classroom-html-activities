// The pieces every listen-loop screen is built from: choices, the message, the budget, the map with its text, the
// listener's reply and the before-and-after. They read the pure engine (loop-engine.js) and draw; they decide nothing.
// The message itself is English practice, so its sentences stay English with the Spanish beside them (I.TARGET).

import { html, icon, raw } from "../util.js";
import { compare, dollars, messageParts, readValues, unitsLeft, worldFor } from "./loop-engine.js";
import { cityMapHTML, councilScene, quickScene } from "./loop-map.js";

const pair = (I, t) => I.T(t.en, t.es);
const target = (I, t) => I.TARGET(t.en, t.es);
const plain = (I, t) => I.S(t.en, t.es);
const on = (yes, attr) => (yes ? raw(attr) : "");

export const GLYPH = {
  site: `<path d="M3 10L12 4l9 6v1H3zM5 12h2v6H5zM11 12h2v6h-2zM17 12h2v6h-2zM3 19h18v2H3z"/>`,
  bus: `<path d="M4 5h16a1 1 0 0 1 1 1v11h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3V6a1 1 0 0 1 1-1zm1 3v4h4V8zm5 0v4h4V8zm5 0v4h4V8z"/>`,
  roof: `<path d="M3 12L12 4l9 8h-3v8H6v-8zM8 11.500L12 8l4 3.500z" fill-rule="evenodd"/>`,
  tree: `<path d="M12 2a6 6 0 0 1 5 9.300A4.500 4.500 0 0 1 14 18h-1v4h-2v-4h-1a4.500 4.500 0 0 1-3-6.700A6 6 0 0 1 12 2z"/>`,
};
export const glyph = (name) =>
  GLYPH[name]
    ? raw(`<svg class="lp-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${GLYPH[name]}</svg>`)
    : "";

export const sayBtn = (I, text, label = ["Read aloud", "Escuchar"]) =>
  html`<button type="button" class="lp-quiet" data-lp-say="${text}">
    ${icon("volume")} ${I.T(...label)}
  </button>`;

/** One question with a few answers: native radio buttons, so arrow keys and screen readers work as usual. */
export function choicesHTML(I, { name, legend, hint = "", items, value, english = true, cls = "" }) {
  return html`<fieldset class="lp-choices ${cls}">
    <legend>${legend}</legend>
    ${hint ? html`<p class="lp-hint">${hint}</p>` : ""}
    <div class="lp-options">
      ${items.map(
        (x) => html`<label class="lp-option">
          <input type="radio" name="lp-${name}" id="lp-${name}-${x.id}" value="${x.id}" data-lp-pick="${name}" ${on(value === x.id, "checked")} />
          ${glyph(x.icon)}
          <span><strong>${(english ? target : pair)(I, x.text || x.label)}</strong>${x.detail ? html`<small>${pair(I, x.detail)}</small>` : ""}</span>
        </label>`,
      )}
    </div>
  </fieldset>`;
}

/** A source with its small bar chart. Bars are decoration; every number is printed. */
export function sourceHTML(I, source, inner = "") {
  const c = source.chart;
  return html`<section class="lp-source" aria-label="${plain(I, source.name)}">
    <p class="lp-source-name"><strong>${pair(I, source.name)}</strong> <span>${pair(I, source.by)}</span></p>
    ${
      c
        ? html`<table class="lp-bars">
            <caption>${pair(I, c.title)}</caption>
            <tbody>
              ${c.rows.map(
                ([place, n]) => html`<tr>
                  <th scope="row">${place}</th>
                  <td><span class="lp-bar" style="--v:${Math.round((n / c.max) * 100)}%"></span><b>${n}${c.unit}</b></td>
                </tr>`,
              )}
            </tbody>
          </table>`
        : ""
    }
    ${inner}
  </section>`;
}

const sceneOf = (spec, env, opts) => (spec.budget.units === 1 ? quickScene(env) : councilScene(env, opts));

/** The map and its text twin: every state in the picture is also a sentence in the list. */
export function mapHTML(I, spec, msg, { first = null, id = "map", title = "", changed = null, equity = false, later = false, animate = false, list = true } = {}) {
  const env = readValues(spec, msg, first);
  const world = worldFor(spec, msg, first);
  const marked = new Set((changed || []).filter((f) => f.changed).map((f) => f.id));
  return html`<figure class="lp-map">
    ${title ? html`<figcaption>${title}</figcaption>` : ""}
    ${cityMapHTML(I, sceneOf(spec, env, { equity, later }), {
      id,
      animate,
      alt: `${I.S("Map of Port Linden.", "Mapa de Port Linden.")} ${world.map((f) => plain(I, f.text)).join(" ")}`,
    })}
    ${
      list
        ? html`<ul class="lp-world">
            ${world.map(
              (f) => html`<li class="${marked.has(f.id) ? "is-changed" : ""}">
                <strong>${pair(I, f.label)}${marked.has(f.id) ? html` <em>${I.T("Changed", "Cambió")}</em>` : ""}</strong>
                <span>${pair(I, f.text)}</span>
              </li>`,
            )}
          </ul>`
        : ""
    }
  </figure>`;
}

/** Budget: ten units, moved with plus and minus. `first` prints what the first plan had beside each row. */
export function budgetHTML(I, spec, plan, { first = null, locked = false } = {}) {
  const left = unitsLeft(spec, plan);
  const { units, unitValue, levers } = spec.budget;
  return html`<div class="lp-budget">
    <p class="lp-left" aria-live="polite" id="lpLeft">
      <strong>${left}</strong> ${I.T(left === 1 ? "unit left to place" : "units left to place", left === 1 ? "unidad por colocar" : "unidades por colocar")}
      <span>${dollars(left * unitValue)} ${I.T("of", "de")} ${dollars(units * unitValue)}</span>
    </p>
    <ul>
      ${levers.map((l) => {
        const n = plan[l.id];
        const name = plain(I, l.label);
        const note = first ? I.T(`First plan: ${first[l.id]}`, `Primer plan: ${first[l.id]}`) : "";
        return html`<li class="lp-lever is-${l.id}">
          <div class="lp-lever-name">${glyph(l.icon)}<strong>${pair(I, l.label)}</strong></div>
          <div class="lp-step" role="group" aria-label="${name}">
            <button type="button" id="lp-less-${l.id}" data-lp-unit="${l.id}" data-by="-1" aria-label="${I.S(`Take a unit from ${name}`, `Quitar una unidad de ${name}`)}" ${on(locked || n === 0, 'aria-disabled="true"')}>&minus;</button>
            <output aria-live="polite"><b>${n}</b> <span>${dollars(n * unitValue)}</span></output>
            <button type="button" id="lp-more-${l.id}" data-lp-unit="${l.id}" data-by="1" aria-label="${I.S(`Add a unit to ${name}`, `Agregar una unidad a ${name}`)}" ${on(locked || left === 0, 'aria-disabled="true"')}>+</button>
          </div>
          <span class="lp-coins" aria-hidden="true">${Array.from({ length: units }, (_, i) => raw(`<i class="${i < n ? "is-on" : ""}"></i>`))}</span>
          <p>${pair(I, l.detail)} ${l.steps ? pair(I, l.steps) : ""} ${note ? html`<b class="lp-was">${note}</b>` : ""}</p>
        </li>`;
      })}
    </ul>
  </div>`;
}

/** The message as a letter. Every sentence says which choice it came from; empty ones show what is still needed. */
export function letterHTML(I, spec, msg, { round = 1, title = "", quote = "" } = {}) {
  const p = messageParts(spec, msg, round);
  const to = spec.listeners.find((l) => l.id === msg.listener);
  const money = p.plan.map((x) => ({
    en: x.amount ? `${x.label.en}, ${dollars(x.amount)}` : x.label.en,
    es: x.amount ? `${x.label.es}, ${dollars(x.amount)}` : x.label.es,
  }));
  const planText = money.length
    ? { en: `I recommend: ${money.map((m) => m.en).join("; ")}.`, es: `Recomiendo: ${money.map((m) => m.es).join("; ")}.` }
    : null;
  const rows = [
    ["plan", ["Plan", "Plan"], planText],
    ...(p.target ? [["target", ["Order", "Orden"], p.target.label]] : []),
    ...(spec.claims ? [["claim", ["Point", "Idea"], p.claim?.text]] : []),
    ["fact", ["Evidence", "Dato"], p.fact?.text, p.source?.name],
    ...(spec.reasons ? [["reason", ["Reason", "Razón"], p.reason?.text]] : []),
    ...(round === 2 && p.why ? [["why", ["My decision", "Mi decisión"], p.why.text]] : []),
  ];
  return html`<section class="lp-letter" aria-label="${title ? "" : I.S("Your message", "Tu mensaje")}">
    ${title ? html`<h3>${title}</h3>` : ""}
    <p class="lp-to">${I.T("To", "Para")}: <strong>${to.name}</strong>, ${pair(I, to.role)}</p>
    <dl>
      ${rows.map(
        ([id, name, text, source]) => html`<div class="${text ? "" : "is-empty"}${quote === id ? " is-quoted" : ""}">
          <dt>${I.T(...name)}</dt>
          <dd>${text ? target(I, text) : I.T("Not chosen yet", "Falta elegir")}${source ? html` <cite>${pair(I, source)}</cite>` : ""}</dd>
        </div>`,
      )}
    </dl>
    ${msg.words ? html`<div class="lp-own"><p>${I.T("In my own words", "Con mis palabras")}</p><blockquote dir="auto">${msg.words}</blockquote></div>` : ""}
  </section>`;
}

/** A simple drawn portrait per listener, so a reply has a face. */
const FACES = {
  patel: `<path d="M12 64C12 48 22 42 36 42S60 48 60 64Z" fill="#1fa6a2"/><path d="M19 26C17 6 55 6 53 26V44H47V28H25V44H19Z" fill="#17324d"/><circle cx="36" cy="27" r="13" fill="#b97a50"/><path d="M23 24Q34 23 40 14Q44 22 49 24Q47 10 36 11Q25 10 23 24Z" fill="#17324d"/><path d="M29 44L36 52L43 44" fill="none" stroke="#f7f4ec" stroke-width="3"/><path d="M31 33Q36 37 41 33" fill="none" stroke="#17324d" stroke-width="2" stroke-linecap="round"/>`,
  jordan: `<path d="M12 64C12 48 22 42 36 42S60 48 60 64Z" fill="#f2c15b"/><circle cx="36" cy="27" r="13" fill="#e0ad84"/><path d="M22 26Q18 12 30 10Q38 4 46 10Q55 13 50 26Q47 18 40 18Q28 20 22 26Z" fill="#6b4630"/><path d="M31 33Q36 37 41 33" fill="none" stroke="#17324d" stroke-width="2" stroke-linecap="round"/><path d="M26 45V64M46 45V64" stroke="#17324d" stroke-width="3"/>`,
  okafor: `<path d="M12 64C12 48 22 42 36 42S60 48 60 64Z" fill="#17324d"/><circle cx="36" cy="27" r="13" fill="#7a4a30"/><path d="M23 24Q24 11 36 11T49 24Q42 17 36 18T23 24Z" fill="#24323f"/><path d="M26 27h8v5h-8zM38 27h8v5h-8zM34 29h4" fill="none" stroke="#f7f4ec" stroke-width="1.6"/><path d="M31 36Q36 39 41 36" fill="none" stroke="#f7f4ec" stroke-width="1.8" stroke-linecap="round"/>`,
  ada: `<path d="M12 64C12 48 22 42 36 42S60 48 60 64Z" fill="#f2c15b"/><circle cx="36" cy="30" r="13" fill="#8a5638"/><path d="M12 22Q36 14 60 22Q50 8 36 8T12 22Z" fill="#f7f4ec" stroke="#17324d" stroke-width="2" stroke-linejoin="round"/><path d="M31 36Q36 40 41 36" fill="none" stroke="#17324d" stroke-width="2" stroke-linecap="round"/>`,
};
export const faceHTML = (id) =>
  raw(`<svg class="lp-face" viewBox="0 0 72 72" aria-hidden="true" focusable="false"><circle cx="36" cy="36" r="35" fill="#dff1ee"/>${FACES[id] || ""}</svg>`);

/** Characters are written by people and answer by rule; the page says so every time. */
export const scriptedNote = (I) =>
  html`<p class="lp-note">${I.T("This character is written in advance and follows the rule shown. It is not a live AI, and it does not read your own words, your spelling or your accent.", "Este personaje está escrito de antemano y sigue la regla que se muestra. No es una IA en vivo y no lee tus propias palabras, tu ortografía ni tu acento.")}</p>`;

/** The message came back: the parts do not support each other yet. */
export function heldHTML(I, spec, play) {
  const who = spec.listeners.find((l) => l.id === play.now.listener);
  return html`<section class="lp-reply is-held" aria-labelledby="lpHeld">
    ${faceHTML(who.id)}
    <div>
      <h3 id="lpHeld" tabindex="-1">${I.T(`${who.name} cannot use this yet`, `${who.name} todavía no puede usar esto`)}</h3>
      <p class="lp-say">${pair(I, spec.holds[play.held])}</p>
    </div>
  </section>`;
}

/** What the listener understood, what is still open, the source they quote and the rule behind the reply. */
export function replyHTML(I, spec, msg, res, { round = 1, heading = "lpReply" } = {}) {
  const who = spec.listeners.find((l) => l.id === msg.listener);
  const { fact, source } = messageParts(spec, msg, round);
  const spoken = { en: [res.point?.en, res.heard.en, res.ask.en].filter(Boolean).join(" ") };
  return html`<section class="lp-reply" aria-labelledby="${heading}">
    ${faceHTML(who.id)}
    <div>
      <h3 id="${heading}" tabindex="-1">${I.T(`What ${who.name} understood`, `Lo que entendió ${who.name}`)}</h3>
      <p class="lp-say">${res.point ? html`${pair(I, res.point)} ` : ""}${pair(I, res.heard)}</p>
      <p class="lp-quote">${I.T("You showed me:", "Me mostraste:")} ${I.mode === "en" ? html`<q>${fact.text.en}</q>` : html`<span class="lp-quoted">${target(I, fact.text)}</span>`}${source ? html` <cite>${pair(I, source.name)}</cite>` : ""}</p>
      <p class="lp-ask"><strong>${round === 1 ? I.T("Still open", "Todavía falta") : I.T("Next question", "Siguiente pregunta")}</strong> ${pair(I, res.ask)}</p>
      <details class="lp-why">
        <summary>${I.T("Why this reply?", "¿Por qué esta respuesta?")}</summary>
        <p>${pair(I, res.because)}</p>
        ${scriptedNote(I)}
      </details>
      ${sayBtn(I, spoken.en, ["Hear the reply", "Escuchar la respuesta"])}
    </div>
  </section>`;
}

/** First plan and new plan: both maps, both budgets, and one sentence per change. */
export function compareHTML(I, spec, first, second, { equity = false, later = false, animate = false } = {}) {
  const diff = compare(spec, first, second);
  const changed = diff.features.filter((f) => f.changed);
  const big = spec.budget.units > 1;
  const moved = diff.units.filter((u) => u.by);
  return html`<section class="lp-compare" aria-labelledby="lpCompare">
    <h3 id="lpCompare">${I.T("First plan and new plan", "Primer plan y plan nuevo")}</h3>
    <div class="lp-two">
      ${mapHTML(I, spec, first, { id: "before", title: I.T("First plan", "Primer plan"), equity, later, list: false })}
      ${mapHTML(I, spec, second, { first, id: "after", title: I.T("New plan", "Plan nuevo"), equity, later, animate, list: false })}
    </div>
    ${
      big
        ? html`<table class="lp-units">
            <caption>${I.T("Budget units", "Unidades del presupuesto")}</caption>
            <thead><tr><th scope="col">${I.T("Pays for", "Paga")}</th><th scope="col">${I.T("First", "Primero")}</th><th scope="col">${I.T("New", "Nuevo")}</th><th scope="col">${I.T("Change", "Cambio")}</th></tr></thead>
            <tbody>${diff.units.map(
              (u) => html`<tr class="${u.by ? "is-changed" : ""}"><th scope="row">${pair(I, u.label)}</th><td>${u.from}</td><td>${u.to}</td><td>${u.by > 0 ? `+${u.by}` : u.by < 0 ? `−${-u.by}` : "0"}</td></tr>`,
            )}</tbody>
          </table>`
        : ""
    }
    <div class="lp-changes">
      <h4>${changed.length ? I.T("What changed on the map, and why", "Qué cambió en el mapa y por qué") : I.T("The map stays the same", "El mapa queda igual")}</h4>
      ${
        changed.length
          ? html`<ul>${changed.map((f) => html`<li><strong>${pair(I, f.label)}</strong><span class="lp-from">${I.T("Before:", "Antes:")} ${pair(I, f.was)}</span><span class="lp-now">${I.T("Now:", "Ahora:")} ${pair(I, f.text)}</span></li>`)}</ul>`
          : html`<p>${I.T("You defended the plan, so the city does what your first message asked.", "Defendiste el plan, así que la ciudad hace lo que pidió tu primer mensaje.")}</p>`
      }
      ${
        big && moved.length
          ? html`<p class="lp-cause">${I.T("Cause:", "Causa:")} ${I.T(moved.map((u) => `${u.label.en} ${u.by > 0 ? "+" : "−"}${Math.abs(u.by)}`).join(", "), moved.map((u) => `${u.label.es} ${u.by > 0 ? "+" : "−"}${Math.abs(u.by)}`).join(", "))}${diff.targetChanged ? html`. ${I.T("The order of the work changed too.", "También cambió el orden del trabajo.")}` : "."}</p>`
          : big && diff.targetChanged
            ? html`<p class="lp-cause">${I.T("Cause: the hottest blocks now come first.", "Causa: ahora las cuadras más calurosas van primero.")}</p>`
            : ""
      }
    </div>
  </section>`;
}

export const PART_NAME = {
  plan: ["place every unit", "colocar todas las unidades"],
  fact: ["choose your evidence", "elegir tu dato"],
  steps: ["choose your steps", "elegir tus pasos"],
  claim: ["choose your point", "elegir tu idea"],
  reason: ["choose a reason", "elegir una razón"],
  decision: ["revise or defend", "revisar o defender"],
  why: ["explain your decision", "explicar tu decisión"],
};
/** "Before you send: choose a reason." in the learner's language, or "". */
export function missingText(I, missing, units = 10) {
  if (!missing.length) return "";
  const names = { ...PART_NAME, ...(units === 1 ? { plan: ["choose what to pay for", "elegir qué pagar"] } : {}) };
  return I.S(`Before you send: ${missing.map((m) => names[m][0]).join(", ")}.`, `Antes de enviar: ${missing.map((m) => names[m][1]).join(", ")}.`);
}
