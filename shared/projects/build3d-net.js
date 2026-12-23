/* A hinged rectangular-prism net, used by the Unit 10 package build and the Surface Area
   Cyber-Packer. The base is a × b in the XY plane with its outside facing +Z; four walls of
   height h hinge on its edges and fold toward −Z; the lid (a × b) hinges on the far edge of
   the bottom wall. fold 0 is the flat net, fold 1 is the closed a × b × h prism. */
import * as THREE from "three";
import { decal, empty, glowLine } from "./build3d-stage.js";

const THICK = 0.05;
export const FACES = ["base", "top", "bottom", "left", "right", "lid"];

/** colors: { face: hex }. text: face => array of lines printed on that face. */
export function createNet(colors) {
  const group = new THREE.Group();
  const slab = new THREE.BoxGeometry(1, 1, THICK);
  const edges = new THREE.EdgesGeometry(slab);
  const faces = {};
  const pivots = {};

  for (const name of FACES) {
    const face = new THREE.Group();
    const panel = new THREE.Mesh(
      slab,
      new THREE.MeshStandardMaterial({
        color: colors[name],
        emissive: colors[name],
        emissiveIntensity: 0.2,
        metalness: 0.05,
        roughness: 0.62,
      }),
    );
    panel.position.z = -THICK / 2; // thickness goes inward, so the outside measures stay exact
    panel.castShadow = true;
    panel.receiveShadow = true;
    panel.add(new THREE.LineSegments(edges, glowLine(colors[name], 2.2)));
    const text = new THREE.Group();
    face.add(panel, text);
    faces[name] = { face, panel, text, w: 1, h: 1 };
    pivots[name] = new THREE.Group();
    pivots[name].add(face);
    if (name !== "lid") group.add(pivots[name]);
  }
  pivots.bottom.add(pivots.lid);

  function size(name, w, h, x, y) {
    const f = faces[name];
    f.w = w;
    f.h = h;
    f.panel.scale.set(w, h, 1);
    f.face.position.set(x, y, 0);
    for (const plane of f.text.children) {
      const sideways = Math.abs(Math.sin(plane.rotation.z)) > 0.5;
      const along = sideways ? h : w;
      const across = sideways ? w : h;
      const width = Math.min(along * 0.86, across * 0.8 * plane.userData.aspect, 6);
      plane.scale.set(width, width / plane.userData.aspect, 1);
    }
  }

  return {
    group,
    faces,
    /**
     * Rewrites the printing on every face. turns[face] rotates that face's text; insideTurn,
     * when given, turns every inside print so a net seen from inside reads the right way up.
     */
    print(lines, turns = {}, insideTurn) {
      for (const name of FACES) {
        const { text } = faces[name];
        empty(text);
        for (const side of [1, -1]) {
          const plane = decal(lines(name), { color: "#ffffff" });
          plane.position.z = side > 0 ? 0.012 : -THICK - 0.012;
          if (side < 0) plane.rotation.y = Math.PI;
          plane.rotation.z =
            side < 0 && insideTurn !== undefined ? insideTurn : side * (turns[name] || 0);
          text.add(plane);
        }
      }
    },
    set(a, b, h, fold) {
      size("base", a, b, 0, 0);
      size("top", a, h, 0, h / 2);
      size("bottom", a, h, 0, -h / 2);
      size("left", h, b, -h / 2, 0);
      size("right", h, b, h / 2, 0);
      size("lid", a, b, 0, -b / 2);
      pivots.top.position.set(0, b / 2, 0);
      pivots.bottom.position.set(0, -b / 2, 0);
      pivots.left.position.set(-a / 2, 0, 0);
      pivots.right.position.set(a / 2, 0, 0);
      pivots.lid.position.set(0, -h, 0);
      // The walls rise first and the lid closes last; both are exact at 0 and at 1.
      const wall = (Math.PI / 2) * Math.min(1, fold / 0.78);
      const lid = (Math.PI / 2) * Math.max(0, (fold - 0.22) / 0.78);
      pivots.top.rotation.x = -wall;
      pivots.bottom.rotation.x = wall;
      pivots.left.rotation.y = -wall;
      pivots.right.rotation.y = wall;
      pivots.lid.rotation.x = lid;
    },
    /** The world-space box around the panels, for framing the camera. */
    bounds() {
      group.updateWorldMatrix(true, true);
      const box = new THREE.Box3();
      for (const name of FACES) box.expandByObject(faces[name].panel);
      return box;
    },
  };
}
