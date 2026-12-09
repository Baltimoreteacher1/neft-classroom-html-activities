// Chesapeake Wetland scene, animated with Rive (rive/wetland-scene/, contract rive/wetland-scene/contract.json).
//
// The simulator card (views/future-language.js, mission s68-wetland-ecosystem) already shows the full meaning: the
// data-chart SVG in .fl-stage-visual and the text readout. This module upgrades that card: the Rive wetland draws
// over .fl-stage-visual with the values the simulator's own runSimulationModel() computed from the sliders, mapped
// by wetland-model.js. The SVG stays as the fallback and keeps its accessible name.
//
// Text equivalent: the visible readout keeps updating on every slider step, but announcing every step floods a
// screen reader during a drag. While the scene is mounted the readout's own aria-live is moved to one polite
// region that repeats the readout text at most once per second (createThrottle). Disposing restores it.
import { runSimulationModel } from "./action-engine.js";
import { ALL_MISSIONS } from "./catalog.js";
import { createThrottle, wetlandViewModel } from "./wetland-model.js";

let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

const MODEL_ID = "ecosystem-balance";
const live = new Map(); // host card -> { ctl, cleanup }

/** The wetland mission whose controls are the sliders in this card (null for every other simulator). */
function missionFor(card) {
  const ids = new Set(
    [...card.querySelectorAll("[data-fl-slider]")].map((s) => s.dataset.flSlider),
  );
  if (!ids.size) return null;
  return (
    ALL_MISSIONS.find(
      (m) =>
        m.modelId === MODEL_ID &&
        (m.controls || []).length &&
        m.controls.every((c) => ids.has(c.id)),
    ) || null
  );
}

function readVars(card, mission) {
  const vars = {};
  for (const c of mission.controls) {
    const input = card.querySelector(`[data-fl-slider="${c.id}"]`);
    vars[c.id] = Number(input?.value ?? c.defaultVal);
  }
  return vars;
}

function srRegion() {
  const p = document.createElement("p");
  p.className = "fl-wetland-live";
  p.setAttribute("aria-live", "polite");
  // Visually hidden, still read (inline so the shared stylesheet needs no edit).
  Object.assign(p.style, {
    position: "absolute",
    width: "1px",
    height: "1px",
    margin: "-1px",
    padding: "0",
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    whiteSpace: "nowrap",
    border: "0",
  });
  return p;
}

function hydrate(card, mission) {
  const fallback = card.querySelector(".fl-stage-visual");
  if (!fallback) return;
  const compute = () => {
    const vars = readVars(card, mission);
    return wetlandViewModel(mission, vars, runSimulationModel(mission.modelId, vars));
  };
  const first = compute();
  if (!first) return;

  const writeState = (vm) => {
    card.dataset.wlOxygen = String(vm.oxygenPct);
    card.dataset.wlFish = String(vm.fishCount);
    card.dataset.wlStable = String(vm.stable);
  };
  writeState(first);

  // Text equivalent, throttled.
  const readout = (card.closest(".fl-mission-main") || card).querySelector(".fl-sim-readout");
  const region = srRegion();
  card.append(region);
  const announce = createThrottle((text) => {
    region.textContent = text;
  }, 1000);
  const liveEl = readout?.closest("[aria-live]") || readout;
  const hadLive = liveEl?.getAttribute("aria-live");
  liveEl?.removeAttribute("aria-live");
  const mo = readout
    ? new MutationObserver(() => announce(readout.textContent.trim().replace(/\s+/g, " ")))
    : null;
  mo?.observe(readout, { childList: true, characterData: true, subtree: true });

  // Rive scene (placeholder controller until the adapter arrives; values written meanwhile are replayed).
  const queued = { ...first };
  const proxy = {
    inner: null,
    set(k, v) {
      queued[k] = v;
      this.inner?.set(k, v);
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  loadStage().then((m) => {
    if (!m || proxy.disposed || !card.isConnected) return;
    proxy.inner = m.mountRiveAsset(card, "wetland-scene", { fallback, values: { ...queued } });
  });

  const onInput = (e) => {
    if (!e.target.closest?.("[data-fl-slider]")) return;
    const vm = compute();
    if (!vm) return;
    writeState(vm);
    for (const [k, v] of Object.entries(vm)) proxy.set(k, v);
  };
  card.addEventListener("input", onInput);

  live.set(card, {
    ctl: proxy,
    cleanup() {
      card.removeEventListener("input", onInput);
      announce.cancel();
      mo?.disconnect();
      region.remove();
      if (liveEl && hadLive !== null) liveEl.setAttribute("aria-live", hadLive);
      proxy.dispose();
    },
  });
}

function sweep() {
  for (const [card, entry] of live) {
    if (!card.isConnected) {
      entry.cleanup();
      live.delete(card);
    }
  }
  for (const card of document.querySelectorAll(".fl-stage-card")) {
    if (live.has(card)) continue;
    const mission = missionFor(card);
    if (mission) hydrate(card, mission);
  }
}

let observer = null;
/** Start upgrading the wetland simulator card in `root` (idempotent). Re-renders are picked up automatically. */
export function startWetlandRive(root = document.body) {
  sweep();
  if (observer) return;
  let queued = false;
  observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      sweep();
    });
  });
  observer.observe(root, { childList: true, subtree: true });
}
