/**
 * Practice Studio worked examples with fading (window.StudioWorked). Contract: docs/specs/studio-v3-w3.md, W3b.
 *
 * A generated item already carries a computed answer, a three-step hint ladder that never states the answer, and a full
 * explanation (English and Spanish). A worked example is a FRESH problem on the same skill, never the student's own, shown as
 * the question, the ladder as numbered steps, and the explanation with the answer. Fading: study the example, then try a fresh
 * one with step 1 already open, then the student's own problem. Offered first to a skill the student has barely met; always
 * there as a tool. Nothing here is timed, graded or counted as progress.
 */
(() => {
  const W = /** @type {any} */ (window);
  const RT = (W.StudioRT = W.StudioRT || {});
  const { bi, tx, txEs, stem, viz } = RT.util;
  /** @type {any} */
  let rt = null;
  let serial = 0;
  /** Skills whose example the student has opened this visit, so the offer does not nag. */
  const seenExample = new Set();

  const $ = (/** @type {string} */ sel, /** @type {ParentNode} */ root = document) =>
    /** @type {any} */ (root.querySelector(sel));

  /** Draw from the same skill and level while leaving both other questions intact. */
  function freshOf(/** @type {any} */ it, /** @type {string} */ example = "") {
    for (let n = 0; n < 24; n++) {
      const seed = Math.floor(Math.random() * 90000) + 3000 + n;
      const ex = W.StudioGen.make(it.gen.id, it.gen.level, seed);
      if (ex.q !== it.q && ex.q !== example) return ex;
    }
    return null;
  }

  const answerOf = (/** @type {any} */ ex) =>
    ex.k === "mc"
      ? { en: ex.c[ex.a], es: ex.cEs?.[ex.a] || "" }
      : {
          en: `${ex.a}${ex.unit ? ` ${ex.unit}` : ""}`,
          es: `${ex.a}${ex.unitEs || ex.unit ? ` ${ex.unitEs || ex.unit}` : ""}`,
        };

  const checkPath = () => Boolean(W.StudioPedagogy?.checkPath);

  function card(/** @type {any} */ ex) {
    const steps = (ex.h || [])
      .map(
        (/** @type {string} */ h, /** @type {number} */ i) =>
          `<li${i > 0 ? " hidden" : ""}>${tx(h)}${txEs(ex.hEs?.[i])}</li>`,
      )
      .join("");
    const ans = answerOf(ex);
    return `<section class="example-card" aria-labelledby="example-title-${serial}">
      <h3 class="example-title" id="example-title-${serial}" tabindex="-1">${bi("Worked example", "Ejemplo resuelto")}</h3>
      <div class="example-q">${viz(ex)}<p class="item-q">${stem(ex.q, ex.qEs)}</p></div>
      <p class="example-nudge">${bi("After each step, think about what you would do next.", "Después de cada paso, piensa qué harías a continuación.")}</p>
      <ol class="example-steps">${steps}</ol>
      <p class="example-next"><button type="button" class="btn btn-sm" data-example-next>${
        (ex.h || []).length > 1
          ? bi("Show the next step", "Mostrar el siguiente paso")
          : bi("Show the solution", "Mostrar la solución")
      }</button></p>
      <div class="example-solution" hidden>
        <p class="example-answer" tabindex="-1"><strong>${bi("Answer", "Respuesta")}</strong> ${tx(ans.en)}${txEs(ans.es)}</p>
        <p class="example-why">${tx(ex.x)}${txEs(ex.xEs)}</p>
        <button type="button" class="btn btn-go btn-sm" data-example-try>${bi("Try a similar problem", "Probar un problema parecido")}</button>
      </div>
      <div class="example-try"></div>
      <button type="button" class="btn btn-sm" data-example-close>${bi("Back to my problem", "Volver a mi problema")}</button>
    </section>`;
  }

  function open(/** @type {HTMLElement} */ stage) {
    const tab = Number(String(stage.id).replace("stage-", ""));
    const st = rt.api.state;
    const it = rt.api.expand(tab, st.idx[tab]);
    if (!it?.gen) return;
    const existing = /** @type {HTMLElement|null} */ ($(".example-title", stage));
    if (existing) {
      existing.focus();
      return;
    }
    const ex = freshOf(it);
    if (!ex) return;
    seenExample.add(it.gen.id);
    $(".example-offer", stage)?.remove();
    const wrap = document.createElement("div");
    ++serial;
    wrap.innerHTML = card(ex);
    const el = /** @type {HTMLElement} */ (wrap.firstElementChild);
    ($(".item-head", stage) || stage).after(el);
    /** @type {HTMLElement} */ ($(".example-title", el)).focus();
    $("[data-example-close]", el)?.addEventListener("click", () => {
      el.remove();
      /** @type {HTMLElement|null} */ ($(".item-head [data-example]", stage))?.focus();
    });
    const nextButton = /** @type {HTMLButtonElement} */ ($("[data-example-next]", el));
    nextButton.addEventListener("click", () => {
      const next = /** @type {HTMLElement|null} */ ($(".example-steps li[hidden]", el));
      if (next) {
        next.hidden = false;
        if ($(".example-steps li[hidden]", el) || !checkPath()) {
          next.setAttribute("tabindex", "-1");
          next.focus();
          if (!$(".example-steps li[hidden]", el)) {
            nextButton.innerHTML = bi("Show the solution", "Mostrar la solución");
          }
          return;
        }
      }
      $(".example-next", el)?.remove();
      /** @type {HTMLElement} */ ($(".example-solution", el)).hidden = false;
      /** @type {HTMLElement} */ ($(".example-answer", el)).focus();
    });
    const tryButton = /** @type {HTMLButtonElement} */ ($("[data-example-try]", el));
    tryButton.addEventListener("click", () => {
      tryButton.disabled = true;
      tryOne(tab, it, ex, el);
    });
    W.StudioBus.emit("example", { lesson: rt.api.data.lesson, gen: it.gen.id });
  }

  /** The first move is visible. Responses and hints in this card stay out of the lesson record. */
  function tryOne(
    /** @type {number} */ tab,
    /** @type {any} */ it,
    /** @type {any} */ ex,
    /** @type {HTMLElement} */ el,
  ) {
    const host = /** @type {HTMLElement} */ ($(".example-try", el));
    const practice = freshOf(it, ex.q);
    if (!practice) {
      host.innerHTML = `<p role="status">${bi(
        "You can go back and try your original problem.",
        "Puedes volver e intentar tu problema original.",
      )}</p>`;
      /** @type {HTMLElement|null} */ ($("[data-example-close]", el))?.focus();
      return;
    }
    host.innerHTML = `<h4 class="example-try-title" tabindex="-1">${bi("Your turn", "Tu turno")}</h4><p>${bi("Use the first hint to get started. This try is for practice.", "Usa la primera pista para empezar. Este intento es de práctica.")}</p>`;
    const box = document.createElement("div");
    box.className = "stage-card example-try-stage";
    host.append(box);
    const ctx = rt.api.mountItem({
      tab,
      it: { ...practice, id: `ex_${it.id}_${serial}` },
      host: box,
      rehearsal: true,
    });
    const open = checkPath() ? Math.max(1, ((practice.h || []).length || 2) - 1) : 1;
    for (let k = 0; k < open; k++) ctx?.openHint();
    /** @type {HTMLElement} */ ($(".example-try-title", host)).focus();
  }

  /** The gentle offer above a generated item the student has barely met. */
  function decorate(
    /** @type {number} */ _tab,
    /** @type {any} */ it,
    /** @type {HTMLElement} */ host,
  ) {
    if (!it?.gen || !W.StudioLearner || seenExample.has(it.gen.id)) return;
    const rec = W.StudioLearner.get(W.StudioLearner.keyOf({ gen: it.gen.id }));
    if (rec && rec.seen >= 2) return;
    const stage = host.closest("[id^=stage-]");
    if (!stage || $(".example-offer", stage)) return;
    const offer = document.createElement("p");
    offer.className = "example-offer";
    offer.innerHTML = `<button type="button" class="btn btn-sm" data-example>${bi("Start with a worked example", "Empezar con un ejemplo resuelto")}</button>`;
    host.before(offer);
  }

  W.StudioWorked = {
    init(/** @type {any} */ runtime) {
      rt = runtime;
      document.addEventListener("click", (e) => {
        const b = /** @type {HTMLElement|null} */ (
          /** @type {HTMLElement} */ (e.target).closest?.("[data-example]")
        );
        if (!b) return;
        const stage = /** @type {HTMLElement|null} */ (b.closest("[id^=stage-]"));
        if (stage) open(stage);
      });
    },
    decorate,
    open,
  };
})();
