// Character-state foundation for living language experiences (Phase II).
//
// A scripted character (a museum docent, a harbor radio operator, a council member) moves through nine authored
// states as the student uses language: greet, listen, think, clarify, demonstrate, encourage revision, react,
// acknowledge, conclude. Every state has a written line and a visible text label, so nothing depends on the
// animation: with calm motion (<html data-a11y-motion="reduce">) or the OS reduced-motion setting, the portrait
// holds a still pose and the label and line carry the change. Lines are announced through one polite live region.
//
// These characters are authored scripts. characterHTML() always prints that disclosure; never present one as a live
// AI or as something that "understands" the student. Nothing here grades, stores or sends anything.
//
// Use: put characterHTML(I, spec) in the page, then const guide = createCharacter(el, I) after mount, and call
// guide.react("correct", [en, es]) (event names below) or guide.set("clarify", [en, es]) directly.
import { html, raw } from "../util.js";

export const CHARACTER_STATES = Object.freeze([
  "greet",
  "listen",
  "think",
  "clarify",
  "demonstrate",
  "revise",
  "react",
  "acknowledge",
  "conclude",
]);

/** Visible state labels. "revise" is the encourage-revision state. */
export const STATE_LABELS = Object.freeze({
  greet: ["Saying hello", "Saludando"],
  listen: ["Listening", "Escuchando"],
  think: ["Thinking it over", "Pensando"],
  clarify: ["Asking you to clarify", "Pidiendo que aclares"],
  demonstrate: ["Showing an example", "Mostrando un ejemplo"],
  revise: ["Inviting a revision", "Invitando a revisar"],
  react: ["Reacting", "Reaccionando"],
  acknowledge: ["Got it", "Entendido"],
  conclude: ["Wrapping up", "Cerrando"],
});

/** Student and activity events, mapped to the state the character takes. One table, so every surface reacts alike. */
export const EVENT_STATES = Object.freeze({
  enter: "greet",
  select: "listen",
  type: "listen",
  submit: "think",
  unclear: "clarify",
  hint: "demonstrate",
  miss: "revise",
  partial: "react",
  correct: "acknowledge",
  complete: "conclude",
});

export const isCharacterState = (s) => CHARACTER_STATES.includes(s);

/** The state for an event; unknown events keep the character listening rather than guessing. */
export const stateForEvent = (event) => EVENT_STATES[event] || "listen";

/** Whether character motion may run: false under the Comfort calm-motion choice or the OS reduced-motion request. */
export function characterMotionAllowed(doc = globalThis.document, win = globalThis.window) {
  if (doc?.documentElement?.getAttribute?.("data-a11y-motion") === "reduce") return false;
  return !win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}

// One flat, palette-only portrait (navy, teal, amber, off-white). Parts carry classes the stylesheet poses per state.
const PORTRAIT = {
  docent: { coat: "#17324D", trim: "#1FA6A2", prop: "lantern" },
  radio: { coat: "#1FA6A2", trim: "#17324D", prop: "headset" },
  machinist: { coat: "#24323F", trim: "#F2C15B", prop: "wrench" },
  editor: { coat: "#17324D", trim: "#F2C15B", prop: "pencil" },
  maker: { coat: "#1FA6A2", trim: "#F2C15B", prop: "board", skin: "#A86F48", hair: '<path d="M50 14c-20 0-29 14-27 30-4 8-2 18 5 21 3-5 3-14 3-20 4-8 11-12 19-12s15 4 19 12c0 6 0 15 3 20 7-3 9-13 5-21 2-16-7-30-27-30z" fill="#24323F"/><path d="M28 34c10-7 34-7 44 0" fill="none" stroke="#F2C15B" stroke-width="4" stroke-linecap="round"/>' },
};
const PROPS = {
  lantern:
    '<g class="lc-prop"><rect x="70" y="70" width="14" height="18" rx="3" fill="#F2C15B" stroke="#17324D" stroke-width="2"/><path d="M73 70v-5h8v5" fill="none" stroke="#17324D" stroke-width="2"/></g>',
  headset:
    '<g class="lc-prop"><path d="M27 40a23 23 0 0 1 46 0" fill="none" stroke="#17324D" stroke-width="4"/><rect x="22" y="38" width="8" height="12" rx="3" fill="#F2C15B"/><rect x="70" y="38" width="8" height="12" rx="3" fill="#F2C15B"/></g>',
  wrench:
    '<g class="lc-prop"><path d="M72 66l12 18" stroke="#F2C15B" stroke-width="5" stroke-linecap="round"/><circle cx="71" cy="64" r="5" fill="none" stroke="#F2C15B" stroke-width="3"/></g>',
  board:
    '<g class="lc-prop"><rect x="58" y="70" width="32" height="23" rx="3" fill="#F7F4EC" stroke="#17324D" stroke-width="2.4"/><path d="M62 89l8-11 5 6 4-4 7 9" fill="none" stroke="#17324D" stroke-width="2.4" stroke-linejoin="round"/></g>',
  pencil:
    '<g class="lc-prop"><path d="M70 86l14-20" stroke="#F2C15B" stroke-width="6" stroke-linecap="round"/><path d="M70 86l-2 4 4-1" fill="#24323F"/></g>',
};

/** Inline SVG portrait. Decorative: the label and line beside it carry the meaning. */
export function portraitSVG(kind = "docent") {
  const p = PORTRAIT[kind] || PORTRAIT.docent;
  return `<svg class="lc-portrait" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
<circle cx="50" cy="50" r="48" fill="#F7F4EC"/>
<path class="lc-body" d="M22 100c2-22 13-32 28-32s26 10 28 32z" fill="${p.coat}"/><path d="M44 70l6 10 6-10" fill="none" stroke="${p.trim}" stroke-width="4"/>
<g class="lc-head"><circle cx="50" cy="42" r="20" fill="${p.skin || "#E7C9A5"}"/>${p.hair || '<path d="M30 38c2-14 14-20 24-18 10 1 16 8 16 18-8-5-22-6-40 0z" fill="#24323F"/>'}
<g class="lc-eyes"><circle cx="43" cy="44" r="2.6" fill="#24323F"/><circle cx="57" cy="44" r="2.6" fill="#24323F"/></g>
<path class="lc-brow" d="M39 38.5h8M53 38.5h8" stroke="#24323F" stroke-width="2" stroke-linecap="round"/>
<path class="lc-mouth" d="M44 52q6 5 12 0" fill="none" stroke="#24323F" stroke-width="2.4" stroke-linecap="round"/></g>
${PROPS[p.prop]}
<g class="lc-think" fill="#1FA6A2"><circle cx="76" cy="22" r="3"/><circle cx="84" cy="16" r="3"/><circle cx="92" cy="10" r="3"/></g>
</svg>`;
}

/**
 * Markup for a character panel. spec: { id, name, esName?, role, esRole?, portrait?, line?: [en, es], state? }.
 * `name` is the character's name in English (proper nouns stay English). The disclosure line is not optional.
 */
export function characterHTML(I, spec) {
  const state = isCharacterState(spec.state) ? spec.state : "greet";
  const [en, es] = spec.line || ["", ""];
  const label = STATE_LABELS[state];
  return html`<aside
    class="lc-character"
    data-character="${spec.id}"
    data-state="${state}"
    aria-labelledby="${spec.id}-name"
  >
    <div class="lc-figure">${raw(portraitSVG(spec.portrait))}</div>
    <div class="lc-copy">
      <p class="lc-name" id="${spec.id}-name">
        <strong>${spec.name}</strong> <span>${I.T(spec.role, spec.esRole || spec.role)}</span>
      </p>
      <p class="lc-state">
        <span class="lc-dot" aria-hidden="true"></span
        ><span data-character-label>${I.T(label[0], label[1])}</span>
      </p>
      <p class="lc-line" data-character-line>${en ? I.T(en, es || en) : ""}</p>
      <p class="lc-disclosure">
        ${I.T("Scripted guide. The lines are written in advance; this is not a live AI.", "Guía con guion. Las frases están escritas de antemano; no es una IA en vivo.")}
      </p>
    </div>
    <p class="visually-hidden" role="status" aria-live="polite" data-character-live></p>
  </aside>`;
}

/**
 * Drive a mounted character panel. Returns { set, react, state }. The live region gets the line only when it changes,
 * so a repeated click does not repeat the announcement.
 */
export function createCharacter(el, I) {
  if (!el) return { set() {}, react() {}, state: () => null };
  const label = el.querySelector("[data-character-label]");
  const line = el.querySelector("[data-character-line]");
  const live = el.querySelector("[data-character-live]");
  el.classList.toggle("lc-still", !characterMotionAllowed());
  let last = "";
  // quiet: update the words without announcing them, when the activity's own feedback region is already speaking.
  const set = (state, words, { quiet = false } = {}) => {
    const next = isCharacterState(state) ? state : "listen";
    el.dataset.state = next;
    const [en, es] = STATE_LABELS[next];
    if (label) label.textContent = I.S(en, es);
    if (words) {
      const text = I.S(words[0], words[1] || words[0]);
      if (line) line.textContent = text;
      if (live && !quiet && text !== last) {
        live.textContent = "";
        requestAnimationFrame(() => {
          live.textContent = text;
        });
      }
      last = text;
    }
  };
  return {
    set,
    react: (event, words, opts) => set(stateForEvent(event), words, opts),
    state: () => el.dataset.state,
  };
}

/**
 * A compact status strip for surfaces that already draw their own character art (scenario scenes, the detective).
 * It names the character's current state in words and carries the scripted-guide disclosure, so the state never
 * depends on the picture or its animation.
 */
export function characterStatusHTML(I, name, state) {
  const s = isCharacterState(state) ? state : "listen";
  const [en, es] = STATE_LABELS[s];
  return html`<p class="lc-status" data-state="${s}"><span class="lc-dot" aria-hidden="true"></span><strong>${name}:</strong> <span>${I.T(en, es)}</span> <span class="lc-status-note">${I.T("(scripted character, not a live AI)", "(personaje con guion, no es una IA en vivo)")}</span></p>`;
}

/** The state a conversation partner shows for a reply of quality q (2 strong, 1 workable, 0 off-target). */
export const stateForReply = (q) => (q === 2 ? "acknowledge" : q === 1 ? "clarify" : "revise");
