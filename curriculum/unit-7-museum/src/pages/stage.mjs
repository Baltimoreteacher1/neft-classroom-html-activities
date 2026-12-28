// The museum view. Pages talk to this object whether or not 3D is running: it remembers the latest state, so the
// building can be switched on, switched off or lost (no WebGL, lost context, failed download) without losing work.
import { offerMotion } from "../../../../shared/arena3d/motion.mjs";
import { announce, isCalm, onMotion, syncMotion } from "../dom.mjs";
import { getLang, text } from "../i18n/i18n.mjs";
import { formatQ } from "../math/rational.mjs";

export function createStage(host, { onFail }) {
  let real = null;
  let wanted = false;
  let token = 0;
  let last = { place: { kind: "lobby" }, lights: null, view: null, vertical: false, cursor: null, pick: null };

  const chip = () => host.querySelector(":scope > .motion-offer");
  onMotion(() => {
    if (!isCalm()) chip()?.remove();
    real?.motion();
  });

  async function start() {
    wanted = true;
    const mine = ++token;
    host.classList.add("loading");
    try {
      const { createMuseum } = await import("../scene/museum3d.mjs");
      if (mine !== token || !wanted) return;
      real = await createMuseum(host, { calm: isCalm, text, formatQ, onLost: () => fail() });
      if (!real) throw new Error("no webgl");
      if (mine !== token || !wanted) {
        stop();
        return;
      }
      real.lights(last.lights);
      await real.go(last.place, { instant: true });
      real.show(last.view, last.vertical);
      real.cursor(last.cursor);
      real.pick(last.pick);
      offerMotion(host, { lang: getLang(), onEnable: syncMotion });
    } catch {
      if (mine === token) fail();
    } finally {
      if (mine === token) host.classList.remove("loading");
    }
  }
  function stop() {
    wanted = false;
    token++;
    real?.dispose();
    real = null;
    chip()?.remove();
    host.classList.remove("loading");
  }
  function fail() {
    stop();
    onFail();
    announce("view.failed");
  }
  return {
    start, stop, on: () => wanted,
    ready: () => !!real,
    debug: () => real?.debug() ?? null,
    async go(place) {
      last = { ...last, place, view: null, cursor: null, pick: null };
      await real?.go(place, {});
    },
    lights(state) {
      last.lights = state;
      real?.lights(state);
    },
    show(view, vertical = false) {
      last.view = view;
      last.vertical = vertical;
      real?.show(view, vertical);
    },
    cursor(v) {
      last.cursor = v;
      real?.cursor(v);
    },
    pick(fn) {
      last.pick = fn;
      real?.pick(fn);
    },
    celebrate: (kind) => real?.celebrate(kind),
    turn: (onCaption) => real?.turn(onCaption) ?? null,
  };
}
