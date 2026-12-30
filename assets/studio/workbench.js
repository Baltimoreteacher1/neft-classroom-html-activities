/**
 * Practice Studio workbench (window.StudioWorkbench). Pairs with assets/studio/workbench.css.
 *
 *   Side by side  the workspace (assets/workspace/problem-workspace.js) starts as one "Workspace" button, so a student
 *                 meets the question and its answers first. On a wide screen it opens to the right of the problem; on a
 *                 phone it opens under the question. Opening or closing it is remembered on this device, and a pad that
 *                 already holds a student's drawing or typing opens by itself.
 *   Lesson model  after a try that did not work, or once the question is solved, the lesson's own live model can be
 *                 opened across the card, under the question and the pad. It starts at the model's own numbers, never the question's, and it does not
 *                 open during the last section until the question is solved: that section shows what a student can do.
 *
 * Generated studios call decorate() from the runtime; the ten hand-built Unit 4 pages call place() from u4-studio.js.
 */
(() => {
  const W = /** @type {any} */ (window);
  if (W.StudioWorkbench) return;
  const KEY = "ewl_workbench_v1";
  const wide = matchMedia("(min-width: 900px)");
  const bi = (/** @type {string} */ en, /** @type {string} */ es) =>
    `<span class="t-en">${en}</span><span class="t-es" lang="es">${es}</span>`;

  function openByChoice() {
    try {
      return localStorage.getItem(KEY) === "open";
    } catch {
      return false;
    }
  }
  /** Should a freshly drawn workspace start open? Only for a student who opened it before (saved work opens it too). */
  const startsOpen = () => wide.matches && openByChoice();

  /** In a studio the pad's bar is a button in the question's tool row, so it carries a short name. */
  function shortName(/** @type {ParentNode} */ host) {
    const name = host.querySelector("details.fw > summary > .fw-title");
    if (name) name.innerHTML = bi("✏️ Workspace", "✏️ Espacio de trabajo");
  }

  /* Blank backgrounds for the pad in the units the shared workspace has none for (drawn in workbench.css). They carry
     no numbers: the student labels them. */
  const LINE = { key: "numberline", en: "Number line", es: "Recta numérica" };
  const STAMPS = {
    2: LINE,
    5: { key: "isodots", en: "3-D dots", es: "Puntos 3-D" },
    6: { key: "bars", en: "Bars", es: "Barras" },
    8: LINE,
    9: { key: "graph", en: "Graph", es: "Gráfica" },
  };
  /** The unit's blank pad background, or null. */
  const stampFor = (/** @type {number} */ unit) =>
    W.NTWorkspace?.stampForUnit(unit) || /** @type {any} */ (STAMPS)[unit] || null;

  // Only the student's own click on the workspace bar is a choice; opening a pad with saved work is not.
  document.addEventListener("click", (e) => {
    const t = /** @type {Element|null} */ (e.target instanceof Element ? e.target : null);
    const bar = t?.closest(".item-workspace details.fw > summary");
    if (!bar || !wide.matches) return;
    const opening = !(/** @type {HTMLDetailsElement} */ (bar.parentElement).open);
    try {
      localStorage.setItem(KEY, opening ? "open" : "closed");
    } catch {
      /* storage blocked: the panel still opens and closes */
    }
  });

  /* ---- the lesson's model ------------------------------------------------------------------------------- */
  const rt = () => W.StudioRT;
  const showing = () => document.body.classList.contains("show-es");

  async function mountLessonModel(/** @type {HTMLDetailsElement} */ box) {
    if (box.dataset.ready) return;
    box.dataset.ready = "1";
    const host = /** @type {HTMLElement} */ (box.querySelector(".wb-model-host"));
    const kit = rt()?.labKit;
    const spec = rt()?.api?.data?.workbench;
    try {
      const [lab, stage] = await Promise.all([
        kit.lib(),
        kit.shadowStage(host, showing() ? "Modelo de la lección" : "Lesson model"),
      ]);
      // One picture and its steps are enough beside a question: the companion animation stays in the lab.
      const quiet = document.createElement("style");
      quiet.textContent = ".model-rive { display: none !important; }";
      stage.before(quiet);
      lab.model.mountModel(stage, spec.model, {
        prefix: "wb-model",
        labels: spec.labels || null,
        lang: () => (showing() ? "es" : "en"),
        think: false,
      });
      kit.reachable(stage);
    } catch (err) {
      console.warn("Lesson model failed to open", err);
      delete box.dataset.ready;
      host.textContent = showing()
        ? "El modelo no se abrió. Cierra y vuelve a abrir."
        : "The model did not open. Close this and open it again.";
    }
  }

  function offerModel(/** @type {HTMLElement} */ panel) {
    if (
      !rt()?.api?.data?.workbench ||
      !rt()?.labKit ||
      panel.parentElement?.querySelector(":scope > .wb-model")
    )
      return;
    const box = document.createElement("details");
    box.className = "wb-model";
    box.innerHTML = `<summary><span aria-hidden="true">🧮</span> ${bi("Try it with the lesson model", "Prueba con el modelo de la lección")}</summary><p>${bi("Change the numbers and watch the picture. Then go back to the question.", "Cambia los números y mira el dibujo. Luego vuelve a la pregunta.")}</p><div class="wb-model-host"></div>`;
    box.addEventListener("toggle", async () => {
      if (!box.open) return;
      await mountLessonModel(box);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    });
    panel.after(box);
  }

  /** @type {Map<number, {id: string, panel: HTMLElement}>} */
  const current = new Map();
  function modelAllowed(/** @type {number} */ tab, /** @type {string} */ id) {
    const api = rt()?.api;
    if (!api) return false;
    if (api.state[`solved${tab}`]?.[id]) return true;
    return tab < api.sections.length && (api.state.att?.[id] || 0) > 0;
  }

  /** Called by the runtime after it draws an item and its workspace. */
  function decorate(
    /** @type {HTMLElement} */ stage,
    /** @type {number} */ tab,
    /** @type {any} */ it,
  ) {
    const panel = /** @type {HTMLElement|null} */ (stage.querySelector(":scope > .item-workspace"));
    stage.classList.toggle("wb-side", !!panel);
    stage.classList.toggle("wb-wideitem", it.k === "tbl");
    current.delete(tab);
    if (!panel) return;
    shortName(panel);
    current.set(tab, { id: it.id, panel });
    if (modelAllowed(tab, it.id)) offerModel(panel);
  }
  /** Open the lesson model under the question on this tab. False when the lesson or the tab has none. */
  function openLessonModel(/** @type {number} */ tab) {
    // A sorting question has no workspace, so the model goes at the end of its card.
    const card = document.querySelector(`#stage-${tab}`);
    const anchor = /** @type {HTMLElement|null} */ (
      card?.querySelector(":scope > .item-workspace") || card?.lastElementChild || null
    );
    if (!anchor) return false;
    offerModel(anchor);
    const box = /** @type {HTMLDetailsElement|null} */ (
      card?.querySelector(":scope > .wb-model") || null
    );
    if (!box) return false;
    box.open = true;
    return true;
  }

  W.StudioBus?.on?.("answer", (/** @type {any} */ e) => {
    const c = e && current.get(e.tab);
    if (c && c.id === e.itemId && c.panel.isConnected && modelAllowed(e.tab, e.itemId))
      offerModel(c.panel);
  });

  /* ---- the hand-built Unit 4 pages ------------------------------------------------------------------------ */
  /** Put a panel's workspace beside its question. Three page shapes, one result: question left, work area right. */
  function place(/** @type {Element} */ panel, /** @type {HTMLElement} */ host) {
    const card = /** @type {HTMLElement} */ (panel.querySelector(".stage-card"));
    shortName(host);
    const pair = /** @type {HTMLElement|null} */ (panel.querySelector(".two-col-stage"));
    if (pair) {
      // These pages were written tool first, question second. The question leads, for the eye, the keyboard and a phone.
      const question = [...pair.children].filter((c) => c !== host)[1];
      if (question && !pair.classList.contains("wb-pair")) pair.prepend(question);
      pair.classList.add("wb-pair");
      pair.append(host);
      return;
    }
    const wrap = document.createElement("div");
    wrap.className = "wb-solo";
    card.before(wrap);
    wrap.append(card, host);
  }

  W.StudioWorkbench = { openLessonModel, startsOpen, stampFor, decorate, place };
  // A Unit 4 page may have drawn a workspace before this file arrived (that page adds the shared pad by itself).
  if (!document.getElementById("studio-data"))
    for (const host of document.querySelectorAll(".tab-panel .item-workspace"))
      if (!host.closest(".wb-pair, .wb-solo")) {
        const panel = host.closest(".tab-panel");
        if (panel) place(panel, /** @type {HTMLElement} */ (host));
        const pad = host.querySelector("details.fw");
        if (pad && startsOpen()) /** @type {HTMLDetailsElement} */ (pad).open = true;
      }
})();
