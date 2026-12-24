// Lantern Harbor: the 3D harbor at dusk. It only SHOWS what lantern-harbor-logic.js decided: it never judges a call.
// Uses the repo's one self-hosted Three.js (/assets/vendor/three-0.160.0, MIT). Every model, texture and particle is
// built here from primitives at run time (see lantern-harbor-ASSETS.md): no downloaded art, no network requests.
//
// Chromebook budget: pixel ratio <= 1.5, one shadow-casting light, a 48x48 water grid, a pooled 260-point particle
// system, and an automatic step-down (no shadows, pixel ratio 1, still water) when frames run slow. Rendering stops
// while the page is hidden or the canvas is off screen, and dispose() frees every geometry, material and texture and
// releases the WebGL context.

import { loadThree as loadVendorThree } from "../platform/vendor-loader.js";

let threePromise = null;
export const loadThree = () => (threePromise ||= Promise.resolve().then(loadVendorThree).catch(() => null));

export const COLORS = { red: 0xd9483b, blue: 0x2f6db5, yellow: 0xf2c15b, green: 0x3c9a5a };
const PAL = {
  navy: 0x17324d, navyDeep: 0x0c1d2e, teal: 0x1fa6a2, water: 0x16707a, paper: 0xf7f4ec, amber: 0xf2c15b,
  amberDeep: 0xe0962c, wood: 0x8a5a3b, woodDark: 0x5e3b26, stone: 0x8e9aa3, stoneDark: 0x6c7880, grass: 0x2f6b4c,
  white: 0xfffdf8, coral: 0xc85a38,
};

// Where each place keeps its things: [x, z, y]. Room matches PLACE_ROOM in the rules.
const SLOTS = {
  water: [[-0.5, 0.7, 0], [1.0, 1.1, 0], [2.4, 0.6, 0], [0.3, -0.7, 0], [1.7, -0.9, 0], [2.0, 2.2, 0]],
  dock: [[-5.6, -1.0, 0.42], [-4.4, -1.0, 0.42], [-3.2, -1.0, 0.42], [-2.0, -1.0, 0.42]],
  bridge: [[0.8, -2.5, 0], [1.95, -2.2, 0], [3.1, -2.5, 0], [1.95, -2.8, 0]],
  rock: [[3.9, 1.9, 0], [5.2, 2.5, 0], [6.1, 0.6, 0], [4.4, 0.1, 0]],
  rocks: [[-4.6, 2.4, 0], [-3.6, 2.5, 0], [-2.6, 2.4, 0], [-1.6, 2.5, 0]],
};
const LIGHTHOUSE = { x: 5.4, z: -4.6, h: 5.6 };
const CRANE = { x: -0.4, z: 4.9 };

const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
const lerp = (a, b, t) => a + (b - a) * t;

export async function mountHarbor(container, { reduced = false, onFallback } = {}) {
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
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "lh-canvas";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x2a3e52, 0.018);
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);

  // ── light: dusk key from the low sun, cool sky fill, warm lighthouse ─────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0x9cc3d6, 0x223344, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc98a, 2.1);
  sun.position.set(-9, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6fb8d8, 0.6);
  rim.position.set(8, 6, -10);
  scene.add(rim);

  // ── sky dome: navy overhead to a warm dusk band at the horizon ───────────────────────────────────────────────
  const skyMat = keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x10243a) }, mid: { value: new THREE.Color(0x2c5878) }, low: { value: new THREE.Color(0xf0a868) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.7, h)) : mix(low, mid, smoothstep(-0.05, 0.18, h)); gl_FragColor = vec4(c, 1.0); }",
  }));
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(60, 24, 16)), skyMat);
  scene.add(sky);
  // first stars
  {
    const n = 140, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const a = (i * 2.399) % (Math.PI * 2), y = 0.35 + ((i * 0.618) % 1) * 0.6;
      const r = Math.sqrt(1 - y * y) * 55;
      pos.set([Math.cos(a) * r, y * 55, Math.sin(a) * r - 5], i * 3);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, keep(new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.22, fog: false, transparent: true, opacity: 0.8 }))));
  }

  // ── water ──────────────────────────────────────────────────────────────────────────────────────────────────
  const waterGeo = keep(new THREE.PlaneGeometry(44, 34, 48, 48));
  waterGeo.rotateX(-Math.PI / 2);
  const waterBase = Float32Array.from(waterGeo.attributes.position.array);
  const waterMat = keep(new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.32, metalness: 0.15, flatShading: true }));
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -0.05;
  water.receiveShadow = true;
  scene.add(water);
  let stillWater = reduced;
  const waveAt = (x, z, t) => Math.sin(x * 0.7 + t * 0.9) * 0.06 + Math.cos(z * 0.9 + t * 0.7) * 0.05;

  // ── shared materials ───────────────────────────────────────────────────────────────────────────────────────
  const mat = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, flatShading: true, ...extra }));
  const M = {
    wood: mat(PAL.wood), woodDark: mat(PAL.woodDark), stone: mat(PAL.stone), stoneDark: mat(PAL.stoneDark),
    grass: mat(PAL.grass), white: mat(PAL.white), navy: mat(PAL.navy), paper: mat(PAL.paper), amber: mat(PAL.amber),
    sail: mat(PAL.paper, { side: THREE.DoubleSide }), beak: mat(PAL.amberDeep), eye: mat(0x111a24),
    glass: mat(0xfff1c8, { emissive: 0xffc46b, emissiveIntensity: 0.3 }),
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

  // ── the harbor set: shore, dock, bridge, rocks, lighthouse, lantern string ───────────────────────────────────
  const set = new THREE.Group();
  scene.add(set);
  // far shore hills
  [[-14, -13, 5, 3.2], [-6, -15, 7, 4.4], [5, -15, 6, 3.6], [14, -12, 5, 3]].forEach(([x, z, r, h]) => add(set, geo(new THREE.ConeGeometry(r, h, 7)), M.grass, (m) => { m.position.set(x, h / 2 - 0.3, z); m.castShadow = false; }));
  // lighthouse island
  add(set, geo(new THREE.CylinderGeometry(2.2, 2.8, 0.8, 9)), M.stoneDark, (m) => m.position.set(LIGHTHOUSE.x, 0.15, LIGHTHOUSE.z));
  const towerStripe = [M.white, M.navy];
  for (let i = 0; i < 5; i += 1) {
    const r0 = 0.95 - i * 0.09, r1 = 0.95 - (i + 1) * 0.09;
    add(set, geo(new THREE.CylinderGeometry(r1, r0, 1, 12)), towerStripe[i % 2], (m) => m.position.set(LIGHTHOUSE.x, 1.05 + i, LIGHTHOUSE.z));
  }
  add(set, geo(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 12)), M.navy, (m) => m.position.set(LIGHTHOUSE.x, LIGHTHOUSE.h, LIGHTHOUSE.z));
  const lampMat = keep(new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffb84d, emissiveIntensity: 0.4, roughness: 0.3 }));
  const lamp = add(set, geo(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 12)), lampMat, (m) => m.position.set(LIGHTHOUSE.x, LIGHTHOUSE.h + 0.42, LIGHTHOUSE.z));
  add(set, geo(new THREE.ConeGeometry(0.66, 0.6, 12)), M.navy, (m) => m.position.set(LIGHTHOUSE.x, LIGHTHOUSE.h + 1.06, LIGHTHOUSE.z));
  const lampLight = new THREE.PointLight(0xffb84d, 2, 9, 2);
  lampLight.position.set(LIGHTHOUSE.x, LIGHTHOUSE.h + 0.45, LIGHTHOUSE.z);
  scene.add(lampLight);
  const LAMP_TOP = new THREE.Vector3(LIGHTHOUSE.x, LIGHTHOUSE.h + 0.45, LIGHTHOUSE.z);
  // dock
  add(set, geo(new THREE.BoxGeometry(5.2, 0.18, 1.6)), M.wood, (m) => m.position.set(-3.8, 0.3, -1.0));
  for (let i = 0; i < 6; i += 1) add(set, geo(new THREE.BoxGeometry(0.06, 0.02, 1.6)), M.woodDark, (m) => m.position.set(-6.0 + i * 0.9, 0.4, -1.0));
  [[-6.2, -1.7], [-6.2, -0.3], [-1.4, -1.7], [-1.4, -0.3], [-3.8, -1.7], [-3.8, -0.3]].forEach(([x, z]) => add(set, geo(new THREE.CylinderGeometry(0.12, 0.14, 1.2, 7)), M.woodDark, (m) => m.position.set(x, 0.0, z)));
  // stone bridge with an arch the things float under
  {
    const shape = new THREE.Shape();
    shape.moveTo(-2.6, 0); shape.lineTo(-2.6, 2.2); shape.lineTo(2.6, 2.2); shape.lineTo(2.6, 0); shape.lineTo(2.0, 0);
    shape.absarc(0, 0, 2.0, 0, Math.PI, false); shape.lineTo(-2.6, 0);
    const g = geo(new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: false, curveSegments: 14 }));
    add(set, g, M.stone, (m) => m.position.set(1.95, -0.25, -3.0));
    add(set, geo(new THREE.BoxGeometry(5.6, 0.18, 1.2)), M.stoneDark, (m) => m.position.set(1.95, 2.02, -2.5));
  }
  // the rock, and the pair of rocks
  const rockGeo = geo(new THREE.DodecahedronGeometry(1, 0));
  add(set, rockGeo, M.stone, (m) => { m.position.set(4.9, 0.4, 1.2); m.scale.set(0.95, 0.9, 0.85); m.rotation.set(0.3, 0.6, 0); });
  add(set, rockGeo, M.stone, (m) => { m.position.set(-5.6, 0.3, 2.4); m.scale.set(0.7, 0.75, 0.7); m.rotation.set(0.5, 0.2, 0.3); });
  add(set, rockGeo, M.stone, (m) => { m.position.set(-0.6, 0.3, 2.5); m.scale.set(0.7, 0.8, 0.7); m.rotation.set(0.1, 1.1, 0.4); });
  let showRocks = { rock: true, rocks: true, bridge: true, dock: true };
  // the festival lantern string: 12 lanterns from the bridge to the lighthouse
  const lanterns = [];
  {
    const a = new THREE.Vector3(-1.2, 2.3, -2.5), b = new THREE.Vector3(LIGHTHOUSE.x - 0.6, LIGHTHOUSE.h - 0.6, LIGHTHOUSE.z + 0.2);
    const lg = geo(new THREE.SphereGeometry(0.13, 10, 8));
    for (let i = 0; i < 12; i += 1) {
      const t = (i + 0.5) / 12;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * 0.9;
      const m = keep(new THREE.MeshStandardMaterial({ color: 0x3a3226, emissive: 0xffb84d, emissiveIntensity: 0, roughness: 0.4 }));
      const mesh = new THREE.Mesh(lg, m);
      mesh.position.copy(p);
      scene.add(mesh);
      lanterns.push(mesh);
    }
    const pts = [];
    for (let i = 0; i <= 24; i += 1) { const t = i / 24; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.9; pts.push(p); }
    const lineGeo = geo(new THREE.BufferGeometry().setFromPoints(pts));
    scene.add(new THREE.Line(lineGeo, keep(new THREE.LineBasicMaterial({ color: 0x2a2018 }))));
  }

  // ── Pip's crane boat ───────────────────────────────────────────────────────────────────────────────────────
  const crane = new THREE.Group();
  crane.position.set(CRANE.x, 0, CRANE.z);
  scene.add(crane);
  add(crane, geo(new THREE.BoxGeometry(2.4, 0.5, 1.1)), M.navy, (m) => m.position.y = 0.15);
  add(crane, geo(new THREE.BoxGeometry(2.5, 0.08, 1.2)), M.amber, (m) => m.position.y = 0.42);
  add(crane, geo(new THREE.BoxGeometry(0.8, 0.6, 0.7)), M.paper, (m) => m.position.set(-0.6, 0.75, 0));
  add(crane, geo(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8)), M.amber, (m) => m.position.set(0.5, 1.7, 0));
  const arm = new THREE.Group();
  arm.position.set(0.5, 2.95, 0);
  crane.add(arm);
  add(arm, geo(new THREE.BoxGeometry(0.14, 0.14, 3.4)), M.amber, (m) => { m.position.set(0, 0, -1.6); });
  // Pip: a small round captain in the cabin window
  const pip = new THREE.Group();
  pip.position.set(-0.6, 1.25, 0.1);
  crane.add(pip);
  add(pip, geo(new THREE.SphereGeometry(0.28, 14, 10)), mat(PAL.teal), () => {});
  add(pip, geo(new THREE.CylinderGeometry(0.2, 0.26, 0.12, 12)), M.navy, (m) => m.position.y = 0.26);
  add(pip, geo(new THREE.SphereGeometry(0.05, 8, 6)), M.eye, (m) => m.position.set(-0.1, 0.06, 0.25));
  add(pip, geo(new THREE.SphereGeometry(0.05, 8, 6)), M.eye, (m) => m.position.set(0.1, 0.06, 0.25));
  const hook = add(scene, geo(new THREE.TorusGeometry(0.14, 0.04, 6, 12, Math.PI * 1.4)), M.stoneDark, (m) => m.rotation.z = Math.PI * 0.8);
  const cableMat = keep(new THREE.LineBasicMaterial({ color: 0x1b1b1b }));
  const cableGeo = geo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]));
  const cable = new THREE.Line(cableGeo, cableMat);
  scene.add(cable);
  const armTip = new THREE.Vector3();
  const hookHome = () => { arm.updateWorldMatrix(true, false); armTip.set(0, 0, -3.25).applyMatrix4(arm.matrixWorld); return armTip.clone().add(new THREE.Vector3(0, -0.9, 0)); };
  hook.position.copy(hookHome());

  // ── the lighthouse beam that marks the wish ──────────────────────────────────────────────────────────────────
  const beamMat = keep(new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  const beamGeo = geo(new THREE.ConeGeometry(0.75, 1, 20, 1, true));
  beamGeo.translate(0, -0.5, 0);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  scene.add(beam);
  const ringMat = keep(new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  const ring = new THREE.Mesh(geo(new THREE.RingGeometry(0.62, 0.74, 32)), ringMat);
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
  const spot = new THREE.SpotLight(0xffd59a, 6, 18, 0.16, 0.5, 1.4);
  spot.position.copy(LAMP_TOP);
  scene.add(spot, spot.target);

  // ── particles: one pooled additive point cloud for sparks, splashes and fizzles ──────────────────────────────
  const P_MAX = 260;
  const pPos = new Float32Array(P_MAX * 3), pCol = new Float32Array(P_MAX * 3);
  const pVel = new Float32Array(P_MAX * 3), pLife = new Float32Array(P_MAX), pGrav = new Float32Array(P_MAX);
  const pGeo = geo(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  { const g = dot.getContext("2d"); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const dotTex = keep(new THREE.CanvasTexture(dot));
  const pMat = keep(new THREE.PointsMaterial({ size: 0.22, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);
  let pNext = 0;
  pLife.fill(0);
  const burst = (at, { n = 40, color = 0xffc46b, speed = 2.4, up = 1.5, grav = 3, life = 1.1 } = {}) => {
    if (reduced) return;
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i += 1) {
      const k = pNext; pNext = (pNext + 1) % P_MAX;
      const a = Math.random() * Math.PI * 2, e = Math.random() * 0.9;
      pPos.set([at.x, at.y, at.z], k * 3);
      pVel.set([Math.cos(a) * speed * (0.4 + Math.random() * 0.6), up * (0.6 + Math.random()) + e, Math.sin(a) * speed * (0.4 + Math.random() * 0.6)], k * 3);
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
      const f = Math.max(0, Math.min(1, pLife[k] * 1.4));
      pCol[k * 3] *= 0.985 + 0.015 * f; pCol[k * 3 + 1] *= 0.985 + 0.015 * f; pCol[k * 3 + 2] *= 0.985 + 0.015 * f;
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;
  };

  // ── things: one small model per kind, coloured, sized, with an optional flag or stripes ───────────────────────
  const thingGeo = {
    hull: (() => { const s = new THREE.Shape(); s.moveTo(-0.55, 0.12); s.lineTo(0.42, 0.12); s.lineTo(0.62, 0.32); s.lineTo(-0.62, 0.32); s.lineTo(-0.55, 0.12); s.lineTo(-0.48, 0); s.lineTo(0.38, 0); s.lineTo(0.42, 0.12); const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); g.translate(0, 0, -0.21); return geo(g); })(),
    mast: geo(new THREE.CylinderGeometry(0.025, 0.03, 0.8, 6)),
    sail: (() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0.36, 0, 0, 1.06, 0, 0.42, 0.4, 0]), 3)); g.computeVertexNormals(); return geo(g); })(),
    body: geo(new THREE.SphereGeometry(0.32, 16, 12)),
    tail: geo(new THREE.ConeGeometry(0.2, 0.3, 4)),
    head: geo(new THREE.SphereGeometry(0.17, 14, 10)),
    beak: geo(new THREE.ConeGeometry(0.06, 0.16, 6)),
    eye: geo(new THREE.SphereGeometry(0.03, 6, 5)),
    ball: geo(new THREE.IcosahedronGeometry(0.3, 2)),
    star: (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i += 1) { const r = i % 2 ? 0.15 : 0.36; const a = Math.PI / 2 + (i * Math.PI) / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); g.translate(0, 0, -0.06); return geo(g); })(),
    pole: geo(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 5)),
    flag: (() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0.5, 0, 0, 0.3, 0, 0.26, 0.4, 0]), 3)); g.computeVertexNormals(); return geo(g); })(),
    stripe: geo(new THREE.TorusGeometry(0.33, 0.035, 6, 20)),
    float: geo(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 12)),
  };
  const colorMat = {};
  Object.entries(COLORS).forEach(([k, c]) => { colorMat[k] = mat(c); });
  const flagMat = mat(PAL.white, { side: THREE.DoubleSide });

  function buildThing(t) {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const cm = colorMat[t.color];
    const glowables = [];
    const part = (geometry, material, setup) => { const m = add(body, geometry, material, setup); if (material === cm) glowables.push(m); return m; };
    let stripeAt = [];
    if (t.kind === "boat") {
      part(thingGeo.hull, cm);
      part(thingGeo.mast, M.woodDark, (m) => m.position.set(0, 0.7, 0));
      part(thingGeo.sail, M.sail, (m) => m.position.set(0.02, 0, 0));
      stripeAt = [[0, 0.22, 0, Math.PI / 2, 0, 1.25, 0.5]];
    } else if (t.kind === "fish") {
      part(thingGeo.body, cm, (m) => { m.scale.set(1.25, 0.72, 0.55); m.position.y = 0.3; });
      part(thingGeo.tail, cm, (m) => { m.rotation.z = Math.PI / 2; m.position.set(-0.46, 0.3, 0); m.scale.set(1, 1, 0.5); });
      part(thingGeo.eye, M.eye, (m) => m.position.set(0.3, 0.36, 0.13));
      part(thingGeo.eye, M.eye, (m) => m.position.set(0.3, 0.36, -0.13));
      stripeAt = [[0.08, 0.3, 0, 0, Math.PI / 2, 0.72, 0.6], [-0.14, 0.3, 0, 0, Math.PI / 2, 0.66, 0.55]];
    } else if (t.kind === "duck") {
      part(thingGeo.body, cm, (m) => { m.scale.set(1.1, 0.8, 0.9); m.position.y = 0.24; });
      part(thingGeo.head, cm, (m) => m.position.set(0.24, 0.58, 0));
      part(thingGeo.beak, M.beak, (m) => { m.rotation.z = -Math.PI / 2; m.position.set(0.44, 0.56, 0); });
      part(thingGeo.eye, M.eye, (m) => m.position.set(0.33, 0.64, 0.1));
      part(thingGeo.eye, M.eye, (m) => m.position.set(0.33, 0.64, -0.1));
      stripeAt = [[0, 0.24, 0, Math.PI / 2, 0, 1.05, 0.85]];
    } else if (t.kind === "ball") {
      part(thingGeo.ball, cm, (m) => m.position.y = 0.3);
      stripeAt = [[0, 0.3, 0, Math.PI / 2, 0, 0.92, 0.92], [0, 0.3, 0, 0, 0, 0.92, 0.92]];
    } else {
      part(thingGeo.float, M.stoneDark, (m) => m.position.y = 0.04);
      part(thingGeo.star, cm, (m) => m.position.y = 0.48);
      stripeAt = [[0, 0.48, 0, 0, 0, 0.62, 0.62]];
    }
    if (t.mark === "flag") {
      const top = t.kind === "boat" ? 1.05 : t.kind === "duck" ? 0.72 : t.kind === "star" ? 0.84 : 0.55;
      part(thingGeo.pole, M.woodDark, (m) => m.position.set(-0.12, top + 0.2, 0));
      part(thingGeo.flag, flagMat, (m) => m.position.set(-0.12, top - 0.05, 0));
    } else if (t.mark === "stripes") {
      stripeAt.forEach(([x, y, z, rx, ry, sx, sy]) => part(thingGeo.stripe, M.white, (m) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.scale.set(sx, sy, 1); }));
    }
    const s = t.size === "small" ? 0.62 : 1.05;
    body.scale.setScalar(s);
    const slot = SLOTS[t.place]?.[t.slot] || SLOTS.water[0];
    g.position.set(slot[0], slot[1] === undefined ? 0 : slot[2], slot[1]);
    g.userData = { id: t.id, baseY: slot[2], phase: (t.slot + 1) * 1.7 + t.id.length, glowables, scale: 1, place: t.place, floats: slot[2] === 0 };
    g.rotation.y = -0.5 + ((t.slot * 37) % 10) / 10;
    return g;
  }

  // ── state the frame loop animates ────────────────────────────────────────────────────────────────────────────
  let items = new Map(); // id -> group
  let itemsGroup = new THREE.Group();
  scene.add(itemsGroup);
  let wishId = null;
  let harborKey = "";
  const tweens = [];
  const tween = (dur, fn, ease0 = ease.inOut) => new Promise((resolve) => {
    if (reduced) { fn(1); resolve(); return; }
    tweens.push({ t: 0, dur, fn, ease: ease0, resolve });
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  let lit = 0;
  let fogTarget = 0.018;
  let lampTarget = 0.4;
  let busy = false;
  let carried = null; // the group riding the hook

  function setGlow(ids, tone) {
    const want = new Set(ids || []);
    items.forEach((grp, id) => {
      const on = want.has(id);
      grp.userData.glowables.forEach((m) => {
        if (!m.material.userData.cloned) { m.material = m.material.clone(); m.material.userData.cloned = true; keep(m.material); }
        m.material.emissive.setHex(on ? (tone === "amber" ? 0xb86a10 : 0x0f8a86) : 0x000000);
        m.material.emissiveIntensity = on ? 0.55 : 0;
      });
    });
    requestRender();
  }

  function setHarbor(harbor, wish, key) {
    if (key === harborKey) { if (wish !== wishId) { wishId = wish; aimBeam(); } return; }
    harborKey = key;
    wishId = wish;
    // clear the old things
    itemsGroup.traverse((o) => { if (o.material?.userData?.cloned) o.material.dispose(); });
    scene.remove(itemsGroup);
    itemsGroup = new THREE.Group();
    scene.add(itemsGroup);
    items = new Map();
    const places = new Set(harbor.map((t) => t.place));
    harbor.forEach((t, i) => {
      const g = buildThing(t);
      itemsGroup.add(g);
      items.set(t.id, g);
      if (!reduced) { g.scale.setScalar(0.001); setTimeout(() => tween(0.45, (k) => g.scale.setScalar(Math.max(0.001, k)), ease.back), 60 * i); }
    });
    showRocks = places;
    carried = null;
    hook.position.copy(hookHome());
    aimBeam();
    requestRender();
  }

  function aimBeam() {
    const g = items.get(wishId);
    beam.visible = ring.visible = Boolean(g);
    if (!g) return;
    const p = g.position.clone();
    const top = LAMP_TOP.clone();
    const len = top.distanceTo(p);
    beam.position.copy(top);
    beam.scale.set(1, len, 1);
    beam.lookAt(p);
    beam.rotateX(-Math.PI / 2); // the cone's tip sits at the lamp and its open end points at the lighted thing
    ring.position.set(p.x, (g.userData.baseY || 0) + 0.03, p.z);
    spot.target.position.copy(p);
  }

  function setLanterns(n) {
    lit = n;
    lanterns.forEach((m, i) => { m.material.emissiveIntensity = i < n ? 2.2 : 0; m.material.color.setHex(i < n ? 0xffe2a8 : 0x3a3226); });
    lampTarget = 0.4 + n * 0.22;
    requestRender();
  }
  function setFog(sparks) {
    fogTarget = [0.06, 0.042, 0.028, 0.018][Math.max(0, Math.min(3, sparks))];
    if (reduced) scene.fog.density = fogTarget;
    requestRender();
  }

  const posOf = (g) => new THREE.Vector3(g.position.x, (g.userData.baseY || 0) + 0.2, g.position.z);
  async function moveHook(to, dur) {
    const from = hook.position.clone();
    await tween(dur, (k) => hook.position.lerpVectors(from, to, k));
  }
  async function liftAndCarry(g, height) {
    carried = g;
    const from = g.position.clone();
    g.userData.ride = true;
    // anticipation: squash down before the lift
    await tween(0.14, (k) => { g.scale.set(1 + 0.12 * k, 1 - 0.18 * k, 1 + 0.12 * k); });
    await tween(0.5, (k) => {
      g.scale.set(1.12 - 0.12 * k, 0.82 + 0.18 * k, 1.12 - 0.12 * k);
      g.position.set(from.x, lerp(from.y, from.y + height, k), from.z);
      hook.position.set(from.x, g.position.y + 1.05, from.z);
    }, ease.back);
  }

  // Play what the rules decided. Resolves when the motion is over (at once with reduced motion).
  async function play(ev) {
    if (!ev || busy) return;
    busy = true;
    try {
      const home = hookHome();
      if (ev.type === "deliver") {
        const g = items.get(ev.ids[0]);
        if (!g) return;
        const at = posOf(g);
        await moveHook(new THREE.Vector3(at.x, at.y + 1.8, at.z), 0.6);
        await moveHook(new THREE.Vector3(at.x, at.y + 1.0, at.z), 0.25);
        await liftAndCarry(g, 2.0);
        const start = g.position.clone();
        const end = LAMP_TOP.clone().add(new THREE.Vector3(0, 0.9, 0));
        await tween(0.9, (k) => {
          g.position.set(lerp(start.x, end.x, k), lerp(start.y, end.y, k) + Math.sin(k * Math.PI) * 1.6, lerp(start.z, end.z, k));
          hook.position.set(g.position.x, g.position.y + 1.05, g.position.z);
        });
        await tween(0.3, (k) => g.scale.setScalar(Math.max(0.001, 1 - k)), ease.out);
        g.visible = false;
        burst(LAMP_TOP, { n: 70, color: 0xffc46b, speed: 2.6, up: 2.2, grav: 2.4, life: 1.3 });
        burst(LAMP_TOP, { n: 30, color: 0xfff1c8, speed: 1.2, up: 3.2, grav: 1.2, life: 1.6 });
        beam.visible = ring.visible = false;
        await moveHook(home, 0.7);
      } else if (ev.type === "wrong") {
        const g = items.get(ev.ids[0]);
        if (!g) return;
        const at = posOf(g);
        await moveHook(new THREE.Vector3(at.x, at.y + 1.8, at.z), 0.6);
        await moveHook(new THREE.Vector3(at.x, at.y + 1.0, at.z), 0.25);
        await liftAndCarry(g, 1.5);
        const base = g.position.clone();
        await tween(0.5, (k) => { g.position.x = base.x + Math.sin(k * Math.PI * 8) * 0.12 * (1 - k); g.rotation.z = Math.sin(k * Math.PI * 6) * 0.2; });
        burst(base.clone().add(new THREE.Vector3(0, 0.4, 0)), { n: 26, color: 0x9aa7b0, speed: 1.1, up: 0.6, grav: 1, life: 0.8 });
        await tween(0.35, (k) => { g.position.y = lerp(base.y, g.userData.baseY, k * k); }, (t) => t);
        g.rotation.z = 0;
        g.userData.ride = false;
        carried = null;
        burst(new THREE.Vector3(base.x, (g.userData.baseY || 0) + 0.1, base.z), { n: 46, color: 0x9fe6e2, speed: 1.8, up: 2.4, grav: 6, life: 0.9 });
        await moveHook(home, 0.6);
      } else if (ev.type === "many") {
        for (const id of ev.ids) {
          const g = items.get(id);
          if (!g) continue;
          const at = posOf(g);
          await moveHook(new THREE.Vector3(at.x, at.y + 1.6, at.z), 0.45);
          burst(at.clone().add(new THREE.Vector3(0, 0.2, 0)), { n: 14, color: 0x7fd6d2, speed: 0.9, up: 0.8, grav: 1.5, life: 0.7 });
          await tween(0.25, (k) => g.position.y = (g.userData.baseY || 0) + Math.sin(k * Math.PI) * 0.25);
        }
        await moveHook(home, 0.6);
      } else if (ev.type === "none" || ev.type === "order") {
        await tween(0.6, (k) => { crane.rotation.y = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k); });
      }
    } finally {
      busy = false;
      requestRender();
    }
  }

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
    camera.fov = narrow ? 58 : 42;
    camera.position.set(0, narrow ? 12.5 : 8.6, narrow ? 15.5 : 12.6);
    camera.lookAt(0.3, 0.6, -0.6);
    camera.updateProjectionMatrix();
    requestRender();
  }
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => resize()) : null;
  ro?.observe(container);

  // ── frame loop: runs while visible; with reduced motion it draws only when something changed ─────────────────
  let raf = 0, last = performance.now(), dirty = true, visible = true, disposed = false;
  let slowFrames = 0, sampled = 0, stepped = false;
  function requestRender() { dirty = true; if (!raf && visible && !disposed) raf = requestAnimationFrame(frame); }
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
    const animating = tweens.length > 0 || pLife.some((x) => x > 0) || !reduced;
    // performance step-down after 90 sampled frames
    if (!reduced && !stepped && sampled < 90) {
      sampled += 1;
      if (dt > 0.024) slowFrames += 1;
      if (sampled === 90 && slowFrames > 40) {
        stepped = true;
        renderer.shadowMap.enabled = false;
        sun.castShadow = false;
        pixelRatio = 1;
        renderer.setPixelRatio(1);
        width = 0; resize();
        stillWater = true;
      }
    }
    for (let i = tweens.length - 1; i >= 0; i -= 1) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.ease(k));
      if (k >= 1) { tweens.splice(i, 1); tw.resolve(); }
    }
    if (!stillWater) {
      const a = waterGeo.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) a[i + 1] = waterBase[i + 1] + waveAt(waterBase[i], waterBase[i + 2], t);
      waterGeo.attributes.position.needsUpdate = true;
      waterGeo.computeVertexNormals();
    }
    if (!reduced) {
      items.forEach((g) => {
        if (g.userData.ride || !g.visible) return;
        if (g.userData.floats) {
          g.position.y = waveAt(g.position.x, g.position.z, t) + 0.02;
          g.rotation.z = Math.sin(t * 1.1 + g.userData.phase) * 0.05;
        }
      });
      crane.position.y = waveAt(CRANE.x, CRANE.z, t);
      pip.rotation.z = Math.sin(t * 1.6) * 0.06;
      ringMat.opacity = 0.55 + Math.sin(t * 3) * 0.3;
      beamMat.opacity = 0.14 + Math.sin(t * 1.7) * 0.04;
      scene.fog.density += (fogTarget - scene.fog.density) * Math.min(1, dt * 1.5);
      lampMat.emissiveIntensity += (lampTarget - lampMat.emissiveIntensity) * Math.min(1, dt * 2);
      lampLight.intensity = 1.5 + lampMat.emissiveIntensity * 1.8;
      if (!busy && !carried) hook.position.lerp(hookHome().add(new THREE.Vector3(0, Math.sin(t * 1.3) * 0.05, 0)), 0.2);
      stepParticles(dt);
    } else {
      lampMat.emissiveIntensity = lampTarget;
      lampLight.intensity = 1.5 + lampTarget * 1.8;
    }
    // cable from the arm tip to the hook
    arm.updateWorldMatrix(true, false);
    armTip.set(0, 0, -3.25).applyMatrix4(arm.matrixWorld);
    const cp = cableGeo.attributes.position.array;
    cp.set([armTip.x, armTip.y, armTip.z, hook.position.x, hook.position.y + 0.12, hook.position.z]);
    cableGeo.attributes.position.needsUpdate = true;
    // aim the crane arm at the hook
    const dx = hook.position.x - (crane.position.x + 0.5), dz = hook.position.z - crane.position.z;
    arm.rotation.y = Math.atan2(-dx, -dz);
    renderer.render(scene, camera);
    dirty = false;
    if (visible && (animating || dirty)) raf = requestAnimationFrame(frame);
  }
  requestRender();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    ro?.disconnect();
    io?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    canvas.removeEventListener("webglcontextlost", onLost);
    tweens.splice(0).forEach((tw) => tw.resolve());
    scene.traverse((o) => { if (o.geometry && !disposables.includes(o.geometry)) o.geometry.dispose?.(); });
    disposables.forEach((d) => d.dispose?.());
    itemsGroup.traverse((o) => { if (o.material?.userData?.cloned) o.material.dispose(); });
    renderer.dispose();
    renderer.forceContextLoss?.();
    canvas.remove();
  }

  return {
    ok: true,
    setHarbor, setGlow, setLanterns, setFog, play, resize, dispose,
    get disposed() { return disposed; },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, stepped, pixelRatio }),
  };
}
