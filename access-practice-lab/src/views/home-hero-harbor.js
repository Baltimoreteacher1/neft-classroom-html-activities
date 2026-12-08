// Home hero harbor: the Rive layer over the lab home's lighthouse scene (rive/hero-harbor, contract
// rive/hero-harbor/contract.json). The static picture stays underneath and is what visitors see without Rive:
// scene-home.svg as the .lpa-scene background and pictures/atlas/language-current.svg inside .lpa-stage.
//
// Hover or keyboard focus on a role door turns the lighthouse beam to that door's node; leaving it turns the beam
// off. The mapping lives in ../hero-harbor-state.js (pure, tested). Rive never decides anything.
//
// Performance: the hero is in the first viewport, so the adapter's "near the viewport" lazy load would fire at
// once. This module waits for the window load event and then an idle period before it even imports the adapter,
// so the runtime never competes with the LCP image (the static SVG). The stage box is sized by CSS before first
// paint and the canvas overlays it exactly, so nothing shifts.
//
// Comfort: calm motion (<html data-a11y-motion>, which also follows the device's reduced-motion request) and low
// data (<html data-a11y-lowdata>) keep the static picture; turning either on later disposes the animation.
import { heroHarborValues, heroMotionAllowed, heroRoleFor } from "../hero-harbor-state.js";

let current = null;

const comfortState = () => {
  const root = document.documentElement;
  return {
    calmMotion: root.hasAttribute("data-a11y-motion"),
    lowData: root.hasAttribute("data-a11y-lowdata"),
  };
};

/** After load and an idle moment (bounded), so the runtime never competes with first paint. */
function afterFirstPaint(fn) {
  const idle = () =>
    "requestIdleCallback" in globalThis
      ? requestIdleCallback(fn, { timeout: 2500 })
      : setTimeout(fn, 600);
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });
}

/** Mount (or re-mount after a re-render) the hero harbor inside `root`. Safe to call on every render. */
export function mountHeroHarbor(root) {
  unmountHeroHarbor();
  const host = root.querySelector("[data-hero-harbor]");
  const doors = root.querySelector(".lpa-doors");
  if (!host || !doors) return;
  const fallback = host.querySelector("img");
  const state = { ctl: null, disposed: false, values: heroHarborValues(0) };
  host.dataset.heroRole = "0";

  const write = (role) => {
    state.values = heroHarborValues(role);
    host.dataset.heroRole = String(state.values.hoverRole);
    state.ctl?.set("hoverRole", state.values.hoverRole);
    state.ctl?.set("beam", state.values.beam);
  };
  const doorAt = (el) => el?.closest?.("[data-audience-door]")?.dataset.audienceDoor;
  const enter = (e) => write(heroRoleFor(doorAt(e.target)));
  // Leaving a door for a point outside every door (or focus leaving the row) turns the beam off.
  const leave = (e) => {
    if (!doorAt(e.relatedTarget)) write(0);
  };
  doors.addEventListener("mouseover", enter);
  doors.addEventListener("mouseout", leave);
  doors.addEventListener("focusin", enter);
  doors.addEventListener("focusout", leave);

  const start = () => {
    if (state.disposed || state.ctl || !host.isConnected) return;
    if (!heroMotionAllowed(comfortState())) {
      host.dataset.rive = "fallback";
      host.dataset.riveReason = "comfort";
      return;
    }
    // Literal site-root path: stays external to the lab bundle, so every surface shares one adapter.
    import("/assets/rive/rive-stage.js")
      .then((m) => {
        if (state.disposed || state.ctl || !host.isConnected) return;
        state.ctl = m.mountRiveAsset(host, "hero-harbor", {
          fallback,
          values: { ...state.values },
          onReady: () => state.ctl?.fire("ready"),
        });
      })
      .catch(() => {
        host.dataset.rive = "fallback";
      });
  };
  const stop = () => {
    state.ctl?.dispose();
    state.ctl = null;
  };
  const comfort = new MutationObserver(() => {
    if (heroMotionAllowed(comfortState())) start();
    else {
      stop();
      host.dataset.rive = "fallback";
      host.dataset.riveReason = "comfort";
    }
  });
  comfort.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-a11y-motion", "data-a11y-lowdata"],
  });
  afterFirstPaint(start);

  current = () => {
    state.disposed = true;
    comfort.disconnect();
    doors.removeEventListener("mouseover", enter);
    doors.removeEventListener("mouseout", leave);
    doors.removeEventListener("focusin", enter);
    doors.removeEventListener("focusout", leave);
    stop();
  };
}

/** Dispose the Rive instance and listeners (route change, page hide, re-render). */
export function unmountHeroHarbor() {
  current?.();
  current = null;
}
