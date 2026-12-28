// The Gearworks arena: a floating factory deck in 3D. It only shows the course the game gives it;
// movement rules, drones and grading stay in gearworks-course, gearworks-drones and gearworks.mjs.
import * as THREE from "three";
import {
  createDust,
  createGridFloor,
  createParticles,
  createRig,
  createSky,
  createStage,
  createTweens,
  damp,
  ease,
  fitDistance,
  holoMaterial,
  makeEnvironment,
  prefersCalm,
} from "../../shared/arena3d/kit.mjs";
import { createBot } from "./gearworks-bot.mjs";
import { nextMachine, wireIsLive } from "./gearworks-course.mjs";
import { BOT_PAINTS } from "./gearworks-model.mjs";
import {
  block,
  buildBoost,
  buildCursor,
  buildDeck,
  buildDrone,
  buildGoal,
  buildHorizon,
  buildMachine,
  buildScrap,
  buildTerminal,
  buildTile,
  buildWall,
  buildWire,
  createMaterials,
  releaseGeometry,
  shapeArc,
} from "./gearworks-props.mjs";

// Palette-safe sector accents: cyan-teal, emerald, solar-amber, copper-coral (zero purple).
const ACCENTS = [0x36deed, 0x22c55e, 0xf2c15b, 0xf4845f];
const GOLD = [0xffd56b, 0xffb52e, 0xfff1b8];

export function createWorld(canvas, course, sector) {
  const accent = ACCENTS[sector] || ACCENTS[0];
  const calmAtStart = prefersCalm();
  const stage = createStage(canvas, { fov: 34, calm: calmAtStart, bloom: { strength: 0.55, threshold: 1 } });
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.environment = makeEnvironment(renderer);
  scene.fog = new THREE.Fog(0x0a1730, 26, 62);

  const rows = course.tiles.length;
  const columns = course.tiles[0].length;
  const center = new THREE.Vector3((columns - 1) / 2, 0, (rows - 1) / 2 + 0.45);
  const bounds = new THREE.Box3(new THREE.Vector3(-0.75, -0.55, -0.7), new THREE.Vector3(columns - 0.25, 0.85, rows - 0.25));

  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x1a2340, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
  sun.position.set(center.x - 4.5, 8, center.z + 3.5);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const rimLight = new THREE.DirectionalLight(accent, 1.5);
  rimLight.position.set(center.x + 5, 3, center.z - 6);
  scene.add(rimLight);
  const goalLight = new THREE.PointLight(0xffb52e, 0, 3.6, 1.6);
  const botLight = new THREE.PointLight(accent, 2.2, 2.6, 1.8);
  scene.add(goalLight, botLight);

  createSky(stage, { glow: accent, horizon: 0x12294d, top: 0x040815, bottom: 0x010309 });
  createGridFloor(stage, { color: accent, y: -5, size: 90, cell: 1.6, center: [center.x, center.z], strength: 0.7 });
  createDust(stage, { count: 220, size: [20, 9, 18], center: [center.x, 1, center.z], color: accent });

  const m = createMaterials(accent);
  const horizon = buildHorizon(scene, m, center);
  const { deck, jets } = buildDeck(scene, m, columns, rows);
  const floor = new THREE.Group();
  scene.add(floor);

  const tweens = createTweens();
  const particles = createParticles(stage, { max: 800 });
  const rig = createRig(camera);
  const machines = new Map();
  const scraps = new Map();
  const boosts = [];
  const fans = [];
  const arcs = [];
  const terminals = [];
  const tileGroups = [];

  for (const [z, line] of course.tiles.entries()) {
    for (const [x, tile] of [...line].entries()) {
      const key = `${x},${z}`;
      const cell = new THREE.Group();
      cell.position.set(x, 0, z);
      floor.add(cell);
      tileGroups.push({ cell, x, z });
      buildTile(cell, m, (x + z) % 2 === 0);
      if (tile === "#") {
        const fan = buildWall(cell, m, x + z * 3);
        if (fan) fans.push(fan);
      }
      if (tile === "=") arcs.push(...buildWire(cell, m));
      if (tile === "C") machines.set(key, { ...buildMachine(cell, m), x, z });
      if (tile === "T") terminals.push({ ...buildTerminal(cell, m, sector === 3), x, z });
      if (course.scraps?.has(key)) scraps.set(key, { ...buildScrap(cell, m), x, z });
      if (course.boosts?.has(key)) boosts.push(buildBoost(cell));
    }
  }

  const bot = createBot(m, accent);
  bot.group.scale.setScalar(1.18);
  bot.place(course.position[0], course.position[1]);
  scene.add(bot.group);

  const cursor = buildCursor();
  scene.add(cursor);
  const cursorGoal = new THREE.Vector3();
  const goal = buildGoal(m);
  scene.add(goal.group);
  const hints = new THREE.Group();
  scene.add(hints);
  const hintGeometry = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 6);
  const hintMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ffff0).multiplyScalar(2) });

  const previews = new THREE.Group();
  scene.add(previews);
  const holoOn = holoMaterial(0x49f0ff, { opacity: 0.85, lines: 5 });
  const holoWarm = holoMaterial(0xffc04a, { opacity: 0.85, lines: 5 });
  const holoOff = holoMaterial(0x52688f, { opacity: 0.45, lines: 3 });
  const previewSet = (count, size) =>
    Array.from({ length: count }, () => {
      const item = block(previews, holoOff, [0, 0, 0], size, 0.025, { cast: false, receive: false });
      item.visible = false;
      return item;
    });
  const bars = previewSet(6, [0.13, 1, 0.22]);
  const signals = previewSet(2, [0.29, 0.29, 0.29]);
  const crates = previewSet(16, [0.14, 0.17, 0.14]);
  const hidePreviews = () => {
    for (const item of [...bars, ...signals, ...crates]) item.visible = false;
  };

  const drones = new Map();
  let droneFlags = { stunned: false, alarm: false };
  let trail = "none";
  let trailClock = 0;
  let viewMode = "iso";
  let powered = new Set(course.cells);
  let goalAt = null;
  let dockOpen = false;
  let lastEvent = "";

  /** Aims the camera for the chosen view. Distances come from the canvas shape, so nothing crops. */
  function frameShot(snap = false) {
    if (viewMode === "bot") {
      const target = new THREE.Vector3(bot.group.position.x, 0.35, bot.group.position.z - 0.35);
      rig.shot({ target, distance: Math.max(6.4, 7.2 / Math.max(0.8, camera.aspect)), azimuth: 0, elevation: 0.66 }, snap);
      return;
    }
    const azimuth = viewMode === "top" ? 0 : 0.26;
    const elevation = viewMode === "top" ? 1.52 : 0.86;
    const distance = fitDistance(camera, bounds, center, azimuth, elevation, viewMode === "top" ? 1.0 : 0.97);
    rig.shot({ target: center, distance, azimuth, elevation }, snap);
  }

  const refresh = () => stage.invalidate();

  function introduce() {
    frameShot();
    rig.from({ target: center, distance: rig.goal.distance * 1.85, azimuth: -1.05, elevation: 1.2 });
    for (const { cell, x, z } of tileGroups) {
      cell.position.y = -2.4;
      cell.scale.setScalar(0.01);
      tweens.add({
        duration: 0.55,
        delay: 0.1 + (x + z) * 0.055,
        curve: ease.outBack,
        update: (value, t) => {
          cell.position.y = -2.4 * (1 - value);
          cell.scale.setScalar(Math.min(1, t * 2.4));
        },
      });
    }
    bot.dropIn();
  }

  function spark(x, z, colors, options) {
    particles.burst({ x, y: 0.45, z }, { colors, ...options });
  }

  function shockwave(x, z, color) {
    particles.burst({ x, y: 0.12, z }, { colors: [color], count: 46, speed: 4.6, ring: true, gravity: 0, life: 0.55, size: 0.15 });
  }

  function flash(color, amount = 0.7) {
    if (stage.calm) return;
    stage.post.uniforms.uFlashColor.value.set(color);
    stage.post.uniforms.uFlash.value = amount;
  }

  function paintMachines() {
    const next = nextMachine(course);
    for (const [key, machine] of machines) {
      machine.state = key === next ? "target" : course.cells.has(key) ? "waiting" : "powered";
      machine.core.material = machine.state === "target" ? m.gold : machine.state === "powered" ? m.teal : m.steel;
      machine.beam.visible = machine.state === "target";
      machine.orbit.visible = machine.state !== "waiting";
    }
    const target = next && machines.get(next);
    goalLight.intensity = target ? 3 : 0;
    if (target) goalLight.position.set(target.x, 0.9, target.z);
  }

  function paintState() {
    paintMachines();
    for (const [key, scrap] of scraps) {
      const there = Boolean(course.scraps?.has(key));
      if (!there && scrap.holder.visible) spark(scrap.x, scrap.z, GOLD, { count: 34, speed: 2.4, up: 3.4 });
      scrap.holder.visible = scrap.halo.visible = there;
    }
    for (const key of powered) {
      if (course.cells.has(key)) continue;
      const machine = machines.get(key);
      if (!machine) continue;
      spark(machine.x, machine.z, [...GOLD, 0x5ffff0], { count: 90, speed: 3.6, up: 4.4, life: 1.3 });
      shockwave(machine.x, machine.z, 0xffd56b);
      rig.punch(1);
      flash(0xffe2a0, 0.55);
      bot.feel("happy", 2);
    }
    powered = new Set(course.cells);
    const open = !course.cells.size;
    for (const terminal of terminals) {
      const tone = open ? 0x2ff0d8 : 0xff4a32;
      terminal.material.uniforms.uColor.value.set(tone);
      terminal.lock.visible = !open;
      if (open && !dockOpen) shockwave(terminal.x, terminal.z, 0x2ff0d8);
    }
    dockOpen = open;
  }

  function reactToEvent() {
    const event = course.event;
    const [x, z] = course.position;
    if (event === "shock") {
      rig.shake(0.75);
      bot.bump();
      bot.feel("ouch", 1.1);
      flash(0xff4a32, 0.8);
      if (!stage.calm) stage.post.uniforms.uFringe.value = 1;
      spark(x, z, [0xff6a3d, 0xffd56b], { count: 46, speed: 3.2, up: 2.6 });
    } else if (event === "blocked" || event === "locked") {
      bot.bump();
      rig.shake(0.22);
      if (event === "locked") flash(0xff4a32, 0.35);
    } else if (event === "dock" && lastEvent !== "dock") {
      spark(x, z, [0x2ff0d8, 0xffffff], { count: 70, speed: 2.6, up: 4.5, life: 1.2 });
      flash(0x8ffff0, 0.6);
    }
    lastEvent = event;
  }

  function placeDrone(id) {
    let drone = drones.get(id);
    if (drone) return drone;
    drone = { ...buildDrone(m), goal: new THREE.Vector3(), placed: false };
    scene.add(drone.group);
    drones.set(id, drone);
    return drone;
  }

  function animateDrone(drone, id, dt, time, calm) {
    const { group, hover, ring, blades, light, shell, eye, spot, cone } = drone;
    const { stunned, alarm } = droneFlags;
    const before = group.position.clone();
    if (calm) group.position.copy(drone.goal);
    else {
      group.position.x = damp(group.position.x, drone.goal.x, 11, dt);
      group.position.z = damp(group.position.z, drone.goal.z, 11, dt);
    }
    shell.visible = stunned;
    light.visible = spot.visible = !stunned;
    eye.material = stunned ? m.teal : m.hot;
    cone.uniforms.uOpacity.value = alarm ? 0.7 : 0.38;
    if (calm) return;
    const speed = Math.max(dt, 1 / 240);
    const lean = THREE.MathUtils.clamp((group.position.x - before.x) / speed, -3, 3);
    const pitch = THREE.MathUtils.clamp((group.position.z - before.z) / speed, -3, 3);
    hover.rotation.z = damp(hover.rotation.z, -lean * 0.14, 8, dt);
    hover.rotation.x = damp(hover.rotation.x, pitch * 0.14, 8, dt);
    if (stunned) return;
    hover.position.y = 0.62 + Math.sin(time * 2.6 + id * 2) * 0.07;
    hover.rotation.y = Math.atan2(bot.group.position.x - group.position.x, bot.group.position.z - group.position.z);
    blades.rotation.y += dt * (alarm ? 11 : 5);
    ring.rotation.z += dt * (alarm ? 4 : 1.6);
    spot.scale.setScalar(1 + Math.sin(time * (alarm ? 9 : 4) + id) * 0.1);
  }

  function animate(dt, time, calm) {
    tweens.tick(dt);
    if (bot.tick(dt, time, calm)) {
      const { x, z } = bot.group.position;
      particles.burst({ x, y: 0.05, z }, { colors: [0x9fd8ff, accent], count: 16, speed: 1.7, ring: true, gravity: 0, life: 0.38, size: 0.1 });
    }
    if (trail !== "none" && !calm && (trailClock += dt) > 0.035) {
      trailClock = 0;
      const { x, z } = bot.group.position;
      const colors = trail === "sparks" ? GOLD : [accent, 0x9ffcff];
      particles.burst({ x, y: 0.18, z }, { colors, count: 2, speed: 0.35, up: 0.7, gravity: trail === "sparks" ? 2 : -0.6, life: 0.7, size: 0.11 });
    }
    botLight.position.set(bot.group.position.x, 0.75, bot.group.position.z + 0.35);
    if (viewMode === "bot") frameShot();
    rig.tick(dt, time, calm);
    for (const [id, drone] of drones) animateDrone(drone, id, dt, time, calm);
    if (cursor.visible) cursor.position.lerp(cursorGoal, calm ? 1 : 1 - Math.exp(-22 * dt));

    const t = calm ? 0.6 : time;
    for (const machine of machines.values()) {
      const rate = machine.state === "powered" ? 2.4 : machine.state === "target" ? 1.1 : 0.2;
      machine.rotor.rotation.y = t * rate;
      machine.core.rotation.set(t * rate * 0.7, t * rate, 0);
      machine.core.position.y = 0.66 + (machine.state === "target" ? Math.sin(t * 3.2) * 0.09 : 0);
      machine.orbit.position.y = machine.core.position.y;
      machine.orbit.rotation.set(Math.PI / 2 + Math.sin(t * 1.6) * 0.5, t * 1.3, 0);
    }
    fans.forEach((fan, i) => {
      fan.rotation.y = t * (i % 2 ? -2 : 2);
    });
    const live = wireIsLive(course);
    for (const arc of arcs) {
      shapeArc(arc, t, live);
      arc.material.color.setHex(live ? 0xff6a3d : 0x2ff0d8).multiplyScalar(live ? 3 : 1.4);
    }
    for (const terminal of terminals) {
      terminal.material.uniforms.uTime.value = t;
      terminal.lock.rotation.z = t * 0.8;
      if (terminal.reactor) {
        terminal.reactor.rotation.y = t * 0.9;
        terminal.reactor.position.y = 1.55 + Math.sin(t * 1.8) * 0.08;
      }
    }
    for (const scrap of scraps.values()) {
      scrap.holder.rotation.y = t * 2.2;
      scrap.holder.position.y = 0.36 + Math.sin(t * 2.4 + scrap.x) * 0.07;
    }
    for (const material of boosts) material.uniforms.uTime.value = t;
    for (const material of [holoOn, holoWarm, holoOff]) material.uniforms.uTime.value = t;
    goal.pointer.position.y = 1.72 + Math.abs(Math.sin(t * 2.8)) * 0.3;
    goal.pointer.rotation.y = t * 1.8;
    goal.beam.material.uniforms.uOpacity.value = 0.5 + Math.sin(t * 3) * 0.14;
    goal.rings.forEach((ring, i) => {
      const phase = (t * 0.8 + i * 0.5) % 1;
      ring.scale.setScalar(0.55 + phase * 0.85);
      ring.material.opacity = 1 - phase;
    });
    hints.children.forEach((dot, i) => {
      const wave = Math.max(0, Math.sin(t * 5 - i * 0.7));
      dot.scale.setScalar(0.8 + wave * 0.55);
      dot.position.y = 0.05 + wave * 0.07;
      dot.rotation.y = t;
    });
    horizon.rings[0].rotation.z = t * 0.05;
    horizon.rings[1].rotation.z = -t * 0.035;
    horizon.lights.forEach((light, i) => {
      light.visible = calm || Math.sin(t * 2 + i * 1.7) > -0.3;
    });
    jets.forEach((jet, i) => {
      jet.scale.y = 1 + Math.sin(t * 17 + i * 2) * 0.12;
    });
    deck.position.y = 0;
    particles.tick(time);
    const fx = stage.post.uniforms;
    fx.uFlash.value = calm ? 0 : damp(fx.uFlash.value, 0, 5, dt);
    fx.uFringe.value = calm ? 0 : damp(fx.uFringe.value, 0, 4, dt);
  }

  rig.attach(canvas, { yaw: 0.62, pitch: 0.3, onChange: refresh });
  stage.onResize(() => frameShot(stage.calm));
  stage.onTick(animate);
  frameShot(true);
  if (!calmAtStart) introduce();
  stage.resize();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();

  return {
    render(calm) {
      stage.setCalm(calm);
      if (calm) {
        tweens.finish();
        particles.clear();
      }
      paintState();
      const [x, z] = course.position;
      const previous = bot.group.position.clone();
      const jumped = Math.hypot(x - previous.x, z - previous.z) > 1.6;
      if (jumped) {
        spark(previous.x, previous.z, [0x9ffcff, accent], { count: 40, speed: 2.4, up: 3 });
        bot.place(x, z);
        spark(x, z, [0x9ffcff, accent], { count: 40, speed: 2.4, up: 3 });
        shockwave(x, z, accent);
        rig.shake(0.5);
      } else if (bot.moveTo(x, z, calm) && course.boosts?.has(`${x},${z}`)) {
        shockwave(x, z, 0x2ff0d8);
        rig.punch(0.6);
      }
      reactToEvent();
      refresh();
    },
    setCosmetics({ paint = "teal", topper = "antenna", trail: kind = "none" } = {}) {
      const spec = BOT_PAINTS.find((p) => p.id === paint) || BOT_PAINTS[0];
      bot.paint.color.set(spec.body);
      bot.paint.emissive.set(spec.body);
      bot.trim.color.set(spec.accent);
      bot.trim.emissive.set(spec.accent);
      bot.setTopper(topper);
      trail = kind;
      refresh();
    },
    setCameraView(mode = "iso") {
      viewMode = ["iso", "top", "bot"].includes(mode) ? mode : "iso";
      rig.resetLook();
      frameShot(stage.calm);
      refresh();
    },
    emote(calm) {
      stage.setCalm(calm);
      if (!calm) {
        const { x, z } = bot.group.position;
        bot.emote();
        spark(x, z, [...GOLD, 0x5ffff0, 0xff8a70], { count: 60, speed: 3, up: 4, life: 1.1 });
      }
      refresh();
    },
    pickTile(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height || rig.dragged) return null;
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      if (!raycaster.ray.intersectPlane(ground, hit)) return null;
      const col = Math.round(hit.x);
      const row = Math.round(hit.z);
      return row < 0 || row >= rows || col < 0 || col >= columns ? null : [col, row];
    },
    highlightTile(col, row) {
      if (col === null || col === undefined || row === null) cursor.visible = false;
      else {
        cursorGoal.set(col, 0.02, row);
        if (!cursor.visible) cursor.position.copy(cursorGoal);
        cursor.visible = true;
      }
      refresh();
    },
    chargeMachine(key, amount) {
      const machine = machines.get(key);
      if (!machine) return;
      let gained = false;
      for (const [index, lamp] of machine.lamps.entries()) {
        const on = index < amount;
        gained ||= on && lamp.material !== m.teal;
        lamp.material = on ? m.teal : m.off;
      }
      if (gained && course.cells.has(key)) {
        spark(machine.x, machine.z, [0x5ffff0, 0xffffff], { count: 36, speed: 1.8, up: 3.4 });
        shockwave(machine.x, machine.z, 0x2ff0d8);
      }
      refresh();
    },
    previewPower(base, exponent) {
      hidePreviews();
      if (base && exponent) {
        const [x, z] = course.position;
        previews.position.set(x, 0.95, z);
        const largest = Math.max(1, base ** exponent);
        for (let i = 0; i < Math.min(exponent, bars.length); i++) {
          const bar = bars[i];
          const height = Math.max(0.06, (base ** (i + 1) / largest) * 0.95);
          const grow = (value) => {
            bar.scale.y = Math.max(0.001, height * value);
            bar.position.set((i - 2.5) * 0.17, (height * value) / 2, 0);
          };
          bar.material = holoOn;
          bar.visible = true;
          if (stage.calm) grow(1);
          else {
            grow(0);
            tweens.add({ duration: 0.45, delay: i * 0.07, curve: ease.outBack, update: grow, key: `bar${i}` });
          }
        }
      }
      refresh();
    },
    previewSignals(periods, value) {
      const seconds = Number(value);
      hidePreviews();
      if (value && Number.isInteger(seconds) && seconds > 0) {
        const [x, z] = course.position;
        previews.position.set(x, 1.3, z);
        signals.forEach((lamp, i) => {
          lamp.visible = true;
          lamp.position.set(i ? 0.24 : -0.24, 0, 0);
          lamp.material = seconds % periods[i] === 0 ? holoOn : holoOff;
        });
      }
      refresh();
    },
    previewCrates(totals, count) {
      hidePreviews();
      if (Number.isInteger(count) && count > 0 && count <= crates.length) {
        const [x, z] = course.position;
        previews.position.set(x, 1.2, z);
        const even = totals.every((total) => total % count === 0);
        crates.slice(0, count).forEach((crate, i) => {
          crate.visible = true;
          crate.position.set(((i % 4) - 1.5) * 0.19, 0, (Math.floor(i / 4) - 1.5) * 0.19);
          crate.material = even ? holoOn : holoWarm;
        });
      }
      refresh();
    },
    /** Places drones. They glide unless calm; frozen drones ice over and stop. */
    setDrones(list = [], { stunned = false, alarm = false, calm = false } = {}) {
      droneFlags = { stunned, alarm };
      for (const item of list) {
        const drone = placeDrone(item.id);
        drone.group.visible = item.offline <= 0;
        drone.goal.set(item.pos[0], 0, item.pos[1]);
        const far = drone.group.position.distanceTo(drone.goal) > 1.6;
        if (!drone.placed || calm || far) drone.group.position.copy(drone.goal);
        drone.placed = true;
      }
      refresh();
    },
    /** Points the gold beam at [col, row]; null hides it. */
    setGoal(next, calm = false) {
      stage.setCalm(calm);
      goal.group.visible = Boolean(next);
      if (next) {
        goal.group.position.set(next[0], 0, next[1]);
        const key = `${next[0]},${next[1]}`;
        // A machine already has its own beam; the tall pointer is enough there.
        goal.beam.visible = !machines.has(key);
        if (key !== goalAt) shockwave(next[0], next[1], 0xffd56b);
        goalAt = key;
      }
      refresh();
    },
    /** Lays dots on every [col, row] tile of a hinted route; [] clears them. */
    setHint(tiles) {
      hints.clear();
      for (const [x, z] of tiles) {
        const dot = new THREE.Mesh(hintGeometry, hintMaterial);
        dot.position.set(x, 0.06, z);
        hints.add(dot);
      }
      refresh();
    },
    dispose() {
      rig.dispose();
      bot.screen.map?.dispose();
      for (const material of Object.values(m)) material.dispose();
      for (const material of [holoOn, holoWarm, holoOff, hintMaterial]) material.dispose();
      hintGeometry.dispose();
      stage.dispose();
      releaseGeometry();
    },
  };
}
