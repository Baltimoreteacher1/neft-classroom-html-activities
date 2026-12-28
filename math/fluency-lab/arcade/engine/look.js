// Light and surfaces for the arcade stage, all generated in code: an HDR sky used for image-based lighting and
// reflections, and one tiling normal + roughness map applied to every lit material (no UVs needed).
import * as THREE from "three";

// Where the sun stands relative to the scene; the shadow light and the sky's sun disc agree.
export const SUN = new THREE.Vector3(-7, 14, 9).normalize();

export function environmentFor(renderer, stops) {
  const scene = new THREE.Scene();
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(stops[0]) },
      horizon: { value: new THREE.Color(stops.at(-1)) },
      ground: { value: new THREE.Color("#8a7f66") },
      sun: { value: SUN },
    },
    vertexShader:
      "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 top, horizon, ground, sun; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 sky = mix(horizon * 1.15, top, pow(clamp(d.y, 0.0, 1.0), 0.55));
        vec3 color = d.y > 0.0 ? sky : mix(horizon, ground, clamp(-d.y * 4.0, 0.0, 1.0));
        float s = max(dot(d, sun), 0.0);
        color += vec3(1.0, 0.91, 0.72) * (pow(s, 900.0) * 14.0 + pow(s, 24.0) * 0.55);
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), material);
  scene.add(dome);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  dome.geometry.dispose();
  material.dispose();
  return target;
}

// Tiling value noise turned into a normal map (red, green) with a roughness variation channel (blue).
export function detailTexture(size = 128) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lattice = (n) => Array.from({ length: n * n }, rand);
  const layers = [8, 16, 32].map((n, i) => ({ n, v: lattice(n), gain: [0.55, 0.3, 0.15][i] }));
  const smooth = (t) => t * t * (3 - 2 * t);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      let h = 0;
      for (const { n, v, gain } of layers) {
        const [fx, fy] = [(x / size) * n, (y / size) * n];
        const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
        const [tx, ty] = [smooth(fx - ix), smooth(fy - iy)];
        const at = (a, b) => v[(b % n) * n + (a % n)];
        const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx;
        const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx;
        h += (top + (low - top) * ty) * gain;
      }
      height[y * size + x] = h;
    }
  const data = new Uint8Array(size * size * 4);
  const h = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      data[i] = byte(0.5 + (h(x - 1, y) - h(x + 1, y)) * 5);
      data[i + 1] = byte(0.5 + (h(x, y - 1) - h(x, y + 1)) * 5);
      data[i + 2] = byte(h(x, y));
      data[i + 3] = 255;
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const VERTEX_HEAD = "varying vec3 vDetailP;\nvarying vec3 vDetailN;\nvarying vec3 vWorldP;\n";
const VERTEX_BODY = `#include <project_vertex>
  vec4 detailLocal = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    detailLocal = instanceMatrix * detailLocal;
  #endif
  vDetailP = detailLocal.xyz;
  vDetailN = objectNormal;
  vWorldP = (modelMatrix * detailLocal).xyz;`;
const FRAGMENT_HEAD = `varying vec3 vDetailP;
varying vec3 vDetailN;
varying vec3 vWorldP;
uniform sampler2D uDetail;
uniform float uScale, uBump, uRough, uTime;
uniform mat3 normalMatrix;
`;
const ROUGHNESS = `#include <roughnessmap_fragment>
  vec3 detailW = pow(abs(normalize(vDetailN)), vec3(4.0));
  detailW /= detailW.x + detailW.y + detailW.z;
  vec3 detailP = vDetailP * uScale;
  vec3 detailX = texture2D(uDetail, detailP.zy + uTime).rgb;
  vec3 detailY = texture2D(uDetail, detailP.xz + uTime).rgb;
  vec3 detailZ = texture2D(uDetail, detailP.xy + uTime).rgb;
  float detailR = dot(vec3(detailX.b, detailY.b, detailZ.b), detailW);
  roughnessFactor = clamp(roughnessFactor * (1.0 + (detailR - 0.5) * uRough), 0.04, 1.0);`;
const NORMAL = `#include <normal_fragment_maps>
  vec2 bx = detailX.rg * 2.0 - 1.0, by = detailY.rg * 2.0 - 1.0, bz = detailZ.rg * 2.0 - 1.0;
  vec3 bumpN = vec3(0.0, bx.y, bx.x) * detailW.x + vec3(by.x, 0.0, by.y) * detailW.y + vec3(bz.x, bz.y, 0.0) * detailW.z;
  normal = normalize(normal + normalMatrix * bumpN * uBump);`;
const WATER_HEAD =
  "uniform sampler2D uReflect;\nuniform mat4 uReflectMatrix;\nuniform float uReflectOn;\n";
const WATER = `vec4 mirrorUv = uReflectMatrix * vec4(vWorldP, 1.0);
  mirrorUv.xy += (detailY.rg - 0.5) * 0.05 * mirrorUv.w;
  float fresnel = 0.05 + 0.45 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
  outgoingLight = mix(outgoingLight, texture2DProj(uReflect, mirrorUv).rgb, uReflectOn * fresnel);
  #include <opaque_fragment>`;

// Gives a standard material its normal and roughness maps. `userData.surface = "water"` also gets ripples and a mirror.
export function dressMaterial(material, shared) {
  if (!material.isMeshStandardMaterial || material.userData.dressed) return;
  const water = material.userData.surface === "water";
  const coarse = material.userData.surface === "ground";
  // Text painted on a face stays perfectly smooth, so numbers keep sharp edges.
  const own = {
    uScale: { value: water ? 0.22 : coarse ? 0.35 : 0.9 },
    uBump: { value: material.map ? 0 : water ? 0.22 : coarse ? 0.32 : 0.16 },
    uRough: { value: material.map ? 0 : water ? 0.3 : 0.6 },
  };
  material.userData.dressed = true;
  if (water) material.roughness = 0.12;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, {
      uDetail: shared.detail,
      uTime: water ? shared.time : shared.still,
    });
    shader.vertexShader =
      VERTEX_HEAD + shader.vertexShader.replace("#include <project_vertex>", VERTEX_BODY);
    let fragment = shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", ROUGHNESS)
      .replace("#include <normal_fragment_maps>", NORMAL);
    if (water) {
      Object.assign(shader.uniforms, shared.mirror);
      fragment = WATER_HEAD + fragment.replace("#include <opaque_fragment>", WATER);
    }
    shader.fragmentShader = FRAGMENT_HEAD + fragment;
  };
  material.customProgramCacheKey = () => (water ? "arcade-water" : "arcade-surface");
  material.needsUpdate = true;
}
