// The arcade's picture pipeline. Three quality tiers share one look:
//   full      HDR, contact shadows, haze, bloom, sea reflections, temporal anti-aliasing, motion blur
//   balanced  HDR, contact shadows, haze, bloom
//   basic     drawn straight to the canvas (same light, materials and tone mapping)
// Signs and labels (layer 1) are drawn last, untouched by any effect, so numbers stay as sharp as before.
import * as THREE from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { AO, BLUR, COMPOSITE, QUAD, TAA, VELOCITY_F, VELOCITY_V } from "./post-shaders.js";

export const LABEL_LAYER = 1;
export const TIERS = ["basic", "balanced", "full"];

export function pickTier(renderer) {
  const asked = new URLSearchParams(globalThis.location?.search).get("quality");
  if (TIERS.includes(asked)) return asked;
  const gl = renderer.getContext();
  if (!gl.getExtension("EXT_color_buffer_float")) return "basic";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return "basic";
  let kept = null;
  try {
    kept = sessionStorage.getItem("ar-quality");
  } catch {
    /* storage may be blocked */
  }
  if (TIERS.includes(kept)) return kept;
  const modest =
    (navigator.hardwareConcurrency || 4) <= 4 ||
    (navigator.deviceMemory || 8) <= 4 ||
    globalThis.matchMedia?.("(pointer: coarse)").matches;
  return modest ? "balanced" : "full";
}

const halton = (i, base) => {
  let [f, r] = [1, 0];
  for (let n = i; n > 0; n = Math.floor(n / base)) {
    f /= base;
    r += f * (n % base);
  }
  return r;
};
const target = (extra = {}) =>
  new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
const pass = (fragmentShader, uniforms, extra = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: QUAD,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    ...extra,
  });
const uniform = (value) => ({ value });

export function createPipeline(renderer, scene, camera, { mirror, horizon }) {
  const depth = new THREE.DepthTexture(1, 1);
  const main = target({ depthBuffer: true, depthTexture: depth, samples: 4 });
  const lit = target();
  const ao = target({ type: THREE.UnsignedByteType });
  const velocity = target({
    depthBuffer: true,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  let history = [target(), target()];
  const reflect = target({ depthBuffer: true });
  mirror.uReflect.value = reflect.texture;

  const inverse = uniform(new THREE.Matrix4());
  const aoPass = pass(AO, {
    tDepth: uniform(depth),
    inverseProjection: inverse,
    projection: uniform(new THREE.Matrix4()),
    texel: uniform(new THREE.Vector2()),
  });
  const lightPass = pass(COMPOSITE, {
    tColor: uniform(main.texture),
    tDepth: uniform(depth),
    tAo: uniform(ao.texture),
    inverseProjection: inverse,
    world: uniform(new THREE.Matrix4()),
    eye: uniform(new THREE.Vector3()),
    haze: uniform(horizon),
    texel: uniform(new THREE.Vector2()),
  });
  const taaPass = pass(TAA, {
    tColor: uniform(lit.texture),
    tHistory: uniform(null),
    tVelocity: uniform(velocity.texture),
    texel: uniform(new THREE.Vector2()),
    keep: uniform(0),
  });
  // The last pass tone maps to the screen and hands the scene depth to the canvas, so labels hide correctly.
  const outPass = pass(
    BLUR,
    {
      tColor: uniform(lit.texture),
      tDepth: uniform(depth),
      tVelocity: uniform(velocity.texture),
      shutter: uniform(0),
    },
    { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth },
  );
  const velocityMaterial = new THREE.ShaderMaterial({
    name: "velocity",
    vertexShader: VELOCITY_V,
    fragmentShader: VELOCITY_F,
    side: THREE.DoubleSide,
    uniforms: {
      prevModel: uniform(new THREE.Matrix4()),
      prevViewProjection: uniform(new THREE.Matrix4()),
      viewProjection: uniform(new THREE.Matrix4()),
    },
  });
  const quad = new FullScreenQuad();
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.18, 0.3, 1.6);
  const mirrorCamera = new THREE.PerspectiveCamera();
  const water = new THREE.Plane();
  const up = new THREE.Vector3(0, 1, 0);
  const previous = new WeakMap();
  const lastViewProjection = new THREE.Matrix4();
  const viewProjection = new THREE.Matrix4();
  const lastEye = new THREE.Vector3();
  const size = new THREE.Vector2();
  let frame = 0;
  let fresh = true;

  function resize() {
    renderer.getDrawingBufferSize(size);
    const { x: w, y: h } = size;
    if (main.width === w && main.height === h) return;
    for (const t of [main, lit, velocity, ...history]) t.setSize(w, h);
    ao.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    reflect.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    bloom.setSize(w, h);
    aoPass.uniforms.texel.value.set(1 / w, 1 / h);
    lightPass.uniforms.texel.value.set(2 / w, 2 / h);
    taaPass.uniforms.texel.value.set(1 / w, 1 / h);
    fresh = true;
  }
  const draw = (material, to) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    quad.render(renderer);
  };

  // Previous positions, for how far each thing moved since the last frame.
  function track(object) {
    if (!object.isMesh || object.userData.tracked) return;
    object.userData.tracked = true;
    const own = object.onBeforeRender;
    object.onBeforeRender = function beforeRender(...args) {
      own.apply(this, args);
      const material = args[4];
      if (material !== velocityMaterial) return;
      material.uniforms.prevModel.value.copy(previous.get(this) || this.matrixWorld);
      material.uniformsNeedUpdate = true;
      (previous.get(this) || previous.set(this, new THREE.Matrix4()).get(this)).copy(
        this.matrixWorld,
      );
    };
  }

  function mirrorSea(sea) {
    const height = sea.getWorldPosition(new THREE.Vector3()).y;
    const look = camera.getWorldDirection(new THREE.Vector3()).add(camera.position);
    mirrorCamera.position.set(camera.position.x, 2 * height - camera.position.y, camera.position.z);
    mirrorCamera.up.set(0, -1, 0);
    mirrorCamera.lookAt(look.x, 2 * height - look.y, look.z);
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCamera.updateMatrixWorld();
    mirror.uReflectMatrix.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirrorCamera.projectionMatrix)
      .multiply(mirrorCamera.matrixWorldInverse);
    clipUnder(mirrorCamera, height);
    mirror.uReflectOn.value = 0;
    sea.visible = false;
    renderer.setRenderTarget(reflect);
    renderer.render(scene, mirrorCamera);
    sea.visible = true;
    mirror.uReflectOn.value = 1;
  }

  // Tilts the mirror camera's near plane onto the water, so nothing below the surface shows in the reflection.
  function clipUnder(view, height) {
    water.set(up, -height - 0.02).applyMatrix4(view.matrixWorldInverse);
    const clip = new THREE.Vector4(water.normal.x, water.normal.y, water.normal.z, water.constant);
    const e = view.projectionMatrix.elements;
    const corner = new THREE.Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(corner));
    [e[2], e[6], e[10], e[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
  }

  // Signs and labels, on top of the finished picture.
  function labels() {
    const { background } = scene;
    scene.background = null;
    camera.layers.set(LABEL_LAYER);
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
    camera.layers.enableAll();
    scene.background = background;
  }

  function render(tier, { calm = false } = {}) {
    resize();
    camera.updateMatrixWorld();
    if (camera.position.distanceTo(lastEye) > 2.5) fresh = true;
    lastEye.copy(camera.position);
    const temporal = tier === "full" && !calm;

    let sea = null;
    const hidden = [];
    scene.traverse((o) => {
      if (tier === "full") track(o);
      if (o.isMesh && o.material.userData?.surface === "water") sea = o;
    });
    camera.layers.set(0);
    mirror.uReflectOn.value = 0;
    if (tier === "full" && sea) mirrorSea(sea);

    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (fresh) lastViewProjection.copy(viewProjection);
    const projected = camera.projectionMatrix.clone();
    if (temporal) {
      frame = (frame % 8) + 1;
      camera.projectionMatrix.elements[8] += ((halton(frame, 2) - 0.5) * 2) / size.x;
      camera.projectionMatrix.elements[9] += ((halton(frame, 3) - 0.5) * 2) / size.y;
    }
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = false;

    if (temporal) {
      // Only solid things write motion; see-through ones keep the picture behind them.
      scene.traverse((o) => {
        if (
          o.visible &&
          (o.isSprite ||
            o.isLine ||
            o.isPoints ||
            (o.isMesh && [o.material].flat().some((m) => m.transparent)))
        ) {
          o.visible = false;
          hidden.push(o);
        }
      });
      const { background } = scene;
      scene.background = null;
      scene.overrideMaterial = velocityMaterial;
      velocityMaterial.uniforms.viewProjection.value.copy(viewProjection);
      velocityMaterial.uniforms.prevViewProjection.value.copy(lastViewProjection);
      renderer.setRenderTarget(velocity);
      renderer.setClearColor(0x000000, 0);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      scene.background = background;
      for (const o of hidden) o.visible = true;
    }
    lastViewProjection.copy(viewProjection);

    inverse.value.copy(camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert());
    aoPass.uniforms.projection.value.copy(camera.projectionMatrix);
    draw(aoPass, ao);
    lightPass.uniforms.world.value.copy(camera.matrixWorld);
    lightPass.uniforms.eye.value.copy(camera.position);
    draw(lightPass, lit);
    bloom.render(renderer, null, lit, 0, false);

    let picture = lit;
    if (temporal) {
      taaPass.uniforms.tHistory.value = history[1].texture;
      taaPass.uniforms.keep.value = fresh ? 0 : 0.86;
      draw(taaPass, history[0]);
      picture = history[0];
      history = [history[1], history[0]];
    }
    camera.projectionMatrix.copy(projected);
    camera.projectionMatrixInverse.copy(projected).invert();
    outPass.uniforms.tColor.value = picture.texture;
    outPass.uniforms.shutter.value = temporal && !fresh ? 0.5 : 0;
    draw(outPass, null);
    labels();
    renderer.shadowMap.autoUpdate = true;
    fresh = false;
  }

  return {
    render,
    reset: () => {
      fresh = true;
    },
    dispose() {
      for (const t of [main, lit, ao, velocity, reflect, ...history]) t.dispose();
      depth.dispose();
      for (const m of [aoPass, lightPass, taaPass, outPass, velocityMaterial]) m.dispose();
      bloom.dispose();
      quad.dispose();
    },
  };
}
