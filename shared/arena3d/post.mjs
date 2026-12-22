// HDR bloom, vignette and impact fringe. Core Three.js only, so it runs on the vendored
// build and the npm build alike. Dual-filter blur: a few cheap passes at shrinking sizes.
import * as THREE from "three";

const LEVELS = 4;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const DOWN = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uThreshold;
  varying vec2 vUv;
  vec3 tap(vec2 offset) { return texture2D(uMap, vUv + offset * uTexel).rgb; }
  void main() {
    vec3 c = tap(vec2(0.0)) * 4.0 + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))
      + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
    c /= 8.0;
    if (uThreshold > 0.0) {
      float light = max(c.r, max(c.g, c.b));
      c *= max(light - uThreshold, 0.0) / max(light, 1e-4);
    }
    gl_FragColor = vec4(min(c, vec3(24.0)), 1.0);
  }
`;

const UP = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec3 tap(float x, float y) { return texture2D(uMap, vUv + vec2(x, y) * uTexel).rgb; }
  void main() {
    vec3 c = tap(-1.0, 0.0) + tap(1.0, 0.0) + tap(0.0, -1.0) + tap(0.0, 1.0);
    c = c * 2.0 + tap(-1.0, -1.0) + tap(1.0, -1.0) + tap(-1.0, 1.0) + tap(1.0, 1.0);
    gl_FragColor = vec4(c / 12.0, 1.0);
  }
`;

const FINAL = /* glsl */ `
  uniform sampler2D uScene;
  uniform sampler2D uBloom;
  uniform float uStrength;
  uniform float uVignette;
  uniform float uFringe;
  uniform float uFlash;
  uniform vec3 uFlashColor;
  varying vec2 vUv;
  void main() {
    vec2 from = vUv - 0.5;
    vec3 color = texture2D(uScene, vUv).rgb;
    if (uFringe > 0.001) {
      vec2 shift = from * uFringe * 0.03;
      color.r = texture2D(uScene, vUv + shift).r;
      color.b = texture2D(uScene, vUv - shift).b;
    }
    color += texture2D(uBloom, vUv).rgb * uStrength;
    color *= 1.0 - uVignette * smoothstep(0.32, 0.86, length(from));
    color += uFlashColor * uFlash * smoothstep(0.1, 0.75, length(from));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createPost(renderer, { strength = 0.75, threshold = 0.82, vignette = 0.42, samples = 4 } = {}) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  triangle.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(triangle);
  quad.frustumCulled = false;
  const pass = new THREE.Scene();
  pass.add(quad);

  const target = (depth, msaa = 0) =>
    new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: depth, samples: msaa });
  const main = target(true, samples);
  const mips = Array.from({ length: LEVELS }, () => target(false));

  const shader = (fragmentShader, uniforms, extra = {}) =>
    new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
  const down = shader(DOWN, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } });
  const up = shader(UP, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() } }, {
    blending: THREE.AdditiveBlending,
    transparent: true,
  });
  const final = shader(FINAL, {
    uScene: { value: main.texture },
    uBloom: { value: mips[0].texture },
    uStrength: { value: strength },
    uVignette: { value: vignette },
    uFringe: { value: 0 },
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(0xffffff) },
  });

  function draw(material, destination) {
    quad.material = material;
    renderer.setRenderTarget(destination);
    renderer.render(pass, camera);
  }

  return {
    uniforms: final.uniforms,
    setSize(width, height) {
      main.setSize(width, height);
      mips.forEach((mip, i) => mip.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))));
    },
    setSamples(count) {
      if (main.samples === count) return;
      main.samples = count;
      main.dispose();
    },
    render(scene, view) {
      renderer.setRenderTarget(main);
      renderer.render(scene, view);
      const auto = renderer.autoClear;
      let source = main;
      for (let i = 0; i < LEVELS; i++) {
        down.uniforms.uMap.value = source.texture;
        down.uniforms.uTexel.value.set(1 / source.width, 1 / source.height);
        down.uniforms.uThreshold.value = i === 0 ? threshold : 0;
        draw(down, mips[i]);
        source = mips[i];
      }
      renderer.autoClear = false;
      for (let i = LEVELS - 1; i > 0; i--) {
        up.uniforms.uMap.value = mips[i].texture;
        up.uniforms.uTexel.value.set(1 / mips[i].width, 1 / mips[i].height);
        draw(up, mips[i - 1]);
      }
      renderer.autoClear = auto;
      draw(final, null);
    },
    dispose() {
      main.dispose();
      for (const mip of mips) mip.dispose();
      for (const material of [down, up, final]) material.dispose();
      triangle.dispose();
    },
  };
}
