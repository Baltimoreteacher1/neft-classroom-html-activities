// Moonlight Bakery: the 3D night bakery. It only SHOWS what moonlight-bakery-logic.js decided: it never judges a plan.
// Uses the repo's one self-hosted Three.js (/assets/vendor/three-0.160.0, MIT). Every model, texture and particle is
// built here from primitives at run time (see moonlight-bakery-ASSETS.md): no downloaded art, no network requests.
//
// Chromebook budget: pixel ratio <= 1.5, one shadow-casting light, low-poly shapes, a pooled 220-point particle
// system, and an automatic step-down (no shadows, pixel ratio 1, no idle motion) when frames run slow. Rendering
// stops while the page is hidden or the canvas is off screen; with reduced motion it draws only when something
// changes and every move is instant. dispose() frees every geometry, material and texture and releases the context.
// The moon in the window moves with orders finished (setMoon), never with time.

import { loadThree as loadVendorThree } from "../platform/vendor-loader.js";

let threePromise = null;
export const loadThree = () => (threePromise ||= Promise.resolve().then(loadVendorThree).catch(() => null));

const PAL = {
  navy: 0x17324d, navyDeep: 0x0c1d2e, teal: 0x1fa6a2, paper: 0xf7f4ec, amber: 0xf2c15b, amberDeep: 0xe0962c,
  wall: 0xf0dcb8, wallShade: 0xe2c79b, wood: 0x8a5a3b, woodDark: 0x5e3b26, woodLight: 0xa8744d, steel: 0x8e9aa3,
  dough: 0xf1dcb0, crust: 0xc98a3e, burnt: 0x4a3426, owl: 0xa8744d, owlDark: 0x7a5236, cream: 0xfff6e6, white: 0xfffdf8,
  berry: 0x2f6db5, coral: 0xc85a38, eye: 0x111a24,
};
// Where Mabel stands for each kind of step (x along the back of the counter).
const SPOT = { bowl: -1.7, counter: 0, oven: 1.75, shelf: -2.7 };
const STATION = {
  mix: "bowl", wash: "bowl", pour: "counter", shape: "counter", roll: "counter", cut: "counter", fill: "counter",
  twist: "counter", top: "counter", spread: "counter", flip: "oven", heat: "oven", bake: "oven", cool: "shelf", shelf: "shelf",
};
const SHAPES = new Set(["shape", "roll", "cut", "fill", "twist", "spread", "pour"]);
const WORK = { x: 0, y: 1.06, z: 0.55 };
const OVEN = { x: 2.75, y: 0, z: -0.35 };

const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const lerp = (a, b, t) => a + (b - a) * t;

export async function mountBakery(container, { reduced = false, onFallback } = {}) {
  const THREE = await loadThree();
  if (!THREE || !container.isConnected) { onFallback?.("Three.js unavailable"); return null; }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "default" });
  } catch (err) {
    onFallback?.(err?.message || "WebGL unavailable");
    return null;
  }
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "mb-canvas";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a2018);
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);

  // ── light: a warm lamp over the counter (the one shadow caster), cool moonlight through the window, the oven ──
  const hemi = new THREE.HemisphereLight(0xffe6c4, 0x4a3426, 0.75);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffcf96, 1.9);
  key.position.set(-1.5, 6.5, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: 1, far: 16 });
  key.shadow.bias = -0.0008;
  scene.add(key);
  const moonLight = new THREE.DirectionalLight(0x9cc3d6, 0.45);
  moonLight.position.set(0.5, 3.5, -6);
  scene.add(moonLight);
  const ovenLight = new THREE.PointLight(0xff9a3c, 0.8, 5, 2);
  ovenLight.position.set(OVEN.x - 0.2, 1.0, OVEN.z + 0.9);
  scene.add(ovenLight);
  const pendant = new THREE.PointLight(0xffc98a, 1.2, 6, 2);
  pendant.position.set(0, 2.9, 0.3);
  scene.add(pendant);

  const mat = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.02, flatShading: true, ...extra }));
  const M = {
    wall: mat(PAL.wall), wallShade: mat(PAL.wallShade), wood: mat(PAL.wood), woodDark: mat(PAL.woodDark), woodLight: mat(PAL.woodLight),
    navy: mat(PAL.navy), teal: mat(PAL.teal), steel: mat(PAL.steel, { metalness: 0.3, roughness: 0.4 }), paper: mat(PAL.paper),
    owl: mat(PAL.owl), owlDark: mat(PAL.owlDark), cream: mat(PAL.cream), white: mat(PAL.white), eye: mat(PAL.eye), beak: mat(PAL.amberDeep),
    amber: mat(PAL.amber),
  };
  const geo = (g) => keep(g);
  const add = (parent, g, m, setup) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    setup?.(mesh);
    parent.add(mesh);
    return mesh;
  };

  // ── the room ────────────────────────────────────────────────────────────────────────────────────────────────
  const room = new THREE.Group();
  scene.add(room);
  add(room, geo(new THREE.PlaneGeometry(14, 8)), M.woodLight, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(0, 0, 0.5); m.castShadow = false; });
  // floor boards
  for (let i = 0; i < 9; i += 1) add(room, geo(new THREE.BoxGeometry(14, 0.005, 0.03)), M.wood, (m) => { m.position.set(0, 0.003, -3.2 + i * 0.85); m.castShadow = false; });
  // back wall with a window hole, built from four panels
  const backZ = -2.6;
  const win = { x: -0.2, y: 2.55, w: 2.2, h: 1.5 };
  const wallPanel = (w, h, x, y) => add(room, geo(new THREE.BoxGeometry(w, h, 0.12)), M.wall, (m) => { m.position.set(x, y, backZ); m.castShadow = false; });
  const left = -7, right = 7, top = 4.6;
  wallPanel(win.x - win.w / 2 - left, top, (left + win.x - win.w / 2) / 2, top / 2);
  wallPanel(right - (win.x + win.w / 2), top, (right + win.x + win.w / 2) / 2, top / 2);
  wallPanel(win.w, win.y - win.h / 2, win.x, (win.y - win.h / 2) / 2);
  wallPanel(win.w, top - (win.y + win.h / 2), win.x, (top + win.y + win.h / 2) / 2);
  add(room, geo(new THREE.BoxGeometry(14, 0.5, 0.16)), M.wallShade, (m) => { m.position.set(0, 0.25, backZ + 0.02); m.castShadow = false; });
  // window frame and cross bars
  const frameT = 0.09;
  [[win.w + frameT * 2, frameT, 0, win.h / 2 + frameT / 2], [win.w + frameT * 2, frameT, 0, -win.h / 2 - frameT / 2], [frameT, win.h, -win.w / 2 - frameT / 2, 0], [frameT, win.h, win.w / 2 + frameT / 2, 0], [frameT * 0.6, win.h, 0, 0], [win.w, frameT * 0.6, 0, 0]].forEach(([w, h, x, y]) =>
    add(room, geo(new THREE.BoxGeometry(w, h, 0.16)), M.woodDark, (m) => { m.position.set(win.x + x, win.y + y, backZ + 0.04); }));
  add(room, geo(new THREE.BoxGeometry(win.w + 0.4, 0.08, 0.3)), M.woodDark, (m) => m.position.set(win.x, win.y - win.h / 2 - 0.1, backZ + 0.12));
  // the night outside: a gradient sky card, stars, far roofs, and the moon (moved by setMoon, never by a clock)
  const skyMat = keep(new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { top: { value: new THREE.Color(0x0c1d2e) }, low: { value: new THREE.Color(0x2c5878) } },
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 low; varying vec2 vU; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 1.0, vU.y)), 1.0); }",
  }));
  const outside = -3.6;
  const sky = new THREE.Mesh(geo(new THREE.PlaneGeometry(7, 4)), skyMat);
  sky.position.set(win.x, win.y, outside);
  scene.add(sky);
  {
    const n = 40, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) pos.set([win.x + (((i * 0.618) % 1) - 0.5) * 4, win.y - 0.2 + ((i * 0.377) % 1) * 1.8, outside + 0.05], i * 3);
    const g = geo(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, keep(new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.05, transparent: true, opacity: 0.85 }))));
  }
  const roofMat = keep(new THREE.MeshBasicMaterial({ color: PAL.navyDeep }));
  [[-1.6, 0.9, 0.7], [-0.6, 0.6, 0.9], [0.5, 0.75, 0.6], [1.4, 0.55, 0.8]].forEach(([x, h, w]) => {
    add(scene, geo(new THREE.BoxGeometry(w, h, 0.05)), roofMat, (m) => { m.position.set(win.x + x, win.y - win.h / 2 + h / 2 - 0.05, outside + 0.1); m.castShadow = false; });
  });
  const moonMat = keep(new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
  const moon = new THREE.Mesh(geo(new THREE.SphereGeometry(0.22, 18, 14)), moonMat);
  moon.position.set(win.x - 1.2, win.y + 0.4, outside + 0.2);
  scene.add(moon);
  const moonHalo = new THREE.Mesh(geo(new THREE.CircleGeometry(0.42, 24)), keep(new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.18, depthWrite: false })));
  scene.add(moonHalo);
  let moonFrac = 0, moonShown = -1;

  // ── shelves on the left of the back wall, with room for twelve finished orders ─────────────────────────────────
  const shelfX = -3.1;
  const shelfY = [1.55, 2.35];
  shelfY.forEach((y) => {
    add(room, geo(new THREE.BoxGeometry(2.4, 0.08, 0.55)), M.wood, (m) => m.position.set(shelfX, y, backZ + 0.32));
    [-1.1, 1.1].forEach((dx) => add(room, geo(new THREE.BoxGeometry(0.06, 0.2, 0.06)), M.woodDark, (m) => m.position.set(shelfX + dx, y - 0.12, backZ + 0.32)));
  });
  const loafGeo = geo(new THREE.SphereGeometry(0.17, 12, 8));
  const crustMat = mat(PAL.crust);
  const shelfLoaves = [];
  for (let i = 0; i < 12; i += 1) {
    const row = Math.floor(i / 6), col = i % 6;
    const m = add(room, loafGeo, crustMat, (x) => { x.position.set(shelfX - 0.95 + col * 0.38, shelfY[row] + 0.13, backZ + 0.32); x.scale.set(1.1, 0.7, 0.8); });
    m.visible = false;
    shelfLoaves.push(m);
  }
  // a cooling rack next to the shelves
  add(room, geo(new THREE.BoxGeometry(0.9, 0.04, 0.5)), M.steel, (m) => m.position.set(-2.7, 1.04, 0.1));

  // ── counter, bowl, rolling pin, flour bag ──────────────────────────────────────────────────────────────────────
  add(room, geo(new THREE.BoxGeometry(5.0, 0.94, 1.1)), M.navy, (m) => m.position.set(-0.6, 0.47, 0.55));
  add(room, geo(new THREE.BoxGeometry(5.2, 0.1, 1.2)), M.woodLight, (m) => m.position.set(-0.6, 0.99, 0.55));
  const doorMat = mat(0x1e3f5f);
  const doorGeo = geo(new THREE.BoxGeometry(1.05, 0.6, 0.02));
  for (let i = 0; i < 4; i += 1) add(room, doorGeo, doorMat, (m) => m.position.set(-2.5 + i * 1.25, 0.5, 1.11));
  const bowl = new THREE.Group();
  bowl.position.set(SPOT.bowl, 1.04, 0.5);
  room.add(bowl);
  {
    const pts = [];
    for (let i = 0; i <= 8; i += 1) { const t = i / 8; pts.push(new THREE.Vector2(0.18 + Math.sin(t * Math.PI * 0.5) * 0.28, t * 0.36)); }
    add(bowl, geo(new THREE.LatheGeometry(pts, 18)), keep(new THREE.MeshStandardMaterial({ color: PAL.teal, roughness: 0.45, side: THREE.DoubleSide, flatShading: true })));
    add(bowl, geo(new THREE.CylinderGeometry(0.4, 0.3, 0.06, 18)), mat(PAL.dough), (m) => m.position.y = 0.26);
  }
  const spoon = add(bowl, geo(new THREE.CylinderGeometry(0.025, 0.035, 0.7, 6)), M.woodDark, (m) => { m.position.set(0.12, 0.5, 0); m.rotation.z = -0.4; });
  add(room, geo(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 10)), M.woodLight, (m) => { m.rotation.z = Math.PI / 2; m.position.set(0.95, 1.11, 0.85); });
  add(room, geo(new THREE.CylinderGeometry(0.24, 0.27, 0.6, 10)), M.paper, (m) => m.position.set(-2.75, 1.34, 0.65));
  // hanging lamp over the counter
  add(room, geo(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 4)), M.eye, (m) => m.position.set(0, 3.6, 0.3));
  add(room, geo(new THREE.ConeGeometry(0.32, 0.26, 14, 1, true)), mat(PAL.amber, { side: THREE.DoubleSide, emissive: 0x6a4a10, emissiveIntensity: 0.4 }), (m) => m.position.set(0, 2.95, 0.3));
  add(room, geo(new THREE.SphereGeometry(0.09, 10, 8)), keep(new THREE.MeshBasicMaterial({ color: 0xffe9c2 })), (m) => m.position.set(0, 2.86, 0.3));

  // ── the oven with three lamps (the student's lives) ───────────────────────────────────────────────────────────
  const oven = new THREE.Group();
  oven.position.set(OVEN.x, OVEN.y, OVEN.z);
  scene.add(oven);
  add(oven, geo(new THREE.BoxGeometry(1.5, 1.9, 1.3)), M.navy, (m) => m.position.y = 0.95);
  add(oven, geo(new THREE.BoxGeometry(1.6, 0.12, 1.4)), M.steel, (m) => m.position.y = 1.96);
  const glowMat = keep(new THREE.MeshStandardMaterial({ color: 0x3a2412, emissive: 0xff8a2a, emissiveIntensity: 0.4, roughness: 0.4 }));
  const ovenWindow = add(oven, geo(new THREE.BoxGeometry(1.0, 0.62, 0.04)), glowMat, (m) => m.position.set(0, 0.92, 0.66));
  add(oven, geo(new THREE.BoxGeometry(1.1, 0.06, 0.08)), M.steel, (m) => m.position.set(0, 1.32, 0.7));
  add(oven, geo(new THREE.BoxGeometry(1.3, 0.08, 0.04)), M.steel, (m) => m.position.set(0, 0.5, 0.66));
  // chimney pipe up the wall
  add(oven, geo(new THREE.CylinderGeometry(0.16, 0.16, 2.5, 10)), M.steel, (m) => m.position.set(0.35, 3.2, -0.3));
  const lampGeo = geo(new THREE.SphereGeometry(0.1, 12, 10));
  const lamps = [0, 1, 2].map((i) => {
    const m = keep(new THREE.MeshStandardMaterial({ color: 0x3a4b5c, emissive: 0xf2c15b, emissiveIntensity: 1.6, roughness: 0.3 }));
    return add(oven, lampGeo, m, (x) => x.position.set(-0.4 + i * 0.4, 1.68, 0.68));
  });
  let ovenHeat = 0.4, ovenTarget = 0.4;

  // ── Mabel: a round amber-brown owl in a navy apron and a white baker's hat (not Pip, the teal guide owl) ───────
  const owl = new THREE.Group();
  owl.position.set(SPOT.counter, 0.62, -0.45);
  scene.add(owl);
  const body = new THREE.Group();
  owl.add(body);
  add(body, geo(new THREE.SphereGeometry(0.5, 18, 14)), M.owl, (m) => { m.scale.set(1, 1.18, 0.9); m.position.y = 0.6; });
  add(body, geo(new THREE.SphereGeometry(0.36, 16, 12)), M.cream, (m) => { m.scale.set(1, 1.15, 0.5); m.position.set(0, 0.52, 0.3); });
  add(body, geo(new THREE.BoxGeometry(0.62, 0.62, 0.05)), M.navy, (m) => { m.position.set(0, 0.36, 0.44); m.rotation.x = -0.12; });
  add(body, geo(new THREE.BoxGeometry(0.7, 0.05, 0.05)), M.amber, (m) => m.position.set(0, 0.64, 0.42));
  const wingGeo = geo(new THREE.SphereGeometry(0.22, 12, 10));
  const wingL = add(body, wingGeo, M.owlDark, (m) => { m.scale.set(0.45, 1.1, 0.8); m.position.set(-0.5, 0.58, 0.02); });
  const wingR = add(body, wingGeo, M.owlDark, (m) => { m.scale.set(0.45, 1.1, 0.8); m.position.set(0.5, 0.58, 0.02); });
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.02);
  body.add(head);
  add(head, geo(new THREE.SphereGeometry(0.42, 18, 14)), M.owl, (m) => m.scale.set(1.1, 0.92, 0.9));
  const eyeWhiteGeo = geo(new THREE.SphereGeometry(0.15, 14, 12));
  const pupilGeo = geo(new THREE.SphereGeometry(0.065, 10, 8));
  const lidGeo = geo(new THREE.SphereGeometry(0.158, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2));
  const lids = [];
  [-0.17, 0.17].forEach((x) => {
    add(head, eyeWhiteGeo, M.white, (m) => m.position.set(x, 0.04, 0.3));
    add(head, pupilGeo, M.eye, (m) => m.position.set(x, 0.03, 0.43));
    const lid = add(head, lidGeo, M.owlDark, (m) => { m.position.set(x, 0.04, 0.3); m.rotation.x = -0.35; });
    lids.push(lid);
  });
  add(head, geo(new THREE.ConeGeometry(0.06, 0.16, 6)), M.beak, (m) => { m.rotation.x = Math.PI; m.position.set(0, -0.1, 0.4); });
  [-1, 1].forEach((side) => add(head, geo(new THREE.ConeGeometry(0.07, 0.22, 5)), M.owlDark, (m) => { m.position.set(side * 0.3, 0.38, 0); m.rotation.z = -side * 0.35; }));
  add(head, geo(new THREE.CylinderGeometry(0.26, 0.24, 0.28, 16)), M.white, (m) => m.position.set(0, 0.48, -0.02));
  add(head, geo(new THREE.SphereGeometry(0.3, 14, 10)), M.white, (m) => { m.scale.set(1.15, 0.6, 1.1); m.position.set(0, 0.66, -0.02); });
  [-0.16, 0.16].forEach((x) => add(owl, geo(new THREE.ConeGeometry(0.07, 0.12, 5)), M.beak, (m) => { m.position.set(x, 0.05, 0.25); m.rotation.x = Math.PI / 2; }));
  // a little stool behind the counter so Mabel can reach
  add(scene, geo(new THREE.CylinderGeometry(0.35, 0.4, 0.6, 12)), M.woodDark, (m) => m.position.set(0, 0.3, -0.45));
  const setLids = (k) => lids.forEach((l) => { l.scale.y = lerp(0.25, 1, k); });
  let sleepy = 0.55;
  setLids(sleepy);

  // ── tonight's bake on the counter: one item group, shaped per recipe item ─────────────────────────────────────
  const doughMat = mat(PAL.dough);
  const bakeMat = mat(PAL.crust);
  const burntMat = mat(PAL.burnt);
  const cupMat = mat(PAL.teal);
  const itemGeo = {
    loaf: geo(new THREE.SphereGeometry(0.32, 14, 10)),
    bun: geo(new THREE.SphereGeometry(0.13, 12, 8)),
    cup: geo(new THREE.CylinderGeometry(0.14, 0.1, 0.14, 12)),
    disc: geo(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14)),
    pie: geo(new THREE.CylinderGeometry(0.38, 0.32, 0.14, 18)),
    knot: geo(new THREE.TorusKnotGeometry(0.16, 0.05, 48, 6, 2, 3)),
    cake: geo(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 18)),
    tray: geo(new THREE.BoxGeometry(1.0, 0.03, 0.6)),
  };
  add(room, itemGeo.tray, M.steel, (m) => m.position.set(WORK.x, WORK.y - 0.03, WORK.z));
  let item = null; // { group, parts: [mesh], cups: [mesh] }
  let itemKey = "";
  let itemType = "bread";
  function buildItem(type) {
    const g = new THREE.Group();
    const parts = [];
    const cups = [];
    const part = (geometry, setup) => { const m = add(g, geometry, doughMat, setup); parts.push(m); return m; };
    if (type === "bread") part(itemGeo.loaf, (m) => { m.scale.set(1.35, 0.62, 0.8); m.position.y = 0.16; });
    else if (type === "muffins") [-0.3, 0, 0.3].forEach((x) => { cups.push(add(g, itemGeo.cup, cupMat, (m) => m.position.set(x, 0.07, 0))); part(itemGeo.bun, (m) => { m.position.set(x, 0.17, 0); m.scale.set(1, 0.8, 1); }); });
    else if (type === "cookies") [[-0.28, -0.08], [0.02, 0.1], [0.3, -0.06]].forEach(([x, z]) => part(itemGeo.disc, (m) => m.position.set(x, 0.03, z)));
    else if (type === "pie") part(itemGeo.pie, (m) => m.position.y = 0.07);
    else if (type === "pretzels") part(itemGeo.knot, (m) => { m.rotation.x = Math.PI / 2; m.position.y = 0.08; m.scale.set(1.2, 1.2, 0.8); });
    else if (type === "rolls") [[-0.25, 0], [0, 0.08], [0.25, 0], [0.05, -0.16]].forEach(([x, z]) => part(itemGeo.bun, (m) => m.position.set(x, 0.11, z)));
    else if (type === "pancakes") [0, 1, 2].forEach((i) => part(itemGeo.cake, (m) => m.position.y = 0.03 + i * 0.065));
    else part(itemGeo.loaf, (m) => { m.scale.set(1.2, 0.6, 0.8); m.position.y = 0.16; });
    g.position.set(WORK.x, WORK.y, WORK.z);
    return { group: g, parts, cups };
  }
  function setLook(look) {
    if (!item) return;
    const m = look === "baked" ? bakeMat : look === "flat" ? burntMat : doughMat;
    item.parts.forEach((p) => { p.material = m; });
    const s = item.group.userData;
    s.look = look;
    if (look === "raw") item.group.scale.set(0.55, 0.55, 0.55);
    else if (look === "flat") item.group.scale.set(1.15, 0.3, 1.15);
    else item.group.scale.set(1, 1, 1);
  }
  function setOrder(type, key, done) {
    if (key === itemKey) return;
    itemKey = key;
    itemType = type;
    if (item) scene.remove(item.group);
    item = buildItem(type);
    scene.add(item.group);
    setLook(done ? "baked" : "raw");
    item.group.visible = !done;
    owl.position.x = SPOT.counter;
    ovenTarget = 0.4;
    requestRender();
  }

  // ── particles: one pooled additive cloud for flour, steam, sprinkles, sparkles and smoke ───────────────────────
  const P_MAX = 220;
  const pPos = new Float32Array(P_MAX * 3), pCol = new Float32Array(P_MAX * 3);
  const pVel = new Float32Array(P_MAX * 3), pLife = new Float32Array(P_MAX), pGrav = new Float32Array(P_MAX);
  const pGeo = geo(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  { const g = dot.getContext("2d"); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const dotTex = keep(new THREE.CanvasTexture(dot));
  const pMat = keep(new THREE.PointsMaterial({ size: 0.16, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);
  let pNext = 0;
  pLife.fill(0);
  const burst = (at, { n = 30, color = 0xffffff, speed = 1, up = 1, grav = 1, life = 1 } = {}) => {
    if (reduced) return;
    const cols = (Array.isArray(color) ? color : [color]).map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i += 1) {
      const k = pNext; pNext = (pNext + 1) % P_MAX;
      const a = Math.random() * Math.PI * 2;
      pPos.set([at.x, at.y, at.z], k * 3);
      pVel.set([Math.cos(a) * speed * (0.3 + Math.random() * 0.7), up * (0.5 + Math.random()), Math.sin(a) * speed * (0.3 + Math.random() * 0.7)], k * 3);
      const c = cols[i % cols.length];
      pCol.set([c.r, c.g, c.b], k * 3);
      pLife[k] = life * (0.6 + Math.random() * 0.4);
      pGrav[k] = grav;
    }
  };
  const stepParticles = (dt) => {
    for (let k = 0; k < P_MAX; k += 1) {
      if (pLife[k] <= 0) { pPos[k * 3 + 1] = -99; continue; }
      pLife[k] -= dt;
      pVel[k * 3 + 1] -= pGrav[k] * dt;
      pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt; pPos[k * 3 + 2] += pVel[k * 3 + 2] * dt;
      const f = 0.97 + 0.03 * Math.max(0, Math.min(1, pLife[k] * 1.4));
      pCol[k * 3] *= f; pCol[k * 3 + 1] *= f; pCol[k * 3 + 2] *= f;
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
  };

  // ── animation helpers ─────────────────────────────────────────────────────────────────────────────────────────
  const tweens = [];
  const tween = (dur, fn, ease0 = ease.inOut) => new Promise((resolve) => {
    if (reduced) { fn(1); resolve(); return; }
    tweens.push({ t: 0, dur, fn, ease: ease0, resolve });
    requestRender();
  });
  let busy = false;
  let playToken = 0;
  async function walkTo(x) {
    const from = owl.position.x;
    if (Math.abs(from - x) < 0.01) return;
    const dur = Math.min(0.9, 0.25 + Math.abs(from - x) * 0.18);
    await tween(dur, (k) => {
      owl.position.x = lerp(from, x, k);
      body.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.12; // little hops
      owl.rotation.y = Math.sign(x - from) * 0.5 * Math.sin(k * Math.PI);
    });
    body.position.y = 0;
    owl.rotation.y = 0;
  }
  const flap = (dur = 0.4) => tween(dur, (k) => { const a = Math.sin(k * Math.PI * 4) * 0.5; wingL.rotation.z = a; wingR.rotation.z = -a; });
  const itemPos = () => item.group.position.clone().add(new THREE.Vector3(0, 0.2, 0));
  async function moveItem(to, dur = 0.5, arc = 0.6) {
    const from = item.group.position.clone();
    await tween(dur, (k) => {
      item.group.position.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * arc, lerp(from.z, to.z, k));
    });
  }
  const ovenMouth = new THREE.Vector3(OVEN.x, 0.95, OVEN.z + 0.2);
  const work = new THREE.Vector3(WORK.x, WORK.y, WORK.z);

  // One step, shown. `fail` makes it the step done too soon: the bake comes out flat and smoky.
  async function act(pic, fail) {
    const station = STATION[pic] || "counter";
    await walkTo(SPOT[station]);
    if (pic === "mix" || pic === "wash") {
      await Promise.all([
        tween(0.9, (k) => { spoon.rotation.y = k * Math.PI * 6; }),
        flap(0.9),
      ]);
      burst(new THREE.Vector3(SPOT.bowl, 1.5, 0.5), { n: 26, color: [0xfff6e6, 0xf1dcb0], speed: 0.6, up: 0.8, grav: 0.8, life: 1 });
      if (item.group.userData.look === "raw") await tween(0.3, (k) => item.group.scale.setScalar(lerp(0.55, 0.75, k)), ease.back);
    } else if (pic === "heat") {
      ovenTarget = 1.6;
      await flap(0.5);
      burst(new THREE.Vector3(OVEN.x, 1.5, OVEN.z + 0.7), { n: 16, color: 0xffb84d, speed: 0.3, up: 0.6, grav: -0.2, life: 1.2 });
    } else if (pic === "bake" || pic === "flip") {
      await walkTo(SPOT.counter);
      await flap(0.3);
      await moveItem(ovenMouth, 0.6, 0.5);
      item.group.visible = false;
      await tween(0.6, (k) => { glowMat.emissiveIntensity = lerp(ovenHeat, ovenHeat + 1.2, Math.sin(k * Math.PI)); });
      setLook(fail ? "flat" : "baked");
      item.group.visible = true;
      await moveItem(work, 0.6, 0.5);
    } else if (pic === "cool" || pic === "shelf") {
      await moveItem(new THREE.Vector3(-2.7, 1.08, 0.1), 0.6, 0.5);
      burst(new THREE.Vector3(-2.7, 1.3, 0.1), { n: 12, color: 0xffffff, speed: 0.2, up: 0.5, grav: -0.3, life: 1.1 });
      await moveItem(work, 0.5, 0.4);
    } else {
      // shaping steps happen on the counter
      await Promise.all([
        tween(0.5, (k) => { const s = 1 + Math.sin(k * Math.PI * 3) * 0.12; item.group.scale.set(item.group.scale.x, Math.max(0.3, (item.group.userData.look === "raw" ? 0.75 : 1) / s), item.group.scale.z); }),
        tween(0.5, (k) => { body.rotation.x = Math.sin(k * Math.PI) * 0.25; }),
      ]);
      body.rotation.x = 0;
      if (pic === "top") burst(itemPos(), { n: 30, color: [0xc85a38, 0x1fa6a2, 0xf2c15b, 0xfffdf8], speed: 0.4, up: 0.8, grav: 2.2, life: 0.9 });
      else burst(itemPos(), { n: 14, color: 0xfff6e6, speed: 0.5, up: 0.5, grav: 1, life: 0.7 });
      if (SHAPES.has(pic) && item.group.userData.look === "raw") await tween(0.3, (k) => item.group.scale.setScalar(lerp(0.75, 1, k)), ease.back).then(() => setLook("shaped"));
    }
    if (fail && pic !== "bake" && pic !== "flip") setLook("flat");
    if (fail) {
      burst(itemPos(), { n: 40, color: [0x6b5a4e, 0x8e9aa3], speed: 0.4, up: 0.9, grav: -0.4, life: 1.6 });
      await tween(0.6, (k) => { head.rotation.z = Math.sin(k * Math.PI * 2) * 0.2; sleepy = lerp(sleepy, 0.9, k); setLids(sleepy); });
      head.rotation.z = 0;
    }
  }

  // Play what the rules decided. Resolves when the motion is over (at once with reduced motion).
  async function play(ev) {
    if (!ev || !item) return;
    const token = ++playToken;
    busy = true;
    try {
      if (ev.type === "confused") {
        await walkTo(SPOT.counter);
        burst(new THREE.Vector3(owl.position.x, 2.6, owl.position.z + 0.3), { n: 18, color: 0xf2c15b, speed: 0.3, up: 0.6, grav: 0.2, life: 1 });
        await tween(0.9, (k) => { head.rotation.z = Math.sin(k * Math.PI * 2) * 0.32; });
        head.rotation.z = 0;
        return;
      }
      setLook("raw");
      item.group.position.copy(work);
      item.group.visible = true;
      sleepy = 0.15; setLids(sleepy); // awake and listening
      const acts = ev.acts || [];
      for (let i = 0; i < acts.length; i += 1) {
        if (token !== playToken) return;
        const slot = acts[i];
        const fail = ev.type === "broken" && i === ev.at;
        // two steps at once: the oven heats by itself while Mabel does the other step
        const together = slot.length > 1;
        if (together) burst(new THREE.Vector3(owl.position.x, 2.4, owl.position.z), { n: 20, color: [0x1fa6a2, 0xf2c15b], speed: 0.5, up: 0.7, grav: 0.4, life: 1 });
        const solo = slot.filter((p) => p !== "heat");
        if (slot.includes("heat")) { ovenTarget = 1.6; if (!solo.length) await act("heat", fail); }
        for (const p of solo) { if (token !== playToken) return; await act(p, fail); }
        if (fail) return;
      }
      if (ev.type === "bake") {
        burst(itemPos(), { n: 60, color: [0xf2c15b, 0xfff1c8], speed: 0.9, up: 1.6, grav: 1.6, life: 1.2 });
        await tween(0.5, (k) => { body.rotation.z = Math.sin(k * Math.PI * 2) * 0.15; });
        body.rotation.z = 0;
        const slotIndex = Math.min(11, shown);
        const target = shelfLoaves[slotIndex]?.getWorldPosition(new THREE.Vector3()) || new THREE.Vector3(shelfX, shelfY[0] + 0.2, backZ + 0.32);
        await walkTo(SPOT.shelf);
        await moveItem(target, 0.8, 0.9);
        item.group.visible = false;
        applyShelf();
        sleepy = 0.55; setLids(sleepy);
        await walkTo(SPOT.counter);
      }
    } finally {
      if (token === playToken) { busy = false; ovenTarget = 0.4; }
      requestRender();
    }
  }

  let shelfCount = 0;
  let shown = 0;
  function applyShelf() {
    shown = shelfCount;
    shelfLoaves.forEach((m, i) => { m.visible = i < shown; });
    requestRender();
  }
  // A new count shows at once, except while a bake is flying to the shelf (play() shows it when it lands).
  function setShelf(n) { shelfCount = n; if (!busy || n < shown) applyShelf(); }
  function setLamps(n) {
    lamps.forEach((m, i) => {
      m.material.emissiveIntensity = i < n ? 1.6 : 0;
      m.material.color.setHex(i < n ? 0xffe2a8 : 0x3a4b5c);
    });
    requestRender();
  }
  function setMoon(frac) { moonFrac = Math.max(0, Math.min(1, frac)); requestRender(); }

  // ── camera framing for wide and narrow screens ───────────────────────────────────────────────────────────────
  let width = 0, height = 0;
  function resize() {
    const w = Math.max(280, container.clientWidth || 360);
    const h = Math.max(200, container.clientHeight || 240);
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = camera.aspect < 1.1;
    camera.fov = narrow ? 60 : 44;
    camera.position.set(-0.2, narrow ? 3.4 : 2.7, narrow ? 8.4 : 6.6);
    camera.lookAt(-0.2, 1.35, -0.6);
    camera.updateProjectionMatrix();
    requestRender();
  }
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => resize()) : null;
  ro?.observe(container);

  // ── frame loop: runs while visible; with reduced motion it draws only when something changed ─────────────────
  let raf = 0, last = performance.now(), visible = true, disposed = false, idle = !reduced;
  let slowFrames = 0, sampled = 0, stepped = false;
  function requestRender() { if (!raf && visible && !disposed) raf = requestAnimationFrame(frame); }
  resize(); // after raf and requestRender exist: the first resize asks for a frame
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting) && !document.hidden; if (visible) requestRender(); }) : null;
  io?.observe(canvas);
  const onVis = () => { visible = !document.hidden; if (visible) { last = performance.now(); requestRender(); } };
  document.addEventListener("visibilitychange", onVis);
  const onLost = (e) => { e.preventDefault(); onFallback?.("WebGL context lost"); };
  canvas.addEventListener("webglcontextlost", onLost);

  function frame(now) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    if (!reduced && !stepped && sampled < 90) {
      sampled += 1;
      if (dt > 0.024) slowFrames += 1;
      if (sampled === 90 && slowFrames > 40) {
        stepped = true;
        renderer.shadowMap.enabled = false;
        key.castShadow = false;
        pixelRatio = 1;
        renderer.setPixelRatio(1);
        width = 0; resize();
        idle = false;
      }
    }
    for (let i = tweens.length - 1; i >= 0; i -= 1) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.ease(k));
      if (k >= 1) { tweens.splice(i, 1); tw.resolve(); }
    }
    // the moon follows orders finished (a gentle arc across the window), eased toward its place
    const mx = win.x - 1.2 + moonFrac * 2.4, my = win.y + 0.25 + Math.sin(moonFrac * Math.PI) * 0.4;
    if (reduced || moonShown < 0) { moon.position.x = mx; moon.position.y = my; moonShown = 1; }
    else { moon.position.x += (mx - moon.position.x) * Math.min(1, dt * 2); moon.position.y += (my - moon.position.y) * Math.min(1, dt * 2); }
    moonHalo.position.set(moon.position.x, moon.position.y, moon.position.z - 0.01);
    ovenHeat += (ovenTarget - ovenHeat) * (reduced ? 1 : Math.min(1, dt * 2));
    if (!busy || !tweens.length) glowMat.emissiveIntensity = ovenHeat;
    ovenLight.intensity = 0.4 + ovenHeat * 1.1;
    if (idle) {
      // sleepy breathing and a slow blink, only when the student allows motion
      if (!busy) {
        body.scale.y = 1 + Math.sin(t * 1.4) * 0.015;
        const blink = (t % 5.5) < 0.18 ? 1 : sleepy;
        setLids(blink);
        head.rotation.y = Math.sin(t * 0.4) * 0.12;
      }
      pendant.intensity = 1.15 + Math.sin(t * 2.3) * 0.03;
    }
    stepParticles(dt);
    renderer.render(scene, camera);
    const moving = tweens.length > 0 || pLife.some((x) => x > 0) || Math.abs(ovenTarget - ovenHeat) > 0.01 || Math.abs(moon.position.x - mx) > 0.002;
    if (visible && (idle || moving)) raf = requestAnimationFrame(frame);
  }
  requestRender();

  function dispose() {
    if (disposed) return;
    disposed = true;
    playToken += 1;
    cancelAnimationFrame(raf);
    ro?.disconnect();
    io?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    canvas.removeEventListener("webglcontextlost", onLost);
    tweens.splice(0).forEach((tw) => tw.resolve());
    scene.traverse((o) => {
      if (o.geometry && !disposables.includes(o.geometry)) o.geometry.dispose?.();
      if (o.material && !disposables.includes(o.material)) o.material.dispose?.();
    });
    disposables.forEach((d) => d.dispose?.());
    renderer.dispose();
    renderer.forceContextLoss?.();
    canvas.remove();
  }

  return {
    ok: true,
    setOrder, setLamps, setShelf, setMoon, play, resize, dispose,
    get disposed() { return disposed; },
    get item() { return itemType; },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, stepped, pixelRatio }),
  };
}
