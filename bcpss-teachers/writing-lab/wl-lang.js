// BCPSS Writing Lab — language and comfort supports that apply to every view:
//   · "Español" shows every direction in English with the Spanish beneath it (English is never removed),
//   · text size and an easy-read mode (wider spacing, one plain typeface),
//   · "Listen to the directions" reads the directions on screen aloud.
// Settings live on this device only (key bcpss-writing-ui) and apply to every unit.
import {
  announce,
  h,
  storeGet,
  storeSet,
  stopSpeaking,
  tts,
  ttsAvailable,
} from "../language-studio/studio-core.js";

const KEY = "bcpss-writing-ui";
const SIZES = ["Text size: normal", "Text size: larger", "Text size: largest"];
const saved = storeGet(KEY) || {};
export const ui = {
  bi: saved.bi === true,
  size: [0, 1, 2].includes(saved.size) ? saved.size : 0,
  easy: saved.easy === true,
};
const persist = () => storeSet(KEY, ui);

/** English text with its Spanish beneath it when Español is on. Returns an array of nodes (spread into h()). */
export function bi(en, es) {
  if (!ui.bi || !es) return [en];
  return [en, h("span", { class: "wl-es", lang: "es" }, es)];
}
/** One block of directions: English paragraph, plus the Spanish paragraph when Español is on. */
export function para(en, es, cls = "") {
  return h("p", { class: cls || null }, ...bi(en, es));
}

function apply() {
  const root = document.documentElement;
  root.dataset.wlSize = String(ui.size);
  root.dataset.wlEasy = ui.easy ? "on" : "off";
  root.dataset.wlBi = ui.bi ? "on" : "off";
}
apply();

/** The directions currently on screen (English, plus Spanish in a Spanish voice), for the Listen button. */
function listenToDirections() {
  const nodes = document.querySelectorAll(
    "#wlMain .wl-step__why, #wlMain .wl-learn__goal, #wlMain .wl-learn__how li, #wlMain .wl-prompt p, #wlMain .wl-rule",
  );
  const en = [...nodes].map((n) => n.firstChild?.textContent?.trim() || "").filter(Boolean);
  tts(en.join(" "));
}

/** Slim toolbar shown above every view. onChange re-renders the page after a setting changes. */
export function toolbar(onChange) {
  const toggle = (label, on, run) =>
    h(
      "button",
      {
        type: "button",
        class: "st-btn st-btn--ghost st-btn--sm wl-tool",
        "aria-pressed": String(on),
        onclick: () => {
          run();
          persist();
          apply();
          onChange();
        },
      },
      label,
    );
  return h(
    "div",
    { class: "wl-tools no-print", role: "group", "aria-label": "Language and reading supports" },
    toggle("Español", ui.bi, () => {
      ui.bi = !ui.bi;
      announce(ui.bi ? "Directions now also in Spanish." : "Directions in English only.");
    }),
    ui.bi
      ? h("span", { class: "wl-field__hint wl-tool__note", lang: "en" }, "Spanish not yet reviewed by a native speaker.")
      : null,
    h(
      "button",
      {
        type: "button",
        class: "st-btn st-btn--ghost st-btn--sm wl-tool",
        "aria-pressed": String(ui.size > 0),
        "aria-label": `${SIZES[ui.size]}. Press to change.`,
        onclick: () => {
          ui.size = (ui.size + 1) % SIZES.length;
          persist();
          apply();
          announce(SIZES[ui.size]);
          onChange();
        },
      },
      h("span", { "aria-hidden": "true" }, ["A", "A+", "A++"][ui.size]),
      h("span", { class: "wl-tool__t" }, " Text size"),
    ),
    toggle("Easy-read", ui.easy, () => {
      ui.easy = !ui.easy;
      announce(ui.easy ? "Easy-read mode on." : "Easy-read mode off.");
    }),
    ttsAvailable()
      ? h(
          "button",
          {
            type: "button",
            class: "st-btn st-btn--ghost st-btn--sm wl-tool",
            onclick: listenToDirections,
          },
          "Listen to directions",
        )
      : null,
    ttsAvailable()
      ? h(
          "button",
          {
            type: "button",
            class: "st-btn st-btn--ghost st-btn--sm wl-tool",
            onclick: stopSpeaking,
          },
          "Stop",
        )
      : null,
  );
}
