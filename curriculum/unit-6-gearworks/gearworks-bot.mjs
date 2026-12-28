// The repair bot: body, face, toppers and every move it makes. Position on the floor is the game's;
// hops, leans, squash and spins are presentation and never change which tile it stands on.
import * as THREE from "three";
import { damp, dampAngle, ease, neon } from "../../shared/arena3d/kit.mjs";
import { block, mesh } from "./gearworks-props.mjs";

const flat = { cast: false, receive: false };
const HOP = 0.24;

function faceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const pen = canvas.getContext("2d");
  let drawn = "";
  function draw(mood) {
    if (mood === drawn) return;
    drawn = mood;
    pen.fillStyle = "#04121f";
    pen.fillRect(0, 0, 128, 64);
    pen.fillStyle = pen.strokeStyle = mood === "ouch" ? "#ff8a70" : "#7ffcf0";
    pen.lineWidth = 8;
    pen.lineCap = "round";
    for (const x of [40, 88]) {
      pen.beginPath();
      if (mood === "blink") {
        pen.moveTo(x - 11, 32);
        pen.lineTo(x + 11, 32);
        pen.stroke();
      } else if (mood === "happy") {
        pen.arc(x, 39, 12, Math.PI * 1.1, Math.PI * 1.9);
        pen.stroke();
      } else if (mood === "ouch") {
        pen.moveTo(x - 9, 22);
        pen.lineTo(x + 9, 42);
        pen.moveTo(x + 9, 22);
        pen.lineTo(x - 9, 42);
        pen.stroke();
      } else {
        pen.roundRect(x - 9, 17, 18, 30, 9);
        pen.fill();
      }
    }
    texture.needsUpdate = true;
  }
  draw("open");
  return { texture, draw };
}

export function createBot(m, accent) {
  const paint = new THREE.MeshStandardMaterial({ color: 0x1fa6a2, metalness: 0.62, roughness: 0.26, emissive: 0x1fa6a2, emissiveIntensity: 0.16 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf2c15b, metalness: 0.75, roughness: 0.22, emissive: 0xe88c00, emissiveIntensity: 0.5 });
  const face = faceTexture();
  const screen = new THREE.MeshBasicMaterial({ map: face.texture });

  const group = new THREE.Group();
  const turn = new THREE.Group();
  const rig = new THREE.Group();
  group.add(turn);
  turn.add(rig);

  // Hover pods
  for (const x of [-0.27, 0.27]) {
    const pod = mesh(rig, new THREE.CapsuleGeometry(0.085, 0.34, 6, 12), m.dark, [x, 0.13, 0]);
    pod.rotation.x = Math.PI / 2;
    mesh(rig, new THREE.BoxGeometry(0.02, 0.035, 0.34), m.accentLine, [x + Math.sign(x) * 0.086, 0.13, 0], flat);
  }
  block(rig, m.steel, [0, 0.17, 0], [0.4, 0.1, 0.42], 0.04);
  block(rig, paint, [0, 0.34, 0], [0.42, 0.26, 0.36], 0.1);
  const heart = mesh(rig, new THREE.SphereGeometry(0.05, 16, 16), neon(0x9ffcff, 3), [0, 0.34, 0.185], flat);
  const bezel = mesh(rig, new THREE.TorusGeometry(0.072, 0.012, 8, 24), trim, [0, 0.34, 0.183], flat);
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.265, 0.4, 0);
    rig.add(arm);
    const upper = mesh(arm, new THREE.CapsuleGeometry(0.045, 0.13, 4, 10), m.steel, [side * 0.025, -0.08, 0]);
    upper.rotation.z = side * 0.22;
    mesh(arm, new THREE.SphereGeometry(0.062, 14, 14), trim, [side * 0.048, -0.17, 0]);
    return arm;
  });

  const head = new THREE.Group();
  head.position.y = 0.64;
  rig.add(head);
  block(head, paint, [0, 0, 0], [0.52, 0.34, 0.42], 0.15);
  block(head, m.dark, [0, 0, 0.19], [0.42, 0.23, 0.06], 0.028, flat);
  mesh(head, new THREE.PlaneGeometry(0.38, 0.19), screen, [0, 0, 0.224], flat);
  for (const x of [-0.275, 0.275]) {
    const ear = mesh(head, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 16), trim, [x, 0, 0]);
    ear.rotation.z = Math.PI / 2;
  }

  const toppers = { antenna: new THREE.Group(), rotor: new THREE.Group(), crown: new THREE.Group(), coil: new THREE.Group() };
  mesh(toppers.antenna, new THREE.CylinderGeometry(0.016, 0.022, 0.2, 8), m.steel, [0.14, 0.26, -0.05]);
  const tip = mesh(toppers.antenna, new THREE.SphereGeometry(0.055, 14, 14), neon(0xffd56b, 2.6), [0.14, 0.38, -0.05], flat);
  mesh(toppers.rotor, new THREE.CylinderGeometry(0.03, 0.035, 0.13, 10), m.steel, [0, 0.23, 0]);
  const blades = new THREE.Group();
  blades.position.y = 0.3;
  toppers.rotor.add(blades);
  block(blades, trim, [0, 0, 0], [0.64, 0.025, 0.09], 0.01, flat);
  block(blades, trim, [0, 0, 0], [0.09, 0.025, 0.64], 0.01, flat);
  mesh(toppers.crown, new THREE.CylinderGeometry(0.2, 0.19, 0.07, 6, 1, true), trim, [0, 0.21, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(toppers.crown, new THREE.ConeGeometry(0.04, 0.12, 6), trim, [Math.cos(a) * 0.18, 0.3, Math.sin(a) * 0.18]);
  }
  const coils = [0.25, 0.33, 0.41].map((y, i) => {
    const coil = mesh(toppers.coil, new THREE.TorusGeometry(0.15 - i * 0.035, 0.014, 8, 24), neon(0x8ff4ff, 2.4), [0, y, 0], flat);
    coil.rotation.x = Math.PI / 2;
    return coil;
  });
  for (const [id, topper] of Object.entries(toppers)) {
    topper.visible = id === "antenna";
    head.add(topper);
  }

  const underglow = mesh(
    group,
    new THREE.CircleGeometry(0.46, 32),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
    [0, 0.014, 0],
    flat,
  );
  underglow.rotation.x = -Math.PI / 2;

  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  let hop = 1;
  let squash = 1;
  let spin = 1;
  let wobble = 0;
  let drop = 1;
  let heading = 0;
  let mood = { name: "open", left: 0 };
  let blink = 2.4;

  const api = {
    group,
    paint,
    trim,
    screen,
    place(x, z) {
      group.position.set(x, 0, z);
      to.set(x, 0, z);
      hop = 1;
    },
    /** Heads to a tile. Calm snaps; otherwise hops there and reports the landing. */
    moveTo(x, z, calm) {
      const distance = Math.hypot(x - to.x, z - to.z);
      if (distance < 0.05) return false;
      heading = Math.atan2(x - group.position.x, z - group.position.z);
      from.copy(group.position);
      to.set(x, 0, z);
      hop = 0;
      if (calm) {
        group.position.copy(to);
        turn.rotation.y = heading;
        hop = 1;
      }
      return true;
    },
    dropIn() {
      drop = 0;
    },
    emote() {
      spin = 0;
      api.feel("happy", 1.4);
    },
    bump() {
      wobble = 1;
    },
    feel(name, seconds = 1) {
      mood = { name, left: seconds };
    },
    setTopper(id) {
      for (const [name, topper] of Object.entries(toppers)) topper.visible = name === id;
    },
    /** Returns true on the frame the bot touches down. */
    tick(dt, time, calm) {
      let landed = false;
      if (calm) {
        group.position.copy(to);
        hop = spin = drop = squash = 1;
        wobble = 0;
        rig.position.set(0, 0, 0);
        rig.rotation.set(0, 0, 0);
        rig.scale.setScalar(1);
        turn.rotation.y = heading;
        head.rotation.set(0, 0, 0);
        face.draw(mood.left > 0 ? mood.name : "open");
        return false;
      }
      if (hop < 1) {
        hop = Math.min(1, hop + dt / HOP);
        group.position.lerpVectors(from, to, ease.inOutCubic(hop));
        if (hop === 1) {
          squash = 0;
          landed = true;
        }
      }
      if (drop < 1) {
        drop = Math.min(1, drop + dt / 0.75);
        if (drop === 1) {
          squash = 0;
          landed = true;
        }
      }
      squash = Math.min(1, squash + dt / 0.42);
      spin = Math.min(1, spin + dt / 0.8);
      wobble = Math.max(0, wobble - dt * 2.6);
      const air = Math.sin(hop * Math.PI);
      const fall = drop < 1 ? (1 - drop * drop) * 3.4 : 0;
      rig.position.y = air * 0.22 + fall + Math.sin(spin * Math.PI) * 0.55 + 0.028 + Math.sin(time * 3.1) * 0.022;
      const give = squash < 1 ? (1 - ease.outElastic(squash)) * 0.22 : 0;
      rig.scale.set(1 + give * 0.7, 1 - give + air * 0.07, 1 + give * 0.7);
      rig.rotation.x = air * 0.24;
      rig.rotation.z = Math.sin(time * 38) * wobble * 0.14;
      turn.rotation.y = dampAngle(turn.rotation.y, heading, 16, dt);
      rig.rotation.y = spin < 1 ? ease.inOutCubic(spin) * Math.PI * 2 : 0;
      arms[0].rotation.x = damp(arms[0].rotation.x, air * 1.1 - (spin < 1 ? 2.3 : 0) + Math.sin(time * 2) * 0.1, 14, dt);
      arms[1].rotation.x = damp(arms[1].rotation.x, air * -0.7 - (spin < 1 ? 2.3 : 0) - Math.sin(time * 2) * 0.1, 14, dt);
      head.rotation.y = hop === 1 ? Math.sin(time * 0.7) * 0.22 : 0;
      head.rotation.z = Math.sin(time * 1.3) * 0.035;
      heart.scale.setScalar(1 + Math.max(0, Math.sin(time * 4.4)) ** 6 * 0.45);
      bezel.rotation.z = time * 1.4;
      tip.scale.setScalar(1 + Math.sin(time * 5) * 0.18);
      blades.rotation.y += dt * (hop < 1 ? 30 : 13);
      coils.forEach((coil, i) => {
        coil.scale.setScalar(1 + Math.sin(time * 9 - i * 1.4) * 0.12);
      });
      underglow.material.opacity = 0.24 + Math.sin(time * 3.1) * 0.06 - air * 0.12;
      mood.left -= dt;
      blink -= dt;
      if (mood.left > 0) face.draw(mood.name);
      else face.draw(blink < 0.13 ? "blink" : "open");
      if (blink < 0) blink = 1.8 + Math.random() * 2.6;
      return landed;
    },
  };
  return api;
}
