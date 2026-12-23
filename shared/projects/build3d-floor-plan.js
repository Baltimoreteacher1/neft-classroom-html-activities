/* "floor-plan" (Unit 5: Dream Room Designer, Unit 8 escape room). The student sizes a room
   (Length × Width) and a right-triangle nook (base × height). The floor is tiled in unit
   squares. The nook opens off the right-hand wall, outside the rectangle, so the picture
   matches the composite area L·W + ½·b·h. */
import * as THREE from "three";
import { roundedBox } from "../arena3d/kit.mjs";
import {
  arButton,
  createWorld,
  empty,
  glass,
  glowLine,
  outline,
  wirePrint,
} from "./build3d-stage.js";

const WALL_H = 2.2;
const WALL_T = 0.25;

function slab(w, h, d, x, y, z, material, edge) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return edge ? outline(mesh, edge, 1.4) : mesh;
}

function segments(points, color, power) {
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  return new THREE.LineSegments(geometry, glowLine(color, power));
}

/** Walls sit outside the L × W floor, so the floor measures exactly L by W. */
function walls(L, W, NB) {
  const g = new THREE.Group();
  const paint = glass(0x8fb4e8, { emissiveIntensity: 0.05 });
  g.add(slab(L + WALL_T * 2, WALL_H, WALL_T, 0, WALL_H / 2, -W / 2 - WALL_T / 2, paint, 0x9fd8ff));
  g.add(slab(WALL_T, WALL_H, W, -L / 2 - WALL_T / 2, WALL_H / 2, 0, paint, 0x9fd8ff));
  const rest = W - NB; // the right wall stops where the nook opens
  if (rest > 0)
    g.add(
      slab(
        WALL_T,
        WALL_H * 0.45,
        rest,
        L / 2 + WALL_T / 2,
        WALL_H * 0.225,
        W / 2 - rest / 2,
        paint,
        0x9fd8ff,
      ),
    );
  g.add(slab(L + WALL_T * 2, 0.25, WALL_T, 0, 0.125, W / 2 + WALL_T / 2, paint, 0x9fd8ff));
  return g;
}

/** Legs: the base NB runs along the room's right edge, the height NH points straight out. */
function nookMesh(L, W, NB, NH) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(NH, 0);
  shape.lineTo(0, -NB);
  shape.closePath();
  const triangle = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }),
    glass(0x22c96a, { emissiveIntensity: 0.3 }),
  );
  triangle.rotation.x = -Math.PI / 2;
  triangle.position.set(L / 2, -0.02, -W / 2);
  triangle.receiveShadow = true;
  g.add(outline(triangle, 0x6dffb0, 2));
  // right-angle mark
  const m = Math.min(0.6, NB / 3, NH / 3);
  const x = L / 2;
  const z = -W / 2;
  g.add(
    segments(
      [
        [x + m, 0.23, z],
        [x + m, 0.23, z + m],
        [x + m, 0.23, z + m],
        [x, 0.23, z + m],
      ],
      0xffffff,
      1.5,
    ),
  );
  return g;
}

function bed(L, W) {
  const length = Math.min(6, L - 1.5);
  const width = Math.min(4, W - 1.5);
  if (length <= 1 || width <= 1) return null;
  const g = new THREE.Group();
  const part = (w, h, d, x, y, z, color) => {
    const mesh = new THREE.Mesh(
      roundedBox(w, h, d, 0.12),
      glass(color, { metalness: 0.05, roughness: 0.6 }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  };
  part(length, 0.4, width, 0, 0.45, 0, 0x2c3f66);
  part(length * 0.96, 0.45, width * 0.92, 0, 0.8, 0, 0xe0688f);
  part(Math.min(1.2, length * 0.25), 0.3, width * 0.7, length * 0.32, 1.15, 0, 0xeef4ff);
  part(0.2, 1.3, width, length / 2 - 0.1, 0.85, 0, 0x2c3f66);
  g.position.set(L / 2 - length / 2 - 0.5, 0, W / 2 - width / 2 - 0.5);
  return g;
}

function safe(L, W) {
  const s = Math.min(2, L - 1.5, W - 1.5);
  if (s <= 0.8) return null;
  const g = new THREE.Group();
  g.add(slab(s, s, s, 0, s / 2 + 0.2, 0, glass(0x52677f, { metalness: 0.7 }), 0x9fd8ff));
  const gold = glass(0xf2c15b, { metalness: 0.8, emissiveIntensity: 0.5 });
  const dial = new THREE.Mesh(new THREE.TorusGeometry(s * 0.2, s * 0.05, 10, 32), gold);
  dial.position.set(0, s / 2 + 0.2, s / 2 + 0.06);
  g.add(dial);
  g.add(slab(s * 0.3, s * 0.05, 0.06, 0, s / 2 + 0.2, s / 2 + 0.05, gold));
  g.position.set(L / 2 - s / 2 - 0.5, 0, W / 2 - s / 2 - 0.5);
  return g;
}

export default function floorPlan(mount, data, P3D) {
  const isEs = P3D.lang() === "es";
  const unit = data.unit || "ft";
  const min = data.min || 4;
  const max = data.max || 20;
  const def = Array.isArray(data.default) ? data.default : [12, 10];
  const nook = Array.isArray(data.nook) ? data.nook : [6, 4];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v | 0 || a));
  let L = clamp(def[0], min, max);
  let W = clamp(def[1], min, max);
  let NB = clamp(nook[0], 2, max);
  let NH = clamp(nook[1], 2, max);

  /* A project can name the parts in its own story (data.labels.<key> = { en, es }) and swap the bed for a safe
     (data.prop = "safe"), so the picture matches the reading. Without data.labels the room is the Unit 5 bedroom. */
  const T = data.labels || {};
  const lab = (key, fallback) => {
    const v = T[key];
    return v ? (isEs ? v.es : v.en) || v.en : fallback;
  };
  const CO = {
    len: isEs ? "Largo" : "Length",
    wid: isEs ? "Ancho" : "Width",
    nb: lab("nb", isEs ? "Base del rincón" : "Nook base"),
    nh: lab("nh", isEs ? "Altura del rincón" : "Nook height"),
    rect: lab("rect", isEs ? "Área del cuarto" : "Room area"),
    tri: lab("tri", isEs ? "Área del rincón" : "Nook area"),
    total: isEs ? "Área total" : "Total area",
    sq: isEs ? "unidades²" : `sq ${unit}`,
    hint: lab(
      "hint",
      isEs
        ? "El piso azul es tu cuarto (largo × ancho); el triángulo verde es el rincón de lectura (½ · base · altura)."
        : "The blue floor is your room (length × width); the green triangle is the reading nook (½ · base · height).",
    ),
    alt: lab("alt", isEs ? "Tu cuarto en 3D" : "Your room in 3D"),
  };

  const { holder, hero, side, actions } = P3D.shell(mount, CO.alt);
  let ready = false;
  const fields = P3D.el("div", "p3d-fields");
  fields.append(
    P3D.stepper(CO.len, L, min, max, (v) => {
      L = v;
      update();
    }),
    P3D.stepper(CO.wid, W, min, max, (v) => {
      W = v;
      update();
    }),
    P3D.stepper(CO.nb, NB, 2, max, (v) => {
      NB = v;
      update();
    }),
    P3D.stepper(CO.nh, NH, 2, max, (v) => {
      NH = v;
      update();
    }),
  );
  const rectOut = P3D.el("div", "p3d-readout");
  rectOut.setAttribute("aria-live", "polite");
  const triOut = P3D.el("div", "p3d-note");
  const totOut = P3D.el("div", "p3d-note");
  side.append(fields, rectOut, triOut, totOut, actions, P3D.el("p", "p3d-hint", CO.hint));

  const world = createWorld(holder, P3D, { label: CO.alt, azimuth: 0.3, elevation: 0.85 });
  const floor = new THREE.Group();
  const room = new THREE.Group();
  const tags = new THREE.Group();
  world?.group.add(floor, room, tags);
  wirePrint(world, hero);
  let first = true;

  function draw3d() {
    empty(floor);
    empty(room);
    empty(tags);
    floor.add(
      slab(L, 0.2, W, 0, 0.1, 0, glass(0x2f6fe0, { emissiveIntensity: 0.22, roughness: 0.55 })),
    );
    const lines = [];
    for (let i = 0; i <= L; i++) lines.push([i - L / 2, 0.215, -W / 2], [i - L / 2, 0.215, W / 2]);
    for (let j = 0; j <= W; j++) lines.push([-L / 2, 0.215, j - W / 2], [L / 2, 0.215, j - W / 2]);
    floor.add(segments(lines, 0x8fd0ff, 1.1));

    const nooks = nookMesh(L, W, NB, NH);
    const wallSet = walls(L, W, NB);
    const prop = data.prop === "safe" ? safe(L, W) : bed(L, W);
    room.add(wallSet, nooks);
    if (prop) room.add(prop);

    const put = (text, x, y, z, edge) => {
      const tag = world.label(text, { px: 20, edge });
      tag.position.set(x, y, z);
      tags.add(tag);
    };
    put(`${L} ${unit}`, 0, 0.6, W / 2 + 1, "#6fb6ff");
    put(`${W} ${unit}`, -L / 2 - 1, 0.6, 0, "#6fb6ff");
    put(`b = ${NB} ${unit}`, L / 2 - 0.9, 0.9, -W / 2 + NB / 2, "#4dffa0");
    put(`h = ${NH} ${unit}`, L / 2 + NH / 2, 0.9, -W / 2 - 0.9, "#4dffa0");

    world.frame(
      new THREE.Box3(
        new THREE.Vector3(-L / 2 - 1.6, 0, -W / 2 - 1.2),
        new THREE.Vector3(L / 2 + NH + 0.6, WALL_H, Math.max(W / 2 + 1.4, -W / 2 + NB + 0.6)),
      ),
      { margin: 0.92 },
    );

    // Walls rise out of the floor; the nook and the furniture drop into place.
    const entrance = first;
    first = false;
    const grow = (part, delay, apply) => {
      apply(part, 0);
      world.tweens.add({
        key: part.uuid,
        duration: entrance ? 0.8 : 0.45,
        delay: entrance ? delay : 0,
        curve: world.ease.outBack,
        update: (t) => apply(part, t),
      });
    };
    const from = entrance ? 0.001 : 0.7;
    grow(wallSet, 0.3, (p, t) => (p.scale.y = THREE.MathUtils.lerp(from, 1, t)));
    grow(nooks, 0.8, (p, t) => (p.position.y = (1 - t) * (entrance ? 5 : 1.2)));
    if (prop) grow(prop, 1.1, (p, t) => (p.position.y = (1 - t) * (entrance ? 6 : 1)));
    if (!entrance) world.cheer(new THREE.Vector3(0, 1.5, 0));
    world.invalidate();
  }

  function update() {
    if (!ready) return;
    const rect = L * W;
    const tri = 0.5 * NB * NH;
    rectOut.innerHTML = `${CO.rect}: <b>${L} × ${W} = ${rect}</b> ${CO.sq}`;
    triOut.textContent = `${CO.tri}: ½ × ${NB} × ${NH} = ${tri} ${CO.sq}`;
    totOut.textContent = `${CO.total}: ${rect} + ${tri} = ${rect + tri} ${CO.sq}`;
    if (world) draw3d();
  }

  arButton(actions, isEs ? "📱 Recorre tu cuarto (RA)" : "📱 Walk your room (AR)", P3D, () => {
    const s = { ft: 0.3048, m: 1, cm: 0.01, u: 0.3 }[unit] || 0.3;
    const g = new THREE.Group();
    g.add(slab(L * s, 0.02, W * s, 0, 0.01, 0, glass(0x2f6fe0)));
    const nooks = nookMesh(L, W, NB, NH);
    nooks.scale.setScalar(s);
    g.add(nooks);
    return g;
  });

  ready = true;
  update();
}
