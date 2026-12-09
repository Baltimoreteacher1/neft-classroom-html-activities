// Shared Rive stage for Lab views that re-render their whole page on every action (root.innerHTML = ...).
//
// A live Rive canvas inside a re-rendered page would be destroyed mid-animation. createKeptStage() keeps the live
// host element and puts it back in place of the fresh slot after each render, copying the fresh fallback's children
// (the HTML meaning: planks, panels, labels) into the kept fallback so the accessible version is always current.
// When Rive is off, loading, unsupported or reduced motion is on, nothing is kept and the page is exactly the HTML
// version. The adapter is loaded by literal site-root path so every surface shares one copy (rive-stage.js).
//
// The host decides everything. Callers pass view-model values computed from their own state and fire triggers from
// their own outcomes; Rive never evaluates an answer. Values are mirrored to data-* attributes so the state is
// inspectable without Rive. Reference host: voice-sounds-rive.js (same pattern, older inline copy).

let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

function controller(host, assetId, fallback, values) {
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
    proxy.inner = m.mountRiveAsset(host, assetId, { fallback, values: { ...values, ...queued } });
  });
  return proxy;
}

const alive = (s) => s && !s.ctl.disposed && ["waiting", "on"].includes(s.host.dataset.rive);

/**
 * @param {string} assetId id in assets/rive/manifest.json
 * @param {{ slot: string, fallback: string }} sel CSS selectors inside the page root: the stage slot and, inside it,
 *   the HTML fallback that carries the meaning.
 */
export function createKeptStage(assetId, { slot: slotSel, fallback: fallbackSel }) {
  let live = null; // { key, host, fallback, ctl }

  const mirror = (host, values) => {
    for (const [k, v] of Object.entries(values)) host.dataset[k] = String(v);
  };

  return {
    /** After each render: mount, or re-attach the running stage, then write `values`. `key` names the page/round. */
    mount(root, key, values) {
      const slot = root.querySelector(slotSel);
      if (!slot) return this.dispose();
      if (alive(live) && live.key === key && live.host !== slot) {
        const fresh = slot.querySelector(fallbackSel);
        if (fresh) {
          live.fallback.replaceChildren(...fresh.childNodes);
          live.fallback.setAttribute("aria-label", fresh.getAttribute("aria-label") || "");
        }
        slot.replaceWith(live.host);
      } else {
        live?.ctl.dispose();
        const fallback = slot.querySelector(fallbackSel);
        live = { key, host: slot, fallback, ctl: controller(slot, assetId, fallback, values) };
      }
      mirror(live.host, values);
      for (const [k, v] of Object.entries(values)) live.ctl.set(k, v);
    },
    /** Fire one or more triggers by name (no-op when there is no live stage or the file has not loaded). */
    fire(...names) {
      if (live) for (const n of names) live.ctl.fire(n);
    },
    /** Set one value now, mirrored to data-*. */
    set(k, v) {
      if (!live) return;
      live.host.dataset[k] = String(v);
      live.ctl.set(k, v);
    },
    dispose() {
      live?.ctl.dispose();
      live = null;
    },
  };
}
