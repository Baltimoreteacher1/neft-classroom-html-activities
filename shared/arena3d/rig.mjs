// A game camera described as (look-at point, distance, compass angle, height angle). Moving between
// shots swings around the scene instead of cutting through it. Adds drag-to-look, shake and punch.
import * as THREE from "three";
import { blend, damp, dampAngle } from "./motion.mjs";

export function createRig(camera, { lambda = 4.2 } = {}) {
  const now = { target: new THREE.Vector3(), distance: 14, azimuth: 0, elevation: 0.8 };
  const goal = { target: new THREE.Vector3(), distance: 14, azimuth: 0, elevation: 0.8 };
  const look = { yaw: 0, pitch: 0, goalYaw: 0, goalPitch: 0 };
  const lean = new THREE.Vector2();
  const leanGoal = new THREE.Vector2();
  let trauma = 0;
  let punch = 0;
  let detach = () => {};
  let dragged = false;

  function pose(time) {
    const azimuth = now.azimuth + look.yaw + lean.x * 0.045;
    const elevation = Math.min(1.54, Math.max(0.12, now.elevation + look.pitch - lean.y * 0.03));
    const distance = now.distance * (1 - punch * 0.06);
    const flat = Math.cos(elevation) * distance;
    camera.position.set(
      now.target.x + Math.sin(azimuth) * flat,
      now.target.y + Math.sin(elevation) * distance,
      now.target.z + Math.cos(azimuth) * flat,
    );
    camera.lookAt(now.target);
    if (trauma > 0.001) {
      const kick = trauma * trauma * 0.22;
      camera.position.x += Math.sin(time * 71) * kick;
      camera.position.y += Math.sin(time * 93 + 1) * kick;
      camera.rotateZ(Math.sin(time * 57) * kick * 0.12);
    }
  }

  return {
    goal,
    /** The visible shot heads here; pass snap to arrive on this frame. */
    shot({ target, distance, azimuth, elevation }, snap = false) {
      if (target) goal.target.copy(target);
      if (distance !== undefined) goal.distance = distance;
      if (azimuth !== undefined) goal.azimuth = azimuth;
      if (elevation !== undefined) goal.elevation = elevation;
      if (snap) this.snap();
    },
    /** Puts the camera somewhere else right now, without changing where it is heading. */
    from({ target, distance, azimuth, elevation }) {
      if (target) now.target.copy(target);
      if (distance !== undefined) now.distance = distance;
      if (azimuth !== undefined) now.azimuth = azimuth;
      if (elevation !== undefined) now.elevation = elevation;
      pose(0);
    },
    snap() {
      now.target.copy(goal.target);
      now.distance = goal.distance;
      now.azimuth = goal.azimuth;
      now.elevation = goal.elevation;
      look.yaw = look.goalYaw;
      look.pitch = look.goalPitch;
      trauma = 0;
      punch = 0;
      pose(0);
    },
    tick(dt, time, calm) {
      if (calm) return this.snap();
      now.target.lerp(goal.target, blend(lambda, dt));
      now.distance = damp(now.distance, goal.distance, lambda, dt);
      now.azimuth = dampAngle(now.azimuth, goal.azimuth, lambda, dt);
      now.elevation = damp(now.elevation, goal.elevation, lambda, dt);
      look.yaw = damp(look.yaw, look.goalYaw, 9, dt);
      look.pitch = damp(look.pitch, look.goalPitch, 9, dt);
      lean.lerp(leanGoal, blend(3, dt));
      trauma = Math.max(0, trauma - dt * 1.9);
      punch = damp(punch, 0, 6, dt);
      pose(time);
    },
    shake(amount = 0.7) {
      trauma = Math.min(1, trauma + amount);
    },
    punch(amount = 1) {
      punch = Math.min(1.4, punch + amount);
    },
    resetLook() {
      look.goalYaw = 0;
      look.goalPitch = 0;
    },
    /** True right after a drag, so the click that ends it can be ignored. */
    get dragged() {
      return dragged;
    },
    /**
     * Drag to look around, within limits that keep "up" on screen meaning "away" in the world.
     * Horizontal touch drags turn the camera; vertical ones still scroll the page.
     */
    attach(element, { yaw = 0.7, pitch = 0.3, onChange = () => {} } = {}) {
      let start = null;
      const down = (event) => {
        if (event.button !== 0) return;
        dragged = false;
        start = { x: event.clientX, y: event.clientY, yaw: look.goalYaw, pitch: look.goalPitch };
      };
      const move = (event) => {
        const rect = element.getBoundingClientRect();
        leanGoal.set(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (!dragged && Math.hypot(dx, dy) < 9) return;
        dragged = true;
        look.goalYaw = THREE.MathUtils.clamp(start.yaw - (dx / rect.width) * 2.2, -yaw, yaw);
        look.goalPitch = THREE.MathUtils.clamp(start.pitch + (dy / rect.height) * 1.1, -pitch, pitch);
        onChange();
      };
      const end = () => {
        start = null;
      };
      const leave = () => leanGoal.set(0, 0);
      const reset = () => {
        this.resetLook();
        onChange();
      };
      const listeners = { pointerdown: down, pointermove: move, pointerup: end, pointercancel: end, pointerleave: leave, dblclick: reset };
      for (const [type, fn] of Object.entries(listeners)) element.addEventListener(type, fn);
      const touchAction = element.style.touchAction;
      element.style.touchAction = "pan-y";
      detach = () => {
        for (const [type, fn] of Object.entries(listeners)) element.removeEventListener(type, fn);
        element.style.touchAction = touchAction;
      };
    },
    dispose: () => detach(),
  };
}

/** The shortest camera distance that keeps every corner of a box on screen for this view angle. */
export function fitDistance(camera, box, target, azimuth, elevation, margin = 1.06) {
  const forward = new THREE.Vector3(
    -Math.sin(azimuth) * Math.cos(elevation),
    -Math.sin(elevation),
    -Math.cos(azimuth) * Math.cos(elevation),
  );
  const right = new THREE.Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
  const up = new THREE.Vector3().crossVectors(right, forward);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const tanH = tanV * camera.aspect;
  const corner = new THREE.Vector3();
  let distance = 0;
  for (let i = 0; i < 8; i++) {
    corner
      .set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
      .sub(target);
    const depth = corner.dot(forward);
    distance = Math.max(distance, Math.abs(corner.dot(right)) / tanH - depth, Math.abs(corner.dot(up)) / tanV - depth);
  }
  return distance * margin;
}
