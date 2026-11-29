// Math Literacy Studio: Word Problem Lab (/math-literacy/words/<skill>). For one skill: original word problems, a three-read routine,
// annotation tools (colour AND shape), an answer box with a hint ladder that never shows the answer, and an optional written response
// with support by level. Everything a learner marks or writes stays on this device. No timers.
//
// View contract: render(ctx, I, skillId, h) -> { title, html }, mount(root, ctx), unmount().
import { i18nFor, langSwitchHTML } from "../i18n.js";
import { loadSkill } from "../mls/content.js";
import { h as el, say as sayIn } from "../mls/ui-kit.js";
import {
  applyTool,
  compareMarks,
  getWordProblems,
  STEPS,
  sentenceIndex,
  TOOLS,
  tokenize,
  wordsHref,
  wordsLaunch,
} from "../mls/wordlab.js";
import { emptyWork, wordsProgress } from "../mls/wordlab-progress.js";
import { copyText, ensureStylesheet, html, toHtml } from "../util.js";
import { makeTr, panelFor, printAnnotationSheet } from "./math-literacy-words-panels.js";

const paramsOf = (ctx) => {
  const q = Object.fromEntries(new URLSearchParams(location.search));
  if (ctx.prefs?.lang) q.lang = ctx.prefs.lang;
  return q;
};
const skillIdOf = (ctx) => String(ctx.route?.sub || "").replace(/^(g[1-8])-/, "$1.");

export async function render(ctx, I, skillId, h) {
  const cfg = wordsLaunch(skillId, paramsOf(ctx));
  const skill = cfg ? await loadSkill(cfg.skillId) : null;
  if (!cfg || !skill)
    return h.wrap(
      I.S("Word Problem Lab", "Laboratorio de problemas"),
      html`<section class="panel">
        <h1 tabindex="-1">
          ${I.T("These word problems are not available", "Estos problemas no están disponibles")}
        </h1>
        ${h.backLink(I.S("Choose a skill", "Elegir una habilidad"), h.mh("teach"))}
      </section>`,
    );
  await ensureStylesheet("mls-words.css");
  const back = h.mh(`skill/${cfg.skillId}`, { support: cfg.support });
  return h.wrap(
    `${skill.title}: ${I.S("Word Problem Lab", "Laboratorio de problemas")}`,
    html`<div class="mlw ml-g35" data-mlw>
      ${h.backLink(I.S("Back to the skill", "Volver a la habilidad"), back)}
      <header class="panel mlw-head">
        <p class="eyebrow">${I.T("Word Problem Lab", "Laboratorio de problemas")}</p>
        <h1 tabindex="-1">${skill.title}</h1>
        <p class="lead">
          ${I.T("Read three times, mark the problem, plan, solve and check. Writing is optional.", "Lee tres veces, marca el problema, planea, resuelve y comprueba. Escribir es opcional.")}
        </p>
      </header>
      <div data-mlw-stage>
        <p role="status">${I.T("Loading word problems…", "Cargando problemas…")}</p>
      </div>
    </div>`,
  );
}

let cleanUp = null;
export function unmount() {
  cleanUp?.();
  cleanUp = null;
}

export function mount(root, ctx) {
  unmount();
  const stage = root.querySelector("[data-mlw-stage]");
  if (!stage) return;
  const cfg = wordsLaunch(skillIdOf(ctx), paramsOf(ctx));
  if (!cfg) return;
  const controller = new AbortController();
  cleanUp = () => controller.abort();
  void build(stage, ctx, cfg, controller.signal).catch((e) => {
    if (controller.signal.aborted) return;
    console.error("[math-literacy] word lab could not load", e);
    stage.textContent = "The word problems could not load. Reconnect and try again.";
  });
}

async function build(stage, ctx, cfg0, signal) {
  const skill = await loadSkill(cfg0.skillId);
  const store = await wordsProgress({ skillId: cfg0.skillId, seed: cfg0.seed });
  if (signal.aborted) return;
  const L = {
    cfg: cfg0,
    skill,
    problems: getWordProblems(cfg0.skillId, cfg0.seed, cfg0.n),
    t: makeTr(cfg0.lang),
    i: cfg0.item,
    step: "read1",
    tool: "numbers",
    textLang: "en",
    work: emptyWork(),
    say: (m) => sayIn(stage, m),
    hasNext: () => L.i + 1 < L.problems.length,
  };
  const { tr, s } = L.t;
  const words = () => ({
    en: tokenize(L.problems[L.i].text).length,
    es: tokenize(L.problems[L.i].textEs).length,
  });
  let timer = 0; // a debounce for saving only; it never limits or shows time to the learner
  L.save = () => {
    clearTimeout(timer);
    const [i, work, w] = [L.i, L.work, words()];
    timer = setTimeout(() => store.save(i, work, w), 300);
  };
  signal.addEventListener("abort", () => clearTimeout(timer));
  const url = (over = {}) => wordsHref(cfg0.skillId, { ...L.cfg, item: L.i, ...over });
  const go = (href) => (ctx.navigate ? ctx.navigate(href) : location.assign(href));
  L.setBand = (n) => {
    L.cfg = { ...L.cfg, band: n };
    history.replaceState(history.state, "", url());
    drawPanel();
  };
  L.goStep = (id) => {
    L.step = id;
    L.work.step = id;
    L.save();
    drawSteps();
    drawPanel();
    stage.querySelector(".mlw-panel h2")?.focus();
  };
  L.nextProblem = () => {
    if (L.hasNext()) void open(L.i + 1);
  };

  // ---- the page skeleton
  const nav = el("nav", { class: "mlw-nav", "aria-label": s("Problems", "Problemas") });
  const card = el("section", { class: "panel mlw-card", "aria-labelledby": "mlw-card-title" });
  const steps = el("ol", { class: "mlw-steps" });
  const panel = el("section", { class: "panel mlw-panel", "aria-labelledby": "mlw-panel-title" });
  stage.replaceChildren(
    teacherPanel(),
    nav,
    card,
    el("nav", { class: "panel mlw-stepper", "aria-label": s("Steps", "Pasos") }, steps),
    panel,
  );
  const live = el("p", {
    class: "ml-sr",
    role: "status",
    "aria-live": "polite",
    "data-ml-live": "",
  });
  stage.append(live);

  function teacherPanel() {
    const sel = (id, label, opts, val) =>
      el(
        "label",
        { for: id },
        label,
        " ",
        el(
          "select",
          { id, name: id },
          opts.map(([v, text]) =>
            el("option", { value: v, selected: String(v) === String(val) ? true : null }, text),
          ),
        ),
      );
    const form = el(
      "form",
      {
        class: "ml-inline",
        onsubmit: (e) => {
          e.preventDefault();
          const d = new FormData(form);
          go(
            wordsHref(cfg0.skillId, {
              ...L.cfg,
              band: d.get("band"),
              n: d.get("n"),
              support: d.get("support"),
              item: 0,
            }),
          );
        },
      },
      sel(
        "mlw-t-band",
        tr("Writing support level", "Nivel de apoyo para escribir"),
        [1, 2, 3, 4, 5].map((n) => [n, `${n}`]),
        L.cfg.band,
      ),
      sel(
        "mlw-t-n",
        tr("Number of problems", "Cantidad de problemas"),
        [3, 4, 6, 8].map((n) => [n, `${n}`]),
        L.cfg.n,
      ),
      sel(
        "mlw-t-support",
        tr("Starting help", "Ayuda inicial"),
        [
          ["more", s("More support", "Más apoyo")],
          ["standard", s("Standard", "Estándar")],
          ["extension", s("Extension", "Extensión")],
        ],
        L.cfg.support,
      ),
      el("button", { class: "btn small", type: "submit" }, tr("Apply", "Aplicar")),
    );
    // the three selects share ids with their name so FormData can read them
    for (const [id, name] of [
      ["mlw-t-band", "band"],
      ["mlw-t-n", "n"],
      ["mlw-t-support", "support"],
    ])
      form.querySelector(`#${id}`).name = name;
    const lang = el("div", { class: "mlw-lang" });
    lang.innerHTML = toHtml(langSwitchHTML(L.cfg.lang, { idPrefix: "mlw" }));
    return el(
      "details",
      { class: "panel mlw-teacher" },
      el("summary", {}, tr("Teacher and class settings", "Ajustes para docentes y la clase")),
      el(
        "p",
        { class: "fine" },
        tr(
          "These settings choose supports, never a student's level. The mathematics is the same at every setting.",
          "Estos ajustes eligen apoyos, nunca el nivel de un estudiante. Las matemáticas son las mismas en todos los ajustes.",
        ),
      ),
      form,
      el(
        "p",
        { class: "mlw-row" },
        lang,
        el(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: () =>
              go(
                wordsHref(cfg0.skillId, {
                  ...L.cfg,
                  seed: Math.min(0xffffffff, L.cfg.seed + 1),
                  item: 0,
                }),
              ),
          },
          tr("New problems", "Problemas nuevos"),
        ),
        el(
          "button",
          { type: "button", class: "btn", onclick: () => printAnnotationSheet(L) },
          tr("Print the annotation sheet", "Imprimir la hoja de anotación"),
        ),
        el(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: () => void copyText(new URL(url({ item: 0 }), location.origin).href),
          },
          tr("Copy class link", "Copiar enlace para la clase"),
        ),
      ),
      el(
        "p",
        { class: "fine" },
        tr(
          "The link holds only these settings. Nothing a student marks or writes is in it.",
          "El enlace solo contiene estos ajustes. No incluye nada de lo que un estudiante marque o escriba.",
        ),
      ),
    );
  }

  // ---- problems
  function drawNav() {
    nav.replaceChildren(
      el(
        "p",
        { class: "mlw-count" },
        tr(
          `Problem ${L.i + 1} of ${L.problems.length}`,
          `Problema ${L.i + 1} de ${L.problems.length}`,
        ),
      ),
      el(
        "ul",
        { class: "mlw-dots" },
        L.problems.map((_, k) =>
          el(
            "li",
            {},
            el(
              "button",
              {
                type: "button",
                class: "btn small",
                "aria-current": k === L.i ? "true" : null,
                "aria-label": s(`Problem ${k + 1}`, `Problema ${k + 1}`),
                onclick: () => void open(k),
              },
              String(k + 1),
            ),
          ),
        ),
      ),
    );
  }
  function drawSteps() {
    steps.replaceChildren(
      ...STEPS.map((st, k) =>
        el(
          "li",
          {},
          el(
            "button",
            {
              type: "button",
              class: "mlw-step",
              "aria-current": st.id === L.step ? "step" : null,
              onclick: () => L.goStep(st.id),
            },
            el("span", { class: "mlw-step-n", "aria-hidden": "true" }, String(k + 1)),
            el(
              "span",
              {},
              el("strong", {}, L.t.pr(st.title)),
              el("span", { class: "mlw-step-sub" }, " ", L.t.pr(st.sub)),
            ),
          ),
        ),
      ),
    );
  }
  function drawPanel() {
    const st = STEPS.find((x) => x.id === L.step);
    panel.replaceChildren(
      el("h2", { id: "mlw-panel-title", tabindex: "-1" }, L.t.pr(st.title), ": ", L.t.pr(st.sub)),
      panelFor(L.step, L),
    );
  }

  const marksNow = () => L.work.marks[L.textLang];
  const problem = () => L.problems[L.i];
  const textOf = () => (L.textLang === "es" ? problem().textEs : problem().text);
  const spansOf = () => (L.textLang === "es" ? problem().spansEs : problem().spans);
  let wordEls = [];
  let focusAt = 0;
  const feedbackBox = el("div", { class: "mlw-marks-fb", role: "status", "aria-live": "polite" });

  function drawCard() {
    const p = problem();
    const toks = tokenize(textOf());
    const sent = sentenceIndex(toks);
    wordEls = toks.map((tk) => {
      const b = el(
        "button",
        {
          type: "button",
          class: "mlw-w",
          tabindex: tk.i === focusAt ? "0" : "-1",
          "data-i": String(tk.i),
          "data-sent": String(sent[tk.i]),
        },
        tk.word,
        el("span", { class: "ml-sr" }),
      );
      return b;
    });
    const text = el("p", {
      class: "mlw-text",
      role: "group",
      lang: L.textLang === "es" ? "es" : null,
      "aria-label": s(
        "Problem text. Use the arrow keys to move between words and Enter to mark the word.",
        "Texto del problema. Usa las flechas para moverte entre palabras y Enter para marcar la palabra.",
      ),
    });
    for (const [k, b] of wordEls.entries()) {
      text.append(b);
      if (k < wordEls.length - 1) text.append(" ");
    }
    text.addEventListener("click", (e) => {
      const b = e.target.closest(".mlw-w");
      if (b) mark(Number(b.dataset.i));
    });
    text.addEventListener("keydown", onKey);
    const tools = el(
      "div",
      {
        class: "mlw-tools",
        role: "group",
        "aria-label": s("Marking tools", "Herramientas para marcar"),
      },
      TOOLS.map((t) =>
        el(
          "button",
          {
            type: "button",
            class: "mlw-tool",
            "data-tool": t.id,
            "aria-pressed": String(t.id === L.tool),
            title: s(t.hintEn, t.hintEs),
            onclick: () => pickTool(t.id),
          },
          el(
            "span",
            { class: `mlw-sample mlw-s-${t.shape}` },
            t.id === "numbers"
              ? "12"
              : t.id === "units"
                ? "cm"
                : t.id === "question"
                  ? "?"
                  : t.id === "clues"
                    ? "more"
                    : "no",
          ),
          el(
            "span",
            { class: "mlw-tool-name" },
            tr(t.en, t.es),
            el("span", { class: "mlw-key", "aria-hidden": "true" }, ` ${t.key}`),
          ),
        ),
      ),
    );
    const kids = [
      el("h2", { id: "mlw-card-title" }, tr(`Problem ${L.i + 1}`, `Problema ${L.i + 1}`)),
      tools,
      el("p", { class: "mlw-tool-hint fine" }, tr(...hint())),
      text,
    ];
    if (L.cfg.lang !== "en") {
      kids.push(
        el(
          "div",
          { class: "mlw-es-box" },
          el("p", { class: "fine" }, tr("In Spanish:", "En español:")),
          el("p", { lang: "es", class: "mlw-es" }, p.textEs),
          el(
            "button",
            {
              type: "button",
              class: "btn small",
              "aria-pressed": String(L.textLang === "es"),
              onclick: () => {
                L.textLang = L.textLang === "es" ? "en" : "es";
                focusAt = 0;
                drawCard();
              },
            },
            L.textLang === "es"
              ? tr("Mark the English text", "Marcar el texto en inglés")
              : tr("Mark the Spanish text", "Marcar el texto en español"),
          ),
        ),
      );
    }
    kids.push(
      el(
        "p",
        { class: "mlw-row" },
        el(
          "button",
          { type: "button", class: "btn primary", onclick: autoCheck },
          tr("Auto-check my marks", "Revisar mis marcas"),
        ),
        el(
          "button",
          { type: "button", class: "btn", onclick: clearMarks },
          tr("Clear my marks", "Borrar mis marcas"),
        ),
      ),
      feedbackBox,
    );
    card.replaceChildren(...kids);
    paint();
  }
  const hint = () => {
    const t = TOOLS.find((x) => x.id === L.tool);
    return [t.hintEn, t.hintEs];
  };
  function pickTool(id) {
    L.tool = id;
    for (const b of card.querySelectorAll(".mlw-tool"))
      b.setAttribute("aria-pressed", String(b.dataset.tool === id));
    const h = card.querySelector(".mlw-tool-hint");
    h.replaceChildren(tr(...hint()));
    L.say(
      s(
        `Tool: ${TOOLS.find((x) => x.id === id).en}`,
        `Herramienta: ${TOOLS.find((x) => x.id === id).es}`,
      ),
    );
  }
  function paint() {
    const m = marksNow();
    for (const b of wordEls) {
      const tool = m[b.dataset.i];
      if (tool) b.dataset.mark = tool;
      else delete b.dataset.mark;
      const t = TOOLS.find((x) => x.id === tool);
      b.lastChild.textContent = t ? `, ${s(t.en, t.es)}` : "";
    }
  }
  function mark(i) {
    focusAt = i;
    for (const b of wordEls) b.tabIndex = Number(b.dataset.i) === i ? 0 : -1;
    L.work.marks[L.textLang] = applyTool(marksNow(), L.tool, i, tokenize(textOf()));
    paint();
    L.save();
    feedbackBox.replaceChildren();
  }
  function onKey(e) {
    const i = Number(e.target.closest(".mlw-w")?.dataset.i);
    if (Number.isNaN(i)) return;
    const to = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: wordEls.length - 1,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      const k = Math.max(0, Math.min(wordEls.length - 1, to));
      focusAt = k;
      for (const b of wordEls) b.tabIndex = Number(b.dataset.i) === k ? 0 : -1;
      wordEls[k].focus();
    } else if (/^[1-5]$/.test(e.key)) {
      e.preventDefault();
      pickTool(TOOLS[Number(e.key) - 1].id);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      const next = { ...marksNow() };
      delete next[i];
      L.work.marks[L.textLang] = next;
      paint();
      L.save();
    }
  }
  function clearMarks() {
    L.work.marks[L.textLang] = {};
    paint();
    L.save();
    feedbackBox.replaceChildren(el("p", {}, tr("Marks cleared.", "Marcas borradas.")));
  }
  function autoCheck() {
    const res = compareMarks(textOf(), spansOf(), marksNow());
    const lang = L.t.mode === "es" ? "es" : "en";
    if (!Object.keys(marksNow()).length) {
      feedbackBox.replaceChildren(
        el(
          "p",
          {},
          el("strong", {}, tr("Not yet ✗ ", "Todavía no ✗ ")),
          tr(
            "Mark some words first, then check.",
            "Primero marca algunas palabras y luego revisa.",
          ),
        ),
      );
      return;
    }
    const all = res.every((r) => r.ok);
    feedbackBox.replaceChildren(
      ...[all
        ? el(
            "p",
            {},
            el("strong", {}, tr("Yes ✓ ", "Sí ✓ ")),
            tr(
              "Your marks match the problem. The answer is still yours to find.",
              "Tus marcas coinciden con el problema. Hallar la respuesta sigue siendo tu tarea.",
            ),
          )
        : null,
      el(
        "ul",
        { class: "mlw-fb-list" },
        res.map((r) => {
          const t = TOOLS.find((x) => x.id === r.tool);
          return el(
            "li",
            { class: r.ok ? "ok" : "look" },
            el(
              "strong",
              {},
              r.ok ? tr("✓ Found: ", "✓ Encontrado: ") : tr("→ Look again: ", "→ Mira otra vez: "),
            ),
            `${t[lang]}. `,
            L.t.mode === "bi" ? L.t.tr(r.message.en, r.message.es) : r.message[lang],
          );
        }),
      ),
    ].filter(Boolean));
    L.say(
      all
        ? s("Your marks match the problem.", "Tus marcas coinciden con el problema.")
        : s("Some marks need another look.", "Algunas marcas necesitan otra revisión."),
    );
  }

  async function open(k) {
    L.i = Math.max(0, Math.min(L.problems.length - 1, k));
    L.textLang = "en";
    focusAt = 0;
    L.work = await store.load(L.i, words());
    if (signal.aborted) return;
    L.step = L.work.step;
    history.replaceState(history.state, "", url());
    drawNav();
    drawCard();
    drawSteps();
    drawPanel();
  }
  Object.defineProperty(L, "p", { get: () => problem() });
  await open(cfg0.item);
}
