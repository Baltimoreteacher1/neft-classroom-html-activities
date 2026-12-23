// Play stage: turns an engine game's flat play field into a 3D one.
//
// The game keeps everything that matters: rules, state, grading, controls, keys, strings and
// screen-reader text. A small "view" module only reads that state and draws it.
//
// PLUG A GAME IN (two lines in game.js)
//   import { playStage } from "../core/stage3d.js";
//   import { createArena } from "./arena.js";
//   class Example extends EduWonderEngine {
//     static play3d = playStage(createArena, { fov: 32 });
//     updatePhysics(dt) { ...; this.play?.emit("hit"); } // optional events of your own
//   }
//
// createArena(host) runs once, after initWorld() and buildControls(). host has:
//   stage       shared/arena3d createStage(): scene, camera, renderer, post, size, calm
//   rig         camera: shot(), from(), shake(), punch()
//   tweens      driven by the stage clock; calm mode finishes them at once
//   particles   burst(at, options); does nothing in calm mode
//   tag(kind)   DOM label pinned to a 3D point: tag.at.set(x, y, z); tag.set(text).show(true)
//   flash(color, amount, fringe)   screen flash; does nothing in calm mode
// and returns a view:
//   tick(game, dt, time, calm)     required. Pose objects from game state. Never write to the game.
//   on(event, game, data)          "round", "solved", "miss", "tier" and "lang" come from the
//                                  engine; anything else is what the game emits.
//   shot(width, height, snap)      aim the camera for this canvas size (called on every resize)
//   watch(game)                    a number that changes whenever the picture must change;
//                                  calm mode redraws only then
//   dispose()                      free anything that is not attached to stage.scene
// tick() is not called before the first "round", so a view never sees a game without a round.
//
// stageLayer(engine, className) gives a pointer-transparent DOM layer over the field for readouts.
// It works with or without WebGL.
//
// Without WebGL (or after the context is lost) game.play is null and the engine draws the game's
// 2D renderScene() on the same canvas. Keep renderScene() playable.
//
// Calm motion (the student's choice, else the device setting): stage.calm is true. No camera
// moves, particles or idle animation; frames are drawn only when something changes.
import * as THREE from "three";
import {
  createParticles,
  createRig,
  createStage,
  createTweens,
  damp,
  offerMotion,
  prefersCalm,
  rememberMotion,
} from "../../../../shared/arena3d/kit.mjs";

const MOTION_TEXT = {
  en: { on: "Motion on", off: "Motion off" },
  es: { on: "Movimiento activado", off: "Movimiento desactivado" },
};

const STYLE = `
.stage{container-type:inline-size}
.shell.play .stage{background:#070b1c}
.stage>.play3d{position:absolute;inset:0;touch-action:pan-y}
.shell.play #stage{position:relative;z-index:1}
.shell.play #stage:focus-visible{outline-offset:-4px}
.stage-layer{position:absolute;inset:0;z-index:2;overflow:hidden;pointer-events:none}
.stage-tag{position:absolute;left:0;top:0;white-space:nowrap;padding:1px 8px;border-radius:999px;
  background:rgba(5,10,24,.88);border:1px solid rgba(160,220,255,.5);color:#f4f9ff;
  font-weight:800;font-size:clamp(.75rem,1.7cqw,1rem);font-variant-numeric:tabular-nums}
/* The offer sits under the field so it never covers the player. */
.offer-slot>.motion-offer{position:static!important;transform:none!important;margin:8px auto 0}
.offer-slot>.motion-offer button{min-height:44px!important}
@media(max-width:560px){.shell.play .stage{aspect-ratio:4/5}}
`;

const sheets = new WeakSet();
function adoptStyle(root) {
  if (sheets.has(root)) return;
  sheets.add(root);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
}

export function stageLayer(engine, className) {
  adoptStyle(engine.shadowRoot);
  const layer = document.createElement("div");
  layer.className = `stage-layer ${className}`;
  layer.setAttribute("aria-hidden", "true");
  engine.canvas.parentNode.append(layer);
  return layer;
}

/** DOM labels that follow 3D points, kept inside the field so none is cut off. */
function createTags(layer, camera) {
  const list = [];
  const point = new THREE.Vector3();
  return {
    add(kind = "") {
      const element = document.createElement("span");
      element.className = `stage-tag ${kind}`;
      element.hidden = true;
      layer.append(element);
      const tag = {
        at: new THREE.Vector3(),
        element,
        placed: "",
        set(text) {
          if (element.textContent !== text) element.textContent = text;
          return tag;
        },
        show(on) {
          element.hidden = !on;
          return tag;
        },
      };
      list.push(tag);
      return tag;
    },
    place({ width, height }) {
      for (const tag of list) {
        const { element } = tag;
        if (element.hidden) continue;
        point.copy(tag.at).project(camera);
        const halfW = element.offsetWidth / 2 + 3;
        const halfH = element.offsetHeight / 2 + 3;
        const x = Math.round(Math.min(width - halfW, Math.max(halfW, ((point.x + 1) / 2) * width)));
        const y = Math.round(
          Math.min(height - halfH, Math.max(halfH, ((1 - point.y) / 2) * height)),
        );
        const next = `translate(${x}px,${y}px) translate(-50%,-50%)`;
        if (next !== tag.placed) element.style.transform = tag.placed = next;
      }
    },
  };
}

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** The value for a game's `static play3d`. */
export function playStage(createView, options = {}) {
  return (engine) => (hasWebGL() ? mount(engine, createView, options) : null);
}

function mount(
  engine,
  createView,
  { fov = 32, bloom = { strength: 0.62, threshold: 1, vignette: 0.34 } },
) {
  adoptStyle(engine.shadowRoot);
  const host = engine.canvas.parentNode;
  const shell = host.closest(".shell");
  const canvas = document.createElement("canvas");
  canvas.className = "play3d";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const layer = stageLayer(engine, "stage-tags");

  let stage;
  let rig;
  let view;
  let tweens;
  let particles;
  try {
    stage = createStage(canvas, { fov, bloom, calm: prefersCalm() });
    rig = createRig(stage.camera);
    tweens = createTweens();
    particles = createParticles(stage, { max: 900 });
    const tags = createTags(layer, stage.camera);
    const flash = (color, amount = 0.6, fringe = 0) => {
      if (stage.calm) return;
      stage.post.uniforms.uFlashColor.value.set(color);
      stage.post.uniforms.uFlash.value = amount;
      stage.post.uniforms.uFringe.value = fringe;
    };
    view = createView({ stage, rig, tweens, particles, tag: tags.add, flash });
    stage.onTick((dt, time, calm) => {
      if (!started) return;
      tweens.tick(dt);
      view.tick(engine, dt, time, calm);
      particles.tick(time);
      rig.tick(dt, time, calm);
      const fx = stage.post.uniforms;
      fx.uFlash.value = calm ? 0 : damp(fx.uFlash.value, 0, 5, dt);
      fx.uFringe.value = calm ? 0 : damp(fx.uFringe.value, 0, 4, dt);
      stage.camera.updateMatrixWorld();
      tags.place(stage.size);
      if (calm && tweens.busy) stage.invalidate();
    });
  } catch (error) {
    console.warn("3D play field unavailable; using the flat one.", error);
    stage?.dispose();
    canvas.remove();
    layer.remove();
    return null;
  }

  let started = false;
  let seen = Number.NaN;
  let chip = null;
  const slot = document.createElement("div");
  slot.className = "offer-slot";
  host.after(slot);
  shell.classList.add("play");
  stage.onResize((width, height) => view.shot?.(width, height, !started));
  rig.attach(engine.canvas, { yaw: 0.26, pitch: 0.12, onChange: stage.invalidate });

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.id = "motion";
  const paintToggle = () => {
    toggle.textContent = MOTION_TEXT[engine.lang][stage.calm ? "off" : "on"];
    toggle.setAttribute("aria-pressed", String(!stage.calm));
    shell.classList.toggle("calm", stage.calm);
  };
  const setCalm = (calm) => {
    rememberMotion(calm);
    stage.setCalm(calm);
    if (calm) {
      tweens.finish();
      particles.clear();
    }
    chip?.remove();
    paintToggle();
    stage.invalidate();
  };
  const offer = () => {
    chip = offerMotion(slot, { lang: engine.lang, onEnable: () => setCalm(false) });
  };
  toggle.addEventListener("click", () => setCalm(!stage.calm));
  engine.shadowRoot.querySelector(".tools").append(toggle);
  engine.binders.push(paintToggle);
  paintToggle();
  offer();

  const play = {
    stage,
    view,
    emit(name, data) {
      if (name === "round") started = true;
      view.on?.(name, engine, data);
      if (name === "lang") offer();
      stage.invalidate();
    },
    /** Called once per engine frame; only calm mode needs to be told to redraw. */
    sync() {
      if (!stage.calm || !started) return;
      const mark = view.watch?.(engine) ?? 0;
      if (mark === seen) return;
      seen = mark;
      stage.invalidate();
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      engine.binders.splice(engine.binders.indexOf(paintToggle), 1);
      rig.dispose();
      view.dispose?.();
      stage.dispose();
      for (const element of [canvas, layer, toggle, slot]) element?.remove();
      shell.classList.remove("play");
    },
  };
  const lost = () => {
    play.dispose();
    engine.play = null;
  };
  canvas.addEventListener("webglcontextlost", lost);
  return play;
}
