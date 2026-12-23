// Smoothie Recipe Lab, the 3D factory floor. It shows the counts game.js holds and
// reacts to the verdict game.js reached. It never decides anything.
import * as THREE from "three";
import {
  beamMaterial,
  createGridFloor,
  createSky,
  makeEnvironment,
  neon,
  roundedBox,
} from "/shared/arena3d/kit.mjs";
import { createTweens, ease, offerMotion, prefersCalm } from "/shared/arena3d/motion.mjs";
import { createDust, createParticles } from "/shared/arena3d/particles.mjs";
import { createRig, fitDistance } from "/shared/arena3d/rig.mjs";
import { createStage } from "/shared/arena3d/stage.mjs";

const TONE = {
  strawberry: 0xff4f73,
  banana: 0xffcf4a,
  teal: 0x22d9cc,
  good: 0x3df5a0,
  bad: 0xff5c4d,
  coin: 0xffd24a,
  scoop: 0x7fd4ff,
};
const MAX = 60; // Most scoops of one fruit drawn; the sign always states the true count.
const CELL = 0.56;
const RACK_X = 1.75; // Where each fruit rack starts, measured from the blender.

export function createFactory(mount, engineCanvas, ui) {
  const canvas = document.createElement("canvas");
  canvas.className = "lab-floor";
  canvas.setAttribute("aria-hidden", "true");
  // Hidden, not removed: the engine canvas is what gives the mount its height.
  engineCanvas.style.visibility = "hidden";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  engineCanvas.after(canvas);

  const stage = createStage(canvas, {
    fov: 36,
    calm: prefersCalm(),
    exposure: 1.1,
    bloom: { strength: 0.5, threshold: 1 },
  });
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.environment = makeEnvironment(renderer);
  scene.fog = new THREE.Fog(0x0b1c36, 30, 70);
  createSky(stage, { top: 0x071027, horizon: 0x1b4470, bottom: 0x040813, glow: 0x1fa6a2 });
  createGridFloor(stage, { y: -1.6, color: 0x2fd6ff, strength: 0.7 });
  const dust = createDust(stage, { count: 120, size: [20, 7, 12] });
  const particles = createParticles(stage, { max: 500 });
  scene.add(new THREE.HemisphereLight(0xd6ecff, 0x1a2740, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
  sun.position.set(-5, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const tweens = createTweens();
  const rig = createRig(camera);
  const spare = new Set(); // Resources not attached to the scene when disposing.

  /* ---------- materials and geometry ---------- */
  const keep = (thing) => {
    spare.add(thing);
    return thing;
  };
  const metal = (color, extra = {}) =>
    keep(new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.34, ...extra }));
  const glow = (color, strength = 0.5) =>
    keep(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: strength,
        roughness: 0.35,
        metalness: 0.15,
      }),
    );
  const mat = {
    deck: metal(0x24405f, { roughness: 0.5 }),
    hull: metal(0x172a46),
    dark: metal(0x0a1323, { roughness: 0.28 }),
    shell: metal(0xdfe8f2, { metalness: 0.25 }),
    steel: metal(0x8ea6c2),
    glass: keep(
      new THREE.MeshStandardMaterial({
        color: 0xbfe6ff,
        transparent: true,
        opacity: 0.2,
        roughness: 0.06,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    strawberry: glow(TONE.strawberry, 0.35),
    banana: glow(TONE.banana, 0.3),
    coin: metal(TONE.coin, { emissive: 0x6a4200, emissiveIntensity: 0.7 }),
    scoop: glow(TONE.scoop, 0.35),
    teal: keep(neon(TONE.teal, 1.5)),
    red: keep(neon(TONE.bad, 1.8)),
    ghost: keep(new THREE.MeshBasicMaterial({ color: TONE.bad, wireframe: true })),
    lamp: keep(
      new THREE.MeshStandardMaterial({ color: 0x33415a, emissive: 0x000000, roughness: 0.3 }),
    ),
  };
  const geo = {
    scoop: keep(new THREE.SphereGeometry(0.22, 20, 14)),
    coin: keep(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 22)),
    socket: keep(new THREE.TorusGeometry(0.22, 0.025, 8, 32).rotateX(Math.PI / 2)),
    cup: keep(new THREE.CylinderGeometry(0.36, 0.29, 1.5, 24, 1, true)),
    cupBase: keep(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 24)),
  };
  const mesh = (parent, geometry, material, [x, y, z] = [0, 0, 0], shadow = true) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = object.receiveShadow = shadow;
    parent.add(object);
    return object;
  };
  const block = (parent, material, at, [w, h, d], radius = 0.08) =>
    mesh(parent, keep(roundedBox(w, h, d, radius, 2)), material, at);
  const tube = (parent, material, at, top, bottom, height, open = false) =>
    mesh(parent, keep(new THREE.CylinderGeometry(top, bottom, height, 28, 1, open)), material, at);

  /* ---------- signs ---------- */
  function sign(parent, at, width = 1.7) {
    const surface = document.createElement("canvas");
    surface.width = 384;
    surface.height = 96;
    const map = new THREE.CanvasTexture(surface);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
    sprite.scale.set(width, width / 4, 1);
    sprite.position.set(...at);
    sprite.renderOrder = 5;
    parent.add(sprite);
    return (text, color = "#eef7ff") => {
      const g = surface.getContext("2d");
      g.clearRect(0, 0, 384, 96);
      g.fillStyle = "rgba(6,14,30,0.9)";
      g.beginPath();
      g.roundRect(4, 8, 376, 80, 40);
      g.fill();
      g.fillStyle = color;
      g.font = "800 46px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 192, 50);
      map.needsUpdate = true;
    };
  }

  /* ---------- the works ---------- */
  const room = new THREE.Group();
  scene.add(room);
  block(room, mat.deck, [0, -0.45, 0.4], [13, 0.9, 6.4], 0.3);
  block(room, mat.teal, [0, -0.35, 3.62], [12.2, 0.05, 0.03], 0.01);
  for (const x of [-5.4, -3.2, 3.2, 5.4]) {
    tube(room, mat.hull, [x, 1.8, -2.4], 0.5, 0.5, 4.2);
    for (const y of [0.8, 2.6])
      mesh(
        room,
        keep(new THREE.TorusGeometry(0.52, 0.04, 8, 32).rotateX(Math.PI / 2)),
        mat.teal,
        [x, y, -2.4],
        false,
      );
  }
  block(room, mat.steel, [0, 3.9, -2.4], [11.6, 0.22, 0.22]);

  // Conveyor along the front edge, with lights that travel.
  block(room, mat.dark, [0, 0.04, 2.75], [11.5, 0.1, 0.5], 0.04);
  const pulses = Array.from({ length: 9 }, (_, i) =>
    block(room, mat.teal, [i * 1.25 - 5, 0.11, 2.75], [0.3, 0.04, 0.3], 0.01),
  );

  // The blender.
  const blender = new THREE.Group();
  room.add(blender);
  tube(blender, mat.hull, [0, 0.3, 0], 1.0, 1.15, 0.6);
  mesh(
    blender,
    keep(new THREE.TorusGeometry(1.02, 0.045, 8, 48).rotateX(Math.PI / 2)),
    mat.teal,
    [0, 0.6, 0],
    false,
  );
  tube(blender, mat.glass, [0, 1.75, 0], 1.05, 0.88, 2.3, true).castShadow = false;
  mesh(
    blender,
    keep(new THREE.TorusGeometry(1.06, 0.06, 8, 48).rotateX(Math.PI / 2)),
    mat.steel,
    [0, 2.9, 0],
  );
  const liquidMaterial = keep(
    new THREE.MeshStandardMaterial({
      color: TONE.strawberry,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
      emissive: TONE.strawberry,
      emissiveIntensity: 0.25,
    }),
  );
  const liquid = tube(blender, liquidMaterial, [0, 0.62, 0], 0.98, 0.84, 1);
  liquid.geometry.translate(0, 0.5, 0);
  liquid.scale.y = 0.001;
  liquid.visible = false;
  const rotor = new THREE.Group();
  rotor.position.y = 0.72;
  blender.add(rotor);
  for (let i = 0; i < 4; i++)
    block(rotor, mat.shell, [0, 0, 0], [1.3, 0.05, 0.12], 0.02).rotation.y = (i * Math.PI) / 4;
  const lamp = mesh(
    blender,
    keep(new THREE.SphereGeometry(0.17, 18, 14)),
    mat.lamp,
    [0, 3.45, 0],
    false,
  );
  tube(blender, mat.steel, [0, 3.14, 0], 0.04, 0.04, 0.46);
  const beam = tube(
    blender,
    keep(beamMaterial(TONE.good, { opacity: 0.55 })),
    [0, 4.9, 0],
    0.1,
    0.4,
    3,
    true,
  );
  beam.visible = false;

  /* ---------- ratio racks ---------- */
  const ratio = new THREE.Group();
  room.add(ratio);
  function makeRack(fruit, side) {
    const group = new THREE.Group();
    ratio.add(group);
    const label = sign(group, [side * (RACK_X + 0.55), 2.1, 0]);
    // A dispenser chute that drops each scoop.
    tube(group, mat.steel, [side * (RACK_X + 0.55), 3.15, 0], 0.34, 0.2, 0.8);
    mesh(
      group,
      keep(new THREE.TorusGeometry(0.35, 0.05, 8, 32).rotateX(Math.PI / 2)),
      mat[fruit],
      [side * (RACK_X + 0.55), 3.55, 0],
      false,
    );
    const scoops = new THREE.InstancedMesh(geo.scoop, mat[fruit], MAX);
    scoops.castShadow = true;
    scoops.frustumCulled = false;
    scoops.count = 0;
    group.add(scoops);
    const sockets = new THREE.InstancedMesh(geo.socket, mat.teal, MAX);
    const extras = new THREE.InstancedMesh(geo.socket, mat.red, MAX);
    sockets.frustumCulled = extras.frustumCulled = false;
    group.add(sockets, extras);
    const trays = new THREE.Group();
    group.add(trays);
    return { fruit, side, group, label, scoops, sockets, extras, trays, count: 0, need: 0, per: 1 };
  }
  const racks = { strawberry: makeRack("strawberry", -1), banana: makeRack("banana", 1) };
  const dummy = new THREE.Object3D();

  /** Slot i of a rack: one column for each copy of the base ratio. */
  function slot(rack, i) {
    const column = Math.floor(i / rack.per);
    const row = i % rack.per;
    return [rack.side * (RACK_X + column * (CELL + 0.14)), 0.06, 1.7 - row * CELL];
  }
  function place(instanced, index, [x, y, z], scale = 1) {
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    instanced.setMatrixAt(index, dummy.matrix);
    instanced.instanceMatrix.needsUpdate = true;
  }
  function drawRack(rack, drop = -1, progress = 1) {
    const shown = Math.min(rack.count, MAX);
    rack.scoops.count = shown;
    for (let i = 0; i < shown; i++) {
      const [x, y, z] = slot(rack, i);
      if (i === drop) {
        const from = rack.side * (RACK_X + 0.55);
        place(rack.scoops, i, [
          from + (x - from) * progress,
          2.8 + (y + 0.2 - 2.8) * progress ** 2,
          z * progress,
        ]);
      } else place(rack.scoops, i, [x, y + 0.2, z]);
    }
    rack.sockets.count = Math.min(rack.need, MAX);
    for (let i = 0; i < rack.sockets.count; i++) place(rack.sockets, i, slot(rack, i));
    rack.extras.count = Math.max(0, shown - rack.need);
    for (let i = 0; i < rack.extras.count; i++) place(rack.extras, i, slot(rack, rack.need + i));
    const icon = rack.fruit === "strawberry" ? "🍓" : "🍌";
    rack.label(
      `${icon} ${rack.count} / ${rack.need}`,
      rack.count > rack.need ? "#ff8a7a" : "#eef7ff",
    );
  }

  /* ---------- unit rate cups ---------- */
  const rate = new THREE.Group();
  room.add(rate);
  let cups = [];
  const supply = sign(rate, [0, 2.5, 0.6], 2.2);
  const perCup = sign(rate, [0, 2.0, 1.4], 2.2);
  const tokens = new THREE.InstancedMesh(geo.coin, mat.coin, 200);
  const missing = new THREE.InstancedMesh(geo.coin, mat.ghost, 100);
  tokens.castShadow = true;
  tokens.frustumCulled = missing.frustumCulled = false;
  rate.add(tokens, missing);
  let order = null;

  function drawRate(guess) {
    const { total, count, unit } = order;
    const round = unit !== "$";
    tokens.geometry = round ? geo.scoop : geo.coin;
    tokens.material = round ? mat.scoop : mat.coin;
    missing.geometry = tokens.geometry;
    const height = round ? 0.34 : 0.11;
    const scale = round ? 0.75 : 1;
    let used = 0;
    let real = 0;
    let ghost = 0;
    // Deal one token to every cup in turn, from the fixed supply.
    for (let level = 0; level < Math.min(guess, 12); level++) {
      for (const x of cups) {
        const at = [x, 0.14 + height * (level + 0.5), 1.4];
        if (used < total) {
          place(tokens, real++, at, scale);
          used++;
        } else place(missing, ghost++, at, scale);
      }
    }
    const left = total - used;
    for (let i = 0; i < left; i++)
      place(
        tokens,
        real++,
        [((i % 10) - 4.5) * 0.45, 0.14, 2.35 + Math.floor(i / 10) * 0.42],
        scale,
      );
    tokens.count = real;
    missing.count = ghost;
    const money = unit === "$";
    const short = guess * count - total;
    const exact = money ? `$${-short} left of $${total}` : `scoops: ${-short} left of ${total}`;
    const over = money ? `$${short} short` : `scoops: ${short} short`;
    supply(short > 0 ? over : exact, short > 0 ? "#ff8a7a" : "#eef7ff");
    perCup(unit === "$" ? `$${guess} each` : `${guess} per serving`);
  }

  function buildCups(count) {
    for (const child of rate.children.filter((c) => c.userData.cup)) rate.remove(child);
    cups = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 1.0);
    for (const x of cups) {
      const cup = new THREE.Group();
      cup.userData.cup = true;
      cup.position.set(x, 0, 1.4);
      mesh(cup, geo.cup, mat.glass, [0, 0.85, 0], false);
      mesh(cup, geo.cupBase, mat.steel, [0, 0.06, 0]);
      mesh(cup, geo.socket, mat.teal, [0, 1.6, 0], false).scale.setScalar(1.65);
      rate.add(cup);
    }
  }

  /* ---------- camera ---------- */
  const box = new THREE.Box3();
  function span() {
    if (order?.kind === "rate") {
      const half = Math.max(2.6, order.count * 0.55);
      box.min.set(-half, 0, -0.6);
      box.max.set(half, 3.3, 2.9);
      return;
    }
    const columns = Math.max(
      1,
      ...Object.values(racks).map((r) =>
        Math.ceil(Math.max(r.need, Math.min(r.count, MAX)) / r.per),
      ),
    );
    const half = Math.max(3.1, RACK_X + (columns - 1) * (CELL + 0.14) + 0.6);
    box.min.set(-half, 0, -0.8);
    box.max.set(half, 3.6, 2.0);
  }

  /** Frames the shot in the gap the HTML cards and buttons leave free. */
  function frame(snap = false) {
    const { width, height } = stage.size;
    if (!width || !height) return;
    const base = canvas.getBoundingClientRect();
    const rect = (selector) => {
      const r =
        ui.querySelector(selector)?.getBoundingClientRect() ||
        mount.querySelector(selector)?.getBoundingClientRect();
      return r?.width ? r : null;
    };
    const ticket = rect("#order-ticket");
    const visual = rect("#math-visualizer");
    const controls = rect("#controls-panel");
    const task = rect(".e3d-hud-task");
    const stacked = width <= 768;
    let x0 = 0;
    let x1 = width;
    let y0 = height * 0.1;
    let y1 = height;
    if (controls) y1 = controls.top - base.top - 8;
    if (stacked && visual) y0 = visual.bottom - base.top + 6;
    if (!stacked && ticket && visual) {
      x0 = ticket.right - base.left + 10;
      x1 = visual.left - base.left - 10;
      y0 = Math.min(height * 0.28, task ? task.bottom - base.top : height * 0.14);
    }
    const w = Math.max(160, x1 - x0);
    const h = Math.max(140, y1 - y0);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -x0, -(y1 - h), width, height);
    span();
    const target = box.getCenter(new THREE.Vector3());
    const elevation = 0.38;
    const distance = fitDistance(camera, box, target, 0, elevation, 1.0);
    rig.shot({ target, distance, azimuth: 0, elevation }, snap || stage.calm);
    stage.invalidate();
  }
  stage.onResize(() => frame(true));

  /* ---------- state from the game ---------- */
  function status(kind) {
    const color = kind === "good" ? TONE.good : kind === "bad" ? TONE.bad : 0x000000;
    mat.lamp.color.setHex(kind ? color : 0x33415a);
    mat.lamp.emissive.setHex(color);
    mat.lamp.emissiveIntensity = kind ? 2 : 0;
    beam.visible = kind === "good";
    stage.invalidate();
  }

  function setLiquid(level, color) {
    liquid.visible = level > 0.001;
    liquid.scale.y = Math.max(0.001, level);
    if (color !== undefined) {
      liquidMaterial.color.setHex(color);
      liquidMaterial.emissive.setHex(color);
    }
  }

  /** The mix so far: height follows the number of scoops, color follows the share of each fruit. */
  function mixLiquid() {
    const s = racks.strawberry.count;
    const b = racks.banana.count;
    const need = racks.strawberry.need + racks.banana.need;
    if (!(s + b)) return setLiquid(0);
    const color = new THREE.Color(TONE.banana).lerp(new THREE.Color(TONE.strawberry), s / (s + b));
    setLiquid(Math.min(2.1, (2.1 * (s + b)) / Math.max(1, need)), color.getHex());
  }

  /** New order. `base` is the simplified ratio used to group the racks. */
  function setOrder(next, base) {
    order = next;
    tweens.finish();
    const isRate = next.kind === "rate";
    ratio.visible = !isRate;
    rate.visible = isRate;
    blender.position.set(0, 0, isRate ? -1.1 : 0);
    status(null);
    if (isRate) {
      buildCups(next.count);
      setLiquid(0);
      drawRate(0);
    } else {
      Object.assign(racks.strawberry, { need: next.a, per: base[0] });
      Object.assign(racks.banana, { need: next.b, per: base[1] });
      for (const rack of Object.values(racks)) {
        for (const tray of [...rack.trays.children]) {
          rack.trays.remove(tray);
          tray.geometry.dispose();
        }
        const columns = rack.need / rack.per;
        for (let c = 0; c < columns; c++) {
          const [x] = slot(rack, c * rack.per);
          block(
            rack.trays,
            mat.hull,
            [x, 0.01, 1.7 - ((rack.per - 1) * CELL) / 2],
            [CELL, 0.06, rack.per * CELL + 0.04],
            0.025,
          );
        }
      }
      reset();
    }
    frame();
  }

  function setCounts(strawberry, banana) {
    status(null);
    // On a narrow screen the motion offer covers the racks, so it steps aside once play starts.
    if (strawberry + banana > 0 && mount.clientWidth <= 768) mount.querySelector(":scope > .motion-offer")?.remove();
    for (const [fruit, count] of [
      ["strawberry", strawberry],
      ["banana", banana],
    ]) {
      const rack = racks[fruit];
      const added = count > rack.count;
      rack.count = count;
      drawRack(rack);
      if (added && !stage.calm && count <= MAX) {
        const index = count - 1;
        tweens.add({
          key: `drop-${fruit}`,
          duration: 0.45,
          curve: ease.linear,
          update: (k) => drawRack(rack, index, k),
        });
        particles.burst(new THREE.Vector3(rack.side * (RACK_X + 0.55), 2.8, 0), {
          count: 10,
          colors: [TONE[fruit]],
          speed: 1.2,
          up: 0.6,
        });
      }
    }
    mixLiquid();
    frame();
  }

  /** Empties the floor for another try. The verdict lamp stays until the student acts again. */
  function reset() {
    tweens.finish();
    room.position.x = 0;
    setLiquid(0);
    if (order?.kind === "rate") drawRate(0);
    else
      for (const rack of Object.values(racks)) {
        rack.count = 0;
        drawRack(rack);
      }
    stage.invalidate();
  }

  function setGuess(guess) {
    if (order?.kind !== "rate") return;
    drawRate(guess);
    status(null);
    if (!stage.calm) rig.punch(0.25);
    stage.invalidate();
  }

  function burst(at, colors, count, extra = {}) {
    particles.burst(at, { count, colors, speed: 3.2, up: 3, size: 0.13, life: 1.2, ...extra });
  }

  /** Shows the verdict the game reached. Purely visual; the game keeps its own timers. */
  function react(correct) {
    status(correct ? "good" : "bad");
    const color = correct
      ? order.kind === "rate"
        ? TONE.good
        : liquidMaterial.color.getHex()
      : 0x795548;
    if (stage.calm) {
      setLiquid(correct ? 2.1 : 1.2, color);
      return stage.invalidate();
    }
    const from = liquid.visible ? liquid.scale.y : 0;
    tweens.add({
      key: "blend",
      duration: correct ? 0.9 : 0.6,
      curve: ease.inOutCubic,
      update: (k) => {
        setLiquid(from + ((correct ? 2.1 : 1.2) - from) * k, color);
        rotor.rotation.y = k * Math.PI * (correct ? 14 : 3);
        room.position.x = correct ? 0 : Math.sin(k * Math.PI * 12) * 0.12 * (1 - k);
      },
      done: () => (room.position.x = 0),
    });
    if (correct) {
      rig.punch(1);
      burst(new THREE.Vector3(0, 3.1, blender.position.z), [TONE.good, TONE.teal, 0xffffff], 90);
      if (order.kind === "rate")
        for (const x of cups) burst(new THREE.Vector3(x, 1.7, 1.4), [TONE.good, TONE.coin], 14);
    } else {
      rig.shake(0.7);
      burst(new THREE.Vector3(0, 3.0, blender.position.z), [TONE.bad, 0xffa040], 50);
    }
    stage.invalidate();
  }

  function celebrate() {
    for (const x of [-3, 0, 3])
      burst(new THREE.Vector3(x, 3, 0.5), [TONE.strawberry, TONE.banana, TONE.teal], 60);
    stage.invalidate();
  }

  /* ---------- motion ---------- */
  stage.onTick((dt, time, still) => {
    tweens.tick(dt);
    particles.tick(time);
    dust?.tick?.(time);
    rig.tick(dt, time, still);
    if (still) return;
    pulses.forEach((p, i) => (p.position.x = ((time * 0.8 + i * 1.25) % 11.25) - 5.6));
    if (!tweens.busy) rotor.rotation.y += dt * 1.4;
  });
  rig.attach(canvas, { yaw: 0.45, pitch: 0.2, onChange: () => stage.invalidate() });
  if (!stage.calm)
    rig.shot(
      { target: new THREE.Vector3(0, 1.2, 0), distance: 26, azimuth: 0.6, elevation: 0.7 },
      true,
    );
  const chip = offerMotion(mount, {
    onEnable: () => {
      stage.setCalm(false);
      frame();
    },
  });
  // Clear of the toolbar at the top on wide screens, and of the cards on narrow ones.
  const chipAt = mount.clientWidth > 768 ? { top: "48px", bottom: "auto" } : { top: "auto", bottom: "190px" };
  if (chip) Object.assign(chip.style, chipAt, { zIndex: "30" });

  return {
    setOrder,
    reset,
    setCounts,
    setGuess,
    react,
    celebrate,
    reframe: () => frame(),
    dispose() {
      tweens.finish();
      chip?.remove();
      rig.dispose();
      for (const thing of spare) thing.dispose();
      for (const rack of Object.values(racks))
        for (const m of [rack.scoops, rack.sockets, rack.extras]) m.dispose();
      tokens.dispose();
      missing.dispose();
      stage.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      engineCanvas.style.visibility = "";
    },
  };
}
