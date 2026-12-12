// Future Language Lab: the Word Garden as a lit 3D diorama. Opened on request ("View in 3D") so the three.js module
// (self-hosted, same-origin) only loads for students who ask for it. Drag or use the arrow keys to turn the garden,
// tap a flower to hear its word. The flat SVG garden and its text list stay on the page, so nothing depends on WebGL.
// Motion: gentle sway and the growth pop only when the student has not asked for calm motion.

import { loadThree } from "../platform/vendor-loader.js";

export const MAX_STAGE = 3;
export const PLANT_RADIUS = 2.3;

/** Where plant `i` of `n` stands on the garden ring, as [x, z]. One plant sits in the middle. */
export function plantSpot(i, n) {
  if (n <= 1) return [0, 0];
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * PLANT_RADIUS, Math.sin(a) * PLANT_RADIUS * 0.8];
}


function labelSprite(T, text) {
  const c = Object.assign(document.createElement("canvas"), { width: 256, height: 72 });
  const g = c.getContext("2d");
  g.fillStyle = "rgba(255,255,255,.94)";
  g.beginPath();
  g.roundRect(4, 8, 248, 56, 16);
  g.fill();
  g.fillStyle = "#17324d";
  g.font = "700 34px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 37, 230);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false }));
  s.scale.set(1.5, 0.42, 1);
  return s;
}

function buildPlant(T, stage) {
  const g = new T.Group();
  const std = (color, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
  const mound = new T.Mesh(new T.SphereGeometry(0.42, 20, 12), std("#8a5a2b", { roughness: 0.95 }));
  mound.scale.set(1, 0.42, 1);
  mound.castShadow = mound.receiveShadow = true;
  g.add(mound);
  if (stage < 1) return g;
  const h = [0, 0.7, 1.3, 1.75][stage];
  const stem = new T.Mesh(new T.CylinderGeometry(0.045, 0.07, h, 10), std("#2a7f56"));
  stem.position.y = h / 2;
  stem.castShadow = true;
  g.add(stem);
  for (const side of [-1, 1]) {
    const leaf = new T.Mesh(new T.SphereGeometry(0.2, 12, 8), std("#2a7f56"));
    leaf.scale.set(1.5, 0.3, 0.7);
    leaf.position.set(side * 0.26, h * 0.45, 0);
    leaf.rotation.z = side * -0.5;
    leaf.castShadow = true;
    g.add(leaf);
  }
  if (stage === 2) {
    const bud = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), std("#1fa6a2", { roughness: 0.3 }));
    bud.position.y = h + 0.1;
    bud.castShadow = true;
    g.add(bud);
  }
  if (stage >= 3) {
    for (let k = 0; k < 7; k++) {
      const petal = new T.Mesh(
        new T.SphereGeometry(0.22, 14, 10),
        std("#f2c15b", { roughness: 0.35 }),
      );
      const a = (k / 7) * Math.PI * 2;
      petal.scale.set(1, 0.35, 1.7);
      petal.position.set(Math.cos(a) * 0.3, h + 0.05, Math.sin(a) * 0.3);
      petal.rotation.y = -a;
      petal.rotation.z = 0.25;
      petal.castShadow = true;
      g.add(petal);
    }
    const eye = new T.Mesh(new T.SphereGeometry(0.17, 16, 12), std("#17324d", { roughness: 0.4 }));
    eye.position.y = h + 0.1;
    g.add(eye);
  }
  return g;
}

/**
 * Mounts the diorama into `host`. `plants` is [{ word, stage }]. Returns { dispose } or null when WebGL or the module
 * is unavailable (the caller keeps the flat garden). Stops itself when `host` leaves the page.
 */
let current = null;

export async function mountGarden3D(
  host,
  plants,
  { grown = [], calm = false, onPick = () => {}, label = "Word garden in 3D" } = {},
) {
  let T;
  try {
    T = await loadThree();
  } catch {
    return null;
  }
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "fl-garden3d-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "application");
  canvas.setAttribute(
    "aria-label",
    `${label}. Arrow keys turn the garden. Enter speaks the next word.`,
  );
  current?.dispose();
  host.replaceChildren(canvas);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 5.6, 9.4);
  camera.lookAt(0, 0.6, 0);
  scene.add(new T.HemisphereLight("#fffaf0", "#5a7a6a", 1.6));
  const sun = new T.DirectionalLight("#fff3d6", 2.2);
  sun.position.set(4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 });
  scene.add(sun);

  const world = new T.Group();
  scene.add(world);
  const ground = new T.Mesh(
    new T.CylinderGeometry(4.3, 4.5, 0.6, 48),
    new T.MeshStandardMaterial({ color: "#5fae7a", roughness: 0.9 }),
  );
  ground.position.y = -0.3;
  ground.receiveShadow = true;
  world.add(ground);
  const rim = new T.Mesh(
    new T.CylinderGeometry(4.55, 4.55, 0.5, 48, 1, true),
    new T.MeshStandardMaterial({ color: "#8a5a2b", roughness: 1 }),
  );
  rim.position.y = -0.55;
  world.add(rim);

  const pickables = [];
  const growing = [];
  plants.forEach((p, i) => {
    const [x, z] = plantSpot(i, plants.length);
    const plant = buildPlant(T, Math.max(0, Math.min(MAX_STAGE, p.stage || 0)));
    plant.position.set(x, 0, z);
    plant.scale.setScalar(1.3);
    plant.userData = { word: p.word, phase: i * 1.3 };
    world.add(plant);
    const tag = labelSprite(T, p.word);
    tag.position.set(x, [1.0, 1.7, 2.3, 2.75][Math.max(0, Math.min(MAX_STAGE, p.stage || 0))], z);
    world.add(tag);
    pickables.push(plant);
    if (grown.some((g) => g.word === p.word) && !calm) {
      plant.scale.setScalar(0.4);
      growing.push({ plant, t0: performance.now() });
    }
  });

  let yaw = 0.25;
  let spin = 0;
  let dragging = false;
  let lastX = 0;
  let downX = 0;
  let frame = 0;
  let disposed = false;
  const ray = new T.Raycaster();
  const size = () => {
    const w = host.clientWidth || 320;
    const h = Math.round(Math.min(380, Math.max(240, w * 0.62)));
    renderer.setSize(w, h, false);
    canvas.style.width = "100%";
    canvas.style.height = `${h}px`;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const draw = (now = performance.now()) => {
    if (disposed) return;
    if (!host.isConnected) return dispose();
    yaw += spin;
    world.rotation.y = yaw;
    for (const p of pickables) {
      const sway = calm ? 0 : Math.sin(now / 900 + p.userData.phase) * 0.035;
      p.rotation.z = sway;
    }
    for (let k = growing.length - 1; k >= 0; k--) {
      const t = Math.min(1, (now - growing[k].t0) / 700);
      growing[k].plant.scale.setScalar(
        0.3 + 0.7 * (1 - (1 - t) ** 3) + Math.sin(t * Math.PI) * 0.18,
      );
      if (t >= 1) growing.splice(k, 1);
    }
    renderer.render(scene, camera);
    if (!calm || growing.length || dragging || spin) frame = requestAnimationFrame(draw);
  };
  const kick = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (current?.dispose === dispose) current = null;
    cancelAnimationFrame(frame);
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat().filter(Boolean)) {
        m.map?.dispose();
        m.dispose();
      }
    });
    renderer.dispose();
  }

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = downX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
    kick();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    lastX = e.clientX;
    kick();
  });
  canvas.addEventListener("pointerup", (e) => {
    const moved = Math.abs(e.clientX - downX) > 3;
    dragging = false;
    if (moved) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 },
      camera,
    );
    const hit = ray.intersectObjects(pickables, true)[0];
    let node = hit?.object;
    while (node && !node.userData.word) node = node.parent;
    if (node) onPick(node.userData.word);
  });
  let said = 0;
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      yaw += e.key === "ArrowLeft" ? -0.25 : 0.25;
      e.preventDefault();
      kick();
    } else if (e.key === "Enter" && plants.length) {
      onPick(plants[said++ % plants.length].word);
      e.preventDefault();
    }
  });
  new ResizeObserver(() => {
    size();
    kick();
  }).observe(host);
  size();
  kick();
  host.dataset.ready = "1";
  current = { dispose };
  return current;
}
