// Future Language Lab — the stage for world-simulation missions (mission.interaction).
// Everything the SVG world shows is also written here in HTML: the map in words, the readouts and data table,
// the process as run, the evidence cards, and a status line. Choices are buttons with aria-pressed (keyboard,
// 44px). Nothing reacts before the student submits a draft; then the world plays out their words.

import { html, icon } from "../util.js";
import { renderCharacterSVG } from "./illustrations.js";
import { renderSimWorldSVG } from "./world-scenes.js";

const conceptLabel = (mission, id, I) => {
  const c = mission.rubric.contentConcepts.find((x) => x.id === id);
  return c ? I.S(c.label.en, c.label.es) : id;
};

/** One-line plain-language state of the world (also the SVG's accessible name). */
export function worldStatusText(mission, sim, I) {
  const ia = mission.interaction;
  if (!sim) return I.S("Waiting for your words", "Esperando tus palabras");
  const name = (id) => {
    const n = ia.nodes?.find((x) => x.id === id);
    return n ? I.S(n.labelEn, n.labelEs) : id;
  };
  if (ia.type === "route") {
    const walked = (sim.path || []).map(name).join(" → ");
    if (sim.outcome === "success") return I.S(`Arrived: ${walked}`, `Llegó: ${walked}`);
    if (sim.outcome === "blocked")
      return I.S(
        `Stopped at ${name(sim.reached)}: ${walked}`,
        `Se detuvo en ${name(sim.reached)}: ${walked}`,
      );
    if (sim.outcome === "partial")
      return I.S(
        `Waiting at ${name(sim.reached)}: ${walked}`,
        `Esperando en ${name(sim.reached)}: ${walked}`,
      );
    return I.S("The traveler is still at the start", "El viajero sigue en el inicio");
  }
  if (ia.type === "sequence") {
    const n = ia.order.length;
    if (sim.outcome === "success")
      return I.S(
        `Process complete: ${n} of ${n} steps ran in order`,
        `Proceso completo: ${n} de ${n} pasos en orden`,
      );
    if (sim.outcome === "blocked")
      return I.S(
        `Process jammed at step ${sim.jamAt + 1}`,
        `El proceso se trabó en el paso ${sim.jamAt + 1}`,
      );
    if (sim.outcome === "partial")
      return I.S(
        `Process stopped: ${sim.placed.length} of ${n} steps`,
        `Proceso detenido: ${sim.placed.length} de ${n} pasos`,
      );
    return I.S("No steps recognized yet", "Aún no se reconocen pasos");
  }
  if (ia.type === "steps") {
    const n = ia.order.length;
    if (sim.outcome === "success")
      return I.S(`Mission complete: ${n} of ${n} steps`, `Misión completa: ${n} de ${n} pasos`);
    return I.S(
      `Steps complete in order: ${sim.streak || 0} of ${n}`,
      `Pasos completos en orden: ${sim.streak || 0} de ${n}`,
    );
  }
  if (ia.type === "choice") {
    if (sim.outcome === "success") return I.S("The fix worked", "El arreglo funcionó");
    if (sim.outcome === "blocked")
      return I.S(
        "The world tried your choice. The problem is still there",
        "El mundo probó tu opción. El problema sigue",
      );
    return I.S("No option chosen yet", "Aún no eliges una opción");
  }
  const mine = sim.support?.length || 0;
  const open = (sim.competing?.length || 0) - (sim.answered?.length || 0);
  if (sim.outcome === "success")
    return I.S(
      `Balance tips your way: ${mine} cards, competing evidence answered`,
      `La balanza se inclina a tu favor: ${mine} tarjetas, evidencia contraria respondida`,
    );
  return I.S(
    `Your side: ${mine} cards · Unanswered competing cards: ${Math.max(0, open)}`,
    `Tu lado: ${mine} tarjetas · Tarjetas contrarias sin responder: ${Math.max(0, open)}`,
  );
}

function mapInWords(ia, I) {
  const name = (id) => {
    const n = ia.nodes.find((x) => x.id === id);
    return I.S(n.labelEn, n.labelEs);
  };
  const closed = new Set(ia.closed || []);
  return html`<details class="fl-ws-details">
    <summary>${I.T("The map in words", "El mapa en palabras")}</summary>
    <ul class="fl-ws-list">
      ${ia.nodes.map((n) => {
        const links = ia.edges
          .filter(([a, b]) => a === n.id || b === n.id)
          .map(([a, b]) => name(a === n.id ? b : a));
        const tag =
          n.id === ia.start
            ? I.S(" (start)", " (inicio)")
            : n.id === ia.goal
              ? I.S(" (goal)", " (meta)")
              : closed.has(n.id)
                ? I.S(" (cannot use)", " (no se puede usar)")
                : "";
        return html`<li>
          <strong>${name(n.id)}${tag}</strong>: ${I.T("connects to", "conecta con")}
          ${links.join(", ")}
        </li>`;
      })}
    </ul>
  </details>`;
}

function dataPanel(ia, I) {
  const chart = ia.chart
    ? html`<div
        class="fl-ws-table-wrap"
        tabindex="0"
        role="region"
        aria-label="${I.S("Data table", "Tabla de datos")}"
      >
        <table class="fl-ws-table">
          <thead>
            <tr>
              <th scope="col">${I.T("Measure", "Medida")}</th>
              ${ia.chart.xLabels.map((x, i) => html`<th scope="col">${I.T(x, ia.chart.xLabelsEs?.[i] || x)}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${ia.chart.series.map(
              (s) =>
                html`<tr>
                  <th scope="row">${I.T(s.labelEn, s.labelEs)}</th>
                  ${s.values.map((v) => html`<td>${v}</td>`)}
                </tr>`,
            )}
          </tbody>
        </table>
      </div>`
    : "";
  return html`<div class="fl-ws-data">
    ${chart}
    <dl class="fl-ws-readouts">
      ${(ia.readouts || []).map(
        (r) =>
          html`<div>
            <dt>${I.T(r.labelEn, r.labelEs)}</dt>
            <dd>${I.T(r.value, r.valueEs || r.value)}</dd>
          </div>`,
      )}
    </dl>
  </div>`;
}

function optionButtons(items, selected, attr, I, legend) {
  return html`<div class="fl-ws-options" role="group" aria-label="${legend}">
    ${items.map(
      (o) =>
        html`<button
          type="button"
          class="fl-ws-option${selected === o.id ? " is-selected" : ""}"
          ${attr}="${o.id}"
          aria-pressed="${selected === o.id ? "true" : "false"}"
        >
          ${I.T(o.labelEn, o.labelEs)}
        </button>`,
    )}
  </div>`;
}

function evidenceCards(ia, sim, I) {
  const where = (e) => {
    if (!sim) return "";
    if ((sim.support || []).includes(e.id)) return "mine";
    if ((sim.answered || []).includes(e.id)) return "answered";
    if ((sim.competing || []).includes(e.id)) return "competing";
    return "";
  };
  const tag = {
    mine: I.S("On your side", "De tu lado"),
    competing: I.S("Competing evidence: answer it", "Evidencia contraria: respóndela"),
    answered: I.S("Competing evidence: answered", "Evidencia contraria: respondida"),
  };
  return html`<ul
    class="fl-ws-cards"
    aria-label="${I.S("Evidence cards", "Tarjetas de evidencia")}"
  >
    ${ia.evidence.map((e) => {
      const w = where(e);
      return html`<li class="fl-ws-card${w ? ` is-${w}` : ""}">
        <strong>${I.T(e.labelEn, e.labelEs)}</strong>
        <span>${I.T(e.detailEn, e.detailEs)}</span>
        ${w ? html`<em class="fl-ws-card-tag">${tag[w]}</em>` : ""}
      </li>`;
    })}
  </ul>`;
}

function processAsRun(mission, sim, I) {
  if (!sim?.placed?.length) return "";
  return html`<ol
    class="fl-ws-list fl-ws-run"
    aria-label="${I.S("The process as it ran", "El proceso como se ejecutó")}"
  >
    ${sim.placed.map((id, i) => html`<li class="${sim.jamAt === i ? "is-jam" : ""}">${conceptLabel(mission, id, I)}${sim.jamAt === i ? I.T(" — jammed here", " — se trabó aquí") : ""}</li>`)}
    ${(sim.missing || []).map(() => html`<li class="is-gap">?</li>`)}
  </ol>`;
}

function worldLog(mission, evalRes, sim, I) {
  const ia = mission.interaction;
  // A world that hit a wall reports only what happened there; concept effects would describe a world that did not happen.
  let lines;
  if (sim?.outcome === "blocked" && sim.issue) {
    lines = [I.T(sim.issue.modelCounterEvidence.en, sim.issue.modelCounterEvidence.es)];
  } else {
    lines = (evalRes?.actions?.triggeredActions || []).filter((a) => a.worldEffect).map((a) => I.T(a.worldEffect.en, a.worldEffect.es));
    const opt = ia.type === "choice" && sim?.outcome === "success" ? ia.options.find((o) => o.id === sim.choice) : null;
    if (opt) lines.unshift(I.T(opt.effectEn, opt.effectEs));
  }
  if (!lines.length) return "";
  return html`<div class="fl-ws-log">
    <strong>${I.T("What changed in the world:", "Qué cambió en el mundo:")}</strong>
    <ul class="fl-ws-list">${lines.map((l) => html`<li>${l}</li>`)}</ul>
  </div>`;
}

function characterLine(mission, evalRes, I) {
  if (!evalRes) return I.T(mission.purpose.en, mission.purpose.es);
  if (evalRes.worldState === "resolved") {
    const last = [...(evalRes.actions.triggeredActions || [])]
      .reverse()
      .find((a) => a.characterReaction);
    return last
      ? I.T(last.characterReaction.en, last.characterReaction.es)
      : I.T(mission.purpose.en, mission.purpose.es);
  }
  const move = evalRes.nextMoves?.[0];
  return move ? I.T(move.en, move.es) : I.T(mission.purpose.en, mission.purpose.es);
}

/**
 * Stage HTML for a world-simulation mission.
 * @param {object} mission
 * @param {{I: object, evalRes: object|null, choice: string, animate: boolean, discovered: string[]}} opts
 */
export function simStageHTML(mission, { I, evalRes, choice, animate, discovered = [] }) {
  const ia = mission.interaction;
  const sim = evalRes?.simulation || null;
  const status = worldStatusText(mission, sim, I);
  const activeClue = (mission.hotspots || []).find(
    (h) => h.id === discovered[discovered.length - 1],
  );
  const c = mission.character;
  return html`<div
    class="fl-stage-card fl-ws"
    data-fl-ws="${ia.type}"
    data-outcome="${sim?.outcome || "idle"}"
  >
    <div class="fl-stage-visual">
      ${renderSimWorldSVG(mission, sim, { pick: I.S, animate, statusText: status })}
    </div>
    <p class="fl-ws-status" role="status"><strong>${I.T("World:", "Mundo:")}</strong> ${status}</p>
    ${ia.type === "route" ? mapInWords(ia, I) : ""} ${ia.type === "choice" ? dataPanel(ia, I) : ""}
    ${
      ia.type === "choice"
        ? html`<p class="fl-stage-hint">
              <strong>${I.T(ia.promptEn, ia.promptEs)}</strong>
              ${I.T("Choose one, then explain it below. The world tries it when you press Test.", "Elige una y explícala abajo. El mundo la prueba cuando presionas Probar.")}
            </p>
            ${optionButtons(ia.options, choice, "data-fl-ws-choice", I, I.S(ia.promptEn, ia.promptEs))}`
        : ""
    }
    ${
      ia.type === "evidence"
        ? html`<p class="fl-stage-hint">
              <strong
                >${I.T("Choose the claim you will defend:", "Elige la postura que vas a defender:")}</strong
              >
            </p>
            ${optionButtons(ia.claims, choice, "data-fl-ws-choice", I, I.S("Claims", "Posturas"))}
            ${evidenceCards(ia, sim, I)}`
        : ""
    }
    ${ia.type === "sequence" ? processAsRun(mission, sim, I) : ""}
    ${
      mission.hotspots?.length
        ? html`<div class="fl-hotspots" role="group" aria-label="${I.S("Clues", "Pistas")}">
            <div class="fl-hotspot-row">
              ${mission.hotspots.map((h) => html`<button type="button" class="fl-hotspot-btn${discovered.includes(h.id) ? " is-seen" : ""}" data-fl-clue="${h.id}">${discovered.includes(h.id) ? "✓ " : "◎ "}${I.T(h.labelEn, h.labelEs)}</button>`)}
            </div>
            ${
              activeClue
                ? html`<div class="fl-clue-callout" aria-live="polite">
                    <strong>${I.T(activeClue.labelEn, activeClue.labelEs)}:</strong>
                    ${I.T(activeClue.clueEn, activeClue.clueEs)}
                    <button type="button" class="fl-mini-btn" data-fl-speak="${activeClue.clueEn}">
                      ${icon("volume")} ${I.T("Listen", "Oír")}
                    </button>
                  </div>`
                : ""
            }
          </div>`
        : ""
    }
    ${worldLog(mission, evalRes, sim, I)}
    ${
      c
        ? html`<div class="fl-char-strip">
            ${renderCharacterSVG(c.name, evalRes?.characterMood || "curious", c.accent)}
            <div class="fl-char-bubble">
              <strong>${c.name} · ${I.T(c.roleEn, c.roleEs)}</strong>
              <p>${characterLine(mission, evalRes, I)}</p>
            </div>
          </div>`
        : ""
    }
  </div>`;
}
