// The forge runner and the four gate creatures. They pose from values the arena passes in.
import * as THREE from "three";
import { damp, disposeTree, neon, roundedBox } from "../../../../shared/arena3d/kit.mjs";
import { add, glow, metal } from "./arena-world.js";

export function createHero() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.order = "ZYX";
  group.add(body);
  const armor = metal(0xdfe8ff, { metalness: 0.35, roughness: 0.3 });
  const teal = glow(0x1fb8aa, 0.45);
  const dark = metal(0x1a2340);
  add(body, roundedBox(0.6, 0.55, 0.45, 0.18), armor, 0, 0.62, 0);
  add(body, roundedBox(0.4, 0.3, 0.1, 0.05), teal, 0, 0.6, 0.22);
  add(body, new THREE.SphereGeometry(0.3, 20, 14), armor, 0, 1.12, 0);
  add(body, roundedBox(0.42, 0.16, 0.14, 0.07), neon(0xffc15e, 1.5), 0.04, 1.13, 0.24);
  add(body, new THREE.ConeGeometry(0.09, 0.26, 8), teal, 0, 1.49, 0);
  const cape = add(
    body,
    new THREE.PlaneGeometry(0.55, 0.7, 1, 4),
    new THREE.MeshStandardMaterial({ color: 0xff6b3d, emissive: 0x611c08, side: THREE.DoubleSide }),
    0,
    0.55,
    -0.3,
  );
  const legs = [-1, 1].map((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.17, 0.38, 0);
    add(leg, roundedBox(0.2, 0.36, 0.24, 0.07), dark, 0, -0.18, 0);
    add(leg, roundedBox(0.24, 0.12, 0.34, 0.05), teal, 0, -0.33, 0.05);
    body.add(leg);
    return leg;
  });
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.4, 0.8, 0);
    add(arm, new THREE.CapsuleGeometry(0.09, 0.24, 4, 10), armor, 0, -0.18, 0);
    add(arm, new THREE.SphereGeometry(0.11, 10, 8), dark, 0, -0.38, 0);
    body.add(arm);
    return arm;
  });
  const orb = add(
    group,
    new THREE.IcosahedronGeometry(0.17, 1),
    neon(0x7cf5e2, 2.2),
    0.66,
    0.9,
    0.3,
  );
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;

  let stride = 0;
  let squash = 0;
  let flip = 0;
  let heading = 1;
  let hurt = 0;
  let wasAir = false;
  return {
    group,
    shadow,
    flip() {
      flip = 1;
    },
    hurt() {
      hurt = 1;
    },
    /** speed in world units per second (signed), air = off the ground. */
    pose(dt, time, calm, { speed, air, charged, casting }) {
      stride += Math.abs(speed) * dt * 3.2;
      if (wasAir && !air) squash = 1;
      wasAir = air;
      squash = calm ? 0 : damp(squash, 0, 11, dt);
      hurt = calm ? 0 : damp(hurt, 0, 3.4, dt);
      flip = calm ? 0 : Math.max(0, flip - dt * 2.2);
      const running = !calm && !air && Math.abs(speed) > 0.3;
      const swing = running ? Math.sin(stride * 2) * 0.8 : air ? 0.5 : 0;
      body.rotation.y = damp(
        body.rotation.y,
        Math.abs(speed) > 0.3 ? Math.sign(speed) * 0.85 : casting ? 0.9 : 0.25,
        14,
        dt,
      );
      // The double jump rolls about the runner's middle, toward the direction of travel.
      if (Math.abs(speed) > 0.3) heading = Math.sign(speed);
      const roll = -heading * flip * Math.PI * 2;
      body.rotation.z = roll + hurt * 0.6 - (running ? heading * 0.1 : 0);
      const bob = calm ? 0 : running ? Math.abs(Math.sin(stride * 2)) * 0.07 : Math.sin(time * 2.6) * 0.02;
      const waist = 0.75;
      body.position.set(waist * Math.sin(roll), waist * (1 - Math.cos(roll)) + bob, 0);
      body.scale.set(
        1 + squash * 0.22,
        1 - squash * 0.22 + (air && !calm ? 0.06 : 0),
        1 + squash * 0.22,
      );
      body.visible = hurt < 0.15 || Math.sin(time * 40) > -0.4;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing;
      arms[1].rotation.x = casting ? -1.5 : swing;
      arms[1].rotation.z = casting ? 0.5 : 0;
      cape.rotation.x =
        0.18 + (calm ? 0 : Math.min(0.9, Math.abs(speed) * 0.18) + Math.sin(time * 7) * 0.05);
      orb.visible = charged;
      orb.scale.setScalar(calm ? 1 : 1 + Math.sin(time * 8) * 0.16);
      orb.rotation.y = calm ? 0 : time * 3;
    },
  };
}

const TINT = [0x6fe6ff, 0xff9a45, 0x8b93ad, 0xc4e2ff];

function face(parent, y, z, gap) {
  const white = neon(0xffffff, 1.1);
  const dark = new THREE.MeshBasicMaterial({ color: 0x10182e });
  for (const side of [-1, 1]) {
    add(parent, new THREE.SphereGeometry(0.14, 14, 10), white, side * gap, y, z);
    add(parent, new THREE.SphereGeometry(0.075, 10, 8), dark, side * gap - 0.04, y, z + 0.11);
    const brow = add(
      parent,
      new THREE.BoxGeometry(0.3, 0.06, 0.05),
      dark,
      side * gap,
      y + 0.2,
      z + 0.06,
    );
    brow.rotation.z = side * 0.35;
  }
}

function slime(group, color) {
  const jelly = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
  });
  const dome = add(
    group,
    new THREE.SphereGeometry(0.8, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    jelly,
    0,
    0.3,
    0,
  );
  dome.scale.y = 1.15;
  add(group, new THREE.TorusGeometry(0.68, 0.16, 10, 32), jelly, 0, 0.17, 0).rotation.x =
    Math.PI / 2;
  face(group, 0.74, 0.7, 0.27);
  return [];
}

function golem(group, color) {
  const rock = metal(color, { metalness: 0.15, roughness: 0.85, flatShading: true });
  const crack = neon(0xffb340, 1.8);
  add(group, new THREE.DodecahedronGeometry(0.7), rock, 0, 0.8, 0);
  add(group, new THREE.DodecahedronGeometry(0.42), rock, 0, 1.62, 0.05);
  add(group, new THREE.BoxGeometry(0.1, 0.55, 0.05), crack, 0, 0.75, 0.66).rotation.z = 0.35;
  for (const side of [-1, 1]) {
    add(group, new THREE.DodecahedronGeometry(0.34), rock, side * 0.45, 0.25, 0.1);
    add(group, new THREE.SphereGeometry(0.075, 10, 8), crack, side * 0.16, 1.66, 0.42);
  }
  return [-1, 1].map((side) => {
    const arm = add(group, new THREE.DodecahedronGeometry(0.36), rock, side * 0.95, 0.75, 0.15);
    return {
      part: arm,
      side,
      wave: (time) => (arm.position.y = 0.75 + Math.sin(time * 2 + side) * 0.12),
    };
  });
}

function bat(group, color) {
  const fur = metal(color, { metalness: 0.1, roughness: 0.6, emissive: 0x23406b });
  add(group, new THREE.SphereGeometry(0.55, 24, 16), fur, 0, 1.15, 0);
  for (const side of [-1, 1])
    add(group, new THREE.ConeGeometry(0.17, 0.45, 6), fur, side * 0.3, 1.72, 0);
  face(group, 1.2, 0.47, 0.2);
  const membrane = new THREE.Shape();
  membrane.moveTo(0, 0.15);
  membrane.quadraticCurveTo(0.6, 0.75, 1.25, 0.45);
  membrane.quadraticCurveTo(0.95, 0.2, 0.95, -0.2);
  membrane.quadraticCurveTo(0.6, 0.05, 0.5, -0.3);
  membrane.quadraticCurveTo(0.3, -0.05, 0, -0.2);
  const skin = new THREE.MeshStandardMaterial({
    color: 0x7fb2ef,
    emissive: 0x1b3f7a,
    side: THREE.DoubleSide,
  });
  return [-1, 1].map((side) => {
    const wing = add(group, new THREE.ShapeGeometry(membrane), skin, side * 0.4, 1.15, -0.1);
    wing.scale.x = side;
    return { part: wing, wave: (time) => (wing.rotation.y = side * Math.sin(time * 9) * 0.6) };
  });
}

export function createCreature() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  let parts = [];
  let lunge = 0;
  let color = TINT[0];
  return {
    group,
    get color() {
      return color;
    },
    become(mode) {
      disposeTree(body);
      body.clear();
      color = TINT[mode];
      parts = [slime, slime, golem, bat][mode](body, color);
    },
    lunge() {
      lunge = 1;
    },
    /** gone 0..1: how far the creature has been defeated. */
    pose(dt, time, calm, gone, drop) {
      lunge = calm ? 0 : damp(lunge, 0, 3.6, dt);
      const breathe = calm ? 0 : Math.sin(time * 3.4) * 0.05;
      const left = Math.max(0.001, 1 - gone);
      body.visible = gone < 0.97;
      body.scale.set(
        left * (1 - breathe + lunge * 0.18),
        left * (1 + breathe + lunge * 0.18),
        left,
      );
      body.position.set(
        -lunge * 1.1,
        (calm ? 0 : Math.abs(Math.sin(time * 2.2)) * 0.1) + drop + gone * 1.6,
        lunge * 0.5,
      );
      body.rotation.y = -0.45 + gone * Math.PI * 4;
      body.rotation.z = lunge * 0.25;
      if (!calm) for (const { wave } of parts) wave(time);
    },
  };
}
