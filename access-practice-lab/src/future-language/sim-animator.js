// Future Language Lab — Language-Powered Simulations stage: markup, in-place slider updates and the snapshot ghost.
//
// simulationStageHTML() renders the whole stage card once. On every slider step the view calls
// updateSimulationSVG(), which patches attributes, inline styles and text of the existing drawing (never
// innerHTML), so CSS transitions interpolate the change and the wetland Rive scene keeps its fallback element.
// snapshotSimulation() freezes a translucent "Before" copy of the model's key shape so students can compare.

import { html, icon } from "../util.js";
import { drawnModel, renderSimulationSVG, simGeometry } from "./sim-registry.js";

const NS = "http://www.w3.org/2000/svg";

/**
 * The full simulation stage card (systems "simulations" without mission.interaction).
 *   mission    the mission (modelId, controls, predictionPrompt, title)
 *   I          bilingual helpers (I.T markup, I.S plain string)
 *   vars       current slider values { [controlId]: number }
 *   out        runSimulationModel(mission.modelId, vars)
 *   triggered  concept ids the student's last explanation triggered
 */
export function simulationStageHTML(mission, { I, vars = {}, out = {}, triggered = [] } = {}) {
  const label = `${I.S(mission.title.en, mission.title.es)}: ${I.S(out.readoutEn || "", out.readoutEs || "")}`;
  return html`<div class="fl-stage-card fl-sim-stage" data-fl-sim="${mission.modelId}">
    <div class="fl-stage-visual fl-sim-visual" role="img" aria-label="${label}">
      ${renderSimulationSVG(mission.modelId, vars, out, triggered)}
    </div>
    ${
      triggered.length
        ? html`<p class="fl-sim-linked-chip">
            <span aria-hidden="true">✓</span>
            ${I.T("Linked to your explanation", "Conectado con tu explicación")}
          </p>`
        : ""
    }
    <div class="fl-sim-controls">
      ${(mission.controls || []).map(
        (c) =>
          html`<label class="fl-slider-field">
            <span
              ><strong>${I.T(c.labelEn, c.labelEs)}:</strong>
              <output data-fl-out="${c.id}">${vars[c.id]}</output></span
            >
            <input
              type="range"
              min="${c.min}"
              max="${c.max}"
              step="${c.step}"
              value="${vars[c.id]}"
              data-fl-slider="${c.id}"
            />
          </label>`,
      )}
    </div>
    ${
      mission.predictionPrompt
        ? html`<p class="fl-sim-predict">
            <strong>${I.T("Investigate & Predict:", "Investiga y predice:")}</strong>
            ${I.T(mission.predictionPrompt.en, mission.predictionPrompt.es)}
          </p>`
        : ""
    }
    <details class="fl-sim-more">
      <summary>${I.T("Compare with a snapshot", "Compara con una foto")}</summary>
      <p>
        ${I.T("Freeze the picture as a faded “Before” shape, move the sliders, then compare.", "Congela el dibujo como una figura “Antes”, mueve los controles y compara.")}
      </p>
      <button
        type="button"
        class="fl-mini-btn fl-sim-snap-btn"
        data-fl-sim-snapshot
        aria-pressed="false"
        data-label-before="${I.S("Before", "Antes")}"
      >
        ${icon("replay")}<span>${I.T("Snapshot on / off", "Foto sí / no")}</span>
      </button>
    </details>
  </div>`;
}

const svgOf = (el) =>
  !el ? null : el.localName === "svg" ? el : el.querySelector?.("svg.fl-sim-svg, svg");

/**
 * Patch a rendered simulation drawing to new values in place. Returns false (and changes nothing) when `svgEl`
 * is missing or was drawn for a different model, so the caller can fall back to a fresh render.
 */
export function updateSimulationSVG(svgEl, modelId, vars, output, triggeredIds = []) {
  const svg = svgOf(svgEl);
  if (!svg || svg.getAttribute("data-fl-sim-model") !== drawnModel(modelId)) return false;
  const g = simGeometry(modelId, vars, output, triggeredIds);
  for (const [part, spec] of Object.entries(g)) {
    const node = svg.querySelector(`[data-sim-part="${part}"]`);
    if (!node) continue;
    for (const [k, v] of Object.entries(spec)) {
      if (k === "text") {
        if (node.textContent !== String(v)) node.textContent = String(v);
      } else if (node.getAttribute(k) !== String(v)) node.setAttribute(k, String(v));
    }
  }
  return true;
}

function stripHooks(node) {
  if (node.nodeType !== 1) return;
  for (const attr of ["data-sim-part", "data-sim-ghost", "id"]) node.removeAttribute(attr);
  for (const child of node.children) stripHooks(child);
}

/**
 * Toggle the "Before" ghost: the first call clones the model's key shapes ([data-sim-ghost]) into a translucent
 * `.fl-ghost` group drawn just behind them; the next call removes it. Returns true when a ghost is now shown.
 */
export function snapshotSimulation(svgEl, { label = "Before" } = {}) {
  const svg = svgOf(svgEl);
  if (!svg) return false;
  const old = svg.querySelectorAll(".fl-ghost");
  if (old.length) {
    for (const g of old) g.remove();
    return false;
  }
  const keys = [...svg.querySelectorAll("[data-sim-ghost]")];
  if (!keys.length) return false;
  const doc = svg.ownerDocument;
  keys.forEach((key, i) => {
    const ghost = doc.createElementNS(NS, "g");
    ghost.setAttribute("class", "fl-ghost");
    ghost.setAttribute("aria-hidden", "true");
    const clone = key.cloneNode(true);
    stripHooks(clone);
    ghost.append(clone);
    if (i === 0) {
      const text = doc.createElementNS(NS, "text");
      text.setAttribute("class", "fl-ghost-label");
      text.setAttribute("x", "28");
      text.setAttribute("y", "340");
      text.setAttribute("font-size", "30");
      text.textContent = label;
      ghost.append(text);
    }
    key.parentNode.insertBefore(ghost, key);
  });
  return true;
}

/** Convenience for the view's click handler: toggles the snapshot of the card that holds `button`. */
export function toggleSimSnapshot(button) {
  const card = button?.closest?.(".fl-sim-stage");
  const on = snapshotSimulation(card?.querySelector(".fl-stage-visual"), {
    label: button?.getAttribute("data-label-before") || "Before",
  });
  button?.setAttribute("aria-pressed", on ? "true" : "false");
  return on;
}

