// GPU particles: the CPU writes a particle once at birth, the vertex shader does the rest.
import * as THREE from "three";

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec3 aVelocity;
  attribute vec4 aLife;   // birth, lifetime, size, gravity
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float age = uTime - aLife.x;
    float t = age / max(aLife.y, 0.001);
    if (age < 0.0 || t > 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    float drag = (1.0 - exp(-2.2 * age)) / 2.2;
    vec3 p = position + aVelocity * drag;
    p.y -= 0.5 * aLife.w * age * age;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = aLife.z * (1.0 - t * 0.6) * uScale / -view.z;
    vColor = aColor;
    vAlpha = 1.0 - t * t;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = (1.0 - d) * (1.0 - d);
    gl_FragColor = vec4(vColor * (core * 2.2 + (1.0 - d) * 0.5), vAlpha);
  }
`;

export function createParticles(stage, { max = 700 } = {}) {
  const position = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
  const velocity = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
  const life = new THREE.BufferAttribute(new Float32Array(max * 4).fill(-100), 4);
  const color = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("aVelocity", velocity);
  geometry.setAttribute("aLife", life);
  geometry.setAttribute("aColor", color);
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uTime: { value: 0 }, uScale: { value: 400 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  stage.scene.add(points);
  stage.onResize((_w, height) => {
    material.uniforms.uScale.value = height * stage.renderer.getPixelRatio() * 0.9;
  });

  let next = 0;
  const tint = new THREE.Color();
  const random = (spread) => (Math.random() - 0.5) * 2 * spread;

  return {
    tick(time) {
      material.uniforms.uTime.value = time;
    },
    /**
     * Throws `count` sparks from a point. `up` biases the launch upward, `ring` throws them outward
     * along the floor. Skipped entirely in calm mode.
     */
    burst(at, { count = 24, colors = [0xffd166], speed = 3, up = 1.5, ring = false, gravity = 5, life: span = 0.9, size = 0.16, jitter = 0.08 } = {}) {
      if (stage.calm) return;
      const born = material.uniforms.uTime.value;
      for (let i = 0; i < count; i++) {
        const slot = next++ % max;
        const angle = Math.random() * Math.PI * 2;
        const out = ring ? speed * (0.75 + Math.random() * 0.25) : speed * Math.random();
        position.setXYZ(slot, at.x + random(jitter), at.y + random(jitter), at.z + random(jitter));
        velocity.setXYZ(slot, Math.cos(angle) * out, ring ? random(0.2) : up * Math.random() + random(speed * 0.3), Math.sin(angle) * out);
        life.setXYZW(slot, born + Math.random() * 0.05, span * (0.6 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.8), gravity);
        tint.set(colors[(Math.random() * colors.length) | 0]);
        color.setXYZ(slot, tint.r, tint.g, tint.b);
      }
      position.needsUpdate = velocity.needsUpdate = life.needsUpdate = color.needsUpdate = true;
    },
    clear() {
      life.array.fill(-100);
      life.needsUpdate = true;
    },
  };
}

/** Slow drifting motes that give the empty air a sense of depth. */
export function createDust(stage, { count = 260, size = [24, 9, 22], center = [0, 1, 0], color = 0x8fdcff, point = 0.07 } = {}) {
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seeds.set([(Math.random() - 0.5) * size[0], Math.random() * size[1], (Math.random() - 0.5) * size[2]], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 400 },
      uColor: { value: new THREE.Color(color) },
      uHeight: { value: size[1] },
    },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uScale; uniform float uHeight;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.12 + fract(position.x * 7.13) * 0.22), uHeight);
        p.x += sin(uTime * 0.4 + position.z) * 0.25;
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = ${point.toFixed(3)} * (0.5 + fract(position.z * 3.7)) * uScale / -view.z;
        vAlpha = sin(p.y / uHeight * 3.14159) * (0.45 + 0.55 * sin(uTime * 1.7 + position.x * 5.0) * 0.5);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        gl_FragColor = vec4(uColor * (1.0 - d) * 1.6, vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.position.set(center[0], center[1] - size[1] / 2, center[2]);
  points.frustumCulled = false;
  stage.scene.add(points);
  stage.onResize((_w, height) => {
    material.uniforms.uScale.value = height * stage.renderer.getPixelRatio() * 0.9;
  });
  stage.onTick((_dt, time) => {
    material.uniforms.uTime.value = time;
  });
  return points;
}
