// Interactive Three.js 3D Studio Scene Engine for the 4 Language Domains (Listening, Reading, Speaking, Writing).
// Uses ONLY the repo's self-hosted /assets/vendor/three-0.160.0/build/three.module.js (zero CDN, zero bare imports).
//
// Features:
//   - Distinct architectural 3D world per domain synced to deterministic language progress & active state
//   - Smooth pointer/touch spherical orbit + wheel zoom + keyboard camera presets (Isometric, Front, Top, Node 1..4)
//   - Raycast picking on the 4 3D milestone beacons + central monument -> triggers accessible coaching readout
//   - Chromebook-safe: pixelRatio <= 2, pauses on document.hidden / off-screen, recovers from webglcontextlost,
//     full geometry/material/renderer disposal on unmount.

import { normalizeDomain } from "./studio-art.js";

const THREE_URL = "/assets/vendor/three-0.160.0/build/three.module.js";
let threePromise = null;
const loadThree = () => (threePromise ||= import(THREE_URL).catch(() => null));

const PALETTE = {
  navy: 0x17324d,
  navyDeep: 0x0e2236,
  teal: 0x1fa6a2,
  tealDark: 0x137a77,
  paper: 0xf7f4ec,
  cream: 0xfffdf8,
  amber: 0xf2c15b,
  amberDark: 0xc78d1e,
  coral: 0xc85a38,
  slate: 0xd0dce5,
  white: 0xffffff,
};

const DOMAIN_ACCENT = {
  Listening: PALETTE.teal,
  Reading: 0x245580,
  Speaking: PALETTE.coral,
  Writing: PALETTE.amberDark,
};

export const CAMERA_PRESETS = Object.freeze({
  iso: { theta: Math.PI / 4, phi: 0.96, radius: 9.2, target: [0, 1.0, 0] },
  front: { theta: 0, phi: 1.18, radius: 8.6, target: [0, 1.1, 0] },
  top: { theta: 0.01, phi: 0.34, radius: 10.2, target: [0, 0.6, 0] },
});

const BEACON_POS = [
  [-2.35, -1.85],
  [2.35, -1.85],
  [-2.35, 1.85],
  [2.35, 1.85],
];

export async function mountDomainThreeScene(container, domainInput, initialState = {}, hooks = {}) {
  if (!container) return null;
  const domain = normalizeDomain(domainInput);
  const THREE = await loadThree();
  if (!THREE || !container.isConnected) {
    hooks.onFallback?.("Three.js unavailable");
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "default",
    });
  } catch (err) {
    hooks.onFallback?.(err?.message || "WebGL unavailable");
    return null;
  }

  const width = Math.max(280, container.clientWidth || 360);
  const height = Math.max(190, container.clientHeight || 220);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const canvas = renderer.domElement;
  canvas.className = "ds3-webgl-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.tabIndex = -1;
  container.innerHTML = "";
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);

  // Studio 3-point architectural lighting
  const hemi = new THREE.HemisphereLight(0xfffdf8, 0xc8d8e4, 1.15);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xfff8e8, 1.35);
  keyLight.position.set(6, 10, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x7fd8d4, 0.65);
  rimLight.position.set(-6, 5, -5);
  scene.add(rimLight);

  const disposables = [];
  const track = (obj) => {
    disposables.push(obj);
    return obj;
  };
  const mat = (opts) => track(new THREE.MeshStandardMaterial({ roughness: 0.36, metalness: 0.12, ...opts }));

  // Architectural base plinth
  const root = new THREE.Group();
  scene.add(root);

  const plinthMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.6, 0.42, 5.4)),
    mat({ color: PALETTE.cream }),
  );
  plinthMesh.position.y = -0.21;
  root.add(plinthMesh);

  const trimMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.76, 0.12, 5.56)),
    mat({ color: PALETTE.navy }),
  );
  trimMesh.position.y = -0.44;
  root.add(trimMesh);

  const floorInset = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.8, 0.06, 4.6)),
    mat({ color: 0xe7f2f1, roughness: 0.55 }),
  );
  floorInset.position.y = 0.02;
  root.add(floorInset);

  // Perimeter progress ring on floor
  const ringMesh = new THREE.Mesh(
    track(new THREE.RingGeometry(2.45, 2.62, 64)),
    mat({ color: DOMAIN_ACCENT[domain], side: THREE.DoubleSide, emissive: DOMAIN_ACCENT[domain], emissiveIntensity: 0.15 }),
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.06;
  root.add(ringMesh);

  // 4 Interactive 3D Corner Milestone Beacons
  const pickables = [];
  const beacons = BEACON_POS.map(([bx, bz], idx) => {
    const g = new THREE.Group();
    g.position.set(bx, 0.05, bz);

    const pedMat = mat({ color: PALETTE.slate });
    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.46, 0.76)), pedMat);
    ped.position.y = 0.23;
    ped.userData = { nodeIndex: idx };
    g.add(ped);

    const gemMat = mat({
      color: PALETTE.amber,
      emissive: PALETTE.amberDark,
      emissiveIntensity: 0.08,
      metalness: 0.28,
      roughness: 0.22,
    });
    const gem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.28, 0)), gemMat);
    gem.position.y = 0.78;
    gem.userData = { nodeIndex: idx };
    g.add(gem);

    const beamMat = mat({
      color: DOMAIN_ACCENT[domain],
      transparent: true,
      opacity: 0.2,
    });
    const beamLen = Math.hypot(bx, bz);
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.04, beamLen)), beamMat);
    beam.position.set(-bx / 2, 0.03, -bz / 2);
    beam.rotation.y = Math.atan2(bx, bz);
    g.add(beam);

    pickables.push(ped, gem);
    root.add(g);
    return { group: g, ped, pedMat, gem, gemMat, beamMat, basePos: [bx, 0.6, bz] };
  });

  // Domain-specific Central 3D Monument
  const centerGroup = new THREE.Group();
  root.add(centerGroup);
  const domainParts = {};

  if (domain === "Listening") {
    const tower = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.45, 1.75, 1.45)),
      mat({ color: PALETTE.navy }),
    );
    tower.position.y = 0.9;
    centerGroup.add(tower);

    const coneMat = mat({ color: PALETTE.amber, emissive: PALETTE.amberDark, emissiveIntensity: 0.2 });
    for (const [cx, cz, ry] of [
      [0, 0.74, 0],
      [0.74, 0, Math.PI / 2],
      [-0.74, 0, -Math.PI / 2],
    ]) {
      const spk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.34, 0.24, 0.08, 24)), coneMat);
      spk.position.set(cx, 0.98, cz);
      spk.rotation.x = Math.PI / 2;
      spk.rotation.z = ry;
      centerGroup.add(spk);
    }

    const crownMat = mat({ color: PALETTE.teal, emissive: PALETTE.tealDark, emissiveIntensity: 0.22 });
    const crown = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.46, 0)), crownMat);
    crown.position.y = 2.18;
    centerGroup.add(crown);

    const waves = [0, 1, 2].map((i) => {
      const wMat = mat({
        color: i === 1 ? PALETTE.amber : PALETTE.teal,
        transparent: true,
        opacity: 0.45 - i * 0.1,
      });
      const torus = new THREE.Mesh(track(new THREE.TorusGeometry(1.15 + i * 0.45, 0.04, 12, 48)), wMat);
      torus.rotation.x = Math.PI / 2;
      torus.position.y = 0.22 + i * 0.08;
      centerGroup.add(torus);
      return { torus, wMat };
    });
    domainParts.crown = crown;
    domainParts.crownMat = crownMat;
    domainParts.waves = waves;
  } else if (domain === "Reading") {
    const lectern = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.5, 0.36, 1.7)),
      mat({ color: PALETTE.navy }),
    );
    lectern.position.set(0, 0.22, 0.42);
    lectern.rotation.x = 0.16;
    centerGroup.add(lectern);

    const pageL = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.12, 1.42)), mat({ color: PALETTE.cream }));
    pageL.position.set(-0.58, 0.44, 0.42);
    pageL.rotation.set(0.16, 0, 0.08);
    centerGroup.add(pageL);

    const pageR = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.12, 1.42)), mat({ color: PALETTE.cream }));
    pageR.position.set(0.58, 0.44, 0.42);
    pageR.rotation.set(0.16, 0, -0.08);
    centerGroup.add(pageR);

    const hlMat = mat({ color: PALETTE.amber, emissive: PALETTE.amberDark, emissiveIntensity: 0.25 });
    const hl1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.04, 0.14)), hlMat);
    hl1.position.set(-0.56, 0.52, 0.24);
    hl1.rotation.set(0.16, 0, 0.08);
    centerGroup.add(hl1);

    const pillars = [-1.1, 0, 1.1].map((px, idx) => {
      const pMat = mat({ color: PALETTE.slate });
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.32, 1.5, 6)), pMat);
      col.position.set(px, 0.78, -0.78);
      centerGroup.add(col);
      return { col, pMat, idx };
    });

    const archMat = mat({ color: PALETTE.amber, emissive: PALETTE.amberDark, emissiveIntensity: 0.18 });
    const arch = new THREE.Mesh(track(new THREE.BoxGeometry(2.75, 0.34, 0.56)), archMat);
    arch.position.set(0, 1.78, -0.78);
    centerGroup.add(arch);

    const lens = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.34, 0.05, 12, 32)),
      mat({ color: PALETTE.teal, emissive: PALETTE.tealDark, emissiveIntensity: 0.22 }),
    );
    lens.position.set(-0.35, 0.92, 0.5);
    lens.rotation.x = -0.9;
    centerGroup.add(lens);

    domainParts.pillars = pillars;
    domainParts.arch = arch;
    domainParts.lens = lens;
  } else if (domain === "Speaking") {
    const step1 = new THREE.Mesh(track(new THREE.CylinderGeometry(1.85, 2.0, 0.26, 32)), mat({ color: 0xf5ddd3 }));
    step1.position.y = 0.14;
    centerGroup.add(step1);

    const step2 = new THREE.Mesh(track(new THREE.CylinderGeometry(1.22, 1.35, 0.3, 32)), mat({ color: PALETTE.coral }));
    step2.position.y = 0.42;
    centerGroup.add(step2);

    const podium = new THREE.Mesh(track(new THREE.CylinderGeometry(0.54, 0.62, 0.85, 24)), mat({ color: PALETTE.navy }));
    podium.position.y = 0.98;
    centerGroup.add(podium);

    const micHead = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.24, 0.36, 8, 16)),
      mat({ color: PALETTE.amber, metalness: 0.35, roughness: 0.2 }),
    );
    micHead.position.y = 1.78;
    centerGroup.add(micHead);

    const auras = [0, 1, 2].map((i) => {
      const aMat = mat({
        color: i === 1 ? PALETTE.amber : PALETTE.coral,
        transparent: true,
        opacity: 0.5 - i * 0.12,
      });
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.68 + i * 0.36, 0.035, 12, 42)), aMat);
      ring.position.y = 1.78;
      centerGroup.add(ring);
      return { ring, aMat };
    });
    domainParts.micHead = micHead;
    domainParts.auras = auras;
  } else {
    // Writing: 4 interlocking 3D architectural blocks
    const b1Mat = mat({ color: PALETTE.slate });
    const blockClaim = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.45, 1.75)), b1Mat);
    blockClaim.position.y = 0.26;
    centerGroup.add(blockClaim);

    const colLMat = mat({ color: PALETTE.slate });
    const colL = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.95, 0.76)), colLMat);
    colL.position.set(-0.78, 0.96, 0);
    centerGroup.add(colL);

    const colRMat = mat({ color: PALETTE.slate });
    const colR = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.95, 0.76)), colRMat);
    colR.position.set(0.78, 0.96, 0);
    centerGroup.add(colR);

    const bridgeMat = mat({ color: PALETTE.cream });
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(2.42, 0.36, 0.86)), bridgeMat);
    bridge.position.set(0, 1.62, 0);
    centerGroup.add(bridge);

    const spireMat = mat({ color: PALETTE.amber, emissive: PALETTE.amberDark, emissiveIntensity: 0.2, metalness: 0.3 });
    const spire = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.42, 0)), spireMat);
    spire.position.set(0, 2.26, 0);
    centerGroup.add(spire);

    domainParts.writing = { b1Mat, colLMat, colRMat, bridgeMat, spire, colL, colR, bridge };
  }

  // Camera spherical orbit state (smooth interpolation)
  const camCur = { theta: Math.PI / 4, phi: 0.96, radius: 9.2, tx: 0, ty: 1.0, tz: 0 };
  const camGoal = { ...camCur };

  function applyCamera() {
    const sinPhi = Math.sin(camCur.phi);
    camera.position.set(
      camCur.tx + camCur.radius * sinPhi * Math.sin(camCur.theta),
      camCur.ty + camCur.radius * Math.cos(camCur.phi),
      camCur.tz + camCur.radius * sinPhi * Math.cos(camCur.theta),
    );
    camera.lookAt(camCur.tx, camCur.ty, camCur.tz);
  }
  applyCamera();

  let state = { ...initialState };
  let pulseUntil = 0;
  let focusedNode = -1;
  let disposed = false;
  let rafId = 0;
  let inView = true;

  function syncMaterials() {
    const p = Math.max(0, Math.min(1, Number(state.progress) || 0));
    const litCount = Math.round(p * 4);
    beacons.forEach((b, idx) => {
      const lit = state.nodes?.[idx]?.done ?? idx < litCount;
      const isFocused = focusedNode === idx;
      b.pedMat.color.setHex(lit ? DOMAIN_ACCENT[domain] : PALETTE.slate);
      b.gemMat.color.setHex(lit ? PALETTE.amber : 0xdde5ec);
      b.gemMat.emissiveIntensity = isFocused ? 0.55 : lit ? 0.25 : 0.03;
      b.beamMat.opacity = lit ? 0.55 : 0.14;
      b.ped.scale.y = lit ? 1.32 : 1.0;
    });

    if (domain === "Reading" && domainParts.pillars) {
      domainParts.pillars.forEach(({ col, pMat, idx }) => {
        const lit = p >= (idx + 1) / 3;
        pMat.color.setHex(lit ? PALETTE.teal : PALETTE.slate);
        col.scale.y = lit ? 1.15 : 0.72;
        col.position.y = lit ? 0.86 : 0.54;
      });
      if (domainParts.arch) domainParts.arch.position.y = p >= 0.9 ? 1.92 : 1.62;
    } else if (domain === "Writing" && domainParts.writing) {
      const w = domainParts.writing;
      w.b1Mat.color.setHex(p >= 0.2 ? PALETTE.navy : PALETTE.slate);
      w.colLMat.color.setHex(p >= 0.45 ? PALETTE.teal : PALETTE.slate);
      w.colRMat.color.setHex(p >= 0.65 ? PALETTE.teal : PALETTE.slate);
      w.bridgeMat.color.setHex(p >= 0.8 ? PALETTE.amber : PALETTE.cream);
    }
  }
  syncMaterials();

  // Pointer drag orbit + click raycasting
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const onPointerDown = (e) => {
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    startX = e.clientX;
    startY = e.clientY;
    camGoal.theta -= dx * 0.011;
    camGoal.phi = Math.max(0.28, Math.min(1.42, camGoal.phi - dy * 0.009));
  };
  const onPointerUp = (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length && typeof hits[0].object.userData.nodeIndex === "number") {
        const idx = hits[0].object.userData.nodeIndex;
        focusNode(idx);
        hooks.onSelectNode?.(idx);
      }
    }
  };
  const onWheel = (e) => {
    e.preventDefault();
    camGoal.radius = Math.max(5.6, Math.min(13.5, camGoal.radius + e.deltaY * 0.005));
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  const onContextLost = (e) => {
    e.preventDefault();
    hooks.onFallback?.("WebGL context lost");
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const resizeObs =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(() => {
          if (disposed || !container.isConnected) return;
          const w = Math.max(260, container.clientWidth || 360);
          const h = Math.max(185, container.clientHeight || 220);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        })
      : null;
  resizeObs?.observe(container);

  const interObs =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          inView = entries.some((en) => en.isIntersecting);
        })
      : null;
  interObs?.observe(container);

  function focusNode(idx) {
    focusedNode = idx;
    syncMaterials();
    if (idx >= 0 && beacons[idx]) {
      const [bx, by, bz] = beacons[idx].basePos;
      camGoal.tx = bx * 0.45;
      camGoal.ty = by + 0.25;
      camGoal.tz = bz * 0.45;
      camGoal.theta = Math.atan2(bx, bz) + 0.35;
      camGoal.phi = 0.92;
      camGoal.radius = 7.4;
      pulseUntil = performance.now() + 900;
    }
  }

  function setPreset(name) {
    focusedNode = -1;
    syncMaterials();
    const p = CAMERA_PRESETS[name] || CAMERA_PRESETS.iso;
    camGoal.theta = p.theta;
    camGoal.phi = p.phi;
    camGoal.radius = p.radius;
    [camGoal.tx, camGoal.ty, camGoal.tz] = p.target;
  }

  const reducedMotion = () =>
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ||
    document.documentElement.dataset.a11yMotion === "reduce";

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (document.hidden || !inView) return;

    const calm = reducedMotion();
    const lerp = calm ? 0.35 : 0.14;
    camCur.theta += (camGoal.theta - camCur.theta) * lerp;
    camCur.phi += (camGoal.phi - camCur.phi) * lerp;
    camCur.radius += (camGoal.radius - camCur.radius) * lerp;
    camCur.tx += (camGoal.tx - camCur.tx) * lerp;
    camCur.ty += (camGoal.ty - camCur.ty) * lerp;
    camCur.tz += (camGoal.tz - camCur.tz) * lerp;
    applyCamera();

    const t = now * 0.001;
    const isActive = Boolean(state.active) && !calm;
    const isPulsing = now < pulseUntil && !calm;

    beacons.forEach((b, idx) => {
      const lit = state.nodes?.[idx]?.done ?? false;
      if (!calm && (lit || focusedNode === idx)) {
        b.gem.rotation.y = t * 1.1 + idx;
        b.gem.position.y = 0.84 + Math.sin(t * 2.2 + idx) * 0.06;
      } else {
        b.gem.position.y = 0.78;
      }
    });

    if (domain === "Listening") {
      if (domainParts.crown && !calm) {
        domainParts.crown.rotation.y = t * (isActive ? 1.8 : 0.5);
        domainParts.crown.position.y = 2.18 + (isActive ? Math.sin(t * 4) * 0.08 : 0);
      }
      domainParts.waves?.forEach(({ torus, wMat }, i) => {
        if (isActive || isPulsing) {
          const phase = ((t * 1.3 + i * 0.33) % 1);
          const sc = 0.85 + phase * 0.55;
          torus.scale.set(sc, sc, 1);
          wMat.opacity = (1 - phase) * 0.65;
        } else {
          torus.scale.set(1, 1, 1);
          wMat.opacity = 0.25 - i * 0.05;
        }
      });
    } else if (domain === "Reading") {
      if (domainParts.lens && !calm) {
        domainParts.lens.position.x = isActive ? Math.sin(t * 1.8) * 0.65 : -0.35;
        domainParts.lens.position.y = 0.92 + Math.sin(t * 2) * 0.04;
      }
    } else if (domain === "Speaking") {
      const e = Math.max(0.15, Number(state.energy) || 0.25);
      domainParts.auras?.forEach(({ ring }, i) => {
        if (!calm) {
          const s = isActive ? 0.92 + Math.sin(t * 5 + i) * 0.16 * (0.5 + e) : 1;
          ring.scale.set(s, s, 1);
          ring.rotation.y = Math.sin(t * 0.8 + i) * 0.35;
        }
      });
    } else if (domain === "Writing" && domainParts.writing) {
      if (!calm) {
        domainParts.writing.spire.rotation.y = t * (isActive ? 1.6 : 0.55);
        domainParts.writing.spire.position.y = 2.26 + Math.sin(t * 2.4) * 0.05;
      }
    }

    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(tick);

  return {
    update(nextState = {}) {
      const hadBurst = Boolean(nextState.burst);
      state = { ...state, ...nextState };
      if (hadBurst) pulseUntil = performance.now() + 1100;
      syncMaterials();
    },
    setPreset,
    focusNode,
    nudgeOrbit(dTheta = 0, dPhi = 0) {
      camGoal.theta += dTheta;
      camGoal.phi = Math.max(0.3, Math.min(1.4, camGoal.phi + dPhi));
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      interObs?.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
    },
  };
}
