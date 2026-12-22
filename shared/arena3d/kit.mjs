// Scene dressing shared by the 3D activities: reflections, sky, floor grid, holograms, shapes.
import * as THREE from "three";

export * from "./motion.mjs";
export * from "./particles.mjs";
export * from "./rig.mjs";
export * from "./stage.mjs";

/** A small studio of colored light panels, pre-filtered so metals have something to reflect. */
export function makeEnvironment(renderer, { base = 0x101a30, panels } = {}) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(base);
  const plane = new THREE.PlaneGeometry(1, 1);
  const list = panels || [
    { color: 0xffffff, power: 3.2, at: [0, 9, 2], scale: [9, 5] },
    { color: 0x2fd6ff, power: 2.6, at: [-9, 2, -3], scale: [3, 8] },
    { color: 0xffb14a, power: 2.2, at: [9, 1, 4], scale: [3, 6] },
    { color: 0x5f7dff, power: 1.4, at: [0, -6, -8], scale: [12, 3] },
  ];
  const materials = [];
  for (const { color, power, at, scale } of list) {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    materials.push(material);
    const panel = new THREE.Mesh(plane, material);
    panel.position.set(...at);
    panel.scale.set(scale[0], scale[1], 1);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const texture = generator.fromScene(room, 0.04).texture;
  generator.dispose();
  plane.dispose();
  for (const material of materials) material.dispose();
  return texture;
}

/** Gradient sky with drifting nebula bands and twinkling stars. */
export function createSky(stage, { top = 0x050a18, horizon = 0x10294a, bottom = 0x02040a, glow = 0x1fa6a2, stars = 1, radius = 90 } = {}) {
  const color = (value) => ({ value: new THREE.Color(value) });
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uTop: color(top), uHorizon: color(horizon), uBottom: color(bottom), uGlow: color(glow), uStars: { value: stars } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uStars;
      uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uGlow;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = d.y > 0.0 ? mix(uHorizon, uTop, pow(d.y, 0.55)) : mix(uHorizon, uBottom, pow(-d.y, 0.45));
        float cloud = noise(d * 3.0 + vec3(uTime * 0.02, 0.0, 0.0)) * 0.65 + noise(d * 7.0 - vec3(0.0, uTime * 0.015, 0.0)) * 0.35;
        c += uGlow * pow(cloud, 4.0) * 0.55;
        vec3 cell = floor(d * 190.0);
        float star = step(0.9965, hash(cell));
        float twinkle = 0.6 + 0.4 * sin(uTime * 2.0 + hash(cell.zxy) * 40.0);
        c += vec3(0.8, 0.9, 1.0) * star * twinkle * uStars * smoothstep(-0.4, 0.3, d.y);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 18), material);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  stage.scene.add(sky);
  stage.onTick((_dt, time) => {
    material.uniforms.uTime.value = time;
  });
  return sky;
}

/** An anti-aliased neon grid that fades into the distance and sends out a slow pulse. */
export function createGridFloor(stage, { size = 80, cell = 1, color = 0x2fd6ff, y = -4, center = [0, 0], strength = 1 } = {}) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uCell: { value: cell },
      uRadius: { value: size / 2 },
      uStrength: { value: strength },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uCell; uniform float uRadius; uniform float uStrength;
      uniform vec3 uColor;
      varying vec3 vLocal;
      void main() {
        vec2 p = vLocal.xy / uCell;
        vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float r = length(vLocal.xy);
        float fade = pow(clamp(1.0 - r / uRadius, 0.0, 1.0), 2.2);
        float pulse = exp(-pow((r - mod(uTime * 5.0, uRadius)) * 0.7, 2.0));
        float a = (line * (0.34 + pulse * 1.3) + pulse * 0.06) * fade * uStrength;
        gl_FragColor = vec4(uColor * a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(center[0], y, center[1]);
  stage.scene.add(floor);
  stage.onTick((_dt, time) => {
    material.uniforms.uTime.value = time;
  });
  return floor;
}

/** Glassy energy surface with a bright rim and moving scan lines: shields, portals, previews. */
export function holoMaterial(color, { opacity = 0.75, lines = 26 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uLines: { value: lines } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal; varying vec3 vView; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uOpacity; uniform float uLines; uniform vec3 uColor;
      varying vec3 vNormal; varying vec3 vView; varying vec2 vUv;
      void main() {
        float rim = pow(max(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 0.0), 2.0);
        float scan = 0.55 + 0.45 * sin((vUv.y * uLines - uTime * 3.0) * 6.28318);
        gl_FragColor = vec4(uColor * (rim * 1.8 + scan * 0.45 + 0.15), uOpacity * (0.25 + rim * 0.75 + scan * 0.15));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/** A soft column of light that fades out with height. Use on an open cylinder. */
export function beamMaterial(color, { opacity = 0.6 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv;
      void main() {
        float a = pow(max(1.0 - vUv.y, 0.0), 2.2) * uOpacity; // uv can pass 1.0 by a hair; pow() of a negative is NaN
        gl_FragColor = vec4(uColor * 1.4, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/** A box with rounded edges, the difference between a game prop and a programmer cube. */
export function roundedBox(width, height, depth, radius = 0.08, segments = 3) {
  const r = Math.max(0.001, Math.min(radius, width / 2, height / 2, depth / 2) - 0.0005);
  const w = width / 2 - r;
  const h = height / 2 - r;
  const shape = new THREE.Shape();
  shape.absarc(w, h, r, 0, Math.PI / 2);
  shape.absarc(-w, h, r, Math.PI / 2, Math.PI);
  shape.absarc(-w, -h, r, Math.PI, Math.PI * 1.5);
  shape.absarc(w, -h, r, Math.PI * 1.5, Math.PI * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r * 0.72,
    bevelOffset: -r * 0.72,
    bevelSegments: segments,
    curveSegments: segments * 2,
  });
  geometry.center();
  return geometry;
}

/** A toothed gear outline, extruded flat in the XZ plane. */
export function gearGeometry(outer = 0.3, { teeth = 10, tooth = 0.18, hole = 0.34, thickness = 0.08 } = {}) {
  const shape = new THREE.Shape();
  const inner = outer * (1 - tooth);
  const stepAngle = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * stepAngle;
    const points = [[inner, 0], [outer, 0.18], [outer, 0.48], [inner, 0.66]];
    for (const [radius, part] of points) {
      const x = Math.cos(a + part * stepAngle) * radius;
      const y = Math.sin(a + part * stepAngle) * radius;
      if (i === 0 && part === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  const bore = new THREE.Path();
  bore.absarc(0, 0, outer * hole, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.2,
    bevelSize: thickness * 0.2,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geometry.center();
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** A color pushed past 1.0 so the bloom pass picks it up. */
export const neon = (color, power = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
