// The museum seen from the sea: a cutaway cliff, ten floors and an elevator shaft that is a number line.
// One floor is H units tall, so floor n and tick n share the same height.
import * as THREE from "three";
import { ball, box, brass, C, caustics, cyl, glass, glow, group, paint, put, std, wallTexture, wipe } from "./look.mjs";
import { createNil } from "./nil.mjs";

export const H = 2.4;
const FLOORS = [5, 4, 3, 2, 1, 0, -1, -2, -3, -4];
const W = 4.6; // room width on each side of the shaft
const MID = H; // the middle of the building, halfway between the vault floor and the roof
const minus = (n) => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : "0");

export function createBuilding(engine, label) {
  const root = new THREE.Group();
  const { scene, camera, tween } = engine;
  scene.add(root);

  // Painted sky and sea. Its horizon is placed so that it lines up with sea level in front of it.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 100), new THREE.MeshBasicMaterial({ toneMapped: false, map: paint(16, 1024, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, 0, h);
    for (const [at, col] of [[0, "#8fb9c4"], [0.3, "#f0dcae"], [0.495, "#fbeecb"], [0.5, "#5fc7bf"], [0.56, "#1c7f86"], [0.72, "#0d4655"], [1, "#05202c"]]) a.addColorStop(at, col);
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
  }) }));
  sky.position.z = -14;
  const light = caustics();
  light.repeat.set(9, 3);
  const ripples = new THREE.Mesh(new THREE.PlaneGeometry(80, 22), new THREE.MeshBasicMaterial({ map: light, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  ripples.position.set(0, -11, -6);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 14, 40, 6), new THREE.MeshStandardMaterial({ color: 0x7fd8cf, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, flatShading: true }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.z = 1;
  root.add(sky, ripples, sea, cliff());

  const rooms = new Map();
  for (const n of FLOORS) {
    const deep = n < 0;
    const y = n * H;
    const wall = wallTexture(deep, n + 7);
    const mats = [];
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      const mat = new THREE.MeshBasicMaterial({ map: wall });
      mats.push(mat);
      g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(W, H - 0.16), mat), side * (W / 2 + 1), y + H / 2, -1.6));
      g.add(box(0.18, H, 3.2, std(deep ? 0x1c5a66 : C.sand), side * (W + 1.05), y + H / 2, 0));
      g.add(box(W, 0.14, 3.3, std(deep ? 0x235f69 : 0xd8c49a), side * (W / 2 + 1), y, 0), box(W, 0.07, 0.07, brass(), side * (W / 2 + 1), y, 1.68));
    }
    const art = emblem(n);
    g.add(art);
    root.add(g);
    rooms.set(n, { mats, art, deep, k: 0 });
  }
  root.add(box(2 * W + 2.9, 0.3, 3.8, std(C.sand), 0, 6 * H + 0.1, 0), dome());

  // The shaft: rails, integer ticks with numbers, and finer ticks that return as the lower floors are lit.
  const top = 6 * H;
  const bottom = -4 * H;
  root.add(box(0.12, top - bottom, 0.12, brass(), -0.95, (top + bottom) / 2, 1.5), box(0.12, top - bottom, 0.12, brass(), 0.95, (top + bottom) / 2, 1.5));
  root.add(put(new THREE.Mesh(new THREE.PlaneGeometry(1.8, top - bottom), glass(0xd7f3ef, 0.2)), 0, (top + bottom) / 2, -1.4));
  const spine = box(0.1, top - bottom, 0.1, glow(0x4a5963), 0, (top + bottom) / 2, -1.2);
  root.add(spine);
  const ticks = new Map();
  for (const n of FLOORS) {
    const t = box(n === 0 ? 1.9 : 1.8, n === 0 ? 0.13 : 0.08, 0.1, glow(0x4a5963), 0, n * H, 1.55);
    const num = label(minus(n), { size: 0.74, color: n === 0 ? "#7a5410" : "#17324d", ring: n === 0 ? "#f2c15b" : null });
    num.position.set(0, n * H, 1.65);
    root.add(t, num);
    ticks.set(n, t);
  }
  const fine = new THREE.Group();
  for (let i = -15; i < 20; i++) if (i % 4) fine.add(box(i % 2 ? 0.35 : 0.55, 0.045, 0.06, glow(C.glow), i % 2 ? -0.72 : -0.64, (i * H) / 4, 1.55));
  root.add(fine);

  const stone = ball(0.42, std(C.brass, { roughness: 0.25, metalness: 0.6, flatShading: true }), 0, 0, 2.2);
  const cab = group(put(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.95, 1.4), glass(0xbfeee8, 0.22)), 0, 1.05, 0), box(1.6, 0.1, 1.5, brass(), 0, 0.05, 0), box(1.6, 0.1, 1.5, brass(), 0, 2.05, 0));
  cab.position.z = 0.4;
  const nil = createNil();
  nil.node.scale.setScalar(0.8);
  nil.node.position.set(0, 1.05, 0);
  cab.add(nil.node);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, top - bottom, 12, 1, true), glass(0xffe9a8, 0.6));
  beam.position.set(0, (top + bottom) / 2, 0.2);
  root.add(stone, cab, beam);

  const tone = (n, k) => {
    const r = rooms.get(n);
    r.k = k;
    const v = 0.3 + 0.7 * k;
    for (const m of r.mats) m.color.setRGB(v, v, r.deep ? v : v * 0.97);
    ticks.get(n).material.color.set(0x55636d).lerp(new THREE.Color(r.deep ? C.glow : C.brass), k);
  };
  let known = null;
  function lights(state, instant) {
    for (const n of FLOORS) {
      const to = state.lit[n] ? 1 : 0;
      const from = rooms.get(n).k;
      if (!known || instant || from === to) tone(n, to);
      else tween(900, (k) => tone(n, from + (to - from) * k));
    }
    fine.visible = state.lit[-1];
    beam.visible = state.beam;
    stone.visible = state.vault || state.turn;
    spine.material.color.set(state.lit[-3] ? C.glow : 0x55636d);
    nil.upgrade([0, -1, -2, -3, 1, 2, 3, 4, 5].map((n) => state.lit[n]));
    known = state;
    engine.wake();
  }

  const stopTick = engine.onTick((t) => {
    nil.tick(t);
    light.offset.set(t * 0.012, t * 0.02);
    const p = sea.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * Math.sin(p.getX(i) * 0.8 + t) + 0.06 * Math.cos(p.getY(i) * 1.1 + t * 1.3));
    p.needsUpdate = true;
    stone.rotation.y = t * 0.5;
  });

  const look = { x: 0, y: MID, z: 46 };
  const aim = () => {
    camera.fov = 34;
    camera.position.set(look.x, look.y, look.z);
    camera.lookAt(look.x, look.y, 0);
    camera.updateProjectionMatrix();
    // Parallax: raise or lower the painting so its horizon stays at sea level for this camera.
    sky.position.y = look.y - look.y * ((look.z + 14) / look.z);
  };
  /** Distance that shows `h` units of height and `w` units of width. */
  const back = (h, w) => Math.max(h, w / camera.aspect) / (2 * Math.tan((17 * Math.PI) / 180));
  const whole = () => ({ x: 0, y: MID, z: back(25.6, 13.5) });
  const near = (n) => ({ x: 0, y: n * H + H / 2, z: back(5.4, 10) });
  const fly = (to, ms) => {
    const from = { ...look };
    return tween(ms, (k) => {
      for (const a of ["x", "y", "z"]) look[a] = from[a] + (to[a] - from[a]) * k;
      aim();
    }).done;
  };
  let floor = 0;
  return {
    root, rooms, lights, stone, spine, fine, look, aim, back, fly, whole,
    show(v) {
      root.visible = v;
    },
    settle() {
      engine.frame(() => {
        Object.assign(look, whole());
        aim();
      });
    },
    place(n) {
      floor = n;
      cab.position.y = n * H;
    },
    /** Ride from the current floor, following the cab. */
    async ride(to) {
      engine.frame(null);
      const from = floor;
      floor = to;
      const ms = Math.min(1500, 450 + 180 * Math.abs(to - from));
      Object.assign(look, near(from));
      aim();
      await tween(ms, (k) => {
        const y = from + (to - from) * k;
        cab.position.y = y * H;
        Object.assign(look, near(y));
        aim();
      }).done;
    },
    zoomTo: (n) => {
      engine.frame(null);
      return fly(near(n), 700);
    },
    floorAt(e) {
      const p = engine.meet(e, new THREE.Plane(new THREE.Vector3(0, 0, 1), -1));
      const n = p && Math.abs(p.x) < W + 1.2 ? Math.floor(p.y / H) : null;
      return FLOORS.includes(n) ? n : null;
    },
    dispose() {
      stopTick();
      wipe(root);
    },
  };
}

function cliff() {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(20, 34, 12, 20);
    const p = geo.attributes.position;
    const col = [];
    const hi = new THREE.Color(0xd9c49a);
    const lo = new THREE.Color(0x0c3b48);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const bump = Math.sin(x * 1.7 + side) * Math.cos(y * 0.9) + 0.6 * Math.sin(y * 2.3 + x);
      const u = x + 10; // 0 at the museum wall
      p.setXYZ(i, side * (5.55 + u), y - 3 - 0.018 * u * u * (y > 8 ? 2.2 : 1) - (y > 14 ? 0.25 * u : 0), -1 + bump * 0.75 - 0.22 * u);
      const wy = p.getY(i);
      c.copy(hi).lerp(lo, THREE.MathUtils.smoothstep(-wy, -0.5, 5)).multiplyScalar(0.82 + 0.18 * bump);
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, std(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: 1 })));
  }
  return g;
}
function dome() {
  const d = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0x2c8f8c, { roughness: 0.35, metalness: 0.4, flatShading: true }));
  d.position.y = 6 * H + 0.25;
  const scope = cyl(0.22, 0.3, 1.8, brass(), 14, 0.9, 6 * H + 2, 1);
  scope.rotation.set(0.5, 0, -0.7);
  return group(d, scope);
}

/** A small sculpture on each floor, so the building can be read at a glance. */
function emblem(n) {
  const g = new THREE.Group();
  const at = (o, x, y = 0, z = 0) => g.add(put(o, x, y, z));
  const t = std(C.teal, { roughness: 0.4 });
  const b = brass();
  const cr = std(C.coral, { roughness: 0.5 });
  const make = {
    0: () => { for (const s of [-1, 1]) at(new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 6), s < 0 ? t : b), s * 3.2, 0.95 + (s > 0 ? 0 : 0.15)); g.children[0].rotation.x = Math.PI; },
    "-1": () => { for (const [i, r] of [0.75, 0.5, 0.28].entries()) at(new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 28), i % 2 ? t : b), -3.3 + i * 0.05, 1.1, i * 0.35); for (let i = 0; i < 7; i++) at(box(0.06, i % 3 ? 0.35 : 0.7, 0.06, b), 2.1 + i * 0.36, 0.9); },
    "-2": () => { at(new THREE.Mesh(new THREE.OctahedronGeometry(0.6), t), -4.3, 1); at(box(2, 0.07, 0.07, glow(C.coral)), -2.8, 1); at(new THREE.Mesh(new THREE.OctahedronGeometry(0.45), b), 3.4, 1); },
    "-3": () => { for (let i = 0; i < 5; i++) at(cyl(0.16, 0.16, 0.5 + i * 0.3, i % 2 ? t : cr, 12), -4.4 + i * 0.6, 0.35 + i * 0.15); at(cyl(0.2, 0.2, 1.6, std(C.white), 12), 3.3, 1.1); at(ball(0.34, cr), 3.3, 0.4); },
    "-4": () => { at(cyl(0.95, 0.95, 0.3, b, 24), -3.3, 1.1); g.children[0].rotation.x = Math.PI / 2; at(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 24), t), 3.3, 1.1); },
    1: () => { at(box(2.6, 0.06, 1.8, t), -3.3, 0.75); g.children[0].rotation.x = 0.7; at(ball(0.65, std(C.teal, { flatShading: true })), 3.3, 1.05); },
    2: () => { for (let i = 0; i < 4; i++) at(box(0.5, 0.6 + (i % 3) * 0.45, 0.5, i % 2 ? t : std(C.stone)), -4.4 + i * 0.75, 0.4 + (i % 3) * 0.22); at(box(2.4, 0.1, 0.1, b), 3.2, 0.6); at(ball(0.2, cr), 4.4, 0.6); },
    3: () => { at(box(1.5, 0.9, 1, std(C.stone)), -3.4, 0.55); at(new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.6, 4), cr), -3.4, 1.3); g.children[1].rotation.y = Math.PI / 4; at(box(0.1, 1.5, 0.1, b), 2.8, 0.85); at(box(1.1, 0.1, 0.1, b), 3.3, 0.15); },
    4: () => { at(new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.7, 8), std(0xa97c4a, { flatShading: true })), -3.3, 0.4); at(cyl(0.05, 0.05, 1.1, b, 8), -3, 1.1); for (const x of [2.5, 3.4, 4.2]) at(ball(0.42, std(0x4d8f57, { flatShading: true })), x, 0.5); },
    5: () => { for (const x of [-4.2, -2.9]) at(box(0.9, 1.4, 0.08, std(0xdff6f4, { roughness: 0.04, metalness: 1 })), x, 0.95); at(cyl(0.6, 0.6, 0.12, glass(C.brass, 0.7), 24), 3.3, 1.1); g.children[2].rotation.x = Math.PI / 2; },
  };
  make[n]();
  g.position.y = n * H;
  return g;
}
