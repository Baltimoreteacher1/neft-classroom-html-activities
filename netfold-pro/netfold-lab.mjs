// Connects the page's state to the flat net and the 3D lab. The page owns state, math, quests and
// scoring (window.NetFoldPage); this module only shows that state and reports what the student touched.
import { offerMotion, prefersCalm, rememberMotion } from "../shared/arena3d/motion.mjs";
import { buildSolid, SHAPES, sharedEdges } from "./netfold-geometry.mjs";
import { createNet } from "./netfold-net.mjs";
import { faceChip, faceNumbers, LAB_TEXT } from "./netfold-text.mjs";

const page = window.NetFoldPage;
const byId = (id) => document.getElementById(id);
const stageBox = byId("lab-stage");
const canvas = byId("lab-canvas");
const svg = byId("svg-canvas-2d");
const views = byId("lab-views");
const motionButton = byId("btn-motion");
const playButton = byId("btn-fold-play");

let solid = null;
let solidKey = "";
let netKey = "";
let world = null;
let calm = prefersCalm();
let shownYaw = null;
let tweenNext = false;
let preset = null;
let press = null;
let hovered = null;
let afterSettle = [];
let afterDrag = [];

const net = createNet(svg, { onHover: page.hover, onLeave: page.leave, onToggle: page.toggle });
const text = () => LAB_TEXT[page.state.language] || LAB_TEXT.en;
const findFace = (id) => solid?.faces.find((face) => face.id === id);

function select(state) {
  const face = findFace(state.activeFaceId);
  const partners = face ? solid.faces.filter((item) => item.group === face.group).map((item) => item.id) : [];
  net.select(face?.id || null, partners, state.pinnedFaceId);
  world?.setSelection({ active: face?.id || null, partners });
  world?.setChip(face ? faceChip(face, state.language) : "");
}

function labelControls() {
  const words = text();
  playButton.textContent = page.state.foldPercentage >= 100 ? words.unfold : words.fold;
  for (const button of views.querySelectorAll("[data-view]")) {
    button.textContent = words[button.dataset.view];
    if (button.dataset.view === "front" || button.dataset.view === "top") {
      button.setAttribute("aria-pressed", String(preset === button.dataset.view));
    }
  }
  views.setAttribute("aria-label", words.views);
  motionButton.textContent = calm ? words.motionOff : words.motionOn;
  motionButton.setAttribute("aria-pressed", String(!calm));
  byId("lab-hint").textContent = words.hint;
  byId("lab-fallback").textContent = words.fallback;
  svg.setAttribute("aria-label", words.net);
}

function fold(state) {
  world?.setFold(state.foldPercentage / 100, { tween: tweenNext });
  playButton.textContent = state.foldPercentage >= 100 ? text().unfold : text().fold;
}

function yaw(state) {
  if (state.yaw === shownYaw) return;
  shownYaw = state.yaw;
  preset = null;
  world?.setYaw(state.yaw);
  labelControls();
}

function offer() {
  if (!world) return;
  offerMotion(stageBox, { lang: page.state.language, onEnable: () => setCalm(false) });
}

function render(state) {
  const { w, h, l } = state.dimensions;
  const key = `${state.currentShape}:${w},${h},${l}`;
  if (key !== solidKey) {
    solidKey = key;
    // A different solid starts where the slider is, instead of unfolding from the last one.
    if (solid?.shape !== state.currentShape) world?.setFold(state.foldPercentage / 100, { snap: true });
    solid = buildSolid(state.currentShape, state.dimensions);
    world?.setSolid(solid, { animate: true });
  }
  if (netKey !== `${key}:${state.language}`) {
    const speak = netKey && !netKey.endsWith(`:${state.language}`);
    netKey = `${key}:${state.language}`;
    net.render(solid, state.language);
    if (speak) offer();
  }
  labelControls();
  fold(state);
  yaw(state);
  select(state);
}

/** Waits for the fold to finish moving (and any drag to end), plays the burst, then reveals. */
function celebrate(reveal) {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    const show = () => {
      world?.celebrate();
      setTimeout(reveal, world && !calm ? 1300 : 0);
    };
    if (press?.moved) afterDrag.push(show);
    else show();
  };
  const moving = world && !calm && world.snapshot().shown !== page.state.foldPercentage / 100;
  if (!moving) return start();
  afterSettle.push(start);
  // A scrolled-away canvas stops rendering, so the message never depends on it alone.
  setTimeout(start, 3200);
}

function setCalm(next) {
  calm = next;
  rememberMotion(next);
  stageBox.querySelector(":scope > .motion-offer")?.remove();
  world?.setCalm(next);
  labelControls();
}

function showFallback(show = true) {
  stageBox.classList.toggle("no-3d", show);
  byId("lab-fallback").hidden = !show;
  views.hidden = show;
}

function endPress() {
  press = null;
  for (const run of afterDrag.splice(0)) run();
}

function bindOrbit() {
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !world) return;
    press = { x: event.clientX, y: event.clientY, lastY: event.clientY, yaw: page.state.yaw, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!world) return;
    if (!press) {
      if (event.pointerType !== "mouse") return;
      const id = world.pick(event.clientX, event.clientY);
      if (id === hovered) return;
      hovered = id;
      canvas.style.cursor = id ? "pointer" : "grab";
      if (id) page.hover(id);
      else page.leave();
      return;
    }
    const dx = event.clientX - press.x;
    if (!press.moved && Math.hypot(dx, event.clientY - press.y) < 6) return;
    press.moved = true;
    canvas.style.cursor = "grabbing";
    world.tilt((event.clientY - press.lastY) * 0.006);
    press.lastY = event.clientY;
    page.setYaw((((Math.round(press.yaw + dx * 0.5) % 360) + 360) % 360));
  });
  canvas.addEventListener("pointerup", (event) => {
    if (press && !press.moved) {
      const id = world?.pick(event.clientX, event.clientY);
      if (id) page.toggle(id);
      else page.clear();
    }
    canvas.style.cursor = "grab";
    endPress();
  });
  canvas.addEventListener("pointercancel", endPress);
  canvas.addEventListener("pointerleave", () => {
    if (press || !hovered) return;
    hovered = null;
    page.leave();
  });
}

function bindControls() {
  playButton.addEventListener("click", () => {
    tweenNext = true;
    page.setFold(page.state.foldPercentage >= 100 ? 0 : 100);
    tweenNext = false;
  });
  views.addEventListener("click", (event) => {
    const name = event.target.closest("[data-view]")?.dataset.view;
    if (!name) return;
    preset = name === "front" || name === "top" ? name : null;
    if (name === "reset") page.setYaw(35);
    world?.setView(name);
    labelControls();
  });
  motionButton.addEventListener("click", () => setCalm(!calm));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") page.clear();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    showFallback(true);
  });
  canvas.addEventListener("webglcontextrestored", () => showFallback(false));
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    world?.dispose();
    world = null;
  });
}

async function loadWorld() {
  try {
    const { createFoldWorld } = await import("./netfold-world.mjs");
    world = createFoldWorld(canvas, byId("lab-labels"), {
      calm,
      onSettle: () => {
        for (const run of afterSettle.splice(0)) run();
      },
    });
  } catch (error) {
    console.warn("NetFold: the 3D lab could not start.", error);
    showFallback(true);
    return;
  }
  const { state } = page;
  world.setFold(state.foldPercentage / 100, { snap: true });
  shownYaw = state.yaw;
  world.setYaw(state.yaw);
  if (solid) world.setSolid(solid, { animate: true });
  select(state);
  offer();
  window.NetFoldViews.snapshot = () => world?.snapshot();
}

window.NetFoldViews = {
  render,
  select,
  fold,
  yaw,
  celebrate,
  /** The measurements and area of one face of the solid on screen. */
  face(id) {
    const face = findFace(id);
    return face ? faceNumbers(face) : null;
  },
  /** For the page's self-test: edges that fail to meet exactly one other edge when closed. */
  openEdges() {
    const dimensions = { l: 6, ...page.state.dimensions };
    return SHAPES.flatMap((shape) => sharedEdges(buildSolid(shape, dimensions))).filter((edge) => edge.mates.length !== 1).length;
  },
};

bindControls();
bindOrbit();
loadWorld();
