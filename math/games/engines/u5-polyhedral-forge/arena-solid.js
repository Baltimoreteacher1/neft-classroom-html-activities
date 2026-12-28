// The round's figure, built in math units and scaled by one factor, with its proof animation:
// cut-and-slide (parallelogram), half-turn copy (triangle), unfold to the net (surface area) and
// unit cubes filling the box (volume). Labels are DOM tags pinned to the drawn edges.
import * as THREE from "three";
import { disposeTree, ease, neon } from "../../../../shared/arena3d/kit.mjs";
import { foldSolid } from "./math.js";
import { add } from "./arena-world.js";
import { proofPieces, unitLines } from "./solids.js";

const PAIR = [0x2fbdb0, 0xf0a53a, 0xf0a53a, 0xe8674a, 0xe8674a, 0x2fbdb0];
const UP = new THREE.Vector3(0, 1, 0);
const span = new THREE.Vector3();
const vec = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** A glowing rod; place() moves it between two points without new geometry. */
function rod(parent, radius, material) {
  const mesh = add(parent, new THREE.CylinderGeometry(radius, radius, 1, 6), material);
  mesh.place = (a, b) => {
    span.subVectors(b, a);
    mesh.scale.y = Math.max(1e-4, span.length());
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, span.normalize());
    return mesh;
  };
  return mesh;
}

const panelMaterial = (color, opacity = 0.85) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    metalness: 0.15,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
  });

function plate(parent, points, material, line, radius) {
  const group = new THREE.Group();
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const slab = add(
    group,
    new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false }),
    material,
    0,
    0,
    -0.14,
  );
  slab.name = "math-face";
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    rod(group, radius, line).place(vec(x, y), vec(nx, ny));
  });
  parent.add(group);
  return group;
}

function unitTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  g.fillStyle = "#8c94a8";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 7;
  g.strokeRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Flat shields: parallelogram and triangle, in the z = 0 plane. */
function shield(content, figure, k) {
  const { b, h, footX, points, type } = figure;
  const pieces = proofPieces(figure);
  const radius = 0.045 / k;
  const line = neon(0xbff4ff, 1.35);
  const gold = neon(0xffd45e, 1.6);
  const face = panelMaterial(type === "para" ? 0x2b78c8 : 0xc4622a, 0.9);
  const whole = plate(content, points, face, line, radius);
  const stay = plate(content, pieces.stay, face, line, radius);
  const mover = plate(content, pieces.move, panelMaterial(0xf2b23c, 0.92), gold, radius);
  stay.visible = mover.visible = false;
  const grid = new THREE.Group();
  const mark = neon(0xffffff, 0.75);
  const gridOn = (outline) => {
    const lines = new THREE.Group();
    for (const [a, c] of unitLines(outline, footX))
      rod(lines, radius * 0.45, mark).place(vec(a[0], a[1], 0.02), vec(c[0], c[1], 0.02));
    grid.add(lines);
    return lines;
  };
  const before = gridOn(points);
  const after = type === "para" ? gridOn([[footX, 0], [footX + b, 0], [footX + b, h], [footX, h]]) : null;
  if (after) after.visible = false;
  content.add(grid);
  // The perpendicular height, dashed, with its right-angle mark on the base.
  const dashes = Math.max(3, Math.round(h * 2));
  for (let i = 0; i < dashes; i++)
    rod(content, radius * 1.1, gold).place(
      vec(footX, (h * i) / dashes, 0.07),
      vec(footX, (h * (i + 0.6)) / dashes, 0.07),
    );
  const corner = Math.min(0.32 / k, h * 0.3, b * 0.2);
  rod(content, radius * 0.7, gold).place(
    vec(footX, corner, 0.07),
    vec(footX + corner, corner, 0.07),
  );
  rod(content, radius * 0.7, gold).place(
    vec(footX + corner, corner, 0.07),
    vec(footX + corner, 0, 0.07),
  );
  const width = b + footX;
  content.position.set(-width / 2, -h / 2, 0);
  return {
    grid,
    height: h,
    prove(u) {
      const done = u > 0;
      if (after) {
        before.visible = !done;
        after.visible = u > 0.98;
      }
      whole.visible = !done;
      stay.visible = mover.visible = done;
      if (!done) return;
      if (type === "para") {
        mover.position.set(pieces.shift * u, 0, Math.sin(u * Math.PI) * (0.6 / k));
      } else {
        const [px, py] = pieces.pivot;
        const angle = u * Math.PI;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        mover.rotation.z = angle;
        mover.position.set(px - (px * c - py * s), py - (px * s + py * c), 0.01);
      }
    },
  };
}

/** A box from the same fold kinematics the unit's tests check, so the net is exact. */
function box(content, figure, k) {
  const { l, w, h, type } = figure;
  const folded = new Float64Array(72);
  const unit = unitTexture();
  const sizes = [
    [l, w],
    [l, h],
    [l, h],
    [w, h],
    [w, h],
    [l, w],
  ];
  const line = neon(0xcff6ff, 1.3);
  const faces = sizes.map(([du, dv]) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, du, 0, du, dv, 0, dv], 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const material = panelMaterial(0x3b6fd0, type === "net" ? 0.6 : 0.2);
    material.depthWrite = false;
    const mesh = add(content, geometry, material);
    mesh.name = "math-face";
    const corners = [0, 1, 2, 3].map(() => vec(0, 0));
    const edges = [0, 1, 2, 3].map(() => rod(content, 0.038 / k, line));
    return { mesh, corners, edges, centre: vec(0, 0) };
  });
  const fold = (u) => {
    foldSolid(folded, 0, l, w, h, Math.round(u * 10000));
    const angle = (u * Math.PI) / 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    faces.forEach(({ mesh, corners, edges, centre }, f) => {
      const position = mesh.geometry.attributes.position;
      centre.set(0, 0, 0);
      corners.forEach((corner, i) => {
        const at = (f * 4 + i) * 3;
        const x = folded[at] - l / 2;
        const y = folded[at + 2] - h / 2 + (h / 2) * u;
        const z = w / 2 - folded[at + 1] + (w / 2) * u;
        corner.set(x, y * c - z * s, y * s + z * c);
        position.setXYZ(i, corner.x, corner.y, corner.z);
        centre.addScaledVector(corner, 0.25);
      });
      position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
      edges.forEach((edge, i) => edge.place(corners[i], corners[(i + 1) % 4]));
    });
  };
  fold(0);
  const cubes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.84, 0.84, 0.84),
    panelMaterial(0x35d3c0, 0.95),
    l * w * h,
  );
  cubes.name = "math-cubes";
  if (type === "cubes") content.add(cubes);
  const spot = new THREE.Object3D();
  /** filled 0..1 drops the unit cubes in, one layer at a time. */
  const stack = (filled) => {
    let n = 0;
    for (let layer = 0; layer < h; layer++) {
      const t = ease.outCubic(Math.min(1, Math.max(0, filled * (h + 1) - layer)));
      for (let row = 0; row < w; row++)
        for (let column = 0; column < l; column++) {
          spot.position.set(
            column + 0.5 - l / 2,
            layer + 0.5 - h / 2 + (1 - t) * 2.5,
            w / 2 - row - 0.5,
          );
          spot.scale.setScalar(Math.max(0.001, t));
          spot.updateMatrix();
          cubes.setMatrixAt(n++, spot.matrix);
        }
    }
    cubes.instanceMatrix.needsUpdate = true;
  };
  stack(1);
  const paint = (material, color) => {
    material.color.set(color);
    material.emissive.set(color);
  };
  return {
    faces,
    height: h,
    grid: {
      set visible(on) {
        if (type === "cubes") cubes.visible = on;
        else
          for (const { mesh } of faces) {
            mesh.material.map = mesh.material.emissiveMap = on ? unit : null;
            mesh.material.needsUpdate = true;
          }
      },
    },
    prove(u) {
      if (type === "net") {
        fold(u);
        faces.forEach(({ mesh }, f) => paint(mesh.material, u > 0 ? PAIR[f] : 0x3b6fd0));
      } else if (u > 0) {
        cubes.visible = true;
        stack(u);
      } else stack(1);
    },
  };
}

function softDisc() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  const fade = g.createRadialGradient(64, 64, 20, 64, 64, 64);
  fade.addColorStop(0, "rgba(5,11,28,0.72)");
  fade.addColorStop(1, "rgba(5,11,28,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createFigure({ stage, tweens, tag }) {
  const group = new THREE.Group();
  const content = new THREE.Group();
  group.add(content);
  stage.scene.add(group);
  const halo = add(stage.scene, new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: softDisc(), transparent: true, depthWrite: false }));
  const names = [0, 1, 2].map(() => tag("dim"));
  const result = tag("proof");
  const areas = [0, 1, 2, 3, 4, 5].map(() => tag("area"));
  let place = { x: 0, y: 5, z: -2, width: 6, height: 3.4 };
  let figure = null;
  let model = null;
  let proof = 0;
  let scale = 1;
  let netHalf = 0;

  const flat = () => figure.type === "para" || figure.type === "tri";
  const extent = () => {
    if (flat()) return [figure.b + figure.footX, figure.h];
    const { l, w, h } = figure;
    return [l * 0.86 + w * 0.52, h * 0.95 + w * 0.34 + l * 0.18];
  };
  const fit = () => {
    const [width, height] = extent();
    const room = flat() ? 0.76 : 0.94;
    return Math.min((place.width * 0.82) / width, (place.height * room) / height, place.height * 0.36);
  };

  function rebuild(tier) {
    disposeTree(content);
    content.clear();
    content.position.set(0, 0, 0);
    scale = fit();
    model = flat() ? shield(content, figure, scale) : box(content, figure, scale);
    model.grid.visible = tier >= 2;
    model.prove(proof);
  }

  function write() {
    const { type, b, h, l, w } = figure;
    const dims = flat() ? [`b = ${b}`, `h = ${h}`, ""] : [`ℓ = ${l}`, `h = ${h}`, `w = ${w}`];
    names.forEach((name, i) => name.set(dims[i]));
    if (type === "para") result.set(`${b} × ${h} = ${b * h}`);
    else if (type === "tri") result.set(`(${b} × ${h}) ÷ 2 = ${(b * h) / 2}`);
    else if (type === "net") {
      result.set(`2(${l * w} + ${l * h} + ${w * h}) = ${2 * (l * w + l * h + w * h)}`);
      [l * w, l * h, l * h, w * h, w * h, l * w].forEach((area, i) => areas[i].set(String(area)));
    } else result.set(`${l} × ${w} × ${h} = ${l * w * h}`);
  }

  /** Labels sit just outside the edge they measure. */
  function pin(entered) {
    const { type, b, h, footX, l, w } = figure;
    const gap = 0.34 / group.scale.x;
    const at = (label, x, y, z = 0) => content.localToWorld(label.at.set(x, y, z));
    const solved = proof > 0.98;
    group.updateMatrixWorld(true);
    if (flat()) {
      at(names[0], (solved && type === "para" ? footX : 0) + b / 2, -gap);
      at(names[1], footX + gap * 1.6, h * 0.42, 0.1);
      at(result, (b + (type === "tri" ? footX : footX * 2)) / 2, h + gap * 1.2);
    } else {
      at(names[0], 0, -h / 2 - gap, w / 2);
      at(names[1], -l / 2 - gap * 1.4, 0, w / 2);
      at(names[2], l / 2 + gap * 1.2, -h / 2 - gap * 0.2, 0);
      if (type === "net") result.at.set(group.position.x, group.position.y - netHalf - 0.35, place.z);
      else at(result, 0, h / 2 + gap * 1.6, w / 2);
    }
    const unfolded = type === "net" && proof > 0;
    names.forEach((name, i) => name.show(entered && !unfolded && (i < 2 || !flat())));
    result.show(solved);
    areas.forEach((area, i) => {
      area.show(type === "net" && solved);
      if (type === "net" && solved) content.localToWorld(area.at.copy(model.faces[i].centre));
    });
  }

  function setProof(u) {
    proof = u;
    model.prove(u);
  }

  return {
    get centre() {
      return group.position;
    },
    build(next, tier) {
      figure = next;
      proof = 0;
      rebuild(tier);
      write();
    },
    tier(level) {
      if (model) model.grid.visible = level >= 2;
    },
    /** Where the display hangs and how much room it has, in world units. */
    layout(next) {
      place = next;
      halo.position.set(next.x, next.y, next.z - 1.2);
      halo.scale.set(next.width * 0.78, next.height * 0.8, 1);
    },
    prove() {
      // A new round can start mid-proof; the old animation must not reveal the next answer.
      const target = figure;
      tweens.add({
        key: "proof",
        duration: 1.5,
        delay: 0.25,
        curve: ease.inOutCubic,
        update: (u) => figure === target && setProof(u),
      });
    },
    pose(dt, time, calm, { enter, shake }) {
      if (!figure) return;
      const sway = calm ? 0 : Math.sin(time * 0.7);
      let k = fit();
      let turn = 0;
      if (figure.type === "net") {
        // A tall net lies on its side, so it can be drawn about half as large again.
        const { l, w, h } = figure;
        const [across, up] = [l + 2 * h, 2 * w + 2 * h];
        const side = up > across && place.width > place.height;
        const flatFit = Math.min(
          (place.width * 0.95) / (side ? up : across),
          (place.height * 0.9) / (side ? across : up),
        );
        k += (flatFit - k) * proof;
        turn = side ? (Math.PI / 2) * proof : 0;
        netHalf = ((side ? across : up) / 2) * flatFit;
      }
      group.scale.setScalar(k * enter);
      group.position.set(
        place.x + Math.sin(time * 55) * shake * 0.22,
        place.y + (calm ? 0 : Math.sin(time * 1.3) * 0.08),
        place.z,
      );
      if (flat()) group.rotation.set(0, sway * 0.16, 0);
      else {
        // Only the net turns to face the viewer; a filled box stays three-quarter so it reads as a volume.
        const open = figure.type === "net" ? proof : 0;
        group.rotation.set(0.3 * (1 - open), (-0.56 + sway * 0.14) * (1 - open), turn);
      }
      group.rotation.y += (1 - enter) * 3;
      pin(enter > 0.9);
    },
  };
}
