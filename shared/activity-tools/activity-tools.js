// My tools: Draw, Words, Notes and Say it, beside any activity. A student can use them while the audio plays.
//
// Rules this file keeps:
//   - Optional. Nothing opens by itself, one tool shows at a time, and no tool is needed to finish an activity.
//   - Never interrupts listening. Browser speech is one shared channel, so a word is not spoken while the activity
//     is playing sound; the tool says so instead.
//   - Never gives answers away: activities that test word meanings pass hideMeanings.
//   - Drawing and notes save on this device only, under the key the page gives. Recordings are never saved.
import { el } from "./dom.js";
import { levelInfo } from "./level.js";
import {
  createPlan,
  createStrategies,
  supportPicture,
  supportPictures,
} from "./receptive-support.js";
import { createRecorder } from "./recorder.js";
import { cleanSketch, createSketchPad, sketchEmpty, sketchPicture } from "./sketch-pad.js";

export const TOOLS = [
  { id: "draw", icon: "✏️", name: ["Draw", "Dibujar"] },
  { id: "words", icon: "📖", name: ["Words", "Palabras"] },
  { id: "notes", icon: "📝", name: ["Notes", "Notas"] },
  { id: "say", icon: "🎤", name: ["Say it", "Dilo"] },
];
const HINTS = {
  Listening: ["Use these while you listen. Pick one.", "Úsalas mientras escuchas. Elige una."],
  Reading: ["Use these while you read. Pick one.", "Úsalas mientras lees. Elige una."],
  Speaking: ["Plan what you will say. Pick one.", "Planea lo que vas a decir. Elige una."],
  Writing: ["Plan before you write. Pick one.", "Planea antes de escribir. Elige una."],
  any: ["Use these any time. Pick one.", "Úsalas cuando quieras. Elige una."],
};
/** Sentence starters by level, used when the activity brings none of its own. */
const STARTERS = {
  l1_2: ["I hear ___.", "I see ___.", "This is ___."],
  l3_4: ["I think ___ because ___.", "First ___. Then ___.", "One detail is ___."],
  l5_6: [
    "The most important idea is ___ because ___.",
    "This connects to ___.",
    "I still wonder ___.",
  ],
};
const NOTE_MAX = 4000;

function load(key) {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    /* unreadable: start with an empty page */
  }
  return {
    sketch: cleanSketch(raw?.sketch),
    notes: typeof raw?.notes === "string" ? raw.notes.slice(0, NOTE_MAX) : "",
    plan: raw?.plan,
    strategies: raw?.strategies,
  };
}

const audioPlaying = () =>
  Boolean(globalThis.speechSynthesis?.speaking) ||
  [...document.querySelectorAll("audio,video")].some((m) => !m.paused && !m.ended && !m.muted);

/**
 * opts: key (full localStorage key), words [{term, def, es, icon}], frames [string], level, domain,
 *   omit [tool id], hideMeanings, home (family wording), t(en, es) -> string, announce(text).
 * Returns { bar, open(id), close(), notes(), work(), dispose() }.
 */
export function createActivityTools(opts) {
  const {
    key,
    words = [],
    frames = [],
    level,
    domain,
    omit = [],
    hideMeanings = false,
    home = false,
  } = opts;
  const t = opts.t || ((en) => en);
  const live = el("p", { class: "at-sr", role: "status" });
  const announce = opts.announce || ((text) => (live.textContent = text));
  const tx = (en, es) => t(en, es);
  const state = load(key);
  const starters = (frames.length ? frames : STARTERS[levelInfo(level).id]).slice(0, 3);
  const receptive = opts.receptive && ["Listening", "Reading"].includes(domain);
  const pictures =
    !hideMeanings && receptive && (supportPicture(opts.picture) || words.some((w) => w.icon));
  const extra = [
    ...(pictures ? [{ id: "pictures", icon: "🖼️", name: ["Pictures", "Imágenes"] }] : []),
    ...(receptive ? [{ id: "plan", icon: "▦", name: ["Plan", "Organizar"] }] : []),
    ...(receptive ? [{ id: "strategies", icon: "◎", name: ["Strategies", "Estrategias"] }] : []),
  ];
  const tools = [...extra, ...TOOLS].filter(
    (x) => !omit.includes(x.id) && (x.id !== "words" || words.length),
  );
  let current = null;
  let opener = null;
  let recorder = null;
  let speaking = false;
  let saveTimer = 0;
  let saveFailed = false;

  const saveNow = () => {
    clearTimeout(saveTimer);
    saveTimer = 0;
    try {
      if (
        sketchEmpty(state.sketch) &&
        !state.notes.trim() &&
        !Object.values(state.plan?.drafts || {}).some(
          (rows) => Array.isArray(rows) && rows.some((s) => typeof s === "string" && s.trim()),
        ) &&
        !Object.values(state.strategies?.checks || {}).some(
          (rows) => Array.isArray(rows) && rows.some((checked) => checked === true),
        )
      )
        localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(state));
    } catch {
      if (saveFailed) return;
      saveFailed = true;
      announce(
        tx(
          "This device cannot save your work. It stays until you leave the page.",
          "Este dispositivo no puede guardar tu trabajo. Se queda hasta que salgas de la página.",
        ),
      );
    }
  };
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 300);
  };
  const flush = () => saveTimer && saveNow();
  window.addEventListener("pagehide", flush);

  // ---- the four tools ----
  const wordNote = el("p", { class: "at-note", role: "status" });
  function hear(term) {
    const synth = globalThis.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
    if (!speaking && audioPlaying()) {
      wordNote.textContent = tx(
        "The audio is still playing. Tap again when it stops.",
        "El audio sigue sonando. Toca otra vez cuando termine.",
      );
      return;
    }
    wordNote.textContent = "";
    synth.cancel();
    const u = new SpeechSynthesisUtterance(term);
    u.lang = "en-US";
    u.rate = 0.85;
    speaking = true;
    u.onend = u.onerror = () => {
      speaking = false;
    };
    synth.speak(u);
  }
  const addToNotes = (term) => {
    state.notes = `${state.notes.trimEnd()}${state.notes.trim() ? "\n" : ""}${term}: `.slice(
      0,
      NOTE_MAX,
    );
    save();
    wordNote.textContent = tx(`Added “${term}” to your notes.`, `“${term}” está en tus notas.`);
  };
  const views = {
    pictures: () => supportPictures({ picture: opts.picture, words, tx }),
    plan: () =>
      createPlan({
        value: state.plan,
        domain,
        tx,
        onChange: (plan) => {
          state.plan = plan;
          save();
        },
      }),
    strategies: () =>
      createStrategies({
        value: state.strategies,
        domain,
        tx,
        availableTools: tools.map((tool) => tool.id),
        openTool: (id) => open(id),
        onChange: (strategies) => {
          state.strategies = strategies;
          save();
        },
      }),
    draw: () =>
      createSketchPad({
        value: state.sketch,
        words: words.slice(0, 8).map((w) => w.term),
        tx,
        announce,
        onChange: (s) => {
          state.sketch = s;
          save();
        },
      }).el,
    words: () =>
      el(
        "div",
        null,
        hideMeanings
          ? el(
              "p",
              { class: "at-note" },
              tx(
                "This activity asks you for the meanings, so only the words show here.",
                "Esta actividad te pide los significados. Aquí solo ves las palabras.",
              ),
            )
          : null,
        wordNote,
        el(
          "ul",
          { class: "at-words" },
          words.map((w) =>
            el(
              "li",
              null,
              w.icon && !hideMeanings
                ? el("span", { class: "at-words__pic", "aria-hidden": "true" }, w.icon)
                : null,
              el(
                "div",
                { class: "at-words__text" },
                el("b", { lang: "en" }, w.term),
                w.es && !hideMeanings ? el("span", { lang: "es" }, w.es) : null,
                w.def && !hideMeanings ? el("p", { lang: "en" }, w.def) : null,
              ),
              el(
                "div",
                { class: "at-words__do" },
                globalThis.speechSynthesis
                  ? el(
                      "button",
                      {
                        type: "button",
                        class: "at-btn",
                        "aria-label": tx(`Hear ${w.term}`, `Escuchar ${w.term}`),
                        onclick: () => hear(w.term),
                      },
                      "🔊",
                    )
                  : null,
                tools.some((x) => x.id === "notes")
                  ? el(
                      "button",
                      {
                        type: "button",
                        class: "at-btn",
                        "aria-label": tx(
                          `Add ${w.term} to my notes`,
                          `Poner ${w.term} en mis notas`,
                        ),
                        onclick: () => addToNotes(w.term),
                      },
                      "+",
                    )
                  : null,
              ),
            ),
          ),
        ),
      ),
    notes: () => {
      const area = el("textarea", {
        rows: "7",
        maxlength: String(NOTE_MAX),
        dir: "auto",
        "data-nsr-ignore": true,
      });
      area.value = state.notes;
      area.addEventListener("input", () => {
        state.notes = area.value;
        save();
      });
      const start = (f) => {
        area.value = `${area.value.trimEnd()}${area.value.trim() ? "\n" : ""}${f}`.slice(
          0,
          NOTE_MAX,
        );
        state.notes = area.value;
        save();
        area.focus();
        const gap = area.value.lastIndexOf(f) + f.indexOf("___");
        if (f.includes("___")) area.setSelectionRange(gap, gap + 3);
      };
      return el(
        "div",
        { class: "at-notes" },
        el(
          "label",
          null,
          tx(
            "Write words, not whole sentences. Any language is fine.",
            "Escribe palabras, no oraciones completas. En cualquier idioma.",
          ),
          area,
        ),
        el(
          "details",
          { class: "at-more", open: levelInfo(level).id === "l1_2" },
          el("summary", null, tx("Help me start", "Ayúdame a empezar")),
          el(
            "div",
            { class: "at-line" },
            starters.map((f) =>
              el(
                "button",
                {
                  type: "button",
                  class: "at-btn at-btn--text",
                  lang: "en",
                  onclick: () => start(f),
                },
                f,
              ),
            ),
          ),
        ),
      );
    },
    say: () => {
      recorder ||= createRecorder({ frames: starters, tx, announce, audioBusy: audioPlaying });
      return recorder.el;
    },
  };

  // ---- bar and panel ----
  const toolButton = (x, where) =>
    el(
      "button",
      {
        type: "button",
        class: "at-btn at-tool",
        "data-tool": x.id,
        "data-where": where,
        "aria-pressed": "false",
        onclick: (e) => toggle(x.id, e.currentTarget),
      },
      el("span", { "aria-hidden": "true" }, x.icon),
      tx(...x.name),
    );
  const body = el("div", { class: "at-panel__body" });
  const title = el("h2", { class: "at-panel__title at-sr", tabindex: "-1" });
  const panel = el(
    "aside",
    {
      class: "at-drawer no-print",
      "aria-label": tx("My tools", "Mis herramientas"),
      "data-no-wordpop": true,
      "data-nsr-ignore": true,
      hidden: true,
    },
    el(
      "div",
      { class: "at-panel__head" },
      el(
        "div",
        {
          class: "at-panel__tabs",
          role: "group",
          "aria-label": tx("Change tool", "Cambiar herramienta"),
        },
        tools.map((x) => toolButton(x, "panel")),
      ),
      el(
        "button",
        {
          type: "button",
          class: "at-btn",
          "aria-label": tx("Close my tools", "Cerrar mis herramientas"),
          onclick: () => close(),
        },
        "✕",
      ),
    ),
    title,
    body,
    el(
      "p",
      { class: "at-note" },
      tx("Saved on this device only.", "Se guarda solo en este dispositivo."),
    ),
  );
  const bar = el(
    "section",
    {
      class: "at-bar no-print",
      "aria-label": tx("My tools", "Mis herramientas"),
      "data-no-wordpop": true,
      "data-nsr-ignore": true,
    },
    el(
      "p",
      { class: "at-bar__hint" },
      el("b", null, tx("My tools", "Mis herramientas")),
      " ",
      tx(...(HINTS[domain] || HINTS.any)),
    ),
    el(
      "div",
      { class: "at-line" },
      tools.map((x) => toolButton(x, "bar")),
    ),
    live,
  );
  document.body.append(panel);

  const paint = () => {
    for (const host of [bar, panel])
      for (const b of host.querySelectorAll("[data-tool]"))
        b.setAttribute("aria-pressed", String(b.dataset.tool === current));
  };
  function open(id, from = null) {
    const x = tools.find((y) => y.id === id);
    if (!x) return;
    if (from?.dataset.where === "bar") opener = from;
    current = id;
    opts.onUse?.(id);
    title.textContent = tx(...x.name);
    body.replaceChildren(views[id]());
    body.scrollTop = 0;
    panel.hidden = false;
    document.body.classList.add("at-open");
    paint();
    const tabs = panel.querySelector(".at-panel__tabs");
    const active = tabs.querySelector('[aria-pressed="true"]');
    if (active) {
      const bounds = tabs.getBoundingClientRect();
      const button = active.getBoundingClientRect();
      if (button.left < bounds.left) tabs.scrollLeft -= bounds.left - button.left;
      else if (button.right > bounds.right) tabs.scrollLeft += button.right - bounds.right;
    }
    title.focus({ preventScroll: true });
    // On a small screen the panel takes the lower half, so bring the activity into the upper half.
    if (from?.dataset.where === "bar" && panel.getBoundingClientRect().top > 1)
      window.scrollBy(0, bar.getBoundingClientRect().bottom - 72);
  }
  function close() {
    if (panel.hidden) return;
    const inside = panel.contains(document.activeElement);
    flush();
    current = null;
    panel.hidden = true;
    body.replaceChildren();
    document.body.classList.remove("at-open");
    paint();
    if (inside)
      (opener?.isConnected ? opener : bar.querySelector("button"))?.focus({ preventScroll: true });
  }
  const toggle = (id, from) => (current === id ? close() : open(id, from));
  panel.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    close();
  });

  return {
    bar,
    open,
    close,
    notes: () => state.notes,
    /** The student's own work for a finish card, or null when they made none. */
    work() {
      const drew = !sketchEmpty(state.sketch);
      const wrote = state.notes.trim();
      if (!drew && !wrote) return null;
      return el(
        "section",
        { class: "at-work", "aria-label": tx("Your work", "Tu trabajo"), "data-no-wordpop": true },
        el("h3", null, tx("Your work", "Tu trabajo")),
        drew ? sketchPicture(state.sketch, tx("My drawing", "Mi dibujo")) : null,
        wrote ? el("p", { class: "at-work__notes", dir: "auto" }, wrote) : null,
        el(
          "p",
          null,
          home
            ? tx("Show someone at home. Tell them:", "Muéstraselo a alguien en casa. Dile:")
            : tx("Show a partner. Tell them:", "Muéstraselo a tu pareja. Dile:"),
          " ",
          el(
            "span",
            { class: "at-frame", lang: "en" },
            drew ? "This shows ___ because ___." : "I wrote ___ because ___.",
          ),
        ),
      );
    },
    dispose() {
      close();
      flush();
      window.removeEventListener("pagehide", flush);
      recorder?.dispose();
      if (speaking) globalThis.speechSynthesis?.cancel();
      panel.remove();
      bar.remove();
    },
  };
}
