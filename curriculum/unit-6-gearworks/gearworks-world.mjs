import * as THREE from "three";
import { nextMachine, wireIsLive } from "./gearworks-course.mjs";
import { BOT_PAINTS } from "./gearworks-model.mjs";

// Palette-safe sector accents: cyan-teal, emerald, solar-amber, copper-coral (zero purple).
const colors = [0x36deed, 0x22c55e, 0xf2c15b, 0xf4845f];

export function createWorld(canvas, course, sector) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d182b);
  const camera = new THREE.OrthographicCamera();
  let viewMode = "iso";
  const lookTarget = new THREE.Vector3(3, 0, 2.5);

  function syncCameraPose() {
    if (viewMode === "top") {
      lookTarget.set(3, 0, 2.5);
      camera.position.set(3, 14.5, 2.55);
    } else if (viewMode === "bot") {
      const bx = bot ? bot.position.x : course.position[0];
      const bz = bot ? bot.position.z : course.position[1];
      lookTarget.set(bx, 0.25, bz);
      camera.position.set(bx + 1.8, 7.2, bz + 6.6);
    } else {
      lookTarget.set(3, 0, 2.5);
      camera.position.set(5.2, 10.2, 11.5);
    }
    camera.lookAt(lookTarget);
  }

  scene.add(new THREE.HemisphereLight(0xe0f3ff, 0x35495e, 2.25));
  const sun = new THREE.DirectionalLight(0xffeed7, 2.45);
  sun.position.set(-4, 8, 4);
  scene.add(sun);

  const disposables = [];
  const track = (item) => {
    disposables.push(item);
    return item;
  };

  const tileA = track(new THREE.MeshStandardMaterial({ color: 0x1e3b58, roughness: 0.82 }));
  const tileB = track(new THREE.MeshStandardMaterial({ color: 0x284963, roughness: 0.82 }));
  const wall = track(new THREE.MeshStandardMaterial({ color: 0x52748d, metalness: 0.26 }));
  const rim = track(new THREE.MeshStandardMaterial({ color: 0x15293f }));
  const signal = track(
    new THREE.MeshStandardMaterial({ color: colors[sector] || colors[0], emissive: colors[sector] || colors[0], emissiveIntensity: 0.38 }),
  );
  const hot = track(new THREE.MeshStandardMaterial({ color: 0xff7b69, emissive: 0xff3623, emissiveIntensity: 0.55 }));
  const gold = track(new THREE.MeshStandardMaterial({ color: 0xffcb49, emissive: 0xe88c00, emissiveIntensity: 0.65 }));
  const boostMat = track(new THREE.MeshStandardMaterial({ color: 0x1fa6a2, emissive: 0x1fa6a2, emissiveIntensity: 0.72 }));
  const dark = track(new THREE.MeshStandardMaterial({ color: 0x101c32 }));
  const white = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const botBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x1fa6a2, emissive: 0x1fa6a2, emissiveIntensity: 0.25, metalness: 0.35, roughness: 0.45 }));
  const botAccentMat = track(new THREE.MeshStandardMaterial({ color: 0xf2c15b, emissive: 0xe88c00, emissiveIntensity: 0.48, metalness: 0.4, roughness: 0.35 }));
  const botVisorMat = track(new THREE.MeshStandardMaterial({ color: 0x081521, roughness: 0.25 }));

  const cube = track(new THREE.BoxGeometry(1, 1, 1));
  function box(parent, mat, x, y, z, w, h, d) {
    const object = new THREE.Mesh(cube, mat);
    object.scale.set(w, h, d);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  const cellGeometry = track(new THREE.OctahedronGeometry(0.3));
  const scrapGeometry = track(new THREE.TorusGeometry(0.19, 0.065, 8, 16));
  const ringGeometry = track(new THREE.RingGeometry(0.18, 0.36, 24));
  const machines = new Map();
  const scrapMeshes = new Map();
  const boostMeshes = [];
  const wires = [];
  const gates = [];

  box(scene, rim, 3, -0.38, 2.5, 7.18, 0.4, 6.18);
  for (const [z, line] of course.tiles.entries()) {
    for (const [x, tile] of [...line].entries()) {
      box(scene, (x + z) % 2 ? tileA : tileB, x, -0.09, z, 0.965, 0.18, 0.965);
      const key = `${x},${z}`;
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
        machines.set(key, { beacon, lamps });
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
      if (course.scraps?.has(key)) {
        const holder = new THREE.Group();
        holder.position.set(x, 0.34, z);
        const gearRing = new THREE.Mesh(scrapGeometry, gold);
        gearRing.rotation.x = 0.55;
        holder.add(gearRing);
        const core = box(holder, gold, 0, 0, 0, 0.12, 0.12, 0.12);
        core.rotation.y = Math.PI / 4;
        scene.add(holder);
        scrapMeshes.set(key, holder);
      }
      if (course.boosts?.has(key)) {
        const pad = new THREE.Group();
        pad.position.set(x, 0.015, z);
        box(pad, boostMat, 0, 0, -0.14, 0.52, 0.03, 0.13);
        box(pad, gold, 0, 0.005, 0.12, 0.36, 0.03, 0.11);
        scene.add(pad);
        boostMeshes.push(pad);
      }
    }
  }

  // Hover/click target marker
  const cursorMat = track(
    new THREE.MeshBasicMaterial({ color: 0xf2c15b, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  const cursorRing = new THREE.Mesh(ringGeometry, cursorMat);
  cursorRing.rotation.x = -Math.PI / 2;
  cursorRing.position.y = 0.025;
  cursorRing.visible = false;
  scene.add(cursorRing);

  // Trail nodes
  const trailMat = track(
    new THREE.MeshBasicMaterial({ color: 0xf2c15b, transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
  );
  const trailPool = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(ringGeometry, trailMat.clone());
    track(m.material);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return { mesh: m, life: 0 };
  });
  let trailKind = "none";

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

  // Repair Bot with swappable toppers and paint materials
  const bot = new THREE.Group();
  const botRig = new THREE.Group();
  bot.add(botRig);
  box(botRig, dark, -0.24, 0.13, 0, 0.16, 0.26, 0.64);
  box(botRig, dark, 0.24, 0.13, 0, 0.16, 0.26, 0.64);
  box(botRig, botBodyMat, 0, 0.29, 0, 0.45, 0.32, 0.53);
  box(botRig, botAccentMat, 0, 0.39, 0, 0.47, 0.05, 0.55);
  box(botRig, botBodyMat, 0, 0.53, 0, 0.5, 0.32, 0.44);
  box(botRig, botVisorMat, 0, 0.56, 0.235, 0.4, 0.18, 0.03);
  for (const x of [-0.11, 0.11]) box(botRig, white, x, 0.56, 0.254, 0.055, 0.075, 0.02);

  // Toppers
  const toppers = {
    antenna: new THREE.Group(),
    rotor: new THREE.Group(),
    crown: new THREE.Group(),
    coil: new THREE.Group(),
  };
  // 1. Signal Beacon
  box(toppers.antenna, rim, 0.14, 0.75, -0.08, 0.045, 0.15, 0.045);
  box(toppers.antenna, botAccentMat, 0.14, 0.85, -0.08, 0.1, 0.1, 0.1);
  // 2. Twin Gyro Rotor
  box(toppers.rotor, rim, 0, 0.74, 0, 0.06, 0.12, 0.06);
  const rotorBlades = new THREE.Group();
  rotorBlades.position.set(0, 0.82, 0);
  box(rotorBlades, botAccentMat, 0, 0, 0, 0.56, 0.03, 0.08);
  box(rotorBlades, botAccentMat, 0, 0, 0, 0.08, 0.03, 0.56);
  toppers.rotor.add(rotorBlades);
  // 3. Solar Crown
  box(toppers.crown, botAccentMat, 0, 0.72, 0, 0.38, 0.06, 0.32);
  for (const cx of [-0.14, 0, 0.14]) {
    box(toppers.crown, botAccentMat, cx, 0.82 + (cx === 0 ? 0.05 : 0), 0.12, 0.07, 0.14, 0.06);
  }
  // 4. Tesla Arc Fin
  for (const cz of [-0.1, 0.08]) {
    box(toppers.coil, rim, 0, 0.76, cz, 0.08, 0.16, 0.06);
    box(toppers.coil, botAccentMat, 0, 0.87, cz, 0.26, 0.05, 0.05);
  }

  for (const group of Object.values(toppers)) {
    group.visible = false;
    botRig.add(group);
  }
  toppers.antenna.visible = true;
  scene.add(bot);

  // Surge drones: a spiked orb on a glowing ring. Red when live, teal when an EMP has frozen them.
  const droneLive = track(new THREE.MeshStandardMaterial({ color: 0xff6a4d, emissive: 0xff3623, emissiveIntensity: 0.8, metalness: 0.3, roughness: 0.35 }));
  const droneFrozen = track(new THREE.MeshStandardMaterial({ color: 0x7bc7c2, emissive: 0x1fa6a2, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.3 }));
  const droneGeo = track(new THREE.OctahedronGeometry(0.26, 0));
  const droneRingGeo = track(new THREE.TorusGeometry(0.34, 0.035, 6, 20));
  const droneMeshes = new Map();
  let droneFrame = 0;
  let droneSpin = 0;

  function droneMesh(id) {
    if (droneMeshes.has(id)) return droneMeshes.get(id);
    const group = new THREE.Group();
    const body = new THREE.Mesh(droneGeo, droneLive);
    body.position.y = 0.5;
    const ring = new THREE.Mesh(droneRingGeo, droneLive);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.5;
    group.add(body, ring);
    group.userData = { body, ring, target: new THREE.Vector3() };
    scene.add(group);
    droneMeshes.set(id, group);
    return group;
  }

  // Goal marker: a gold light beam and a bouncing arrow over wherever the bot should go next.
  const beamMat = track(new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.4, depthWrite: false }));
  const beamGeo = track(new THREE.CylinderGeometry(0.4, 0.48, 1.6, 16, 1, true));
  const arrowGeo = track(new THREE.ConeGeometry(0.38, 0.6, 4));
  const ringGeo = track(new THREE.TorusGeometry(0.58, 0.07, 8, 40));
  const goalMarker = new THREE.Group();
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 0.8;
  const arrow = new THREE.Mesh(arrowGeo, gold);
  arrow.rotation.x = Math.PI;
  arrow.position.y = 1.35;
  const ring = new THREE.Mesh(ringGeo, gold);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  goalMarker.add(beam, arrow, ring);
  goalMarker.visible = false;
  scene.add(goalMarker);
  let goalFrame = 0;
  // Route hint: small teal dots on each tile of the suggested path.
  const hintGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12));
  const hintMat = track(new THREE.MeshBasicMaterial({ color: 0x5fe0d6 }));
  const hintDots = new THREE.Group();
  scene.add(hintDots);
  let goalLast = 0;

  let frame = 0;
  let emoteTimer = 0;
  const target = new THREE.Vector3(course.position[0], 0, course.position[1]);
  bot.position.copy(target);
  syncCameraPose();

  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const hitPoint = new THREE.Vector3();

  function spawnTrail(x, z) {
    if (trailKind === "none") return;
    const slot = trailPool.find((t) => t.life <= 0) || trailPool[0];
    slot.life = 1;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, 0.03, z);
    slot.mesh.scale.setScalar(trailKind === "sparks" ? 0.45 : 0.7);
    slot.mesh.material.color.setHex(trailKind === "sparks" ? 0xf2c15b : 0x36deed);
    slot.mesh.material.opacity = 0.75;
  }

  function draw() {
    if (viewMode === "bot") syncCameraPose();
    renderer.render(scene, camera);
  }

  function updateFrustum() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const baseHalf = viewMode === "bot" ? 2.25 : viewMode === "top" ? 3.35 : 2.98;
    const half = Math.max(baseHalf, (4.04 * h) / w);
    camera.left = (-half * w) / h;
    camera.right = (half * w) / h;
    camera.top = half;
    camera.bottom = -half;
    camera.near = 0.1;
    camera.far = 45;
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    updateFrustum();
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
      for (const [key, mesh] of scrapMeshes) {
        mesh.visible = Boolean(course.scraps?.has(key));
      }
      for (const wire of wires) wire.material = wireIsLive(course) ? hot : signal;
      for (const gate of gates) gate.material = course.cells.size ? hot : signal;
      const [x, z] = course.position;
      const moved = Math.abs(x - target.x) + Math.abs(z - target.z) > 0.05;
      if (moved && !calm && course.event !== "shock") spawnTrail(bot.position.x, bot.position.z);
      target.set(x, 0, z);
      const dx = target.x - bot.position.x;
      const dz = target.z - bot.position.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.01 && course.event !== "shock") bot.rotation.y = Math.atan2(dx, dz);
      if (calm || course.event === "shock") {
        bot.position.copy(target);
        botRig.position.y = 0;
        botRig.rotation.y = 0;
        for (const t of trailPool) {
          t.life = 0;
          t.mesh.visible = false;
        }
        draw();
        return;
      }
      function animate() {
        bot.position.lerp(target, 0.3);
        const distSq = bot.position.distanceToSquared(target);
        if (distSq < 0.0001) bot.position.copy(target);
        if (toppers.rotor.visible) rotorBlades.rotation.y += 0.35;

        let activeTrails = false;
        for (const t of trailPool) {
          if (t.life > 0) {
            t.life = Math.max(0, t.life - 0.06);
            t.mesh.scale.multiplyScalar(1.04);
            t.mesh.material.opacity = t.life * 0.65;
            if (t.life <= 0) t.mesh.visible = false;
            else activeTrails = true;
          }
        }

        if (emoteTimer > 0) {
          emoteTimer = Math.max(0, emoteTimer - 0.05);
          const phase = 1 - emoteTimer;
          botRig.position.y = Math.sin(phase * Math.PI) * 0.42;
          botRig.rotation.y = phase * Math.PI * 2;
        } else {
          botRig.position.y = 0;
          botRig.rotation.y = 0;
        }

        if (distSq >= 0.0001 || activeTrails || emoteTimer > 0) {
          frame = requestAnimationFrame(animate);
        }
        draw();
      }
      animate();
    },
    setCosmetics({ paint = "teal", topper = "antenna", trail = "none" } = {}) {
      const spec = BOT_PAINTS.find((p) => p.id === paint) || BOT_PAINTS[0];
      botBodyMat.color.set(spec.body);
      botBodyMat.emissive.set(spec.body);
      botAccentMat.color.set(spec.accent);
      botAccentMat.emissive.set(spec.accent);
      botVisorMat.color.set(spec.visor);
      for (const [id, group] of Object.entries(toppers)) {
        group.visible = id === topper;
      }
      trailKind = trail;
      draw();
    },
    setCameraView(mode = "iso") {
      viewMode = ["iso", "top", "bot"].includes(mode) ? mode : "iso";
      syncCameraPose();
      updateFrustum();
      draw();
    },
    emote(calm) {
      if (calm) {
        draw();
        return;
      }
      cancelAnimationFrame(frame);
      emoteTimer = 1;
      spawnTrail(bot.position.x, bot.position.z);
      const spin = () => {
        if (emoteTimer <= 0) {
          botRig.position.y = 0;
          botRig.rotation.y = 0;
          draw();
          return;
        }
        emoteTimer = Math.max(0, emoteTimer - 0.055);
        const phase = 1 - emoteTimer;
        botRig.position.y = Math.sin(phase * Math.PI) * 0.42;
        botRig.rotation.y = phase * Math.PI * 2;
        if (toppers.rotor.visible) rotorBlades.rotation.y += 0.45;
        for (const t of trailPool) {
          if (t.life > 0) {
            t.life = Math.max(0, t.life - 0.06);
            t.mesh.scale.multiplyScalar(1.05);
            t.mesh.material.opacity = t.life * 0.65;
            if (t.life <= 0) t.mesh.visible = false;
          }
        }
        draw();
        frame = requestAnimationFrame(spin);
      };
      spin();
    },
    pickTile(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = raycaster.ray.intersectPlane(groundPlane, hitPoint);
      if (!hit) return null;
      const col = Math.round(hit.x);
      const row = Math.round(hit.z);
      if (row < 0 || row >= course.tiles.length || col < 0 || col >= course.tiles[0].length) return null;
      return [col, row];
    },
    highlightTile(col, row) {
      if (col === null || row === null || col === undefined) {
        cursorRing.visible = false;
      } else {
        cursorRing.visible = true;
        cursorRing.position.set(col, 0.025, row);
      }
      draw();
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
    /** Places drones. Glides them unless calm; frozen drones turn teal and stop spinning. */
    setDrones(drones = [], { stunned = false, alarm = false, calm = false } = {}) {
      cancelAnimationFrame(droneFrame);
      for (const drone of drones) {
        const group = droneMesh(drone.id);
        group.visible = drone.offline <= 0;
        const { body, ring, target: goal } = group.userData;
        body.material = stunned ? droneFrozen : droneLive;
        ring.material = body.material;
        goal.set(drone.pos[0], 0, drone.pos[1]);
        if (group.userData.placed !== true || calm) {
          group.position.copy(goal);
          group.userData.placed = true;
        }
        droneLive.emissiveIntensity = alarm ? 1.4 : 0.8;
      }
      const glide = () => {
        let moving = false;
        droneSpin += stunned ? 0 : alarm ? 0.16 : 0.08;
        for (const group of droneMeshes.values()) {
          const { body, ring, target: goal } = group.userData;
          group.position.lerp(goal, 0.28);
          if (group.position.distanceToSquared(goal) > 0.0004) moving = true;
          else group.position.copy(goal);
          body.rotation.y = droneSpin;
          ring.rotation.z = -droneSpin * 0.6;
          body.position.y = 0.5 + Math.sin(droneSpin * 2) * 0.05;
        }
        draw();
        if (moving) droneFrame = requestAnimationFrame(glide);
      };
      if (calm) draw();
      else glide();
    },
    /** Points the gold beam and arrow at [col, row]; null hides it. Bobs ~30 fps unless calm. */
    setGoal(goal, calm = false) {
      cancelAnimationFrame(goalFrame);
      goalMarker.visible = Boolean(goal);
      if (!goal) {
        draw();
        return;
      }
      goalMarker.position.set(goal[0], 0, goal[1]);
      arrow.position.y = 1.35;
      ring.scale.setScalar(1);
      if (calm) {
        draw();
        return;
      }
      const bob = (now) => {
        goalFrame = requestAnimationFrame(bob);
        if (now - goalLast < 33) return;
        goalLast = now;
        const t = now / 1000;
        arrow.position.y = 1.25 + Math.abs(Math.sin(t * 3)) * 0.3;
        arrow.rotation.y = t * 1.5;
        beamMat.opacity = 0.3 + Math.abs(Math.sin(t * 2)) * 0.2;
        ring.scale.setScalar(0.85 + Math.abs(Math.sin(t * 3)) * 0.3);
        draw();
      };
      goalFrame = requestAnimationFrame(bob);
    },
    /** Lays teal dots on every [col, row] tile of a hinted route; [] clears them. */
    setHint(tiles) {
      hintDots.clear();
      for (const [x, z] of tiles) {
        const dot = new THREE.Mesh(hintGeo, hintMat);
        dot.position.set(x, 0.1, z);
        hintDots.add(dot);
      }
      draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(droneFrame);
      cancelAnimationFrame(goalFrame);
      observer.disconnect();
      for (const resource of disposables) resource.dispose();
      renderer.dispose();
    },
  };
}
