/**
 * Practice Studio v2 — the page runtime for /math/practice-studio/<lesson>/ and its /challenge/ twin.
 *
 * A page ships its lesson as JSON (<script type="application/json" id="studio-data">). This file owns state, the
 * five sections, expanding generated problems (StudioGen), hands-on activities (StudioAct) and pooled items into
 * concrete items, the hint ladder, language, reset, and the shared engagement layer (U4Studio stars + ranks).
 * The item kinds live in kinds-basic.js and kinds-hands.js; thinking map, redemption round, read-aloud, share
 * code and the passport live in insight.js. Contract: docs/specs/practice-studio-v2.md.
 *
 * Nothing here knows any mathematics: every right answer comes from an item or a generator's own check().
 */
(() => {
  const W = /** @type {any} */ (window);
  const dataNode = document.getElementById("studio-data");
  if (!dataNode) return;
  const RT = (W.StudioRT = W.StudioRT || {});
  /** @type {any} */
  const data = JSON.parse(dataNode.textContent || "{}");
  /** Pathway 1 (Foundational) is a different run of the same studio: easier generated levels, a hint showing, its own save. */
  const PATH = W.EWLChrome?.pathway || { id: data.mode === "challenge" ? 3 : 2, scaffold: false };
  const KEY =
    String(data.storageKey) +
    (PATH.scaffold ? "_p1" : "") +
    (W.StudioPedagogy?.storageSuffix || "");
  const lvl = (/** @type {number} */ n) => (PATH.scaffold ? Math.max(1, n - 1) : n);
  const SECTIONS = /** @type {any[]} */ (data.sections);
  const TABS = [1, 2, 3, 4, 5];
  const { esc, es, bi } = RT.util;
  const AT = () => /** @type {any} */ (W.StudioAttempts);
  const state = W.StudioStore.load(KEY);
  /** wrong tries per item id, SAVED with the lesson: reloading the page must not give a guesser a clean slate */
  const A = () => /** @type {Record<string, number>} */ (state.att || (state.att = {}));
  /** @type {Set<string>} */
  const counted = new Set();

  const $ = (/** @type {string} */ sel, /** @type {ParentNode} */ root = document) =>
    /** @type {any} */ (root.querySelector(sel));
  const solvedMap = (/** @type {number} */ tab) => state[`solved${tab}`];
  const _stg = (/** @type {number} */ tab) => /** @type {HTMLElement} */ ($(`#stage-${tab}`));
  const save = () => W.StudioStore.save(KEY, state);
  const say = (/** @type {string} */ msg) => {
    const live = $("#sr-live");
    if (live) live.textContent = msg;
  };
  const hash = (/** @type {string} */ s) => {
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
    return h;
  };
  const baseSeed = (/** @type {string} */ id) =>
    1000 +
    (hash(
      `${W.StudioPedagogy?.seedToken ? `${W.StudioPedagogy.seedToken}|` : ""}${data.lesson}|${data.mode}|${id}`,
    ) %
      90000);

  /* ---- expanding specs into concrete items ------------------------------------------------------ */
  const idOf = (/** @type {number} */ tab, /** @type {number} */ i) =>
    SECTIONS[tab - 1].items[i].id || `t${tab}i${i + 1}`;

  /** The concrete item for slot i of section tab. Generated, pooled and activity slots depend on their seed. */
  function expand(
    /** @type {number} */ tab,
    /** @type {number} */ i,
    /** @type {number} [forceSeed] */ forceSeed,
  ) {
    const sec = SECTIONS[tab - 1];
    const spec = sec.items[i];
    const id = idOf(tab, i);
    const seed = forceSeed ?? state.seeds[id];
    try {
      /** @type {any} */
      let it;
      if (spec.k === "gen") {
        const s = seed ?? baseSeed(id);
        it = W.StudioGen.make(spec.g, lvl(spec.level), s);
        it.reroll = true;
        it.seed = s;
        it.skill = spec.lab || W.StudioGen.registry[spec.g].title;
        it.skillEs = W.StudioGen.registry[spec.g].titleEs;
        it.lvl = it.gen.level;
      } else if (spec.k === "act") {
        const s = seed ?? baseSeed(id);
        it = W.StudioAct.make(spec.kind, lvl(spec.level), s, spec.p);
        it.k = "act";
        it.reroll = true;
        it.seed = s;
        it.skill = spec.lab || W.StudioAct.registry[spec.kind].title;
        it.skillEs = W.StudioAct.registry[spec.kind].titleEs;
        it.lvl = it.level;
      } else if (spec.k === "pool") {
        const r = seed ?? 0;
        const order = W.StudioGen.rng(`${data.lesson}|${data.mode}|${tab}`).shuffle(
          sec.pool.map((/** @type {any} */ _q, /** @type {number} */ k) => k),
        );
        it = { ...sec.pool[order[(i + r * sec.items.length) % sec.pool.length]] };
        it.reroll = true;
        it.seed = r;
        if (it.k === "act") {
          const act = W.StudioAct.make(it.kind, lvl(it.level), baseSeed(id) + r, it.p);
          it = {
            ...act,
            k: "act",
            reroll: true,
            seed: r,
            skill: it.lab || W.StudioAct.registry[it.kind].title,
          };
          it.skillEs = W.StudioAct.registry[act.kind].titleEs;
          it.lvl = act.level;
        }
      } else it = { ...spec };
      it.id = id;
      if (spec.ch) it.ch = 1;
      return it;
    } catch (e) {
      console.warn("Studio item could not be built", id, e);
      return { k: "broken", id };
    }
  }

  const isSolved = (/** @type {number} */ tab, /** @type {any} */ it) =>
    !!solvedMap(tab)[it.id] && (!it.reroll || state.solvedSeed[it.id] === it.seed);

  /* ---- feedback voice, hints, next ------------------------------------------------------------- */
  const world = data.world || { voice: {} };
  const voice = (/** @type {"ok"|"retry"} */ kind, /** @type {string} */ id) => {
    const en = world.voice?.[kind] || [kind === "ok" ? "Correct." : "Not yet."];
    const sp = world.voice?.[`${kind}Es`] || [kind === "ok" ? "Correcto." : "Todavía no."];
    const k = hash(id + state.stats.tries) % en.length;
    return `${esc(en[k])}${es(sp[k])}`;
  };

  function hintHtml(/** @type {any} */ it, /** @type {number} */ opened, rehearsal = false) {
    const hs = it.h || [];
    if (!hs.length) return "";
    const shown = Math.min(hs.length, opened + (PATH.scaffold && !rehearsal ? 1 : 0));
    const tutor =
      shown >= hs.length && !rehearsal && W.StudioTutor
        ? `<button type="button" class="btn btn-sm" data-tutor="${esc(it.id)}">Ask for help${es("Pide ayuda")}</button>`
        : "";
    return RT.util.ladder(it, shown, tutor);
  }

  /** "Watch for": the name of the first trap this item's wrong answers are tagged with, when the taxonomy has it. */
  function watchFor(/** @type {any} */ it) {
    const tags = [
      ...(Array.isArray(it.tag) ? it.tag : []),
      ...(it.fw || []).map((/** @type {any} */ w) => w?.tag),
    ];
    const t = tags.map((x) => x && data.traps?.[x]).find(Boolean);
    return t ? `<strong>${esc(t.n)}</strong>${es(t.nEs)}` : "";
  }

  function wireHints(/** @type {any} */ ctx) {
    const { host, it } = ctx;
    if (host._hints) return;
    host._hints = true;
    host.addEventListener("click", (/** @type {MouseEvent} */ e) => {
      const b = /** @type {HTMLElement|null} */ (
        /** @type {HTMLElement} */ (e.target).closest("[data-hint],[data-tutor]")
      );
      if (!b) return;
      if (b.dataset.tutor !== undefined) return void W.StudioTutor?.ask(it, state);
      ctx.revealHint(document.activeElement === b);
    });
  }

  function nextButton(/** @type {number} */ tab, /** @type {HTMLElement} */ host) {
    const fb = $(".item-fb", host);
    if (!fb || fb.querySelector(".next-btn")) return;
    const last = state.idx[tab] === SECTIONS[tab - 1].items.length - 1;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-go btn-sm next-btn";
    b.innerHTML = !last
      ? bi("Next question →", "Siguiente pregunta →")
      : tab < 5
        ? bi(`Go to step ${tab + 1} →`, `Ve al paso ${tab + 1} →`)
        : bi("See how I did →", "Ver cómo me fue →");
    b.addEventListener("click", (e) => {
      if (!last) {
        state.idx[tab] += 1;
        render(tab);
        if (e.isTrusted) {
          const question = /** @type {HTMLElement|null} */ ($(".item-q", _stg(tab)));
          question?.setAttribute("tabindex", "-1");
          question?.focus();
        }
      } else if (tab < 5) selectTab(tab + 1);
      else {
        render(tab);
        document.getElementById("complete-banner")?.scrollIntoView({ block: "center" });
        /** @type {HTMLElement|null} */ (
          document.querySelector("#complete-banner .exit-title")
        )?.focus({
          preventScroll: true,
        });
      }
    });
    fb.append(b);
  }

  /** Lessons with autoNext: a right answer gets a short "Correct" and the next problem opens by itself. */
  const AUTO_MS = 1100;
  const brief = (/** @type {any} */ it) =>
    !!data.autoNext && it.k !== "wr" && !A()[it.id] && !state.hints[it.id] && !PATH.scaffold;
  const CORRECT = `<p class="fb-line fb-confirm"><strong>✓ <span class="t-en">Correct!</span><span class="t-es" lang="es">¡Correcto!</span></strong></p>`;
  function advanceSoon(/** @type {number} */ tab, /** @type {HTMLElement} */ host) {
    const b = /** @type {HTMLButtonElement|null} */ ($(".next-btn", host));
    const at = state.idx[tab];
    if (!b) return;
    setTimeout(() => {
      // only if the student is still on this solved problem
      if (b.isConnected && b.offsetParent && state.idx[tab] === at) b.click();
    }, AUTO_MS);
  }

  /* ---- a pause with no clock: after a miss the student picks one thing to do before the next try ------------ */
  function installHold(/** @type {HTMLElement} */ _host) {
    // No-op: no blocking pause before retry
  }
  function holdFor(/** @type {any} */ ctx, /** @type {number} */ n) {
    const look = n >= AT().LOOK_AT;
    if (look) ctx.openHint();
  }

  /* ---- the ctx every item kind receives -------------------------------------------------------- */
  function makeCtx(/** @type {any} */ o) {
    const { tab, it, host } = o;
    const rehearsal = Boolean(o.rehearsal);
    const redeem = rehearsal || Boolean(o.redeem);
    const itemState = rehearsal ? { picks: {}, notes: {}, hints: {} } : state;
    let rehearsalMisses = 0;
    const misses = () => (rehearsal ? rehearsalMisses : A()[it.id] || 0);
    const getHintHtml = () => hintHtml(it, itemState.hints[it.id] || 0, rehearsal);
    const fb = (/** @type {string} */ kind, /** @type {string} */ html) => {
      const box = $(".item-fb", host);
      if (!box) return;
      box.className = `item-fb feedback-box show ${kind}`;
      box.innerHTML = html;
      // Keep the teaching response visible after Check on short phone viewports.
      // The lab card can be taller than the viewport, so sticky positioning
      // alone does not reliably bring the newly revealed status into view.
      requestAnimationFrame(() => box.scrollIntoView({ block: "nearest", behavior: "auto" }));
    };
    /** @type {any} */
    const ctx = {
      it,
      tab,
      host,
      state: itemState,
      redeem,
      solved: redeem ? false : isSolved(tab, it),
      es: () => state.showEs,
      save: () => {
        if (!rehearsal) save();
      },
      say,
      fb,
      misses,
      hintBlock: getHintHtml,
      openHint: () => ctx.revealHint(),
      revealHint(focus = false) {
        const area = host.querySelector(".hint-area");
        if (!area?.querySelector("[data-hint]")) return;
        itemState.hints[it.id] = (itemState.hints[it.id] || 0) + 1;
        if (!rehearsal && !String(it.id).startsWith("entry_")) state.stats.hints++;
        area.outerHTML = getHintHtml();
        if (focus) {
          const latest = /** @type {HTMLElement|null} */ (
            host.querySelector(".hint-area li:last-child")
          );
          latest?.setAttribute("tabindex", "-1");
          latest?.focus();
        }
        ctx.save();
      },
      showSolved(/** @type {string} */ html) {
        fb("ok", brief(it) ? CORRECT : html);
        if (redeem) return;
        // an answer that took two or more misses has not been shown yet: the next problem waits for a fresh one
        if (state.owed?.[it.id] && W.StudioRepair?.prove)
          W.StudioRepair.prove(tab, state.idx[tab], it.id, host);
        else nextButton(tab, host);
      },
      solve(/** @type {string} */ html) {
        if (rehearsal) {
          fb("ok", RT.util.fbOk(voice("ok", it.id), html, watchFor(it)));
          return;
        }
        const rep = !redeem && !!solvedMap(tab)[it.id] && !isSolved(tab, it);
        const first = !A()[it.id];
        const tier = AT().tierOf(A()[it.id] || 0, state.hints[it.id] || 0);
        const diagnostic = String(it.id).startsWith("entry_");
        delete host.dataset.hold;
        $(".hold-chips", host)?.remove();
        if (!diagnostic && !counted.has(`${it.id}@${it.seed}`)) {
          counted.add(`${it.id}@${it.seed}`);
          state.stats.tries++;
          if (first) {
            state.stats.first++;
            state.stats.streak++;
            state.stats.best = Math.max(state.stats.best, state.stats.streak);
          }
        }
        if (rep) state.stats.reps++;
        const cal = state.calib[it.id];
        if (cal && cal.ok === null) cal.ok = first;
        fb("ok", brief(it) ? CORRECT : RT.util.fbOk(voice("ok", it.id), html, watchFor(it)));
        say("Correct");
        if (redeem) {
          o.onSolved?.();
        } else {
          if (!rep) {
            solvedMap(tab)[it.id] = true;
            if (it.reroll) state.solvedSeed[it.id] = it.seed;
          }
          if (tier === "guessed" && W.StudioRepair?.prove) {
            state.owed[it.id] = tab;
            W.StudioRepair.prove(tab, state.idx[tab], it.id, host);
          } else {
            delete state.owed[it.id];
            nextButton(tab, host);
            if (brief(it)) advanceSoon(tab, host);
          }
        }
        W.StudioBus.emit(diagnostic ? "diagnostic-answer" : "answer", {
          lesson: data.lesson,
          mode: data.mode,
          itemId: it.id,
          tab,
          seed: it.seed ?? null,
          kind: it.k,
          gen: it.gen?.id || null,
          genLevel: it.gen?.level || null,
          ok: true,
          tier,
          tries: (A()[it.id] || 0) + 1,
          hints: state.hints[it.id] || 0,
          tag: null,
          skill: it.skill || null,
          skillEs: it.skillEs || null,
          conf: state.calib[it.id]?.c ?? null,
          traps: Array.isArray(it.tag) ? it.tag.filter(Boolean) : null,
          redeem,
        });
        if (!diagnostic)
          W.StudioBus.emit("solved", {
            lesson: data.lesson,
            mode: data.mode,
            itemId: it.id,
            tab,
            first,
            redeem,
          });
        if (!redeem) {
          dots(tab);
          progress();
        }
        if (redeem) delete A()[it.id];
        hud();
        save();
      },
      miss(/** @type {any} */ m) {
        if (rehearsal) rehearsalMisses++;
        else A()[it.id] = misses() + 1;
        if (
          !rehearsal &&
          !String(it.id).startsWith("entry_") &&
          !counted.has(`${it.id}@${it.seed}`)
        ) {
          counted.add(`${it.id}@${it.seed}`);
          state.stats.tries++;
        }
        if (!rehearsal && !String(it.id).startsWith("entry_")) state.stats.streak = 0;
        const cal = state.calib[it.id];
        if (cal && cal.ok === null) cal.ok = false;
        const trap = (m.tag && data.traps?.[m.tag]) || null;
        // the guiding line: the item's own feedback for this answer, else the trap's fix, else a generic nudge
        const text =
          m.say ||
          trap?.fix ||
          m.generic ||
          "Look again at what the question asks, then try another choice.";
        const textEs = m.sayEs || (m.say ? "" : trap?.fixEs || m.genericEs) || "";
        const nudge =
          misses() >= 2 && (it.h || []).length > (itemState.hints[it.id] || 0)
            ? `<p class="item-sub">Stuck? Open a hint below.${es("¿Atascado? Abre una pista abajo.")}</p>`
            : "";
        const livingSceneId = !rehearsal && m.tag && data.livingTraps?.[m.tag];
        const seeWhy = livingSceneId
          ? `<p class="fb-line fb-living-why"><button type="button" class="btn btn-sm living-why-btn" style="min-height:44px" data-living-open="${esc(livingSceneId)}">${RT.util.bi("See why in the model", "Ver por qué en el modelo")}</button></p>`
          : "";
        fb(
          m.kind || "err",
          RT.util.fbMiss(
            m.noLead ? "" : voice("retry", it.id),
            trap ? `<strong>${esc(trap.n)}</strong>${es(trap.nEs)}` : "",
            `${RT.util.tx(text)}${RT.util.txEs(textEs)}${seeWhy}${nudge}`,
          ),
        );
        holdFor(ctx, misses());
        if (rehearsal) return;
        say("Not yet");
        W.StudioBus.emit(String(it.id).startsWith("entry_") ? "diagnostic-answer" : "answer", {
          lesson: data.lesson,
          mode: data.mode,
          itemId: it.id,
          kind: it.k,
          gen: it.gen?.id || null,
          genLevel: it.gen?.level || null,
          ok: false,
          tries: A()[it.id],
          hints: state.hints[it.id] || 0,
          tag: m.tag || null,
          say: text,
          sayEs: textEs,
          wrong: m.wrongText ?? null,
          skill: it.skill || null,
          skillEs: it.skillEs || null,
          conf: state.calib[it.id]?.c ?? null,
          traps: Array.isArray(it.tag) ? it.tag.filter(Boolean) : null,
          tab,
          redeem,
        });
        hud();
        save();
      },
    };
    return ctx;
  }

  RT.kinds.broken = {
    mount(/** @type {any} */ ctx) {
      ctx.host.innerHTML = `<p class="item-q">This question did not load.${es("Esta pregunta no se cargó.")}</p><p class="item-sub">It counts as done. Go to the next question.${es("Cuenta como hecha. Ve a la siguiente pregunta.")}</p><div class="item-fb feedback-box" role="status"></div>`;
      if (!ctx.redeem) {
        solvedMap(ctx.tab)[ctx.it.id] = true;
        nextButton(ctx.tab, ctx.host);
        progress();
      }
    },
  };

  /** Mount one concrete item into host. Used by the sections and by the redemption round. */
  function mountItem(/** @type {any} */ o) {
    const kind = RT.kinds[o.it.k];
    if (!kind) {
      o.host.textContent = "This kind of problem is not available.";
      return;
    }
    installHold(o.host);
    const ctx = makeCtx(o);
    try {
      kind.mount(ctx);
    } catch (e) {
      console.warn("Studio item failed to mount", o.it.id, e);
      RT.kinds.broken.mount(ctx);
    }
    wireHints(ctx);
    return ctx;
  }

  /* ---- sections -------------------------------------------------------------------------------- */
  function dots(/** @type {number} */ tab) {
    const wrap = $(`#dots-${tab}`);
    if (!wrap) return;
    wrap.innerHTML = "";
    SECTIONS[tab - 1].items.forEach((/** @type {any} */ _s, /** @type {number} */ i) => {
      const owed = !!state.owed?.[idOf(tab, i)];
      const done = !!solvedMap(tab)[idOf(tab, i)] && !owed;
      const b = document.createElement("button");
      b.type = "button";
      b.className = `step-dot ${i === state.idx[tab] ? "active" : ""} ${done ? "solved" : ""} ${owed ? "owed" : ""}`;
      b.textContent = done ? `${i + 1} ✓` : owed ? `${i + 1} ↻` : String(i + 1);
      b.setAttribute(
        "aria-label",
        `Question ${i + 1}${done ? ", done" : owed ? ", try a new one" : ""}`,
      );
      if (i === state.idx[tab]) b.setAttribute("aria-current", "step");
      b.addEventListener("click", () => {
        state.idx[tab] = i;
        render(tab);
        // the chosen problem opens in the main view, not below whatever sits above it
        $(`#stage-${tab}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
      wrap.append(b);
    });
  }

  const stars = (/** @type {number} */ n) => `${"★".repeat(n)}${"☆".repeat(Math.max(0, 4 - n))}`;

  function headHtml(/** @type {number} */ tab, /** @type {any} */ it) {
    const n = SECTIONS[tab - 1].items.length;
    const lang = state.showEs;
    return `<div class="item-head"><span class="item-count">Question ${state.idx[tab] + 1} of ${n}</span>
      ${it.id === "lab-explore" ? `<span class="chip chip-explore">Explore first${es("Explora primero")}</span>` : ""}
      ${it.skill ? `<span class="chip chip-skill">${esc(lang && it.skillEs ? it.skillEs : it.skill)}</span>` : ""}
      ${it.ch ? `<span class="chip chip-challenge">Challenge · optional${es("Reto · opcional")}</span>` : ""}
      ${it.lvl ? `<span class="chip chip-level" role="img" aria-label="Level ${it.lvl} of 4">${stars(it.lvl)}</span>` : ""}
      <span class="item-tools">${it.gen ? `<button type="button" class="tool-btn" data-example>👀 ${lang ? "Ejemplo resuelto" : "Worked example"}</button>` : ""}${it.reroll ? `<button type="button" class="tool-btn" data-reroll>🎲 ${lang ? "Números nuevos" : "New numbers"}</button>` : ""}<button type="button" class="tool-btn" data-read aria-label="Read this problem aloud">🔊 ${lang ? "Leer" : "Read"}</button></span></div>`;
  }

  /** Forget everything saved for one item id so a fresh problem starts clean. */
  function wipeItem(/** @type {string} */ id) {
    for (const k of [
      "picks",
      "cells",
      "notes",
      "hints",
      "acts",
      "sorts",
      "matches",
      "lines",
      "ticks",
      "rubric",
      "calib",
    ])
      delete state[k][id];
    delete A()[id];
    delete state.owed?.[id];
  }

  /** The kinds a student works out on paper; the hands-on kinds and the labs are their own work surface. */
  const WORKSPACE_KINDS = new Set(["mc", "num", "err", "tbl", "wr"]);
  const WORKSPACE_CAPTION = {
    en: "✏️ Draw or write your work here:",
    es: "✏️ Dibuja o escribe tu trabajo aquí:",
  };

  /** One workspace under the item, saved per item id. */
  function mountWorkspace(/** @type {HTMLElement} */ stage, /** @type {any} */ it) {
    const WS = W.NTWorkspace;
    if (!WS || !WORKSPACE_KINDS.has(it.k)) return;
    stage.insertAdjacentHTML(
      "beforeend",
      `<div class="item-workspace">${WS.html({
        key: it.id,
        notesId: `work_${it.id}`,
        notesAttr: "data-fw-persist",
        caption: WORKSPACE_CAPTION,
        stamp: W.StudioWorkbench?.stampFor(Number.parseInt(String(data.lesson), 10)) || null,
        dialect: "studio",
        lazy: true,
        open: W.StudioWorkbench?.startsOpen(),
      })}</div>`,
    );
    WS.mount(stage);
  }

  function render(/** @type {number} */ tab) {
    const sec = SECTIONS[tab - 1];
    const i = state.idx[tab];
    const stage = $(`#stage-${tab}`);
    if (!stage || !sec.items[i]) return;
    const it = expand(tab, i);
    stage.innerHTML = `${headHtml(tab, it)}<div class="item-body"></div>`;
    const host = $(".item-body", stage);
    mountItem({ tab, it, host });
    W.StudioWorked?.decorate(tab, it, host);
    W.StudioPedagogy?.decorate(tab, it, host);
    W.StudioLanguage?.decorate(tab, it, host, stage);
    mountWorkspace(stage, it);
    W.StudioWorkbench?.decorate(stage, tab, it);
    dots(tab);
    for (const b of /** @type {HTMLElement[]} */ ([...stage.querySelectorAll("[data-reroll]")]))
      b.addEventListener("click", () => {
        const id = it.id;
        const isPool = SECTIONS[tab - 1].items[i].k === "pool";
        const cur = state.seeds[id] ?? (isPool ? 0 : baseSeed(id));
        state.seeds[id] =
          isPool || W.StudioPedagogy?.seedToken
            ? cur + 1
            : cur + 1 + Math.floor(Math.random() * 997);
        // new numbers must not be a way to reset the count: an unsolved item keeps its misses
        const kept = solvedMap(tab)[id] ? 0 : A()[id] || 0;
        wipeItem(id);
        if (kept) A()[id] = kept;
        W.NTWorkspace?.forget(id);
        save();
        render(tab);
        W.StudioBus.emit("reroll", { lesson: data.lesson, mode: data.mode, itemId: id });
      });
    for (const b of stage.querySelectorAll("[data-read]"))
      b.addEventListener("click", () => W.StudioInsight?.read(tab));
    W.StudioBus.emit("item", { lesson: data.lesson, mode: data.mode, tab, index: i });
  }

  /* ---- shell: tabs, progress, HUD, language, reset --------------------------------------------- */
  const tabBtns = /** @type {HTMLElement[]} */ ([...document.querySelectorAll(".tab-btn")]);
  const panels = /** @type {HTMLElement[]} */ ([...document.querySelectorAll(".tab-panel")]);
  function selectTab(/** @type {number} */ n) {
    state.activeTab = n;
    tabBtns.forEach((b) => {
      const on = Number(b.dataset.tab) === n;
      b.setAttribute("aria-selected", String(on));
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
    panels.forEach((p, i) => p.classList.toggle("active", i + 1 === n));
    save();
    W.StudioBus.emit("section", { lesson: data.lesson, mode: data.mode, tab: n });
  }
  tabBtns.forEach((b, i) => {
    b.addEventListener("click", () => selectTab(Number(b.dataset.tab)));
    b.addEventListener("keydown", (e) => {
      const j =
        e.key === "ArrowRight"
          ? i + 1
          : e.key === "ArrowLeft"
            ? i - 1
            : e.key === "Home"
              ? 0
              : e.key === "End"
                ? tabBtns.length - 1
                : -1;
      if (j < 0 || j >= tabBtns.length) return;
      e.preventDefault();
      selectTab(j + 1);
      tabBtns[j].focus();
    });
  });

  const total = TABS.reduce((a, t) => a + SECTIONS[t - 1].items.length, 0);

  function hud() {
    const s = state.stats;
    const pill = $("#hud-pill");
    if (!pill) return;
    const acc = s.tries ? Math.round((100 * s.first) / s.tries) : null;
    pill.innerHTML = `<span title="Right on the first try, in a row">🔥 ${s.streak}</span><span title="Right on the first try">${acc === null ? "—" : `${acc}%`}</span>`;
    pill.setAttribute(
      "aria-label",
      `Streak ${s.streak}. First-try accuracy ${acc === null ? "not yet" : `${acc} percent`}.`,
    );
  }

  /**
   * The exit card: the lesson target and the sections done, the first-try count, and ONE next step — the redemption
   * round when misses are waiting and first tries ran under 70%, else the Challenge (from Practice), the Daily Boost
   * (from a Challenge), or every studio (from the Boost).
   */
  /**
   * What each stage shows about the student, item by item: on their own (no miss, at most one hint), with support
   * (solved after a miss or two hints), or not yet (unsolved, or guessed and still owed a fresh problem). Success after
   * hints is never counted as independent.
   */
  function evidence() {
    return TABS.map((t) => {
      const sec = SECTIONS[t - 1];
      const row = {
        name: sec.name,
        nameEs: sec.nameEs,
        optional: !!sec.optional,
        own: 0,
        help: 0,
        again: 0,
      };
      sec.items.forEach((_, i) => {
        const id = idOf(t, i);
        if (!solvedMap(t)[id] || state.owed?.[id]) row.again++;
        else if (AT().tierOf(A()[id] || 0, state.hints[id] || 0) === "clean") row.own++;
        else row.help++;
      });
      return row;
    });
  }

  function exitHtml() {
    const s = state.stats;
    const first = Math.min(s.first, total);
    const redo = W.StudioInsight?.toRedo?.() || 0;
    const boost = data.lesson === "0-0";
    /** @type {{en: string, es: string, href?: string, attr?: string}} */
    const next =
      redo && first < 0.7 * total
        ? {
            en: `Replay the ${Math.min(redo, 5)} you missed →`,
            es: `Repite ${Math.min(redo, 5) === 1 ? "la que fallaste" : `las ${Math.min(redo, 5)} que fallaste`} →`,
            attr: "data-replay",
          }
        : boost
          ? {
              en: "Pick a lesson studio →",
              es: "Elige un estudio de lección →",
              href: "/math/practice-studio/",
            }
          : data.mode === "practice"
            ? { en: "Take the Challenge →", es: "Haz el Reto →", href: data.otherUrl }
            : {
                en: "Keep it fresh: Daily Boost →",
                es: "Repaso diario →",
                href: "/math/practice-studio/boost/",
              };
    const card = W.StudioClarity?.exitCard;
    if (!card) return `<strong>${esc(data.bannerText)}</strong>${es(data.bannerTextEs)}`;
    return `<p class="exit-banner"><strong>${esc(data.bannerText)}</strong>${es(data.bannerTextEs)}</p>${card(
      {
        sections: SECTIONS.map((/** @type {any} */ x) => ({ en: x.name, es: x.nameEs })),
        tally: {
          en: `You solved ${first} of ${total} on the first try.`,
          es: `Resolviste ${first} de ${total} al primer intento.`,
        },
        seals: (W.StudioSeals?.earnedThisVisit?.() || []).map((/** @type {any} */ x) => ({
          name: W.StudioLearner.SEALS[x.seal].name,
          nameEs: W.StudioLearner.SEALS[x.seal].nameEs,
          label: x.label,
          labelEs: x.labelEs,
        })),
        extra: W.StudioPedagogy?.exitExtras?.() || "",
        evidence: evidence(),
        lessonHref: boost ? "" : `/lessons/${data.lesson}/`,
        next,
      },
    )}${W.StudioPulse?.slotHtml?.() || '<div class="pulse-slot" data-pulse-slot></div>'}`;
  }

  function progress() {
    const counts = TABS.map(
      (t) => Object.keys(solvedMap(t)).filter((k) => !state.owed?.[k]).length,
    );
    const done = counts.reduce((a, b) => a + b, 0);
    const pill = $("#header-progress-count");
    if (pill) pill.textContent = `${done} / ${total}`;
    TABS.forEach((t, i) => {
      const complete = counts[i] >= SECTIONS[t - 1].items.length;
      $(`#tab-${t}`)?.classList.toggle("tab-complete", complete);
      const badge = $(`#badge-${t}`);
      if (badge) badge.textContent = complete ? "✓" : String(t);
    });
    // An optional stage (Practice More) is offered, never required: the studio is finished without it.
    const every = counts.every(
      (c, i) => SECTIONS[TABS[i] - 1].optional || c >= SECTIONS[TABS[i] - 1].items.length,
    );
    const banner = $("#complete-banner");
    if (banner) {
      banner.toggleAttribute("hidden", !every);
      if (every && !banner.dataset.built) {
        banner.dataset.built = "1";
        banner.innerHTML = exitHtml();
        W.StudioBus.emit("complete", { lesson: data.lesson, mode: data.mode });
      }
    }
    W.StudioBus.emit("progress", {
      lesson: data.lesson,
      mode: data.mode,
      done,
      total,
      boss: counts[4] >= SECTIONS[4].items.length,
    });
    save();
    W.U4Studio?.sync();
  }

  const esBtn = $("#toggle-es-btn");
  const applyLang = () => {
    document.body.classList.toggle("show-es", state.showEs);
    document.documentElement.lang = state.showEs ? "es" : "en";
    esBtn?.setAttribute("aria-pressed", String(state.showEs));
  };
  esBtn?.addEventListener("click", () => {
    state.showEs = !state.showEs;
    applyLang();
    save();
    TABS.forEach(render);
  });
  $("#print-btn")?.addEventListener("click", () => window.print());
  $("#reset-all-btn")?.addEventListener("click", () => {
    if (!window.confirm("Start this studio over? Your saved progress here will be cleared."))
      return;
    const keepEs = state.showEs;
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, W.StudioStore.fresh(), { showEs: keepEs });
    counted.clear();
    W.U4Studio?.reset();
    W.NTWorkspace?.forget();
    W.StudioStore.clear(KEY);
    const banner = $("#complete-banner");
    if (banner) delete banner.dataset.built;
    TABS.forEach(render);
    progress();
    hud();
    selectTab(1);
  });

  /* ---- start ----------------------------------------------------------------------------------- */
  RT.api = {
    state,
    data,
    save,
    say,
    render,
    selectTab,
    mountItem,
    expand,
    progress,
    hud,
    wipeItem,
    nextButton,
    sections: SECTIONS,
    tabs: TABS,
  };
  W.StudioPedagogy?.init(RT);
  W.U4Studio?.init({
    state,
    save,
    totals: Object.fromEntries(TABS.map((t) => [t, SECTIONS[t - 1].items.length])),
    need: Object.fromEntries(TABS.map((t) => [t, SECTIONS[t - 1].items.length])),
    // a star is for an answer that stood on its own: an owed (guessed) item earns it after its fresh problem
    solvedMap: (/** @type {number} */ t) =>
      Object.fromEntries(
        Object.entries(state[`solved${t}`] || {}).filter(([k]) => !state.owed?.[k]),
      ),
    goToTab: selectTab,
    glyphs: data.glyphs || ["★", "✓", "+", "="],
  });
  // A teacher can send a student straight to a station: ?s=4&i=1 opens section 4, problem 1; &lang=es starts in Spanish.
  // Nothing is marked solved by a link, and a saved position is only replaced when the link names one.
  {
    const q = new URLSearchParams(location.search);
    const sec = Number(q.get("s"));
    if (Number.isInteger(sec) && sec >= 1 && sec <= 5) {
      state.activeTab = sec;
      const at = Number(q.get("i"));
      if (Number.isInteger(at) && at >= 1 && at <= SECTIONS[sec - 1].items.length)
        state.idx[sec] = at - 1;
    }
    if (q.get("lang") === "es") state.showEs = true;
  }
  applyLang();
  TABS.forEach(render);
  selectTab(Math.min(5, Math.max(1, state.activeTab)));
  progress();
  hud();
  W.StudioInsight?.init(RT);
  W.StudioSeals?.init(RT);
  W.StudioRepair?.init(RT);
  W.StudioReflect?.init(RT);
  W.StudioWorked?.init(RT);
  W.StudioTrapBook?.init(RT);
  W.StudioPulse?.init(RT);
})();
