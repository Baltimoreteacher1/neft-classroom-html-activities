// Nil: a small floating zero. Each restored floor adds one visible part.
import * as THREE from "three";
import { ball, box, brass, C, cyl, glow, group, std } from "./look.mjs";

export function createNil() {
  const body = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.15, 14, 36), std(C.white, { roughness: 0.35 }));
  body.scale.y = 1.22;
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), glow(C.navy));
  const spark = ball(0.06, glow(C.glow), 0.05, 0.06, 0.14);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 6, 40), glow(C.teal));
  halo.rotation.x = Math.PI / 2;
  // One part for each floor, in lesson order: light, zoom lens, laser, fin, map lens, pack, set square, dig light, mirror fin.
  const parts = [
    ball(0.1, glow(C.brass), 0, 0.78, 0),
    new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 8, 24), brass()),
    cyl(0.045, 0.07, 0.35, glow(C.coral), 10, 0.62, 0.05, 0.1),
    cyl(0, 0.2, 0.4, std(C.teal), 3, 0, -0.8, 0),
    new THREE.Mesh(new THREE.RingGeometry(0.27, 0.31, 4), glow(C.brass, { side: THREE.DoubleSide })),
    box(0.4, 0.45, 0.2, std(C.brassDeep), 0, 0, -0.26),
    group(box(0.05, 0.4, 0.05, brass(), -0.72, 0.05, 0), box(0.3, 0.05, 0.05, brass(), -0.6, -0.14, 0)),
    cyl(0.12, 0.05, 0.14, glow(C.white), 12, 0, 0.66, 0.16),
    box(0.04, 0.5, 0.34, std(0xdff6f4, { roughness: 0.05, metalness: 1 }), 0.66, 0.1, -0.2),
  ];
  parts[1].position.z = 0.16;
  parts[2].rotation.z = Math.PI / 2;
  parts[3].rotation.x = Math.PI;
  parts[4].position.z = 0.2;
  const node = group(body, eye, spark, halo, ...parts);
  return {
    node,
    upgrade(lit) {
      lit.forEach((on, i) => {
        parts[i].visible = on;
      });
    },
    tick(t) {
      node.rotation.y = Math.sin(t * 0.6) * 0.35;
      halo.rotation.z = t;
      halo.position.y = Math.sin(t * 1.4) * 0.06;
    },
  };
}
