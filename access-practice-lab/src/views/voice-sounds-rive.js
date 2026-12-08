// Sound Bridge, animated with Rive (rive/sound-bridge/, contract rive/sound-bridge/contract.json).
//
// The view renders `.sb-stage` around the HTML bridge (`.sb-bridge`), which stays the fallback and keeps its
// accessible name. The Lab re-renders the whole page on every choice (root.innerHTML), so a live stage would be
// destroyed mid-animation: while Rive is running, the stage element is kept and put back in place of the fresh one,
// with the fresh bridge's planks and label copied into the kept fallback. When Rive is off, nothing is kept and the
// page is exactly the HTML version.
//
// The game decides everything. Values come from bridgeValues(game); triggers from outcomeTriggers(choose(...)).
// The host also mirrors the state on data attributes (data-stones-total, data-stones-crossed, data-hearing,
// data-sb-outcome) so the fallback state is inspectable without Rive.
import { bridgeValues, outcomeTriggers } from "../lang/sound-bridge-rive.js";

let stage = null;
// Literal site-root path: keeps the adapter out of the Lab bundle so every surface shares one copy.
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

let live = null; // { setId, host, fallback, ctl }
// The last outcome survives a re-render that replaces the host (Rive off): { setId, value: "retry" | "crossed" }.
let lastOutcome = null;

function controller(host, fallback, values) {
  const queued = {};
  const proxy = {
    inner: null,
    disposed: false,
    set(k, v) {
      queued[k] = v;
      this.inner?.set(k, v);
    },
    // A trigger fired before the file has loaded has nothing to animate, so it is dropped.
    fire(name) {
      this.inner?.fire(name);
    },
    dispose() {
      this.disposed = true;
      this.inner?.dispose();
    },
  };
  loadStage().then((m) => {
    if (!m || proxy.disposed) return;
    proxy.inner = m.mountRiveAsset(host, "sound-bridge", {
      fallback,
      values: { ...values, ...queued },
    });
  });
  return proxy;
}

const kept = (s) => s && !s.ctl.disposed && ["waiting", "on"].includes(s.host.dataset.rive);

function mirror(host, setId, values) {
  host.dataset.stonesTotal = String(values.stonesTotal);
  host.dataset.stonesCrossed = String(values.stonesCrossed);
  if (lastOutcome?.setId === setId) host.dataset.sbOutcome = lastOutcome.value;
  else delete host.dataset.sbOutcome;
}

/** After each render of a Sound Bridge page: mount, or re-attach the running stage, and write the game's values. */
export function mountSoundBridgeRive(root, setId, game) {
  const slot = root.querySelector("[data-sb-stage]");
  if (!slot) return disposeSoundBridgeRive();
  const values = bridgeValues(game);
  if (kept(live) && live.setId === setId && live.host !== slot) {
    const fresh = slot.querySelector(".sb-bridge");
    if (fresh) {
      live.fallback.replaceChildren(...fresh.childNodes);
      live.fallback.setAttribute("aria-label", fresh.getAttribute("aria-label") || "");
    }
    slot.replaceWith(live.host);
  } else {
    live?.ctl.dispose(); // a new host for the same page: the outcome is kept, only the old controller goes
    if (live?.setId !== setId) lastOutcome = null;
    const fallback = slot.querySelector(".sb-bridge");
    live = {
      setId,
      host: slot,
      fallback,
      ctl: controller(slot, fallback, { ...values, hearing: false }),
    };
    slot.dataset.hearing = "false";
  }
  mirror(live.host, setId, values);
  live.ctl.set("stonesTotal", values.stonesTotal);
  live.ctl.set("stonesCrossed", values.stonesCrossed);
}

/** The existing return of choose(): fire choose + crossed / gentleRetry. Call before the page re-renders. */
export function soundBridgeOutcome(result) {
  const triggers = outcomeTriggers(result);
  if (!live || !triggers.length) return;
  lastOutcome = { setId: live.setId, value: triggers.includes("crossed") ? "crossed" : "retry" };
  live.host.dataset.sbOutcome = lastOutcome.value;
  for (const t of triggers) live.ctl.fire(t);
}

/** "Build a new bridge": a new game started. */
export function soundBridgeReset() {
  lastOutcome = null;
  if (!live) return;
  delete live.host.dataset.sbOutcome;
  live.ctl.fire("reset");
}

/** `hearing` is true only while `speech` (the promise speak() returns for the prompt word) is playing. */
export function soundBridgeHearing(speech) {
  const s = live;
  if (!s) return speech;
  s.host.dataset.hearing = "true";
  s.ctl.set("hearing", true);
  return Promise.resolve(speech).finally(() => {
    s.host.dataset.hearing = "false";
    s.ctl.set("hearing", false);
  });
}

export function disposeSoundBridgeRive() {
  live?.ctl.dispose();
  lastOutcome = null;
  live = null;
}
