// The holo workbench the net rests on: a shadow-catching deck, slow counter-rotating rings and a
// shockwave ring for the moment the solid closes.
import * as THREE from "three";

const glow = (color, power, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(power),
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

export function createPlatform(scene) {
  const root = new THREE.Group();
  root.rotation.x = -Math.PI / 2;
  root.position.y = -0.09;
  scene.add(root);

  const deck = new THREE.Mesh(
    new THREE.CircleGeometry(1, 72),
    new THREE.MeshStandardMaterial({ color: 0x0d1c36, metalness: 0.55, roughness: 0.55, transparent: true, opacity: 0.86 }),
  );
  deck.receiveShadow = true;
  root.add(deck);

  const rim = new THREE.Mesh(new THREE.RingGeometry(0.992, 1.012, 96), glow(0x36deed, 1.6, 0.8));
  root.add(rim);

  const ringOf = (inner, outer, segments, sweep, material) => {
    const group = new THREE.Group();
    const geometry = new THREE.RingGeometry(inner, outer, 24, 1, 0, ((Math.PI * 2) / segments) * sweep);
    for (let i = 0; i < segments; i++) {
      const arc = new THREE.Mesh(geometry, material);
      arc.rotation.z = (i / segments) * Math.PI * 2;
      group.add(arc);
    }
    root.add(group);
    return group;
  };
  const outer = ringOf(1.07, 1.095, 5, 0.55, glow(0x36deed, 1.3, 0.55));
  const inner = ringOf(1.14, 1.15, 24, 0.35, glow(0xffc04a, 1.4, 0.5));

  const wave = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), glow(0x9ffcff, 2.4, 0));
  wave.position.z = 0.02;
  wave.visible = false;
  root.add(wave);
  let age = 1;

  return {
    fit(radius) {
      root.scale.set(radius, radius, 1);
    },
    shock() {
      age = 0;
    },
    tick(dt, time, folded) {
      outer.rotation.z = time * 0.16 + folded * 1.4;
      inner.rotation.z = -time * 0.09 - folded * 0.8;
      age = Math.min(1, age + dt * 1.2);
      wave.visible = age < 1;
      wave.scale.setScalar(0.25 + age * 1.25);
      wave.material.opacity = (1 - age) * 0.9;
    },
  };
}
