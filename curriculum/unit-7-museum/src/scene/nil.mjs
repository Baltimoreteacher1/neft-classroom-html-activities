// Nil: a floating zero who guides the museum. Each restored floor adds one visible part.
import * as THREE from "three";
import { ball, box, C, cyl, group, lit, metal, neon, put, ring, std } from "./look.mjs";

export function createNil() {
  const shell = std(C.white, { roughness: 0.16, metalness: 0.35 });
  const body = ring(0.42, 0.16, shell, 0, 0, 0, 40);
  body.scale.y = 1.22;
  const trim = ring(0.42, 0.03, neon(C.teal, 1.7), 0, 0, 0.16, 40);
  trim.scale.y = 1.22;
  const visor = ball(0.2, metal(0x0a1630, { roughness: 0.08 }), 0, 0, 0, 3);
  const eye = group(ring(0.085, 0.022, neon(C.cyan, 2.4), 0, 0, 0, 24), ball(0.035, neon(C.white, 2), 0, 0, 0));
  eye.position.z = 0.2;
  const halo = ring(0.68, 0.014, neon(C.cyan, 1.5), 0, 0, 0, 48);
  const halo2 = ring(0.8, 0.008, neon(C.gold, 1.4), 0, 0, 0, 48);
  const jet = put(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(1.6), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })), 0, -0.82, 0);
  jet.rotation.x = Math.PI;
  // One part for each floor, in lesson order: light, zoom lens, laser, fin, map lens, pack, set square, dig light, mirror fin.
  const parts = [
    ball(0.1, neon(C.gold, 2.4), 0, 0.8, 0),
    ring(0.25, 0.035, metal(C.gold), 0, 0, 0.2, 28),
    cyl(0.045, 0.07, 0.36, lit(C.coral, 1.4), 10, 0.62, 0.05, 0.1),
    cyl(0, 0.2, 0.36, lit(C.teal, 0.8), 3, 0, -0.62, -0.12),
    ring(0.31, 0.02, neon(C.gold, 1.8), 0, 0, 0.26, 4),
    box(0.4, 0.45, 0.22, metal(C.gold), 0, 0, -0.28),
    group(box(0.05, 0.4, 0.05, metal(C.gold), -0.72, 0.05, 0), box(0.3, 0.05, 0.05, metal(C.gold), -0.6, -0.14, 0)),
    cyl(0.12, 0.05, 0.14, neon(C.white, 2), 12, 0, 0.66, 0.18),
    box(0.04, 0.5, 0.34, metal(C.ice, { roughness: 0.04 }), 0.66, 0.1, -0.2),
  ];
  parts[2].rotation.z = Math.PI / 2;
  parts[3].rotation.x = Math.PI;
  const inner = group(body, trim, visor, eye, halo, halo2, jet, ...parts);
  const node = group(inner);
  let mood = null;
  let since = 0;
  const react = (name) => {
    mood = name;
    since = performance.now();
  };

  return {
    node,
    upgrade(on) {
      on.forEach((v, i) => {
        parts[i].visible = v;
      });
    },
    cheer: () => react("cheer"),
    deny: () => react("deny"),
    /** Everything here comes from the clock, so a still frame (t = 0) is the resting pose. */
    tick(t) {
      const age = mood ? (performance.now() - since) / 1000 : 0;
      const k = Math.min(1, age / 0.9);
      const hop = mood === "cheer" && t ? Math.sin(k * Math.PI) : 0;
      const no = mood === "deny" && t ? Math.sin(k * Math.PI * 6) * (1 - k) : 0;
      inner.position.set(no * 0.22, Math.sin(t * 1.7) * 0.11 + hop * 0.6, 0);
      inner.rotation.y = Math.sin(t * 0.6) * 0.3 + (mood === "cheer" && t ? k * Math.PI * 2 : 0) + no * 0.5;
      eye.position.x = Math.sin(t * 0.9) * 0.03;
      halo.rotation.set(1.25 + Math.sin(t) * 0.14, t * 0.9, 0);
      halo2.rotation.set(1.7, -t * 0.6, 0.5);
      jet.scale.y = 1 + Math.sin(t * 17) * 0.14;
      if (k === 1) mood = null;
    },
  };
}
