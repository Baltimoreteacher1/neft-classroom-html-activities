/** Connects the optional model to existing pathways and Unit 4 repair/finish evidence. */
(() => {
  const W = /** @type {any} */ (window);
  const $ = (/** @type {string} */ selector) =>
    /** @type {HTMLElement|null} */ (document.querySelector(selector));
  const host = $("[data-studio-curiosity]");
  const dataNode = $("#studio-curiosity-data");
  const details = /** @type {HTMLDetailsElement|null} */ (host?.querySelector("details"));
  const summary = /** @type {HTMLElement|null} */ (details?.querySelector("summary"));
  const workspace = host?.querySelector("[data-curiosity-workspace]");
  if (!host || !dataNode || !details || !summary || !workspace || !W.StudioCuriosity) return;
  const { record, mode, otherUrl } = JSON.parse(dataNode.textContent || "{}");
  if (!record) return;

  // The Unit 4 lab embed also defines StudioRT.api, but only as { data: { labV } } with no state or
  // lesson. Only the generated Practice runtime carries both, so that is the adapter test.
  const generatedApi = W.StudioRT?.api;
  const rt = generatedApi?.state && generatedApi.data?.lesson ? generatedApi : undefined;
  const matching = (/** @type {any} */ e) => e.lesson === rt?.data.lesson && e.mode === mode;
  const query = new URLSearchParams(location.search);
  const choiceIsFixed =
    W !== W.top ||
    ["embed", "scorm", "assignment", "assignmentId", "s", "path", "support"].some((key) =>
      query.has(key),
    );
  const nativeLang = () =>
    document.body.classList.contains("show-es") || document.documentElement.lang === "es"
      ? "es"
      : "en";
  let language = query.get("lang") === "es" ? "es" : nativeLang();

  const copy = {
    invitation: ["Explore a what-if (optional)", "Explora una pregunta (opcional)"],
    review: ["Start here (optional)", "Empieza aquí (opcional)"],
    related: ["Use this next (optional)", "Sigue con esto (opcional)"],
    explore: ["Explore a model (optional)", "Explora un modelo (opcional)"],
    repair: ["Compare with a worked model (optional)", "Compara con un modelo resuelto (opcional)"],
    guided: [
      "This choice matches a pattern worth checking.",
      "Esta opción muestra un patrón que vale la pena comprobar.",
    ],
    deeper: [
      "Two application problems stood on their own in this visit. Try a new problem with fewer hints.",
      "Resolviste dos problemas de aplicación por tu cuenta en esta visita. Prueba uno nuevo con menos pistas.",
    ],
    repaired: [
      "You completed a fresh problem. Test the same relationship in a model, then explain what changes.",
      "Resolviste un problema nuevo. Prueba la misma relación en un modelo y explica qué cambia.",
    ],
    finish: [
      "Use a model to explain why a result changes, then try a fresh problem.",
      "Usa un modelo para explicar por qué cambia un resultado y luego prueba un problema nuevo.",
    ],
    different: [
      "Try the same strategy with everyday objects or a drawing.",
      "Prueba la misma estrategia con objetos de uso diario o un dibujo.",
    ],
    check: ["Check the idea", "Comprueba la idea"],
    sameSkill: ["Try an everyday context", "Prueba un contexto cotidiano"],
    skip: ["Skip", "Omitir"],
    challenge: ["Open the Challenge", "Abre el desafío"],
  };
  const tr = (/** @type {string[]} */ pair) => pair[language === "es" ? 1 : 0];
  const recordText = (/** @type {{en:string,es:string}} */ pair) => pair[language];
  const button = (/** @type {string} */ label, /** @type {() => void} */ run) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "btn btn-sm";
    el.textContent = label;
    el.addEventListener("click", run);
    return el;
  };
  const link = (/** @type {string} */ label, /** @type {string} */ href) => {
    const el = document.createElement("a");
    el.href = href;
    el.textContent = label;
    return el;
  };
  const card = document.createElement("aside");
  card.className = "studio-curiosity-next";
  card.setAttribute("aria-labelledby", "studio-curiosity-next-title");
  const independent = new Set();
  // One local marker, outside the assignment snapshot. This only prevents counting a seen check twice.
  const seenKey = "neft_studio_curiosity_seen_v1_" + record.id + "_" + mode;
  let previouslyChecked = false;
  try {
    previouslyChecked = localStorage.getItem(seenKey) != null;
  } catch {
    // The current page still remembers its check when storage is blocked.
  }
  function markChecked() {
    previouslyChecked = true;
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      // No other storage or service is needed.
    }
  }
  /** @type {any} */
  let model;
  /** @type {HTMLElement|null} */
  let returnFocus = null;
  /** @type {{context:string, misconception?:string}} */
  let opening = { context: "example" };
  /** @type {{reason:string, anchor:Element, tag?:string, edge?:any}|null} */
  let recommendation = null;

  function close() {
    details.open = false;
    const target = returnFocus?.isConnected ? returnFocus : summary;
    target?.focus();
    returnFocus = null;
  }

  function open(
    /** @type {string} */ context = "example",
    /** @type {string} */ misconception = undefined,
  ) {
    const source = document.activeElement;
    if (source instanceof HTMLElement) returnFocus = source;
    opening = { context, misconception };
    details.open = true;
    mount();
    /** @type {HTMLElement|null} */ (workspace.querySelector("button, input, select"))?.focus();
  }

  function mount() {
    model?.destroy();
    const scenario =
      opening.context === "household"
        ? { ...record, transfer: record.recovery, recovery: record.transfer }
        : record;
    model = W.StudioCuriosity.mount(workspace, scenario, {
      lang: language,
      context: opening.context,
      initialMisconception: opening.misconception,
      previouslyChecked,
      onAttempt: markChecked,
      onComplete(/** @type {any} */ result) {
        if (result.outcome === "skipped") return;
        const anchor = details;
        if (!choiceIsFixed && record.review && result.misconception) {
          offer("closed-diagnostic", anchor, undefined, record.review);
        } else if (result.context !== "household" && !result.misconception) {
          offer("equivalent-context", anchor);
        }
      },
      onExit: close,
    });
  }

  function paint() {
    if (!recommendation) {
      card.remove();
      return;
    }
    const { reason, anchor, tag, edge } = recommendation;
    if (!anchor.isConnected) {
      card.remove();
      return;
    }
    card.dataset.curiosityReason = reason;
    card.lang = language;
    const title = document.createElement("h2");
    title.id = "studio-curiosity-next-title";
    const body = document.createElement("p");
    const actions = document.createElement("div");
    actions.className = "studio-curiosity-actions";
    if (edge) {
      title.textContent = tr(reason === "closed-diagnostic" ? copy.review : copy.related);
      body.textContent = recordText(edge.rationale);
      actions.append(link(recordText(edge.label), edge.url));
    } else if (reason === "independent-application") {
      title.textContent = tr(copy.related);
      body.textContent = tr(copy.deeper);
      actions.append(link(tr(copy.challenge), otherUrl));
    } else {
      title.textContent = tr(tag ? copy.repair : copy.explore);
      body.textContent = tr(
        tag
          ? copy.guided
          : reason === "equivalent-context"
            ? copy.different
            : reason === "existing-repair"
              ? copy.repaired
              : copy.finish,
      );
      if (tag) body.textContent += " " + recordText(record.misconceptions[tag].notice);
      actions.append(
        button(tr(reason === "equivalent-context" ? copy.sameSkill : copy.check), () =>
          open(reason === "equivalent-context" ? "household" : "example", tag),
        ),
      );
    }
    if (record.related && !choiceIsFixed && !edge && !tag && mode === "practice")
      actions.append(
        button(recordText(record.related.label), () => {
          offer("related-model", anchor, undefined, record.related);
          /** @type {HTMLElement|null} */ (card.querySelector("a"))?.focus();
        }),
      );
    actions.append(
      button(tr(copy.skip), () => {
        recommendation = null;
        card.remove();
        summary.focus();
      }),
    );
    card.replaceChildren(title, body, actions);
    if (anchor.nextElementSibling !== card) anchor.after(card);
  }

  function offer(
    /** @type {string} */ reason,
    /** @type {Element} */ anchor,
    /** @type {string} */ tag = undefined,
    /** @type {any} */ edge = undefined,
  ) {
    recommendation = { reason, anchor, tag, edge };
    paint();
  }

  const normalize = (/** @type {string} */ s) => s.replace(/[‐‑–—−]/g, "-").trim();
  function misconceptionOf(
    /** @type {string} */ tag,
    /** @type {string} */ wrongChoice,
    /** @type {boolean} */ closed = false,
  ) {
    if (!tag) return;
    const exact = record.practiceWrongChoices?.[tag];
    if (
      !closed &&
      exact &&
      !exact.some((/** @type {string} */ s) => normalize(s) === normalize(wrongChoice || ""))
    )
      return;
    return Object.hasOwn(record.practiceTags || {}, tag) ? record.practiceTags[tag] : undefined;
  }

  function fromClosedEntry() {
    const path = rt?.state.pathway;
    if (path?.choice !== "focused" || path.entry?.length !== 2 || !record.review) return;
    const tagged = path.entry.find(
      (/** @type {any} */ check) =>
        check.source === "curiosity" && misconceptionOf(check.tag, "", true),
    );
    const anchor = $(".pathway-panel");
    if (anchor && tagged && !choiceIsFixed)
      offer("closed-diagnostic", anchor, undefined, record.review);
  }

  function onFinish(/** @type {Element|null} */ anchor) {
    if (!anchor) return;
    const deeper =
      !choiceIsFixed &&
      mode === "practice" &&
      !W.EWLChrome?.pathway?.scaffold &&
      independent.size >= 2 &&
      rt?.state.pathway?.choice !== "focused";
    offer(deeper ? "independent-application" : "finished-practice", anchor);
  }

  details.addEventListener("toggle", () => {
    if (details.open && !model) mount();
    if (!details.open) {
      model?.destroy();
      model = undefined;
      opening = { context: "example" };
    }
  });
  function paintInvitation() {
    summary.lang = language;
    summary.textContent = tr(copy.invitation);
  }
  $("#toggle-es-btn")?.addEventListener("click", () => {
    language = nativeLang();
    paintInvitation();
    if (details.open) {
      if (model?.setLanguage) model.setLanguage(language);
      else mount();
    }
    paint();
  });
  paintInvitation();
  host.hidden = false;

  if (rt) {
    W.StudioBus.on("answer", (/** @type {any} */ e) => {
      if (!matching(e) || e.redeem) return;
      const stage = $("#stage-" + e.tab);
      if (!stage) return;
      const doneWithoutSupport =
        e.ok && e.tier === "clean" && !e.hints && !W.EWLChrome?.pathway?.scaffold && e.tab >= 4;
      if (doneWithoutSupport && independent.size < 2) independent.add(e.itemId);
      if (!e.ok && e.tries === 1 && e.kind === "mc") {
        const tag = misconceptionOf(e.tag, e.wrong);
        if (tag) offer("authored-misconception", stage, tag);
      }
    });
    W.StudioBus.on("section", () => {
      if (["authored-misconception", "existing-repair"].includes(recommendation?.reason)) {
        recommendation = null;
        card.remove();
      }
    });
    W.StudioBus.on("repair", (/** @type {any} */ e) => {
      const openTag = recommendation?.reason === "authored-misconception";
      if (openTag && e.lesson === rt.data.lesson && recommendation.anchor.isConnected)
        offer("existing-repair", recommendation.anchor);
    });
    W.StudioBus.on("pathway-entry-closed", fromClosedEntry);
    W.StudioBus.on("complete", (/** @type {any} */ e) => {
      if (matching(e)) onFinish($("#complete-banner"));
    });
    // The main runtime boots first and may already have restored a completed activity.
    const banner = $("#complete-banner");
    if (banner && !banner.hidden) onFinish(banner);
    else fromClosedEntry();
    let pathway = rt.state.pathway;
    $("#reset-all-btn")?.addEventListener("click", () => {
      if (pathway === rt.state.pathway) return;
      pathway = rt.state.pathway;
      independent.clear();
      recommendation = null;
      card.remove();
      details.open = false;
    });
  } else {
    // Unit 4 has its own legacy item/credit engine. Listen to authored wrong picks and observe its
    // real completion signal without invoking any attempt, star, passback or save-resume method.
    document.addEventListener("u4:miss", (event) => {
      const miss = /** @type {CustomEvent} */ (event).detail;
      const tag = misconceptionOf(miss?.tag, "");
      const stage = $(".tab-panel.active .stage-card");
      if (tag && stage) offer("authored-misconception", stage, tag);
    });
    document.querySelectorAll(".tab-btn").forEach((tab) =>
      tab.addEventListener("click", () => {
        if (recommendation?.reason !== "authored-misconception") return;
        recommendation = null;
        card.remove();
      }),
    );
    const counter = $("#header-progress-count");
    let u4Complete = false;
    function finishedU4() {
      // U4Studio's completion state has already excluded uncredited answers awaiting a fresh try.
      const complete = W.U4Studio?.withCfg((/** @type {any} */ cfg) => {
        const done = cfg?.state.play?.done || {};
        return [1, 2, 3, 4, 5].every((tab) => done[tab]);
      });
      if (complete && !u4Complete) onFinish($("#u4-exit") || $(".studio-context"));
      u4Complete = complete;
    }
    if (counter) new MutationObserver(finishedU4).observe(counter, { childList: true });
    finishedU4();
  }
})();
