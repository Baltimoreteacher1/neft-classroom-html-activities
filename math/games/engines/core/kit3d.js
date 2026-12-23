// Stage dressing shared by the Unit 2-4 arenas: materials, drawn text, the HUD around the field,
// camera framing that leaves room for that HUD, and the state stamp calm mode redraws on.
import * as THREE from "three";
import {
  createDust,
  createGridFloor,
  createSky,
  fitDistance,
  makeEnvironment,
} from "../../../../shared/arena3d/kit.mjs";
import { stageLayer } from "./stage3d.js";

export const metal = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.38, ...extra });
export const glow = (color, power = 0.8, extra = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: power,
    roughness: 0.35,
    ...extra,
  });
/** An unlit color shown exactly as written, for swatches and liquids that must compare by eye. */
export const paint = (color, extra = {}) =>
  new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
export const glass = (color = 0xa9dcff, opacity = 0.14) =>
  new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    metalness: 0.2,
    roughness: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

/** A bar of the given length between two points; call again to re-aim it. */
export function stretch(mesh, ax, ay, az, bx, by, bz) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const length = Math.hypot(dx, dy, dz);
  mesh.visible = length > 1e-4;
  if (!mesh.visible) return mesh;
  mesh.position.set(ax + dx / 2, ay + dy / 2, az + dz / 2);
  mesh.scale.y = length;
  mesh.quaternion.setFromUnitVectors(UP, AIM.set(dx / length, dy / length, dz / length));
  return mesh;
}
const UP = new THREE.Vector3(0, 1, 0);
const AIM = new THREE.Vector3();
export const rod = (radius) => new THREE.CylinderGeometry(radius, radius, 1, 8);

/** Text drawn onto a flat plate in the world. set() redraws only when it changes. */
export function label(parent, { height = 0.4, aspect = 2, color = "#eef7ff", back = null } = {}) {
  const canvas = document.createElement("canvas");
  canvas.height = 96;
  canvas.width = Math.round(96 * aspect);
  const ctx = canvas.getContext("2d");
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = add(
    parent,
    new THREE.PlaneGeometry(height * aspect, height),
    new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }),
  );
  let shown = null;
  let ink = color;
  let fill = back;
  mesh.set = (text, nextColor = ink, nextBack = fill) => {
    if (text === shown && nextColor === ink && nextBack === fill) return mesh;
    shown = text;
    ink = nextColor;
    fill = nextBack;
    mesh.visible = text !== "";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 20);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 70;
    ctx.font = `800 ${size}px system-ui`;
    const wide = ctx.measureText(text).width;
    if (wide > canvas.width - 14) size *= (canvas.width - 14) / wide;
    ctx.font = `800 ${size}px system-ui`;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);
    map.needsUpdate = true;
    return mesh;
  };
  mesh.visible = false;
  return mesh;
}

/** Sky, floor grid, dust, reflections and lights in one game's colors. */
export function dress(stage, { top, horizon, glow: haze, grid, floor = -1.4, key = 0xfff1dd }) {
  const { scene } = stage;
  scene.environment = makeEnvironment(stage.renderer);
  createSky(stage, { top, horizon, bottom: 0x03050c, glow: haze, stars: 0.7 });
  createGridFloor(stage, { size: 60, cell: 1.2, color: grid, y: floor, strength: 0.7 });
  createDust(stage, { count: 160, size: [30, 14, 12], center: [0, 5, -3], color: grid });
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x141a2c, 1.25));
  const sun = new THREE.DirectionalLight(key, 1.9);
  sun.position.set(-6, 11, 9);
  const rim = new THREE.DirectionalLight(grid, 1.1);
  rim.position.set(8, 3, -5);
  scene.add(sun, rim);
}

const STYLE = `
.arena-hud{container-type:size;font-variant-numeric:tabular-nums}
.hud-box{position:absolute;display:flex;gap:6px;padding:8px;min-width:0}
.hud-top{left:0;right:0;top:0;justify-content:center;align-items:flex-start;flex-wrap:wrap}
.hud-bottom{left:0;right:0;bottom:0;justify-content:center;align-items:flex-end;flex-wrap:wrap}
.hud-left{left:0;top:0;bottom:0;flex-direction:column;justify-content:center;max-width:30%}
.hud-right{right:0;top:0;bottom:0;flex-direction:column;justify-content:center;align-items:flex-end;max-width:30%}
.hud-card{background:rgba(5,10,24,.86);border:1px solid rgba(150,205,255,.34);border-radius:12px;padding:5px 11px;
  color:#eef6ff;font-weight:700;font-size:clamp(.72rem,1.75cqw,1rem);line-height:1.32;text-align:center}
.hud-card:empty{display:none}
.hud-card p{margin:0}
.hud-card p:empty{display:none}
.hud-card p.head{color:#a9c2e6;font-size:.86em}
.hud-card p.hot{color:#ffd56b}
.hud-card p.a{color:#5ff0df}
.hud-card p.b{color:#ffbf5e}
.hud-card.ok{border-color:#7bdc8f;box-shadow:0 0 16px rgba(123,220,143,.45)}
.hud-card.no{border-color:#ffb45c;box-shadow:0 0 16px rgba(255,160,70,.4)}
@container (max-width:560px){.hud-box{padding:4px;gap:4px}.hud-card{font-size:.72rem;padding:3px 7px;line-height:1.25}}
`;
const EDGES = ["top", "bottom", "left", "right"];

/** Text panels around the 3D field. Hidden from screen readers, who get the same words already. */
export function createHud(engine) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  const root = engine.shadowRoot;
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  const layer = stageLayer(engine, "arena-hud");
  const boxes = {};
  for (const edge of EDGES) {
    boxes[edge] = document.createElement("div");
    boxes[edge].className = `hud-box hud-${edge}`;
    layer.append(boxes[edge]);
  }
  const cards = new Map();
  return {
    /**
     * Fill the card `name` on one edge. Each line is a string or [className, string]; no lines
     * (or only empty ones) hides the card.
     */
    card(name, edge, lines, state = "") {
      let card = cards.get(name);
      if (!card) {
        card = { element: document.createElement("div"), key: "" };
        cards.set(name, card);
      }
      const { element } = card;
      if (element.parentNode !== boxes[edge]) boxes[edge].append(element);
      const rows = lines.map((line) => (Array.isArray(line) ? line : ["", line]));
      const full = rows.filter(([, text]) => text);
      const key = `${state}|${full.join("|")}`;
      if (key === card.key) return;
      card.key = key;
      element.className = `hud-card ${state}`;
      element.replaceChildren(
        ...full.map(([kind, text]) => {
          const p = document.createElement("p");
          p.className = kind;
          p.textContent = text;
          return p;
        }),
      );
    },
    /** Fraction of the field each edge's cards cover, so the camera can frame what is left. */
    insets({ width, height }) {
      const out = { top: 0, bottom: 0, left: 0, right: 0 };
      if (!width) return out;
      for (const edge of EDGES) {
        const cardsHere = [...boxes[edge].children].filter((child) => child.offsetHeight);
        if (!cardsHere.length) continue;
        const flat = edge === "top" || edge === "bottom";
        const pad = 12;
        out[edge] = flat
          ? Math.min(0.34, (boxes[edge].offsetHeight + 2) / height)
          : Math.min(0.3, (Math.max(...cardsHere.map((c) => c.offsetWidth)) + pad) / width);
      }
      return out;
    },
    dispose() {
      layer.remove();
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter((s) => s !== sheet);
    },
  };
}

/**
 * Keeps a box of the world (x0..x1, y0..y1, z0..z1) inside the part of the field the HUD leaves
 * free, and swoops in on a new round.
 */
export function createFramer({ stage, rig }) {
  const box = new THREE.Box3();
  const target = new THREE.Vector3();
  let seen = "";
  return {
    fit(
      [x0, x1, y0, y1, z0 = -1, z1 = 1],
      { elevation = 0.16, inset = {}, margin = 1.04 } = {},
      snap = false,
    ) {
      const { width, height } = stage.size;
      if (!width) return;
      const { top = 0, bottom = 0, left = 0, right = 0 } = inset;
      const key = [
        x0,
        x1,
        y0,
        y1,
        z0,
        z1,
        elevation,
        top,
        bottom,
        left,
        right,
        width,
        height,
      ].join();
      if (key === seen && !snap) return;
      seen = key;
      box.min.set(x0, y0, z0);
      box.max.set(x1, y1, z1);
      box.getCenter(target);
      const { camera } = stage;
      // Same vertical field, narrower window: pull back by whichever side is now tighter.
      const tall = 1 - top - bottom;
      const distance = fitWindow(camera, box, target, elevation, 1 - left - right, tall, margin);
      camera.setViewOffset(
        width,
        height,
        (-(left - right) / 2) * width,
        (-(top - bottom) / 2) * height,
        width,
        height,
      );
      rig.shot({ target, distance, azimuth: 0, elevation }, snap);
      stage.invalidate();
    },
    /** Puts the camera off to one side so it swoops to the shot; calm mode stays put. */
    enter() {
      if (stage.calm) return;
      rig.from({
        target: rig.goal.target,
        distance: rig.goal.distance * 0.7,
        azimuth: -0.5,
        elevation: rig.goal.elevation + 0.28,
      });
    },
  };
}

function fitWindow(camera, box, target, elevation, wide, tall, margin) {
  const { fov, aspect } = camera;
  const tan = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  camera.fov = THREE.MathUtils.radToDeg(Math.atan(tan * tall)) * 2;
  camera.aspect = (aspect * wide) / tall;
  const distance = fitDistance(camera, box, target, 0, elevation, margin);
  camera.fov = fov;
  camera.aspect = aspect;
  return distance;
}

/** A number that goes up whenever the picture's inputs change. */
export function createStamp() {
  let version = 0;
  let text = "";
  let sum = Number.NaN;
  return (game, values = []) => {
    const label = `${game.canvas.getAttribute("aria-label")}${game.$("feedback").textContent}`;
    let next = game.tier * 7 + game.roundIndex * 13 + (game.solved ? 1 : 0) + game.misses * 3;
    const targets = game.springs.target;
    for (let i = 0; i < targets.length; i++) next = (next * 31 + targets[i] * 64) % 2147483647;
    for (let i = 0; i < values.length; i++) next = (next * 31 + values[i] * 64) % 2147483647;
    if (label !== text || next !== sum) {
      text = label;
      sum = next;
      version++;
    }
    return version;
  };
}
