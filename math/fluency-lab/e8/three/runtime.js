import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const reduceMotion = () =>
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ||
  document.body?.dataset.reducedMotion === "true";

export const copyFor = (lang, en, es) => (lang === "es" ? es : en);

/** Frame-rate independent damped spring. `value` is a { x, v } pair; returns the new x. */
export function spring(value, target, delta, { stiffness = 130, damping = 15 } = {}) {
  if (reduceMotion()) {
    value.x = target;
    value.v = 0;
    return target;
  }
  const dt = delta / 1000;
  value.v += ((target - value.x) * stiffness - value.v * damping) * dt;
  value.x += value.v * dt;
  if (Math.abs(target - value.x) < 0.001 && Math.abs(value.v) < 0.01) {
    value.x = target;
    value.v = 0;
  }
  return value.x;
}

export function makeLabel(text, color = "#eaf6ff", { accent = "#4fd8ff" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(9,18,40,.9)";
  context.beginPath();
  context.roundRect(10, 12, 492, 104, 26);
  context.fill();
  context.strokeStyle = accent;
  context.lineWidth = 6;
  context.stroke();
  context.fillStyle = color;
  context.font = "700 66px Lexend, Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(text).slice(0, 18), canvas.width / 2, canvas.height / 2, 460);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      toneMapped: false,
      fog: false,
    }),
  );
  sprite.scale.set(1.55, 0.39, 1);
  sprite.renderOrder = 4;
  return sprite;
}

export function disposeLabel(sprite) {
  sprite.removeFromParent();
  sprite.material.map?.dispose();
  sprite.material.dispose();
}

function skyTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#050b1e");
  gradient.addColorStop(0.58, "#142a5c");
  gradient.addColorStop(1, "#0a1330");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 16, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const SPARKS = 90;

/** A short burst of light that confirms a change to the model. Silent under reduced motion. */
function createBurst(scene) {
  const positions = new Float32Array(SPARKS * 3);
  const velocity = Array.from({ length: SPARKS }, () => new THREE.Vector3());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: "#9ff3ff",
    size: 0.09,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  return {
    fire(origin) {
      if (reduceMotion()) return;
      for (let i = 0; i < SPARKS; i += 1) {
        const angle = (i / SPARKS) * Math.PI * 2 * 7;
        const speed = 0.8 + ((i * 37) % 23) / 14;
        velocity[i].set(Math.cos(angle) * speed, 0.6 + ((i * 13) % 17) / 8, Math.sin(angle) * speed);
        positions.set([origin.x, origin.y, origin.z], i * 3);
      }
      material.opacity = 1;
      points.visible = true;
    },
    step(delta) {
      if (!points.visible) return;
      const dt = delta / 1000;
      for (let i = 0; i < SPARKS; i += 1) {
        velocity[i].y -= 3.2 * dt;
        positions[i * 3] += velocity[i].x * dt;
        positions[i * 3 + 1] += velocity[i].y * dt;
        positions[i * 3 + 2] += velocity[i].z * dt;
      }
      geometry.attributes.position.needsUpdate = true;
      material.opacity -= dt * 1.25;
      if (material.opacity <= 0) points.visible = false;
    },
  };
}

export function createStage(
  slot,
  { id, lang, label, help, extraControls = [], onStageAction = () => {} } = {},
) {
  const wrapper = document.createElement("section");
  wrapper.className = "e8ml-three-stage";
  wrapper.dataset.threeExperience = id;
  wrapper.setAttribute("role", "group");
  wrapper.setAttribute("aria-label", label);

  const toolbar = document.createElement("div");
  toolbar.className = "e8ml-three-toolbar";
  toolbar.setAttribute("role", "group");
  toolbar.setAttribute("aria-label", copyFor(lang, "3D scene controls", "Controles de la escena 3D"));

  const viewport = document.createElement("div");
  viewport.className = "e8ml-three-viewport";
  const status = document.createElement("p");
  status.className = "e8ml-three-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = help;
  const helpId = `e8ml-three-help-${id}`;
  status.id = helpId;
  const canvasLabel = document.createElement("p");
  canvasLabel.className = "e8ml-three-caption";
  canvasLabel.textContent = label;

  const cameraControls = [
    ["iso", copyFor(lang, "Isometric", "Isométrica")],
    ["top", copyFor(lang, "Top view", "Vista superior")],
    ["side", copyFor(lang, "Side view", "Vista lateral")],
    ["reset-view", copyFor(lang, "Reset view", "Restablecer vista")],
  ];
  for (const [action, text] of [...cameraControls, ...extraControls.map(({ id: key, label: name }) => [key, name])]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "e8ml-three-btn";
    button.dataset.stageAction = action;
    button.textContent = text;
    if (extraControls.some((control) => control.id === action)) button.setAttribute("aria-pressed", "false");
    toolbar.append(button);
  }

  const scene = new THREE.Scene();
  const sky = skyTexture();
  scene.background = sky;
  scene.fog = new THREE.Fog("#0b1735", 30, 70);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 90);
  const cameraHome = new THREE.Vector3(5.4, 4.1, 7.2);
  const targetHome = new THREE.Vector3(0, 0.45, 0);
  camera.position.copy(cameraHome);
  camera.lookAt(targetHome);

  scene.add(new THREE.HemisphereLight("#dff1ff", "#14305a", 1.7));
  const keyLight = new THREE.DirectionalLight("#ffffff", 2.3);
  keyLight.position.set(-4, 8, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 });
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight("#46d9ff", 1.6);
  rimLight.position.set(5, 3, -6);
  scene.add(rimLight);
  const warmLight = new THREE.PointLight("#ffb45c", 9, 14);
  warmLight.position.set(-4.5, 2.5, -2);
  scene.add(warmLight);
  const burst = createBurst(scene);

  const renderer = new THREE.WebGLRenderer({
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(720, 370, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor("#0b1735", 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = "e8ml-three-canvas";
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute("aria-label", label);
  renderer.domElement.setAttribute("aria-describedby", helpId);
  renderer.domElement.tabIndex = 0;
  viewport.append(renderer.domElement);
  wrapper.append(toolbar, viewport, status, canvasLabel);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(targetHome);
  controls.enableDamping = !reduceMotion();
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.minDistance = 3.3;
  controls.maxDistance = 12;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.touches.ONE = THREE.TOUCH.ROTATE;
  controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  controls.update();

  let attachedSlot = null;
  let active = true;
  let visible = true;
  let destroyed = false;
  let tick = () => {};
  let lastDraw = 0;
  const draw = (time = 0) => {
    if (destroyed || !active || !visible || document.hidden) return;
    controls.update();
    const delta = Math.min(40, Math.max(0, time - lastDraw));
    tick(time, delta);
    burst.step(delta);
    lastDraw = time;
    renderer.render(scene, camera);
  };
  const resize = () => {
    if (!attachedSlot) return;
    const bounds = attachedSlot.getBoundingClientRect();
    const width = Math.max(1, Math.floor(bounds.width));
    const height = width < 560 ? 300 : 370;
    const dpr = Math.min(window.devicePixelRatio || 1, width < 560 ? 1.2 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    draw(performance.now());
  };
  const resizeObserver = new ResizeObserver(resize);
  const intersectionObserver =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          if (visible) draw(performance.now());
        })
      : null;
  const visibilityChanged = () => draw(performance.now());
  const contextLost = (event) => {
    event.preventDefault();
    active = false;
    status.textContent = copyFor(
      lang,
      "The 3D view paused. Open the accessible 2D model below to keep working.",
      "La vista 3D se pausó. Abre el modelo 2D accesible para seguir trabajando.",
    );
    wrapper.dataset.renderer = "unavailable";
  };
  const contextRestored = () => {
    active = true;
    renderer.resetState();
    wrapper.dataset.renderer = "webgl";
    status.textContent = help;
    draw(performance.now());
  };
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  renderer.domElement.addEventListener("webglcontextrestored", contextRestored);
  document.addEventListener("visibilitychange", visibilityChanged);
  renderer.setAnimationLoop(draw);

  const preset = (name) => {
    const reach = cameraHome.distanceTo(targetHome);
    const from = (x, y, z) => new THREE.Vector3(x, y, z).setLength(reach).add(targetHome);
    const poses = {
      iso: [cameraHome, targetHome],
      top: [from(0.005, 1, 0.001), targetHome],
      side: [from(0, 0.12, 1), targetHome],
      "reset-view": [cameraHome, targetHome],
    };
    const [position, target] = poses[name] || poses.iso;
    camera.position.copy(position);
    controls.target.copy(target);
    controls.update();
    draw(performance.now());
  };
  toolbar.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-stage-action]");
    if (!button) return;
    const action = button.dataset.stageAction;
    if (["iso", "top", "side", "reset-view"].includes(action)) preset(action);
    else onStageAction(action);
  });

  const attach = (nextSlot) => {
    if (!nextSlot || destroyed) return;
    if (attachedSlot) {
      resizeObserver.unobserve(attachedSlot);
      intersectionObserver?.unobserve(attachedSlot);
    }
    attachedSlot = nextSlot;
    nextSlot.replaceChildren(wrapper);
    resizeObserver.observe(nextSlot);
    intersectionObserver?.observe(nextSlot);
    resize();
  };
  attach(slot);

  const setHelp = (text) => {
    status.textContent = text;
    renderer.domElement.setAttribute("aria-label", text);
  };
  const setControls = (states = {}) => {
    for (const button of toolbar.querySelectorAll("[data-stage-action]")) {
      if (button.hasAttribute("aria-pressed"))
        button.setAttribute("aria-pressed", String(Boolean(states[button.dataset.stageAction])));
    }
  };
  const setTick = (fn) => {
    tick = typeof fn === "function" ? fn : () => {};
    draw(performance.now());
  };
  const setHome = (position, target) => {
    cameraHome.copy(position);
    targetHome.copy(target);
    controls.maxDistance = Math.max(12, position.length() * 1.5);
    preset("iso");
  };
  /** Re-frame for a model that changed size, keeping the direction the student turned to. */
  const frame = (target, distance) => {
    const direction = camera.position.clone().sub(controls.target).normalize();
    cameraHome.sub(targetHome).setLength(distance).add(target);
    targetHome.copy(target);
    controls.maxDistance = Math.max(12, distance * 1.5);
    controls.target.copy(target);
    camera.position.copy(direction.multiplyScalar(distance).add(target));
    controls.update();
  };
  const destroy = (owned = []) => {
    if (destroyed) return;
    destroyed = true;
    renderer.setAnimationLoop(null);
    resizeObserver.disconnect();
    intersectionObserver?.disconnect();
    document.removeEventListener("visibilitychange", visibilityChanged);
    controls.dispose();
    const geometries = new Set();
    const materials = new Set();
    scene.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (!material) continue;
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      }
    });
    for (const object of owned) object?.dispose?.();
    sky.dispose();
    keyLight.shadow.map?.dispose();
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
    wrapper.remove();
    attachedSlot?.replaceChildren();
    attachedSlot = null;
  };

  return {
    scene,
    camera,
    controls,
    renderer,
    wrapper,
    attach,
    draw,
    setHelp,
    setTick,
    setHome,
    frame,
    setControls,
    celebrate: (x, y, z) => burst.fire({ x, y, z }),
    destroy,
  };
}

export function listenForTap(canvas, callback) {
  let start = null;
  const down = (event) => {
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const up = (event) => {
    if (!start || start.id !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    start = null;
    if (moved < 5) callback(event);
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointerup", up);
  };
}

export function pickFromCanvas(stage, event, objects) {
  const bounds = stage.renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, stage.camera);
  return raycaster.intersectObjects(objects, true)[0] || null;
}

export function standardMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.18, ...options });
}

export function castShadows(...objects) {
  for (const object of objects)
    object.traverse((child) => {
      if (child.isMesh) child.castShadow = child.receiveShadow = true;
    });
}

export function stageBase(scene, { width = 6.8, depth = 3.7 } = {}) {
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.14, depth),
    standardMaterial("#16244a", { roughness: 0.42, metalness: 0.45 }),
  );
  deck.position.y = -0.36;
  deck.receiveShadow = true;
  scene.add(deck);
  const lines = [];
  for (let x = -width / 2; x <= width / 2 + 0.01; x += 0.7) lines.push(x, 0, -depth / 2, x, 0, depth / 2);
  for (let z = -depth / 2; z <= depth / 2 + 0.01; z += 0.7) lines.push(-width / 2, 0, z, width / 2, 0, z);
  const grid = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lines, 3)),
    new THREE.LineBasicMaterial({ color: "#3a62b8", transparent: true, opacity: 0.45 }),
  );
  grid.position.y = -0.285;
  scene.add(grid);
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(deck.geometry),
    new THREE.LineBasicMaterial({ color: "#4fd8ff", toneMapped: false }),
  );
  edge.position.copy(deck.position);
  scene.add(edge);
  return [deck, grid, edge];
}

export { THREE };
