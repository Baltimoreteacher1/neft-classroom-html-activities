/* "coord-map" (Unit 7 theme park map and its re-skins). The student moves two points on a
   coordinate plane laid flat, reads their coordinates and grid distance, and reflects A
   across an axis (ghost marker). Coordinate (x, y) sits at world (x, 0, −y). */
import * as THREE from "three";
import { beamMaterial } from "../arena3d/kit.mjs";
import { createWorld, empty, glass, glowLine, wirePrint } from "./build3d-stage.js";

const RED = 0xff5a6a;
const BLUE = 0x3d8bff;

const at = (x, y, h = 0) => new THREE.Vector3(x, h, -y);

function rod(a, b, color, radius = 0.09, power = 1.6) {
  const length = a.distanceTo(b);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }),
  );
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}

/** A glowing bead on each whole step of a horizontal or vertical leg, so students can count. */
function leg(group, a, b, color) {
  const steps = Math.round(a.distanceTo(b));
  if (!steps) return;
  group.add(rod(a, b, color));
  for (let i = 0; i <= steps; i++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 10),
      glass(color, { emissiveIntensity: 1.2 }),
    );
    bead.position.lerpVectors(a, b, i / steps);
    group.add(bead);
  }
}

function dashed(group, a, b, color) {
  const steps = Math.max(1, Math.round(a.distanceTo(b) / 0.6));
  for (let i = 0; i < steps; i++) {
    const from = a.clone().lerp(b, i / steps);
    const to = a.clone().lerp(b, (i + 0.5) / steps);
    group.add(rod(from, to, color, 0.05, 1));
  }
}

function marker(color, hollow) {
  const g = new THREE.Group();
  const material = glass(
    color,
    hollow
      ? { transparent: true, opacity: 0.55, emissiveIntensity: 0.7 }
      : { emissiveIntensity: 0.55 },
  );
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.5, 24), material);
  pin.rotation.x = Math.PI;
  pin.position.y = 0.85;
  const head = new THREE.Mesh(
    hollow ? new THREE.TorusGeometry(0.46, 0.13, 12, 32) : new THREE.SphereGeometry(0.5, 32, 20),
    material,
  );
  head.position.y = 1.95;
  pin.castShadow = head.castShadow = !hollow;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.55, 4, 24, 1, true),
    beamMaterial(color, { opacity: hollow ? 0.2 : 0.4 }),
  );
  beam.position.y = 2;
  const spot = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.52, 32),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(1.6),
      side: THREE.DoubleSide,
    }),
  );
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = 0.05;
  g.add(pin, head, beam, spot);
  return g;
}

function plane(world, R) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(R * 2 + 1.2, 0.2, R * 2 + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x0d1c36, metalness: 0.4, roughness: 0.6 }),
  );
  board.position.y = -0.11;
  board.receiveShadow = true;
  g.add(board);
  const points = [];
  for (let i = -R; i <= R; i++)
    points.push(at(i, -R, 0.01), at(i, R, 0.01), at(-R, i, 0.01), at(R, i, 0.01));
  g.add(
    new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), glowLine(0x2b5288, 1)),
  );
  g.add(rod(at(-R, 0, 0.03), at(R, 0, 0.03), 0xd8e8ff, 0.05, 1));
  g.add(rod(at(0, -R, 0.03), at(0, R, 0.03), 0xd8e8ff, 0.05, 1));
  const put = (text, position, px = 15, color = "#a9c8ee") => {
    const tag = world.label(text, { px, bg: null, color });
    tag.position.copy(position);
    g.add(tag);
  };
  const step = R > 6 ? 2 : 1;
  for (let i = -R; i <= R; i += step) {
    if (i === 0) continue;
    put(String(i), at(i, -0.7, 0.1));
    put(String(i), at(-0.7, i, 0.1));
  }
  put("0", at(-0.6, -0.6, 0.1));
  put("x", at(R + 1.1, 0, 0.1), 22, "#ffffff");
  put("y", at(0, R + 1.1, 0.1), 22, "#ffffff");
  return g;
}

export default function coordMap(mount, data, P3D) {
  const isEs = P3D.lang() === "es";
  const R = data.range || 10;
  const A = (data.a || [3, 4]).slice();
  const B = (data.b || [3, -2]).slice();
  let axis = "x";

  /* A project can name its points in its own story (data.labels.<key> = { en, es }) and hide the parts of the model
     its reading never uses (data.reflect = false, data.distance = false), so the picture matches the reading. Without
     data.labels it is the Unit 7 theme park map. */
  const T = data.labels || {};
  const lab = (key, fallback) => {
    const v = T[key];
    return v ? (isEs ? v.es : v.en) || v.en : fallback;
  };
  const showRefl = data.reflect !== false;
  const showDist = data.distance !== false;
  const CO = {
    coords: lab("coords", isEs ? "Atracciones" : "Attractions"),
    dist: lab("dist", isEs ? "Distancia" : "Distance"),
    refl: isEs ? "Reflejo de A" : "Reflection of A",
    across: isEs ? "Reflejar A sobre eje" : "Reflect A across",
    units: isEs ? "unidades" : "units",
    diag: isEs ? "(cuenta por la cuadrícula)" : "(count along the grid)",
    hint: lab(
      "hint",
      isEs
        ? "Mueve A (rojo) y B (azul). El marcador hueco es el reflejo de A. Mismos x o y → distancia directa."
        : "Move A (red) and B (blue). The hollow marker is A's reflection. Same x or same y → straight distance.",
    ),
    alt: isEs ? "Tu mapa en 3D" : "Your map in 3D",
  };

  const { holder, hero, side, actions } = P3D.shell(mount, CO.alt);
  let ready = false;
  const fields = P3D.el("div", "p3d-fields");
  fields.append(
    ...[
      ["A · x", A, 0],
      ["A · y", A, 1],
      ["B · x", B, 0],
      ["B · y", B, 1],
    ].map(([name, point, i]) =>
      P3D.stepper(name, point[i], -R, R, (v) => {
        point[i] = v;
        update();
      }),
    ),
  );
  const coordOut = P3D.el("div", "p3d-readout");
  coordOut.setAttribute("aria-live", "polite");
  const distOut = P3D.el("div", "p3d-note");
  const reflOut = P3D.el("div", "p3d-note");
  const reflBtn = P3D.el("button", "p3d-action ghost", `${CO.across}: x`);
  reflBtn.type = "button";
  reflBtn.addEventListener("click", () => {
    axis = axis === "x" ? "y" : "x";
    reflBtn.textContent = `${CO.across}: ${axis}`;
    update();
  });
  if (showRefl) actions.appendChild(reflBtn);
  side.append(fields, coordOut, distOut, reflOut, actions, P3D.el("p", "p3d-hint", CO.hint));

  const world = createWorld(holder, P3D, { label: CO.alt, azimuth: 0.12, elevation: 1.02 });
  const paths = new THREE.Group();
  const tags = new THREE.Group();
  let pins = null;
  if (world) {
    pins = { a: marker(RED, false), b: marker(BLUE, false), r: marker(RED, true) };
    pins.r.visible = showRefl;
    world.group.add(plane(world, R), paths, tags, pins.a, pins.b, pins.r);
    world.frame(
      new THREE.Box3(
        new THREE.Vector3(-R - 1.2, 0, -R - 1.2),
        new THREE.Vector3(R + 1.2, 3.6, R + 1.2),
      ),
      { margin: 1.08 },
    );
  }
  wirePrint(world, hero);

  /** A marker leaves its old spot in an arc and lands exactly on the new coordinates. */
  function hop(key, x, y, delay) {
    const pin = pins[key];
    const to = at(x, y);
    const placed = pin.userData.placed;
    const from = placed ? pin.position.clone() : to.clone().setY(9);
    if (placed && pin.userData.to.equals(to)) return;
    pin.userData = { placed: true, to };
    pin.position.copy(from);
    world.tweens.add({
      key,
      duration: placed ? 0.55 : 0.9,
      delay,
      curve: world.ease.inOutCubic,
      update(t) {
        pin.position.lerpVectors(from, to, t);
        if (placed) pin.position.y += Math.sin(t * Math.PI) * 1.8;
      },
      done: () => placed && key !== "r" && world.cheer(to, [key === "b" ? BLUE : RED, 0xffffff]),
    });
  }

  function draw3d(rA) {
    hop("a", A[0], A[1], 0.3);
    hop("b", B[0], B[1], 0.55);
    if (showRefl) hop("r", rA[0], rA[1], 0.8);
    empty(paths);
    empty(tags);
    const a = at(A[0], A[1], 0.12);
    const b = at(B[0], B[1], 0.12);
    if (showDist) {
      const corner = at(B[0], A[1], 0.12);
      leg(paths, a, corner, 0xffd56b);
      leg(paths, corner, b, 0xffd56b);
    } else if (a.distanceTo(b) > 0) paths.add(rod(a, b, 0xffd56b));
    if (showRefl) {
      paths.add(
        rod(
          axis === "x" ? at(-R, 0, 0.07) : at(0, -R, 0.07),
          axis === "x" ? at(R, 0, 0.07) : at(0, R, 0.07),
          0xc58bff,
          0.11,
          1.8,
        ),
      );
      if (a.distanceTo(at(rA[0], rA[1], 0.12)) > 0)
        dashed(paths, a, at(rA[0], rA[1], 0.12), 0xc58bff);
    }
    const put = (text, x, y, h, edge) => {
      const tag = world.label(text, { px: 20, edge });
      tag.position.copy(at(x, y, h));
      tags.add(tag);
    };
    const same = A[0] === B[0] && A[1] === B[1];
    put(`A (${A[0]}, ${A[1]})`, A[0], A[1], 3.1, "#ff5a6a");
    put(`B (${B[0]}, ${B[1]})`, B[0], B[1], same ? 4.4 : 3.1, "#6fa8ff");
    const onPoint = (p) => rA[0] === p[0] && rA[1] === p[1];
    if (showRefl && !onPoint(A) && !onPoint(B))
      put(`A′ (${rA[0]}, ${rA[1]})`, rA[0], rA[1], 3.1, "#c58bff");
    world.invalidate();
  }

  function update() {
    if (!ready) return;
    const rA = axis === "x" ? [A[0], -A[1]] : [-A[0], A[1]];
    coordOut.innerHTML = `${CO.coords}: <b>A(${A[0]}, ${A[1]})</b> · <b>B(${B[0]}, ${B[1]})</b>`;
    const dx = Math.abs(A[0] - B[0]);
    const dy = Math.abs(A[1] - B[1]);
    let d;
    if (A[0] === B[0]) d = `${dy} ${CO.units}`;
    else if (A[1] === B[1]) d = `${dx} ${CO.units}`;
    else d = `${dx} + ${dy} = ${dx + dy} ${CO.units} ${CO.diag}`;
    distOut.textContent = showDist ? `${CO.dist}: ${d}` : "";
    reflOut.textContent = showRefl ? `${CO.refl} (${axis}): (${rA[0]}, ${rA[1]})` : "";
    if (world) draw3d(rA);
  }

  ready = true;
  update();
}
