// Rive stage controller for the 4 domain studios (studio-listening, studio-reading, studio-speaking, studio-writing).
// Always renders the deterministic 2.5D isometric SVG fallback first (studio-art.js), then upgrades lazily via the
// single self-hosted adapter (/assets/rive/rive-stage.js mountRiveAsset).
//
// Contract: Rive decides nothing. Host views compute progress (0..1), stage (0..3), active state, and triggers from
// their own deterministic language models and forward them here.
import {
  DOMAIN_STUDIO_META,
  normalizeDomain,
  studioFallbackSVG,
} from "./studio-art.js";

let stagePromise = null;
const loadStage = () => (stagePromise ||= import("/assets/rive/rive-stage.js").catch(() => null));

const ACTIVE_PROP = {
  Listening: "playing",
  Reading: "scanning",
  Speaking: "speaking",
  Writing: "drafting",
};

const TRIGGER_PROP = {
  Listening: "pulse",
  Reading: "unlock",
  Speaking: "celebrate",
  Writing: "build",
};

export function toRiveValues(domainInput, state = {}) {
  const domain = normalizeDomain(domainInput);
  const progress = Math.max(0, Math.min(1, Number(state.progress) || 0));
  const stage = Math.max(0, Math.min(3, Math.round(Number(state.stage) || 0)));
  const activeKey = ACTIVE_PROP[domain];
  const activeVal = Boolean(
    state[activeKey] ?? state.active ?? state.playing ?? state.scanning ?? state.speaking ?? state.drafting,
  );
  const base = {
    progress,
    stage,
    [activeKey]: activeVal,
  };
  if (domain === "Speaking") {
    base.energy = Math.max(0, Math.min(1, Number(state.energy ?? (activeVal ? 0.72 : 0.18)) || 0));
  }
  return base;
}

const liveControllers = new WeakMap();

/**
 * Mounts or updates a Rive 2.5D domain studio asset inside `host`, preserving its `<svg>` fallback underneath.
 */
export function mountDomainStudioRive(host, domainInput, initialState = {}) {
  if (!host) return null;
  const domain = normalizeDomain(domainInput);
  const meta = DOMAIN_STUDIO_META[domain];
  const existing = liveControllers.get(host);
  if (existing && !existing.disposed && existing.domain === domain) {
    existing.update(initialState);
    return existing;
  }
  if (existing) existing.dispose();

  if (!host.querySelector(".ds3-fallback-svg")) {
    host.insertAdjacentHTML("afterbegin", studioFallbackSVG(domain, initialState));
  }
  const fallback = host.querySelector(".ds3-fallback-svg");
  const queued = toRiveValues(domain, initialState);
  const pendingTriggers = [];

  const ctrl = {
    domain,
    assetId: meta.id,
    inner: null,
    disposed: false,
    values: { ...queued },
    update(nextState = {}) {
      const next = toRiveValues(domain, { ...this.values, ...nextState });
      this.values = next;
      for (const [k, v] of Object.entries(next)) {
        queued[k] = v;
        this.inner?.set(k, v);
      }
      if (nextState.burst) this.burst();
    },
    burst() {
      const trig = TRIGGER_PROP[domain];
      if (this.inner) {
        this.inner.ready.then((ok) => {
          if (ok && !this.disposed) this.inner.fire(trig);
        });
      } else {
        pendingTriggers.push(trig);
      }
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
      liveControllers.delete(host);
    },
  };

  liveControllers.set(host, ctrl);

  loadStage().then((m) => {
    if (!m || ctrl.disposed || !host.isConnected) return;
    ctrl.inner = m.mountRiveAsset(host, meta.id, {
      fallback,
      values: queued,
    });
    ctrl.inner.ready.then((ok) => {
      if (ok && !ctrl.disposed) {
        for (const t of pendingTriggers.splice(0)) ctrl.inner.fire(t);
      }
    });
  });

  return ctrl;
}
