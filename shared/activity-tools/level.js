// One "My level" choice for every activity on the site: three options, remembered on this device.
// It sets how much help an activity gives. It is the learner's (or family's) own choice, never a score or a placement.
import { el } from "./dom.js";

const KEY = "lp:my-level";
export const MY_LEVELS = [
  {
    id: "l1_2",
    name: ["Starter", "Inicial"],
    what: [
      "I use words and short phrases. Show me the most help.",
      "Uso palabras y frases cortas. Quiero la mayor ayuda.",
    ],
  },
  {
    id: "l3_4",
    name: ["Core", "Intermedio"],
    what: ["I use sentences. Give me some help.", "Uso oraciones. Quiero un poco de ayuda."],
  },
  {
    id: "l5_6",
    name: ["Stretch", "Avanzado"],
    what: [
      "I explain with details. Let me try it on my own first.",
      "Explico con detalles. Quiero intentarlo sin ayuda primero.",
    ],
  },
];
export const isLevel = (id) => MY_LEVELS.some((l) => l.id === id);
export const levelInfo = (id) => MY_LEVELS.find((l) => l.id === id) || MY_LEVELS[1];

/** The saved level, or null when nobody has chosen one on this device. */
export function readLevel() {
  try {
    const id = globalThis.localStorage?.getItem(KEY);
    return isLevel(id) ? id : null;
  } catch {
    return null;
  }
}
export function saveLevel(id) {
  if (!isLevel(id)) return;
  try {
    globalThis.localStorage?.setItem(KEY, id);
  } catch {
    /* storage blocked: the choice lasts until the page closes */
  }
}

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

/**
 * The picker as a markup string, for pages that render strings. Buttons carry data-my-level.
 * t(en, es) returns safe markup or plain text; the default is English.
 */
export function levelPickerHTML(value, t = (en) => esc(en), label = ["My level", "Mi nivel"]) {
  const now = levelInfo(value);
  return (
    `<div class="at-levels no-print" data-no-wordpop><span class="at-levels__label" id="atLevelLabel">${t(...label)}</span>` +
    `<div class="at-levels__row" role="group" aria-labelledby="atLevelLabel">` +
    MY_LEVELS.map(
      (l) =>
        `<button type="button" class="at-btn" data-my-level="${l.id}" aria-pressed="${l.id === now.id}">${t(...l.name)}</button>`,
    ).join("") +
    `</div><p class="at-levels__what" data-level-what>${t(...now.what)}</p></div>`
  );
}

/** The same picker as an element that calls onPick(id) and repaints itself. */
export function levelPicker({ value, onPick, t }) {
  const host = el("div", { class: "at-level-host" });
  const paint = (id) => {
    host.innerHTML = levelPickerHTML(id, t);
  };
  host.addEventListener("click", (e) => {
    const id = e.target.closest?.("[data-my-level]")?.dataset.myLevel;
    if (!id) return;
    saveLevel(id);
    paint(id);
    host.querySelector(`[data-my-level="${id}"]`)?.focus({ preventScroll: true });
    onPick(id);
  });
  paint(value);
  return host;
}

/**
 * Make a page's own help follow the level, without changing its content:
 *   Starter  every help section is open;
 *   Core     the page as it was written;
 *   Stretch  help sections are closed and extras are folded behind one "Show the help" button.
 * opts: folds (selector of <details> help), extras (selector of help that is always visible), memory (an object kept
 * by the page per activity, so a redraw respects what the student opened or closed), t(en, es) -> safe markup.
 */
export function applyHelp(
  root,
  level,
  { folds = "", extras = "", memory = {}, t = (en) => esc(en) } = {},
) {
  root.querySelector("[data-show-help]")?.remove();
  memory.closed ||= new Set();
  const details = folds ? [...root.querySelectorAll(folds)] : [];
  const name = (d) => d.querySelector("summary")?.textContent.trim() || "";
  if (level === "l1_2")
    for (const d of details) {
      if (!memory.closed.has(name(d))) d.open = true;
      d.addEventListener("toggle", () => memory.closed[d.open ? "delete" : "add"](name(d)));
    }
  if (level !== "l5_6" || memory.shown) return;
  for (const d of details) d.open = false;
  const hide = extras ? [...root.querySelectorAll(extras)] : [];
  if (!hide.length) return;
  const btn = el("button", {
    type: "button",
    class: "at-btn at-show-help no-print",
    "data-show-help": true,
  });
  btn.innerHTML = t("Show the help", "Mostrar la ayuda");
  for (const x of hide) x.classList.add("at-folded");
  btn.addEventListener("click", () => {
    memory.shown = true;
    for (const x of hide) x.classList.remove("at-folded");
    btn.remove();
    const first = hide[0];
    if (!first.hasAttribute("tabindex")) first.setAttribute("tabindex", "-1");
    first.focus({ preventScroll: true });
  });
  hide[0].before(btn);
}
