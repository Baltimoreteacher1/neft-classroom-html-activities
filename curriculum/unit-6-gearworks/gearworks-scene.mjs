/**
 * Gearworks scene — the 3D layer of /curriculum/unit-6-gearworks/.
 *
 * Rules this file follows (docs/rive/README.md carries the same idea for Rive, and it holds for WebGL too):
 *   - The page works without the scene. If WebGL, the module, or the device says no, the page keeps its CSS/SVG
 *     station art and every question still works. Nothing about the mathematics lives here.
 *   - The host computes state (which station, how much energy, which power the student built) and passes it in.
 *     The scene only draws it.
 *   - Calm mode (the page's motion toggle, or prefers-reduced-motion) draws still frames on demand and never
 *     moves the camera, shakes the view or animates the particles.
 *   - The render loop pauses when the tab is hidden or the canvas leaves the viewport.
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const NAVY = 0x0f2238;
const NAVY_DEEP = 0x081521;
const TEAL = 0x1fa6a2;
const AMBER = 0xf2c15b;
const RIM = 0x7bc7c2;

/** Camera keyframes per station: [x, y, z] and look-at target. */
const SHOTS = [
  { pos: [0, 2.1, 9.2], look: [0, -0.35, 0] },
  { pos: [-0.6, 1.5, 9.6], look: [0, -0.75, 0] },
  { pos: [0, 1.7, 10], look: [0, -0.6, 0] },
  { pos: [0, 2.4, 11], look: [0, -0.6, 0] },
];

function glowTexture(inner = "rgba(242,193,91,0.95)", outer = "rgba(242,193,91,0)") {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/0\.95\)$/, "0.4)"));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildGear(radius, teeth, material) {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.13, 12, 48), material);
  group.add(rim);
  const tooth = new THREE.BoxGeometry(radius * 0.2, radius * 0.11, radius * 0.22);
  for (let i = 0; i < teeth; i += 1) {
    const a = (i / teeth) * Math.PI * 2;
    const mesh = new THREE.Mesh(tooth, material);
    mesh.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    mesh.rotation.z = a;
    group.add(mesh);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, radius * 0.3, 16), material);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);
  for (let i = 0; i < 4; i += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.6, radius * 0.07, radius * 0.12), material);
    spoke.rotation.z = (i / 4) * Math.PI;
    group.add(spoke);
  }
  return group;
}

export function createScene(canvas, options = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }

  const calmQuery = Boolean(options.calm);
  let calm = calmQuery;
  let quality = options.quality === "low" ? "low" : "high";
  let station = 0;
  let disposed = false;
  let running = false;
  const clock = new THREE.Clock();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NAVY_DEEP);
  scene.fog = new THREE.FogExp2(NAVY_DEEP, 0.022);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(...SHOTS[0].pos);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "low" ? 1 : 1.6));

  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    const envScene = new RoomEnvironment();
    scene.environment = pmrem.fromScene(envScene, 0.06).texture;
    envScene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  } catch {
    /* an environment map is a nicety; the scene still lights with its own lamps */
  }

  scene.add(new THREE.HemisphereLight(0x9fd7d3, 0x050d16, 0.7));
  const key = new THREE.DirectionalLight(0xffe6b8, 1.35);
  key.position.set(6, 10, 7);
  scene.add(key);
  const rimLight = new THREE.PointLight(TEAL, 22, 30, 2);
  rimLight.position.set(-6, 3, 4);
  scene.add(rimLight);
  const warm = new THREE.PointLight(AMBER, 18, 26, 2);
  warm.position.set(5, 1.5, 4);
  scene.add(warm);

  /* ------------------------------------------------------------------ sky ---- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x081521) },
      bottom: { value: new THREE.Color(0x123a4a) },
      glow: { value: new THREE.Color(TEAL) },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vPos; uniform vec3 top; uniform vec3 bottom; uniform vec3 glow;
      void main(){
        float h = clamp((normalize(vPos).y + 1.0) * 0.5, 0.0, 1.0);
        vec3 c = mix(bottom, top, pow(h, 0.8));
        float band = exp(-pow((h - 0.16) * 7.0, 2.0));
        c += glow * band * 0.28;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), skyMat));

  /* ---------------------------------------------------------------- floor ---- */
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(70, 72),
    new THREE.MeshStandardMaterial({ color: 0x0a1a28, metalness: 0.75, roughness: 0.34 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3;
  scene.add(floor);

  const grid = new THREE.GridHelper(80, 40, TEAL, NAVY);
  grid.position.y = -2.98;
  grid.material.transparent = true;
  grid.material.opacity = 0.3;
  scene.add(grid);

  /* ------------------------------------------------------------ particles ---- */
  const COUNT = quality === "low" ? 320 : 720;
  const positions = new Float32Array(COUNT * 3);
  const speeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i += 1) {
    const r = 3 + Math.random() * 16;
    const a = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = -2.6 + Math.random() * 12;
    positions[i * 3 + 2] = Math.sin(a) * r * 0.7;
    speeds[i] = 0.15 + Math.random() * 0.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: RIM,
      size: 0.075,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  scene.add(dust);

  /* ----------------------------------------------------------------- core ---- */
  const coreGroup = new THREE.Group();
  scene.add(coreGroup);

  const metal = new THREE.MeshStandardMaterial({ color: 0x1b3a4a, metalness: 0.95, roughness: 0.3 });
  const plate = new THREE.MeshStandardMaterial({ color: 0x12303f, metalness: 0.8, roughness: 0.45 });
  const emissiveTeal = new THREE.MeshStandardMaterial({
    color: 0x0d2f38,
    emissive: TEAL,
    emissiveIntensity: 1.1,
    metalness: 0.4,
    roughness: 0.35,
  });
  const emissiveAmber = new THREE.MeshStandardMaterial({
    color: 0x2a2110,
    emissive: AMBER,
    emissiveIntensity: 1.2,
    metalness: 0.5,
    roughness: 0.3,
  });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.6, 0.9, 48), plate);
  pedestal.position.y = -2.5;
  coreGroup.add(pedestal);
  const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.07, 8, 64), emissiveAmber);
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = -2.06;
  coreGroup.add(pedestalRing);

  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 2), emissiveTeal);
  orb.position.y = 0.05;
  coreGroup.add(orb);

  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.42, 1), new THREE.MeshStandardMaterial({ color: 0x2a5560, wireframe: true, transparent: true, opacity: 0.5 }));
  cage.position.y = 0.05;
  coreGroup.add(cage);

  const rings = [];
  for (let i = 0; i < 3; i += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85 + i * 0.34, 0.045, 8, 96), i === 1 ? emissiveAmber : emissiveTeal);
    ring.position.y = 0.05;
    ring.rotation.x = Math.PI / 2 + (i - 1) * 0.55;
    ring.rotation.y = i * 0.7;
    coreGroup.add(ring);
    rings.push(ring);
  }

  const vanes = new THREE.Group();
  for (let i = 0; i < 8; i += 1) {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.46), metal);
    const a = (i / 8) * Math.PI * 2;
    vane.position.set(Math.cos(a) * 2.46, -1.72, Math.sin(a) * 2.46);
    vane.rotation.y = -a;
    vane.rotation.z = 0.12;
    vanes.add(vane);
  }
  coreGroup.add(vanes);

  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture("rgba(31,166,162,0.95)", "rgba(31,166,162,0)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
  );
  coreGlow.position.y = 0.05;
  coreGlow.scale.setScalar(9);
  coreGroup.add(coreGlow);

  /* -------------------------------------------------- station 1: the tower ---- */
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, -2.05, 0);
  scene.add(towerGroup);
  const CUBE = 0.44;
  const MAX_CUBES = 6 * 8;
  const cubeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CUBE, CUBE, CUBE), emissiveAmber.clone(), MAX_CUBES);
  cubeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  towerGroup.add(cubeMesh);
  const dummy = new THREE.Object3D();
  let towerLayers = 0;
  function drawTower(layers) {
    towerLayers = Math.max(0, Math.min(6, Number(layers) || 0));
    let i = 0;
    for (let layer = 0; layer < 6; layer += 1) {
      for (let cell = 0; cell < 8; cell += 1) {
        dummy.visible = false;
        if (layer < towerLayers) {
          const a = (cell / 8) * Math.PI * 2 + layer * 0.22;
          dummy.position.set(Math.cos(a) * 1.5, layer * (CUBE + 0.07) + CUBE / 2, Math.sin(a) * 1.5);
          dummy.rotation.set(0, -a, 0);
          dummy.scale.setScalar(1);
          dummy.visible = true;
        }
        if (!dummy.visible) dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        cubeMesh.setMatrixAt(i, dummy.matrix);
        i += 1;
      }
    }
    cubeMesh.instanceMatrix.needsUpdate = true;
    cubeMesh.material.emissiveIntensity = 0.55 + towerLayers * 0.16;
  }
  drawTower(0);

  /* --------------------------------------------- station 2: the conveyor ----- */
  const lineGroup = new THREE.Group();
  lineGroup.position.set(0, -1.55, 0.4);
  scene.add(lineGroup);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.22, 2.5), metal);
  lineGroup.add(bed);
  for (const z of [-1.32, 1.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.16, 0.12), emissiveTeal);
    rail.position.set(0, 0.2, z);
    lineGroup.add(rail);
  }
  const rollerGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.5, 12);
  const rollers = [];
  for (let i = 0; i < 15; i += 1) {
    const roller = new THREE.Mesh(rollerGeo, plate);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(-5.8 + i * 0.83, 0.14, 0);
    lineGroup.add(roller);
    rollers.push(roller);
  }
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x18384a, metalness: 0.7, roughness: 0.35, emissive: 0x0a2b33, emissiveIntensity: 0.6 });
  const crates = [];
  for (let i = 0; i < 5; i += 1) {
    const crate = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.75, 0.95), crateMat);
    crate.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.07, 0.08, 0.97), i % 2 ? emissiveAmber : emissiveTeal);
    band.position.y = 0.14;
    crate.add(band);
    crate.position.set(-5 + i * 2.5, 0.6, 0);
    lineGroup.add(crate);
    crates.push(crate);
  }
  for (const x of [-6.6, 6.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.28), metal);
    post.position.set(x, 1.5, 0);
    lineGroup.add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), emissiveAmber);
    lamp.position.set(x, 3.24, 0);
    lineGroup.add(lamp);
  }
  const scanner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.3), emissiveTeal);
  scanner.position.set(0, 3.1, 0);
  lineGroup.add(scanner);

  /* ------------------------------------------------ station 3: the gears ----- */
  const gearsGroup = new THREE.Group();
  gearsGroup.position.set(0, -0.35, 0);
  scene.add(gearsGroup);
  const gearA = buildGear(1.9, 12, metal.clone());
  gearA.position.set(-2.35, 0, 0);
  gearsGroup.add(gearA);
  const gearB = buildGear(2.7, 18, plate.clone());
  gearB.position.set(2.65, 0, -0.1);
  gearsGroup.add(gearB);
  const gearAt = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.035, 6, 80), emissiveAmber);
  gearAt.position.copy(gearA.position).add(new THREE.Vector3(0, 0, -0.2));
  gearsGroup.add(gearAt);
  const gearBt = new THREE.Mesh(new THREE.TorusGeometry(2.96, 0.035, 6, 90), emissiveTeal);
  gearBt.position.copy(gearB.position).add(new THREE.Vector3(0, 0, -0.3));
  gearsGroup.add(gearBt);
  const meetBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 7.4, 0.08), emissiveAmber);
  meetBar.position.set(0, 0.4, 0.5);
  meetBar.material = emissiveAmber.clone();
  meetBar.material.emissiveIntensity = 0.4;
  gearsGroup.add(meetBar);

  /* -------------------------------------------------------------- effects ---- */
  const shockGeo = new THREE.RingGeometry(0.7, 0.86, 64);
  const shocks = [];
  for (let i = 0; i < 3; i += 1) {
    const mesh = new THREE.Mesh(
      shockGeo,
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    mesh.position.y = 0.05;
    mesh.visible = false;
    coreGroup.add(mesh);
    shocks.push({ mesh, t: 1 });
  }

  let energy = 0;
  let visible = true;
  let brightness = 0.55;
  let elapsed = 0;
  let shake = 0;
  let pointer = { x: 0, y: 0 };
  let cameraFrom = new THREE.Vector3(...SHOTS[0].pos);
  let cameraTo = new THREE.Vector3(...SHOTS[0].pos);
  let lookFrom = new THREE.Vector3(...SHOTS[0].look);
  let lookTo = new THREE.Vector3(...SHOTS[0].look);
  let transition = 1;

  function setStation(index) {
    station = Math.max(0, Math.min(SHOTS.length - 1, Number(index) || 0));
    const shot = SHOTS[station];
    cameraFrom = camera.position.clone();
    lookFrom = new THREE.Vector3(0, -0.35, 0);
    cameraTo = new THREE.Vector3(...shot.pos);
    lookTo = new THREE.Vector3(...shot.look);
    transition = 0;
    coreGroup.visible = true;
    towerGroup.visible = station === 0 || station === 3;
    lineGroup.visible = station === 1 || station === 3;
    gearsGroup.visible = station === 2 || station === 3;
    rimLight.color.setHex(station === 0 ? AMBER : TEAL);
    warm.color.setHex(station === 1 ? TEAL : AMBER);
    if (station === 3) {
      towerGroup.position.set(-4.6, -2.05, -1.5);
      lineGroup.position.set(4.6, -1.55, -1.8);
      lineGroup.scale.setScalar(0.72);
      gearsGroup.position.set(0, -0.35, 2.6);
      gearsGroup.scale.setScalar(0.62);
    } else {
      towerGroup.position.set(0, -2.05, 0);
      lineGroup.position.set(0, -1.55, 0.4);
      lineGroup.scale.setScalar(1);
      gearsGroup.position.set(0, -0.35, 0);
      gearsGroup.scale.setScalar(1);
    }
    invalidate();
  }

  function setEnergy(value) {
    energy = Math.max(0, Math.min(1, Number(value) || 0));
    brightness = 0.5 + energy * 1.5;
    invalidate();
  }

  function pulse(kind = "good") {
    if (kind === "good") {
      const slot = shocks.find((s) => s.t >= 1) || shocks[0];
      slot.t = 0;
      slot.mesh.visible = true;
      slot.mesh.material.color.setHex(AMBER);
      if (!calm) shake = 0.05;
      coreGlow.material.opacity = 1;
    } else {
      const slot = shocks.find((s) => s.t >= 1) || shocks[0];
      slot.t = 0;
      slot.mesh.visible = true;
      slot.mesh.material.color.setHex(0xd4694f);
      if (!calm) shake = 0.06;
    }
    invalidate();
  }

  function setTower(layers) {
    drawTower(layers);
    invalidate();
  }

  function setGears({ meet = 0.5 } = {}) {
    meetBar.position.x = 0;
    meetBar.scale.y = 0.6 + Math.max(0, Math.min(1, meet)) * 0.4;
    invalidate();
  }

  function setCalm(value) {
    calm = Boolean(value);
    if (calm) {
      camera.position.copy(cameraTo);
      pointer = { x: 0, y: 0 };
    }
    invalidate();
  }

  function resize() {
    const parent = canvas.parentElement;
    const width = Math.max(1, parent?.clientWidth || window.innerWidth);
    const height = Math.max(1, parent?.clientHeight || window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === "low" ? 1 : 1.6));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    if (camera.aspect < 0.9) {
      camera.fov = 58;
      cameraTo.set(...SHOTS[station].pos).multiplyScalar(1.16);
    } else {
      camera.fov = 42;
      cameraTo.set(...SHOTS[station].pos);
    }
    camera.updateProjectionMatrix();
    invalidate();
  }

  function animate() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    const ease = transition < 1 ? (transition = Math.min(1, transition + dt * 1.9), 1 - (1 - transition) ** 3) : 1;
    if (ease < 1) {
      camera.position.lerpVectors(cameraFrom, cameraTo, ease);
      const look = new THREE.Vector3().lerpVectors(lookFrom, lookTo, ease);
      camera.lookAt(look);
    } else {
      const sway = calm ? 0 : 1;
      const px = pointer.x * 0.55 * sway;
      const py = pointer.y * 0.4 * sway;
      camera.position.lerp(new THREE.Vector3(cameraTo.x + px, cameraTo.y + py, cameraTo.z), 0.06);
      camera.lookAt(lookTo.x + px * 0.18, lookTo.y + py * 0.12, lookTo.z);
    }

    if (!calm) {
      orb.rotation.y += dt * 0.35;
      orb.rotation.x += dt * 0.12;
      cage.rotation.y -= dt * 0.22;
      cage.rotation.z += dt * 0.1;
      vanes.rotation.y += dt * 0.5;
      rings.forEach((ring, i) => {
        ring.rotation.z += dt * (0.35 + i * 0.22) * (i % 2 ? -1 : 1);
      });
      coreGlow.scale.setScalar(8.6 + Math.sin(elapsed * 1.6) * 0.5 + energy * 2.2);
      coreGlow.material.opacity = 0.55 + energy * 0.45;
      orb.material.emissiveIntensity = brightness + Math.sin(elapsed * 2.4) * 0.08;

      if (towerGroup.visible) {
        cubeMesh.rotation.y += dt * 0.16;
        cubeMesh.material.emissiveIntensity = 0.55 + towerLayers * 0.14 + Math.sin(elapsed * 2) * 0.05;
      }
      if (lineGroup.visible) {
        rollers.forEach((roller) => {
          roller.rotation.y += dt * 5.5;
        });
        crates.forEach((crate, i) => {
          crate.position.x += dt * 1.25;
          if (crate.position.x > 6.4) crate.position.x = -6.4;
          crate.position.y = 0.6 + Math.abs(Math.sin(elapsed * 3 + i)) * 0.04;
        });
        scanner.material.emissiveIntensity = 1 + Math.sin(elapsed * 4) * 0.5;
      }
      if (gearsGroup.visible) {
        const speed = 0.85;
        gearA.rotation.z -= dt * speed;
        gearB.rotation.z += dt * (speed * 12) / 18;
        gearAt.rotation.z = gearA.rotation.z;
        gearBt.rotation.z = gearB.rotation.z;
        meetBar.material.emissiveIntensity = 0.5 + Math.sin(elapsed * 2.2) * 0.2;
      }

      const pos = dustGeo.attributes.position.array;
      for (let i = 0; i < COUNT; i += 1) {
        pos[i * 3 + 1] += dt * speeds[i];
        if (pos[i * 3 + 1] > 9.4) pos[i * 3 + 1] = -2.6;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }

    shocks.forEach((s) => {
      if (s.t >= 1) {
        s.mesh.visible = false;
        return;
      }
      s.t = Math.min(1, s.t + dt * 1.5);
      const scale = 1 + s.t * 7;
      s.mesh.scale.setScalar(scale);
      s.mesh.rotation.z = elapsed;
      s.mesh.material.opacity = (1 - s.t) * 0.75;
      s.mesh.lookAt(camera.position);
    });

    if (shake > 0.001) {
      shake *= 0.88;
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  let rafPending = false;
  function invalidate() {
    if (disposed) return;
    if (running && calm && !rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (!disposed) renderer.render(scene, camera);
      });
      return;
    }
    if (!running && visible && !document.hidden) start();
  }

  function start() {
    if (running || disposed) return;
    running = true;
    clock.start();
    animate();
  }

  function stop() {
    running = false;
  }

  const onPointer = (event) => {
    if (calm) return;
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    };
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const onVisibility = () => {
    if (document.hidden) stop();
    else if (visible) start();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) start();
      else stop();
    },
    { threshold: 0.02 },
  );
  io.observe(canvas);

  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);

  /* A slow device drops resolution once and keeps going; it never turns into a stutter loop. */
  let frames = 0;
  let sampleStart = performance.now();
  const watchFps = () => {
    if (disposed || quality === "low") return;
    frames += 1;
    const now = performance.now();
    if (now - sampleStart > 2200) {
      const fps = (frames * 1000) / (now - sampleStart);
      if (fps < 32) {
        quality = "low";
        renderer.setPixelRatio(1);
        dustGeo.setDrawRange(0, Math.floor(COUNT / 2));
        resize();
      }
      frames = 0;
      sampleStart = now;
    }
    requestAnimationFrame(watchFps);
  };

  setStation(0);
  resize();
  start();
  requestAnimationFrame(watchFps);

  return {
    setStation,
    setEnergy,
    setTower,
    setGears,
    setCalm,
    pulse,
    resize,
    dispose() {
      disposed = true;
      running = false;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        }
      });
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
