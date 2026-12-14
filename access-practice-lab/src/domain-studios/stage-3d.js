// Unified 3D + Rive Interactive Domain Studio Workbench for Listening, Reading, Speaking, and Writing.
// Works across every Practice Lab surface (/access-practice-lab/) AND standalone domain studios (/wida-access/).
//
// Architecture:
//   1. Renders deterministic 2.5D isometric SVG + semantic HTML milestone controls immediately (works with JS/Rive/WebGL off).
//   2. Upgrades the 2.5D stage with the domain's Rive state machine (studio-listening, studio-reading, studio-speaking,
//      studio-writing) through /assets/rive/rive-stage.js.
//   3. Offers one-tap / keyboard switch into the real-time Three.js 3D Orbit Lab (three-scene.js) with camera presets
//      (Isometric, Front, Overhead, Rotate) and clickable/keyboard-focusable 3D language milestone beacons.
//   4. Honors prefers-reduced-motion: reduce and html[data-a11y-motion="reduce"] automatically.

import { normalizeDomain, studioFallbackSVG } from "./studio-art.js";
import { NODE_COACHING, computeStudioState } from "./studio-model.js";
import { mountDomainStudioRive } from "./studio-rive.js";
import { mountDomainThreeScene } from "./three-scene.js";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function pickText(i18n, en, es) {
  if (i18n && typeof i18n.S === "function") return i18n.S(en, es);
  if (typeof document !== "undefined" && document.documentElement.lang?.startsWith("es")) return es || en;
  return en;
}

function isCalmMotion() {
  if (typeof window === "undefined") return false;
  return (
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ||
    document.documentElement.dataset.a11yMotion === "reduce"
  );
}

/**
 * Pure HTML string builder for the 3D + Rive Domain Studio Workbench.
 */
export function studioWorkbenchString(domainInput, rawState = {}, opts = {}) {
  const domain = normalizeDomain(domainInput);
  const st = computeStudioState(domain, rawState);
  const { i18n = null, compact = false, id = `ds3-${domain.toLowerCase()}` } = opts;
  const T = (en, es) => esc(pickText(i18n, en, es));

  const title = T(st.title[0], st.title[1]);
  const summaryLabel = T(
    `${st.title[0]}: ${st.litCount} of 4 language milestones active`,
    `${st.title[1]}: ${st.litCount} de 4 hitos de lenguaje activos`,
  );
  const defaultTip = NODE_COACHING[domain][Math.min(3, st.litCount)];
  const tipText = T(defaultTip[0], defaultTip[1]);

  const payload = esc(
    JSON.stringify({
      domain,
      progress: st.progress,
      stage: st.stage,
      active: st.active,
      energy: st.energy,
      nodes: st.nodes,
    }),
  );

  const nodesHTML = st.nodes
    .map(
      (n, idx) =>
        `<button type="button" class="ds3-node${n.done ? " is-lit" : ""}" data-ds3-node="${idx}" aria-pressed="false">` +
        `<span class="ds3-node-num" aria-hidden="true">${n.done ? "✓" : idx + 1}</span>` +
        `<span class="ds3-node-label">${T(n.en, n.es)}</span>` +
        `</button>`,
    )
    .join("");

  return (
    `<section class="ds3-workbench d-${domain.toLowerCase()}${compact ? " is-compact" : ""}" id="${esc(id)}" data-ds3-workbench="${domain}" data-ds3-state="${payload}" data-nsr-ignore="true" aria-label="${title}">` +
    `<header class="ds3-head">` +
    `<div class="ds3-title-group">` +
    `<span class="ds3-eyebrow">${T(`${domain} Interactive Lab`, `Laboratorio interactivo · ${domain}`)}</span>` +
    `<h2 class="ds3-title">${title}</h2>` +
    `</div>` +
    `<div class="ds3-head-controls">` +
    `<span class="ds3-meter-pill" data-ds3-meter>${T(`${st.litCount} / 4 milestones`, `${st.litCount} / 4 hitos`)}</span>` +
    `<div class="ds3-mode-tabs" role="group" aria-label="${T("Visual stage mode", "Modo visual del escenario")}">` +
    `<button type="button" class="ds3-mode-btn is-active" data-ds3-mode="rive" aria-pressed="true">${T("Rive 2.5D", "Rive 2.5D")}</button>` +
    `<button type="button" class="ds3-mode-btn" data-ds3-mode="3d" aria-pressed="false">${T("3D Lab", "Lab 3D")}</button>` +
    `<button type="button" class="ds3-mode-btn" data-ds3-mode="calm" aria-pressed="false">${T("Calm 2D", "2D calmo")}</button>` +
    `</div>` +
    `</div>` +
    `</header>` +
    `<div class="ds3-stage-grid">` +
    `<div class="ds3-viewport-wrap">` +
    `<div class="ds3-rive-host" data-ds3-rive-host role="img" aria-label="${summaryLabel}">` +
    studioFallbackSVG(domain, st) +
    `</div>` +
    `<div class="ds3-three-wrap" data-ds3-three-wrap hidden>` +
    `<div class="ds3-three-host" data-ds3-three-host tabindex="0" role="application" aria-label="${T(`Interactive 3D ${domain} stage. Use Left and Right arrow keys to orbit or select a camera view below.`, `Escenario 3D interactivo de ${domain}. Usa las flechas izquierda y derecha para girar o elige una vista abajo.`)}"></div>` +
    `<div class="ds3-cam-bar" role="group" aria-label="${T("3D camera views", "Vistas de cámara 3D")}">` +
    `<button type="button" class="ds3-cam-btn is-active" data-ds3-cam="iso">${T("Isometric", "Isométrica")}</button>` +
    `<button type="button" class="ds3-cam-btn" data-ds3-cam="front">${T("Front", "Frente")}</button>` +
    `<button type="button" class="ds3-cam-btn" data-ds3-cam="top">${T("Overhead", "Superior")}</button>` +
    `<button type="button" class="ds3-cam-btn" data-ds3-orbit="-0.35" aria-label="${T("Rotate 3D view left", "Girar vista 3D a la izquierda")}">↺</button>` +
    `<button type="button" class="ds3-cam-btn" data-ds3-orbit="0.35" aria-label="${T("Rotate 3D view right", "Girar vista 3D a la derecha")}">↻</button>` +
    `</div>` +
    `</div>` +
    `</div>` +
    `<div class="ds3-inspector">` +
    `<p class="ds3-inspector-kicker">${T("Interactive Language Milestones", "Hitos interactivos del lenguaje")}</p>` +
    `<div class="ds3-nodes" role="group" aria-label="${T("Inspect language milestones", "Inspeccionar hitos del lenguaje")}">${nodesHTML}</div>` +
    `<div class="ds3-coach-callout" role="status" aria-live="polite" data-ds3-callout>` +
    `<strong class="ds3-callout-tag" data-ds3-callout-tag>${T("Studio Guide", "Guía del estudio")}</strong>` +
    `<p class="ds3-callout-text" data-ds3-callout-text>${tipText}</p>` +
    `</div>` +
    `</div>` +
    `</div>` +
    `</section>`
  );
}

/** Compact 2.5D Rive + SVG emblem for domain cards and room headers. */
export function studioEmblemString(domainInput, rawState = {}, label = "") {
  const domain = normalizeDomain(domainInput);
  const st = computeStudioState(domain, rawState);
  const payload = esc(
    JSON.stringify({
      domain,
      progress: st.progress,
      stage: st.stage,
      active: st.active,
      energy: st.energy,
    }),
  );
  return (
    `<div class="ds3-emblem d-${domain.toLowerCase()}" data-ds3-emblem="${domain}" data-ds3-state="${payload}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>` +
    studioFallbackSVG(domain, st) +
    `</div>`
  );
}

// ── Live Instance Registry & Lifecycle ───────────────────────────────────────
const instances = new Map(); // element -> instance
const emblems = new Map(); // element -> riveCtrl

function parsePayload(el) {
  try {
    return JSON.parse(el.dataset.ds3State || "{}");
  } catch {
    return {};
  }
}

export function sweepStudioWorkbenches() {
  for (const [el, inst] of instances) {
    if (!el.isConnected) {
      inst.rive?.dispose();
      inst.three?.dispose();
      instances.delete(el);
    }
  }
  for (const [el, ctrl] of emblems) {
    if (!el.isConnected) {
      ctrl?.dispose();
      emblems.delete(el);
    }
  }
}

function wireWorkbench(el, opts = {}) {
  const domain = normalizeDomain(el.dataset.ds3Workbench);
  const state = parsePayload(el);
  const riveHost = el.querySelector("[data-ds3-rive-host]");
  const threeWrap = el.querySelector("[data-ds3-three-wrap]");
  const threeHost = el.querySelector("[data-ds3-three-host]");
  const calloutTag = el.querySelector("[data-ds3-callout-tag]");
  const calloutText = el.querySelector("[data-ds3-callout-text]");
  const meterEl = el.querySelector("[data-ds3-meter]");

  const inst = {
    el,
    domain,
    mode: isCalmMotion() ? "calm" : opts.defaultMode || "rive",
    state,
    rive: null,
    three: null,
    threeLoading: false,
    selectNode(idx) {
      const tips = NODE_COACHING[domain] || NODE_COACHING.Listening;
      const tip = tips[idx] || tips[0];
      const nodeMeta = this.state.nodes?.[idx];
      const es = document.documentElement.lang?.startsWith("es");
      el.querySelectorAll("[data-ds3-node]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(Number(btn.dataset.ds3Node) === idx));
      });
      if (calloutTag && nodeMeta) {
        calloutTag.textContent = `${idx + 1}. ${es ? nodeMeta.es : nodeMeta.en}${nodeMeta.done ? (es ? " · Completado" : " · Active") : ""}`;
      }
      if (calloutText && tip) {
        calloutText.textContent = es ? tip[1] : tip[0];
      }
      this.three?.focusNode(idx);
      if (this.mode === "rive") this.rive?.burst();
    },
    async setMode(nextMode) {
      this.mode = nextMode;
      el.querySelectorAll("[data-ds3-mode]").forEach((btn) => {
        const on = btn.dataset.ds3Mode === nextMode;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      if (nextMode === "3d") {
        if (riveHost) riveHost.hidden = true;
        if (threeWrap) threeWrap.hidden = false;
        if (!this.three && !this.threeLoading && threeHost) {
          this.threeLoading = true;
          this.three = await mountDomainThreeScene(threeHost, domain, this.state, {
            onSelectNode: (idx) => this.selectNode(idx),
            onFallback: () => {
              this.threeLoading = false;
              this.setMode("calm");
            },
          });
          this.threeLoading = false;
        } else {
          this.three?.update(this.state);
        }
      } else {
        if (threeWrap) threeWrap.hidden = true;
        if (riveHost) riveHost.hidden = false;
        if (nextMode === "calm") {
          this.rive?.dispose();
          this.rive = null;
          if (riveHost) riveHost.innerHTML = studioFallbackSVG(domain, this.state);
        } else if (!this.rive && riveHost && !isCalmMotion()) {
          this.rive = mountDomainStudioRive(riveHost, domain, this.state);
        }
      }
    },
    update(rawNext = {}) {
      const prevLit = this.state.nodes?.filter((n) => n.done).length || 0;
      const computed = computeStudioState(domain, rawNext);
      const burst = Boolean(rawNext.burst) || computed.litCount > prevLit;
      this.state = { ...computed, burst };
      el.dataset.ds3State = JSON.stringify(computed);

      if (meterEl) {
        const es = document.documentElement.lang?.startsWith("es");
        meterEl.textContent = es ? `${computed.litCount} / 4 hitos` : `${computed.litCount} / 4 milestones`;
      }
      el.querySelectorAll("[data-ds3-node]").forEach((btn) => {
        const idx = Number(btn.dataset.ds3Node);
        const done = Boolean(computed.nodes[idx]?.done);
        btn.classList.toggle("is-lit", done);
        const num = btn.querySelector(".ds3-node-num");
        if (num) num.textContent = done ? "✓" : String(idx + 1);
      });

      if (this.mode === "calm" && riveHost) {
        riveHost.innerHTML = studioFallbackSVG(domain, computed);
      } else {
        if (riveHost) {
          const oldSvg = riveHost.querySelector(".ds3-fallback-svg");
          if (oldSvg && !riveHost.querySelector("canvas")) {
            oldSvg.outerHTML = studioFallbackSVG(domain, computed);
          }
        }
        this.rive?.update({ ...computed, burst });
      }
      this.three?.update({ ...computed, burst });
    },
  };

  el.addEventListener("click", (e) => {
    const modeBtn = e.target.closest("[data-ds3-mode]");
    if (modeBtn) {
      e.preventDefault();
      inst.setMode(modeBtn.dataset.ds3Mode);
      return;
    }
    const nodeBtn = e.target.closest("[data-ds3-node]");
    if (nodeBtn) {
      e.preventDefault();
      inst.selectNode(Number(nodeBtn.dataset.ds3Node));
      return;
    }
    const camBtn = e.target.closest("[data-ds3-cam]");
    if (camBtn) {
      e.preventDefault();
      el.querySelectorAll("[data-ds3-cam]").forEach((b) => b.classList.toggle("is-active", b === camBtn));
      inst.three?.setPreset(camBtn.dataset.ds3Cam);
      return;
    }
    const orbitBtn = e.target.closest("[data-ds3-orbit]");
    if (orbitBtn) {
      e.preventDefault();
      inst.three?.nudgeOrbit(Number(orbitBtn.dataset.ds3Orbit) || 0, 0);
    }
  });

  threeHost?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      inst.three?.nudgeOrbit(-0.22, 0);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      inst.three?.nudgeOrbit(0.22, 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      inst.three?.nudgeOrbit(0, -0.14);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      inst.three?.nudgeOrbit(0, 0.14);
    }
  });

  instances.set(el, inst);
  inst.setMode(inst.mode);
  return inst;
}

/**
 * Hydrates or updates every `[data-ds3-workbench]` and `[data-ds3-emblem]` inside `root`.
 */
export function hydrateStudioWorkbenches(root = document, opts = {}) {
  if (typeof document === "undefined") return;
  sweepStudioWorkbenches();

  for (const el of root.querySelectorAll("[data-ds3-workbench]")) {
    const existing = instances.get(el);
    if (existing) {
      existing.update(parsePayload(el));
    } else {
      wireWorkbench(el, opts);
    }
  }

  for (const el of root.querySelectorAll("[data-ds3-emblem]")) {
    if (isCalmMotion()) continue;
    const domain = normalizeDomain(el.dataset.ds3Emblem);
    const state = parsePayload(el);
    const existing = emblems.get(el);
    if (existing) existing.update(state);
    else emblems.set(el, mountDomainStudioRive(el, domain, state));
  }
}

export function getWorkbenchInstance(el) {
  return instances.get(el) || null;
}
