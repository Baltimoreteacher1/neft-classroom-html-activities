import * as THREE from "three";
import { nextMachine, wireIsLive } from "./gearworks-course.mjs";

const colors = [0x36deed, 0xb9ee55, 0xa884fa, 0xff9476];

export function createWorld(canvas, course, sector) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d182b);
  const camera = new THREE.OrthographicCamera();
  camera.position.set(5.2, 10.2, 11.5);
  camera.lookAt(3, 0, 2.5);
  scene.add(new THREE.HemisphereLight(0xe0f3ff, 0x495275, 2.2));
  const sun = new THREE.DirectionalLight(0xffeed7, 2.4);
  sun.position.set(-4, 8, 4);
  scene.add(sun);

  const tileA = new THREE.MeshStandardMaterial({ color: 0x1e3b58, roughness: 0.82 });
  const tileB = new THREE.MeshStandardMaterial({ color: 0x284963, roughness: 0.82 });
  const wall = new THREE.MeshStandardMaterial({ color: 0x52748d, metalness: 0.26 });
  const rim = new THREE.MeshStandardMaterial({ color: 0x15293f });
  const signal = new THREE.MeshStandardMaterial({ color: colors[sector], emissive: colors[sector], emissiveIntensity: 0.35 });
  const hot = new THREE.MeshStandardMaterial({ color: 0xff7b69, emissive: 0xff3623, emissiveIntensity: 0.55 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffcb49, emissive: 0xe88c00, emissiveIntensity: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101c32 });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  function box(parent, mat, x, y, z, w, h, d) {
    const object = new THREE.Mesh(cube, mat);
    object.scale.set(w, h, d);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  const cellGeometry = new THREE.OctahedronGeometry(0.3);
  const machines = new Map();
  const wires = [];
  const gates = [];
  box(scene, rim, 3, -0.38, 2.5, 7.18, 0.4, 6.18);
  for (const [z, line] of course.tiles.entries()) {
    for (const [x, tile] of [...line].entries()) {
      box(scene, (x + z) % 2 ? tileA : tileB, x, -0.09, z, 0.965, 0.18, 0.965);
      if (tile === "#") {
        box(scene, wall, x, 0.28, z, 0.91, 0.56, 0.91);
        box(scene, rim, x, 0.58, z, 0.94, 0.06, 0.94);
        box(scene, signal, x, 0.36, z + 0.46, 0.45, 0.06, 0.03);
      }
      if (tile === "=") {
        for (const offset of [-0.29, 0, 0.29]) wires.push(box(scene, hot, x + offset, 0.02, z, 0.09, 0.05, 0.91));
      }
      if (tile === "C") {
        box(scene, wall, x, 0.18, z, 0.78, 0.36, 0.76);
        box(scene, rim, x, 0.38, z, 0.68, 0.12, 0.64);
        const beacon = new THREE.Mesh(cellGeometry, gold);
        beacon.position.set(x, 0.66, z);
        scene.add(beacon);
        const lamps = [-0.23, 0, 0.23].map((offset) =>
          box(scene, dark, x + offset, 0.25, z + 0.39, 0.13, 0.11, 0.045),
        );
        machines.set(`${x},${z}`, { beacon, lamps });
      }
      if (tile === "T") {
        box(scene, wall, x, 0.18, z, 0.84, 0.36, 0.82);
        box(scene, rim, x, 0.43, z, 0.6, 0.4, 0.4);
        gates.push(box(scene, hot, x, 0.51, z + 0.215, 0.4, 0.18, 0.04));
        if (sector === 3) {
          box(scene, dark, x, 0.9, z, 0.66, 0.48, 0.37);
          gates.push(box(scene, hot, x, 0.94, z + 0.2, 0.46, 0.095, 0.04));
        }
      }
    }
  }

  const powerPreview = new THREE.Group();
  powerPreview.visible = false;
  const bars = Array.from({ length: 6 }, (_, i) =>
    box(powerPreview, signal, (i - 2.5) * 0.16, 0, 0, 0.13, 1, 0.24),
  );
  scene.add(powerPreview);
  const signalPreview = new THREE.Group();
  signalPreview.visible = false;
  const signalLamps = [-0.24, 0.24].map((x) => box(signalPreview, rim, x, 0, 0, 0.29, 0.27, 0.31));
  scene.add(signalPreview);

  const cratePreview = new THREE.Group();
  cratePreview.visible = false;
  const crates = Array.from({ length: 16 }, (_, i) =>
    box(cratePreview, rim, (i % 4 - 1.5) * 0.18, 0, (Math.floor(i / 4) - 1.5) * 0.18, 0.14, 0.18, 0.14),
  );
  scene.add(cratePreview);
  const bot = new THREE.Group();
  box(bot, dark, -0.24, 0.13, 0, 0.16, 0.26, 0.64);
  box(bot, dark, 0.24, 0.13, 0, 0.16, 0.26, 0.64);
  box(bot, signal, 0, 0.29, 0, 0.45, 0.32, 0.53);
  box(bot, signal, 0, 0.53, 0, 0.5, 0.32, 0.44);
  box(bot, dark, 0, 0.56, 0.235, 0.4, 0.18, 0.03);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const x of [-0.11, 0.11]) box(bot, white, x, 0.56, 0.254, 0.055, 0.075, 0.02);
  box(bot, rim, 0.14, 0.75, -0.08, 0.045, 0.15, 0.045);
  box(bot, gold, 0.14, 0.84, -0.08, 0.095, 0.09, 0.09);
  scene.add(bot);

  let frame = 0;
  const target = new THREE.Vector3(course.position[0], 0, course.position[1]);
  bot.position.copy(target);

  function draw() {
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(2.98, (4.04 * h) / w);
    camera.left = (-half * w) / h;
    camera.right = (half * w) / h;
    camera.top = half;
    camera.bottom = -half;
    camera.near = 0.1;
    camera.far = 40;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    render(calm) {
      cancelAnimationFrame(frame);
      const targetMachine = nextMachine(course);
      for (const [key, { beacon }] of machines) {
        beacon.material = key === targetMachine ? gold : course.cells.has(key) ? wall : signal;
      }
      for (const wire of wires) wire.material = wireIsLive(course) ? hot : signal;
      for (const gate of gates) gate.material = course.cells.size ? hot : signal;
      const [x, z] = course.position;
      target.set(x, 0, z);
      const dx = target.x - bot.position.x;
      const dz = target.z - bot.position.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.01 && course.event !== "shock") bot.rotation.y = Math.atan2(dx, dz);
      if (calm || course.event === "shock") {
        bot.position.copy(target);
        draw();
        return;
      }
      function animate() {
        bot.position.lerp(target, 0.29);
        if (bot.position.distanceToSquared(target) < 0.0001) bot.position.copy(target);
        else frame = requestAnimationFrame(animate);
        draw();
      }
      animate();
    },
    chargeMachine(key, amount) {
      const machine = machines.get(key);
      if (!machine) return;
      for (const [index, lamp] of machine.lamps.entries()) lamp.material = index < amount ? signal : dark;
      draw();
    },
    previewPower(base, exponent) {
      powerPreview.visible = Boolean(base && exponent);
      signalPreview.visible = false;
      cratePreview.visible = false;
      if (powerPreview.visible) {
        const [x, z] = course.position;
        powerPreview.position.set(x, 0.75, z);
        const largest = Math.max(1, base ** exponent);
        for (const [index, bar] of bars.entries()) {
          bar.visible = index < exponent;
          bar.scale.y = Math.max(0.06, (base ** (index + 1) / largest) * 0.95);
          bar.position.y = bar.scale.y / 2;
        }
      }
      draw();
    },
    previewSignals(periods, value) {
      const seconds = Number(value);
      signalPreview.visible = Boolean(value) && Number.isInteger(seconds) && seconds > 0;
      if (signalPreview.visible) {
        const [x, z] = course.position;
        signalPreview.position.set(x, 0.88, z);
        for (const [i, lamp] of signalLamps.entries()) lamp.material = seconds % periods[i] === 0 ? signal : rim;
      }
      draw();
    },
    previewCrates(totals, count) {
      cratePreview.visible = Number.isInteger(count) && count > 0 && count <= crates.length;
      if (cratePreview.visible) {
        const [x, z] = course.position;
        cratePreview.position.set(x, 0.83, z);
        const evenlyPacked = totals.every((total) => total % count === 0);
        for (const [i, crate] of crates.entries()) {
          crate.visible = i < count;
          crate.material = evenlyPacked ? signal : gold;
        }
      }
      draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const resource of [cube, cellGeometry, tileA, tileB, wall, rim, signal, hot, gold, dark, white]) resource.dispose();
      renderer.dispose();
    },
  };
}
