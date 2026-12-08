/**
 * Practice Studio compact layer (window.StudioCompact). Pairs with assets/studio/compact.css.
 *
 * Students found the studios long and tiring: every question sat under a skill wall and above a second problem, and
 * nothing said how far along they were. This file changes presentation only; every item, hint, word problem and skill
 * reminder is still on the page and still reachable by keyboard and screen reader.
 *
 *   Progress     a "Question 2 of 4 · 5 of 14 done" line with a bar on each required stage. Bonus stages (Practice
 *                More) say "Bonus" and do not count toward the total, matching the runtime's own finish rule.
 *   Answer grid  four short answers (no picture, each 24 characters or fewer) sit two by two.
 *   Skill tiles  the stage's skill reminders fold behind a summary that names every skill.
 *   Real world   the real-world check folds behind a summary under the question, and opens by itself once the
 *                stage's questions are done, so it reads as the next step instead of a second problem on screen.
 *
 * `?compact=off` turns the layer off on this device (`?compact=on` turns it back on); the choice is remembered.
 * Loaded with `defer` after the studio runtime: the generated studios (scripts/generate-practice-studios.mjs) and the ten
 * hand-built Unit 4 pages (scripts/inject-u4-lab-bench.mjs). Does nothing on a page without stage cards.
 */
(() => {
  const W = /** @type {any} */ (window);
  if (W.StudioCompact || !document.querySelector(".tab-panel .stage-card")) return;
  const KEY = "ewl_studio_compact";
  const param = new URLSearchParams(location.search).get("compact");
  try {
    if (param === "off" || param === "on") localStorage.setItem(KEY, param);
  } catch {
    /* storage blocked: the URL still decides for this visit */
  }
  let pref = param;
  if (!pref) {
    try {
      pref = localStorage.getItem(KEY);
    } catch {
      pref = null;
    }
  }
  if (pref === "off") return;
  W.StudioCompact = { version: 1 };
  document.body.classList.add("cx-compact");

  const $$ = (/** @type {string} */ sel, /** @type {ParentNode} */ root = document) => [
    ...root.querySelectorAll(sel),
  ];
  const bi = (/** @type {string} */ en, /** @type {string} */ es) =>
    `<span class="t-en">${en}</span><span class="t-es" lang="es">${es}</span>`;
  const isBonus = (/** @type {Element} */ panel) =>
    !!document.querySelector(`[aria-controls="${panel.id}"].tab-opt`);
  const stagePanels = () => $$(".tab-panel").filter((p) => p.querySelector(".stage-card"));

  /* ---- progress line ------------------------------------------------------------------------------------ */
  function counts() {
    let need = 0;
    let done = 0;
    for (const p of stagePanels()) {
      if (isBonus(p)) continue;
      need += $$(".step-dot", p).length;
      done += $$(".step-dot.solved", p).length;
    }
    return { need, done };
  }

  function paintProgress() {
    const all = counts();
    for (const p of stagePanels()) {
      const dots = $$(".step-dot", p);
      if (!dots.length) continue;
      let line = /** @type {HTMLElement|null} */ (p.querySelector(".cx-progress"));
      if (!line) {
        line = document.createElement("div");
        line.className = "cx-progress";
        line.innerHTML =
          '<span class="cx-progress-text" aria-live="polite"></span><span class="cx-progress-bar" aria-hidden="true"><span></span></span>';
        const strip = p.querySelector(".topic-strip");
        if (strip) strip.after(line);
        else p.prepend(line);
      }
      const at =
        Math.max(
          0,
          dots.findIndex((d) => d.classList.contains("active")),
        ) + 1;
      const text = /** @type {HTMLElement} */ (line.querySelector(".cx-progress-text"));
      const bar = /** @type {HTMLElement} */ (line.querySelector(".cx-progress-bar > span"));
      if (isBonus(p)) {
        text.innerHTML = `${bi("Bonus", "Extra")} · ${bi(`Question ${at} of ${dots.length}`, `Pregunta ${at} de ${dots.length}`)}`;
        bar.style.width = `${Math.round((100 * $$(".step-dot.solved", p).length) / dots.length)}%`;
      } else {
        text.innerHTML = `${bi(`Question ${at} of ${dots.length}`, `Pregunta ${at} de ${dots.length}`)} · ${bi(
          `${all.done} of ${all.need} done`,
          `${all.done} de ${all.need} hechas`,
        )}`;
        bar.style.width = all.need ? `${Math.round((100 * all.done) / all.need)}%` : "0";
      }
    }
  }

  /* ---- answer grid --------------------------------------------------------------------------------------- */
  function gridChoices(/** @type {ParentNode} */ root) {
    for (const stack of $$(".choice-stack", root)) {
      const btns = $$(".choice-btn", stack);
      const short =
        btns.length === 4 &&
        btns.every((b) => {
          if (b.querySelector("svg, img, canvas, .viz-host")) return false;
          const en = /** @type {HTMLElement} */ (b.cloneNode(true));
          for (const es of $$("[lang=es]", en)) es.remove();
          return (en.textContent || "").trim().length <= 24;
        });
      stack.classList.toggle("cx-grid", short);
      stack.classList.toggle(
        "cx-grid-tight",
        short &&
          btns.every(
            (b) =>
              (b.querySelector(":scope > span")?.firstChild?.textContent || "").trim().length <= 10,
          ),
      );
    }
  }

  /* ---- folds ---------------------------------------------------------------------------------------------- */
  function fold(
    /** @type {HTMLElement} */ node,
    /** @type {string} */ cls,
    /** @type {string} */ summaryHtml,
  ) {
    const d = document.createElement("details");
    d.className = `cx-fold ${cls}`;
    d.innerHTML = `<summary>${summaryHtml}</summary><div class="cx-fold-body"></div>`;
    node.before(d);
    /** @type {HTMLElement} */ (d.querySelector(".cx-fold-body")).append(node);
    return d;
  }

  function foldSkills() {
    for (const s of $$(".ka-skills")) {
      if (s.closest(".cx-fold")) continue;
      const names = $$("li > h3", s)
        .map((h) => {
          const en = /** @type {HTMLElement} */ (h.cloneNode(true));
          for (const es of $$("[lang=es]", en)) es.remove();
          return (en.textContent || "").trim();
        })
        .filter(Boolean);
      fold(
        /** @type {HTMLElement} */ (s),
        "cx-skills",
        `📋 ${bi("Skill reminders", "Recordatorios")} <span class="cx-sub">${names.join(" · ")}</span>`,
      );
    }
  }

  function foldWordProblems() {
    for (const wp of $$(".wp-inline")) {
      if (wp.closest(".cx-fold")) continue;
      const d = fold(
        /** @type {HTMLElement} */ (wp),
        "cx-wp",
        `🌎 ${bi("Real-world check", "Aplícalo en la vida real")} <span class="cx-sub cx-wp-title"></span><span class="cx-badge">${bi("Your turn", "Te toca")}</span>`,
      );
      const title = () => {
        const t = wp.querySelector(".wp-title .t-en");
        const slot = d.querySelector(".cx-wp-title");
        if (t && slot && !slot.textContent) slot.textContent = (t.textContent || "").trim();
      };
      title();
      new MutationObserver(title).observe(wp, { childList: true, subtree: true });
    }
  }

  /** A stage whose questions are all done opens its real-world check once, as the next step. */
  function readyChecks() {
    for (const p of stagePanels()) {
      const d = /** @type {HTMLDetailsElement|null} */ (p.querySelector("details.cx-wp"));
      if (!d) continue;
      const dots = $$(".step-dot", p);
      const ready = dots.length > 0 && dots.every((x) => x.classList.contains("solved"));
      d.classList.toggle("cx-ready", ready);
      if (ready && !d.dataset.cxOpened) {
        d.dataset.cxOpened = "1";
        d.open = true;
      }
    }
  }

  function refresh() {
    foldSkills();
    foldWordProblems();
    gridChoices(document);
    paintProgress();
    readyChecks();
  }

  function start() {
    refresh();
    // The runtime re-renders a stage card on every item and rewrites the dots; follow it.
    const mo = new MutationObserver(() => {
      mo.disconnect();
      refresh();
      watch();
    });
    const watch = () => {
      for (const el of $$(".stage-card, .dots-row"))
        mo.observe(el, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class"],
        });
      // skill tiles or word problems mounted late (module scripts) land as direct children of a panel
      for (const el of $$(".tab-panel")) mo.observe(el, { childList: true });
    };
    watch();
    W.StudioBus?.on?.("progress", refresh);
    W.StudioBus?.on?.("item", refresh);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
