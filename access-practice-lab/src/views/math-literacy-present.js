// Class mode (/math-literacy/present/<grade>/<sourceId>): a projector view for teachers. One generated problem at a
// time, the answer hidden until the teacher shows it, a partner-talk frame and the math words in English and Spanish.
// Nothing here is timed, scored or saved: the numbers come from the seed in the address, and no student data exists.
import { ensureStylesheet, html } from "../util.js";
import { h as el } from "../mls/ui-kit.js";

const SIZES = [0.75, 1, 1.25, 1.5, 1.75];
const LANGS = [
  ["en", "EN", "English"],
  ["es", "ES", "Español"],
  ["bi", "EN + ES", "English and Español"],
];
// Position and text size survive the shell re-rendering this view (for example the header language switch).
const memory = { size: 1, at: new Map() };

const launchOptions = (ctx) => {
  const search = Object.fromEntries(new URLSearchParams(location.search));
  return { ...search, lang: search.lang || ctx.prefs?.lang };
};

export async function render(ctx, I, grade, sourceId, h) {
  const { presentLaunch } = await import("../mls/present.js");
  const config = presentLaunch(grade, sourceId, launchOptions(ctx));
  if (!config)
    return h.wrap(
      "Activity not found",
      html`<section class="panel">
        <h1 tabindex="-1">
          ${I.T("That board view is unavailable", "Esa vista para la pizarra no está disponible")}
        </h1>
        ${h.backLink("Choose a skill", h.mh("teach"))}
      </section>`,
    );
  await ensureStylesheet("mls-present.css");
  return {
    ...h.wrap(
      `On the board · ${config.title}`,
      html` <section class="ml-present" data-ml-present aria-label="${config.title}">
        <p role="status">${I.T("Loading the board view…", "Cargando la vista para la pizarra…")}</p>
      </section>`,
      "ml-pr-page",
    ),
    chrome: "stage",
  };
}

let cleanUp;
export function unmount() {
  cleanUp?.();
  cleanUp = null;
}

export function mount(root, ctx) {
  unmount();
  const stage = root.querySelector("[data-ml-present]");
  if (!stage) return;
  const controller = new AbortController();
  cleanUp = () => controller.abort();
  const { sub, sub2 } = ctx.route;
  void import("../mls/present.js")
    .then((logic) => {
      if (controller.signal.aborted || !stage.isConnected) return;
      const config = logic.presentLaunch(sub, sub2, launchOptions(ctx));
      if (config) runBoard(stage, config, logic, controller.signal);
    })
    .catch((error) => {
      if (controller.signal.aborted || !stage.isConnected) return;
      console.error("[math-literacy] board view could not load", error);
      stage.textContent = "The board view could not load. Reconnect and try again.";
    });
}

// Words in the chosen language: English, Spanish, or English with the Spanish beneath (the same markup the lab's bilingual copy uses).
function writer(lang) {
  const tx = (en, es) => {
    if (!es || es === en || lang === "en") return en;
    if (lang === "es") return el("span", { lang: "es" }, es);
    return el("span", { class: "bi-pair" }, en, el("span", { class: "bi-es", lang: "es" }, es));
  };
  const sx = (en, es) =>
    lang === "bi" && es && es !== en ? `${en} / ${es}` : lang === "es" && es ? es : en;
  return { tx, sx };
}

function picture(model, { sx }) {
  if (model?.type === "dotpattern") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", "ml-pr-dots");
    svg.setAttribute("role", "img");
    const rows = [...new Set(model.dots.map(([, y]) => y))]
      .sort((a, b) => a - b)
      .map((y) => model.dots.filter(([, row]) => row === y).length)
      .join(", ");
    svg.setAttribute("aria-label", sx(`Dots by row: ${rows}.`, `Puntos en cada fila: ${rows}.`));
    for (const [x, y] of model.dots) {
      const dot = document.createElementNS(svg.namespaceURI, "circle");
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("r", 6);
      dot.setAttribute("fill", "currentColor");
      svg.append(dot);
    }
    return svg;
  }
  if (model?.type === "dataTable") {
    return el(
      "table",
      { class: "ml-pr-table", lang: "en" },
      el(
        "thead",
        {},
        el("tr", {}, ...model.headers.map((name) => el("th", { scope: "col" }, name))),
      ),
      el(
        "tbody",
        {},
        ...model.rows.map((row) => el("tr", {}, ...row.map((value) => el("td", {}, value)))),
      ),
    );
  }
  if (model?.type === "coins") {
    return el(
      "ul",
      { class: "ml-pr-coins", "aria-label": sx("Coins", "Monedas") },
      ...model.counts.map((n, i) => el("li", {}, `${n} × ${[25, 10, 5, 1][i]}¢`)),
    );
  }
  if (model?.type !== "counters") return null;
  const filled = model.kind === "takeAway" ? model.target : model.filled;
  const countSet = model.kind === "countSet";
  const columns =
    countSet && model.layout === "pairs" ? 2 : countSet && model.layout === "line" ? 10 : 5;
  const rows = Array.from(
    { length: Math.ceil((countSet ? filled : model.total) / columns) },
    (_, n) => Math.max(0, Math.min(columns, filled - n * columns)),
  );
  return el(
    "div",
    {
      role: "img",
      class: "ml-pr-counters",
      "aria-label": sx(
        `Filled dots by row: ${rows.join(", ")}.`,
        `Fichas en cada fila: ${rows.join(", ")}.`,
      ),
    },
    ...rows.map((n) =>
      el(
        "div",
        { "aria-hidden": "true" },
        "●".repeat(n) + (countSet ? "" : "○".repeat(columns - n)),
      ),
    ),
  );
}

function runBoard(stage, start, logic, signal) {
  const state = {
    ...start,
    lang: start.lang,
    deck: [],
    at: 0,
    revealed: false,
    panel: { talk: false, words: false },
  };
  const keyOf = () => [state.grade, state.sourceId, state.n, state.level, state.seed].join("/");
  const live = el("p", { class: "ml-pr-sr", role: "status", "aria-live": "polite" });
  const body = el("div", { class: "ml-pr-body" });
  const canFullscreen = Boolean(document.fullscreenEnabled && stage.requestFullscreen);
  const say = (text) => {
    live.textContent = "";
    setTimeout(() => {
      live.textContent = text;
    }, 30);
  };
  const dealt = () => {
    state.deck = logic.buildDeck(state);
    state.at = Math.min(memory.at.get(keyOf()) ?? 0, state.deck.length);
  };
  const syncAddress = () => {
    const url = new URL(location.href);
    url.searchParams.set("seed", state.seed);
    url.searchParams.set("lang", state.lang);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  };
  const positionText = (w) =>
    w.sx(
      `Problem ${state.at + 1} of ${state.deck.length}`,
      `Problema ${state.at + 1} de ${state.deck.length}`,
    );

  function button(name, label, { class: extra = "", ...attrs } = {}) {
    return el(
      "button",
      { type: "button", class: `ml-pr-btn ${extra}`.trim(), "data-act": name, ...attrs },
      label,
    );
  }

  function toolbar(w) {
    const back = logic.presentReturn(state);
    const grade =
      state.grade === 0
        ? w.tx("Kindergarten", "Kínder")
        : w.tx(`Grade ${state.grade}`, `Grado ${state.grade}`);
    return el(
      "header",
      { class: "ml-pr-bar" },
      el(
        "a",
        { class: "ml-pr-btn ml-pr-back", href: back },
        el("span", { "aria-hidden": "true" }, "←"),
        w.tx("Back to the skill", "Volver a la habilidad"),
      ),
      el(
        "div",
        { class: "ml-pr-title" },
        el(
          "p",
          { class: "ml-pr-eyebrow" },
          grade,
          " · ",
          w.tx("Show on the board", "Mostrar en la pizarra"),
        ),
        el("h1", {}, state.title),
      ),
      el(
        "div",
        { class: "ml-pr-tools" },
        el(
          "div",
          { role: "group", class: "ml-pr-group", "aria-label": "Language / Idioma" },
          ...LANGS.map(([id, short, name]) =>
            button(`lang-${id}`, short, {
              "aria-pressed": String(state.lang === id),
              "aria-label": name,
              lang: id === "es" ? "es" : null,
              class: "ml-pr-sm",
            }),
          ),
        ),
        el(
          "div",
          {
            role: "group",
            class: "ml-pr-group",
            "aria-label": w.sx("Text size", "Tamaño del texto"),
          },
          button("smaller", el("span", { "aria-hidden": "true" }, "A−"), {
            "aria-label": w.sx("Smaller text", "Texto más pequeño"),
            class: "ml-pr-sm",
            disabled: memory.size === 0,
          }),
          button("larger", el("span", { "aria-hidden": "true" }, "A+"), {
            "aria-label": w.sx("Larger text", "Texto más grande"),
            class: "ml-pr-sm",
            disabled: memory.size === SIZES.length - 1,
          }),
        ),
        button("fresh", w.tx("New numbers", "Números nuevos"), { class: "ml-pr-sm" }),
        canFullscreen
          ? button(
              "fullscreen",
              document.fullscreenElement === stage
                ? w.tx("Exit full screen", "Salir de pantalla completa")
                : w.tx("Full screen", "Pantalla completa"),
              { class: "ml-pr-sm", "aria-pressed": String(document.fullscreenElement === stage) },
            )
          : null,
      ),
    );
  }

  function question(item, w) {
    const main = state.lang === "es" && item.questionEs ? item.questionEs : item.question;
    const mainLang = state.lang === "es" && (item.questionEs || !item.spanishMissing) ? "es" : "en";
    return [
      el(
        "h2",
        {
          class: "ml-pr-question",
          id: "mlPrQuestion",
          tabindex: "-1",
          lang: mainLang,
          "data-ml-q": "",
        },
        main,
      ),
      state.lang === "bi" && item.questionEs
        ? el("p", { class: "ml-pr-second", lang: "es" }, item.questionEs)
        : null,
      state.lang !== "en" && item.spanishMissing
        ? el(
            "p",
            { class: "ml-pr-note" },
            w.sx(
              "Spanish wording is not available for this problem.",
              "No hay texto en español para este problema.",
            ),
          )
        : null,
    ];
  }

  function choices(item, answered) {
    if (!item.choices) return null;
    const label = (text, i) => {
      const es = item.choicesEs?.[i];
      if (state.lang === "es" && es) return el("span", { lang: "es" }, es);
      return state.lang === "bi" && es && es !== text
        ? el("span", { class: "bi-pair" }, text, el("span", { class: "bi-es", lang: "es" }, es))
        : text;
    };
    return el(
      "ul",
      { class: "ml-pr-choices", "aria-label": state.lang === "es" ? "Opciones" : "Choices" },
      ...item.choices.map((text, i) =>
        el(
          "li",
          { class: answered && i === item.answerIndex ? "is-answer" : "" },
          label(text, i),
          answered && i === item.answerIndex
            ? el("span", { class: "ml-pr-sr" }, state.lang === "es" ? " (respuesta)" : " (answer)")
            : null,
        ),
      ),
    );
  }

  function answerPanel(item, w) {
    const shown =
      item.choices && state.lang === "es" && item.choicesEs?.[item.answerIndex]
        ? item.choicesEs[item.answerIndex]
        : item.answer;
    const both =
      state.lang === "bi" &&
      item.choicesEs?.[item.answerIndex] &&
      item.choicesEs[item.answerIndex] !== item.answer;
    return el(
      "div",
      { class: "ml-pr-answer", id: "mlPrAnswer", "data-ml-answer": "" },
      el("p", { class: "ml-pr-label" }, w.tx("Answer", "Respuesta")),
      el(
        "p",
        { class: "ml-pr-value", lang: state.lang === "es" && shown !== item.answer ? "es" : "en" },
        shown,
        item.unit ? ` ${item.unit}` : "",
        both ? el("span", { class: "bi-es", lang: "es" }, item.choicesEs[item.answerIndex]) : null,
      ),
      item.explanation ? el("p", { class: "ml-pr-why", lang: "en" }, item.explanation) : null,
      item.steps.length
        ? el(
            "details",
            { class: "ml-pr-steps", lang: "en" },
            el("summary", {}, w.tx("Show the steps", "Mostrar los pasos")),
            el("ol", {}, ...item.steps.map((step) => el("li", {}, step))),
          )
        : null,
    );
  }

  function talkPanel(item, w) {
    const { prompt, en, es } = item.frame;
    return el(
      "div",
      { class: "ml-pr-panel", id: "mlPrTalk" },
      el("p", { class: "ml-pr-prompt" }, w.tx(prompt.en, prompt.es)),
      el("p", { class: "ml-pr-frame" }, w.tx(en, es)),
    );
  }

  function wordsPanel(item, w) {
    return el(
      "div",
      { class: "ml-pr-panel", id: "mlPrWords" },
      el(
        "dl",
        { class: "ml-pr-words" },
        ...item.words.flatMap((word) => [
          el(
            "dt",
            {},
            state.lang === "bi"
              ? `${word.en} · ${word.es}`
              : state.lang === "es"
                ? el("span", { lang: "es" }, word.es)
                : word.en,
          ),
          el(
            "dd",
            {},
            state.lang === "es"
              ? el("span", { lang: "es" }, word.defEs)
              : w.tx(word.defEn, word.defEs),
          ),
        ]),
      ),
    );
  }

  function toggle(name, label, open, controls) {
    return button(name, label, { "aria-expanded": String(open), "aria-controls": controls });
  }

  function problem(w) {
    const item = state.deck[state.at];
    const tools = el(
      "div",
      { class: "ml-pr-actions" },
      toggle(
        "reveal",
        state.revealed
          ? w.tx("Hide answer", "Ocultar respuesta")
          : w.tx("Show answer", "Mostrar respuesta"),
        state.revealed,
        "mlPrAnswer",
      ),
      toggle(
        "talk",
        w.tx("Talk with a partner", "Hablar con un compañero"),
        state.panel.talk,
        "mlPrTalk",
      ),
      toggle(
        "words",
        w.tx("Math words", "Palabras de matemáticas"),
        state.panel.words,
        "mlPrWords",
      ),
    );
    tools.firstChild.classList.add("is-primary");
    return el(
      "section",
      { class: "ml-pr-card", "aria-labelledby": "mlPrQuestion" },
      el("p", { class: "ml-pr-count" }, positionText(w)),
      picture(item.model, w),
      ...question(item, w),
      choices(item, state.revealed),
      tools,
      state.revealed ? answerPanel(item, w) : null,
      state.panel.talk ? talkPanel(item, w) : null,
      state.panel.words ? wordsPanel(item, w) : null,
    );
  }

  function endCard(w) {
    return el(
      "section",
      { class: "ml-pr-card ml-pr-end", "aria-labelledby": "mlPrEnd" },
      el(
        "h2",
        { id: "mlPrEnd", tabindex: "-1", "data-ml-end": "" },
        w.tx("That is the set", "Ese es el conjunto"),
      ),
      el(
        "p",
        { class: "ml-pr-second" },
        w.tx(
          `You showed ${state.deck.length} problems.`,
          `Mostraron ${state.deck.length} problemas.`,
        ),
      ),
      el(
        "div",
        { class: "ml-pr-actions" },
        button("restart", w.tx("Start again", "Empezar de nuevo")),
        button("fresh", w.tx("New numbers", "Números nuevos")),
        el(
          "a",
          { class: "ml-pr-btn is-primary", href: logic.studentHref(state) },
          w.tx("Students practice this", "Los estudiantes practican esto"),
        ),
      ),
    );
  }

  function nav(w) {
    const last = state.at === state.deck.length;
    return el(
      "nav",
      { class: "ml-pr-nav", "aria-label": w.sx("Problems", "Problemas") },
      button("prev", [el("span", { "aria-hidden": "true" }, "←"), w.tx("Previous", "Anterior")], {
        disabled: state.at === 0,
      }),
      el(
        "ol",
        { class: "ml-pr-steps-dots", "aria-hidden": "true" },
        ...state.deck.map((_, i) =>
          el("li", { class: i === state.at ? "is-current" : i < state.at ? "is-done" : "" }),
        ),
      ),
      button(
        "next",
        [
          w.tx(
            state.at === state.deck.length - 1 ? "Finish" : "Next",
            state.at === state.deck.length - 1 ? "Terminar" : "Siguiente",
          ),
          el("span", { "aria-hidden": "true" }, "→"),
        ],
        { disabled: last, class: "is-primary" },
      ),
    );
  }

  function paint(focus = "") {
    const w = writer(state.lang);
    stage.style.setProperty("--pr-scale", SIZES[memory.size]);
    body.replaceChildren(
      toolbar(w),
      state.deck.length
        ? state.at < state.deck.length
          ? problem(w)
          : endCard(w)
        : el(
            "p",
            { role: "status" },
            w.sx(
              "No problems could be made for this skill.",
              "No se pudieron crear problemas para esta habilidad.",
            ),
          ),
      state.deck.length ? nav(w) : null,
      el(
        "p",
        { class: "ml-pr-keys" },
        w.tx(
          "Keys: left and right arrows change the problem. Space shows or hides the answer.",
          "Teclas: las flechas izquierda y derecha cambian el problema. La barra espaciadora muestra u oculta la respuesta.",
        ),
      ),
    );
    if (focus) body.querySelector(focus)?.focus({ preventScroll: false });
  }

  function go(index) {
    state.at = Math.max(0, Math.min(state.deck.length, index));
    state.revealed = false;
    memory.at.set(keyOf(), state.at);
    paint(state.at < state.deck.length ? "[data-ml-q]" : "[data-ml-end]");
    const w = writer(state.lang);
    say(
      state.at < state.deck.length
        ? positionText(w)
        : w.sx("That is the set.", "Ese es el conjunto."),
    );
  }

  function reveal() {
    state.revealed = !state.revealed;
    paint("[data-act='reveal']");
    const item = state.deck[state.at];
    say(
      state.revealed
        ? `${writer(state.lang).sx("Answer", "Respuesta")}: ${item.answer}${item.unit ? ` ${item.unit}` : ""}`
        : writer(state.lang).sx("Answer hidden.", "Respuesta oculta."),
    );
  }

  const actions = {
    prev: () => go(state.at - 1),
    next: () => go(state.at + 1),
    restart: () => go(0),
    reveal,
    talk: () => {
      state.panel.talk = !state.panel.talk;
      paint("[data-act='talk']");
    },
    words: () => {
      state.panel.words = !state.panel.words;
      paint("[data-act='words']");
    },
    smaller: () => resize(-1),
    larger: () => resize(1),
    fresh() {
      state.seed = state.seed >= 0xffffffff ? 1 : state.seed + 1;
      memory.at.set(keyOf(), 0);
      syncAddress();
      dealt();
      go(0);
    },
    fullscreen() {
      const done =
        document.fullscreenElement === stage
          ? document.exitFullscreen()
          : stage.requestFullscreen();
      Promise.resolve(done).catch(() =>
        say(
          writer(state.lang).sx(
            "Full screen is not available here.",
            "La pantalla completa no está disponible aquí.",
          ),
        ),
      );
    },
  };

  function resize(step) {
    memory.size = Math.max(0, Math.min(SIZES.length - 1, memory.size + step));
    paint();
    // Keep focus on the control that was used; at either limit it is disabled, so use its partner.
    const used = step < 0 ? "smaller" : "larger";
    const other = step < 0 ? "larger" : "smaller";
    (
      body.querySelector(`[data-act='${used}']:not(:disabled)`) ||
      body.querySelector(`[data-act='${other}']`)
    )?.focus();
    const percent = Math.round(SIZES[memory.size] * 100);
    say(
      writer(state.lang).sx(`Text size ${percent} percent.`, `Tamaño del texto ${percent} por ciento.`),
    );
  }

  stage.addEventListener(
    "click",
    (event) => {
      const control = event.target.closest("[data-act]");
      if (!control || control.disabled) return;
      const name = control.dataset.act;
      if (name.startsWith("lang-")) {
        state.lang = name.slice(5);
        syncAddress();
        paint(`[data-act='${name}']`);
        say(LANGS.find(([id]) => id === state.lang)[2]);
      } else actions[name]?.();
    },
    { signal },
  );
  document.addEventListener("fullscreenchange", () => paint("[data-act='fullscreen']"), { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !stage.isConnected
      )
        return;
      const target = event.target;
      if (target.closest?.("input, select, textarea, [contenteditable]")) return;
      const native = target.closest?.("button, a[href], summary");
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        if (state.deck.length) go(state.at + (event.key === "ArrowRight" ? 1 : -1));
      } else if (
        (event.key === " " || event.key === "Enter") &&
        !native &&
        state.at < state.deck.length
      ) {
        event.preventDefault();
        reveal();
      }
    },
    { signal },
  );
  signal.addEventListener(
    "abort",
    () => {
      if (document.fullscreenElement === stage) void document.exitFullscreen?.().catch(() => {});
      stage.replaceChildren();
    },
    { once: true },
  );

  stage.replaceChildren(body, live);
  dealt();
  paint();
}
