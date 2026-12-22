import * as THREE from "three";

const THEMES = {
  "u2-pulse-matrix": { colors: [0x73e7dc, 0x749cff], kind: "octahedron", world: "pulse" },
  "u2-circuit-breaker": { colors: [0xffc56d, 0xff6d83], kind: "knot", world: "circuit" },
  "u3-ratio-mixer": { colors: [0x71e2c1, 0xbaa0ff], kind: "dodecahedron", world: "mixer" },
  "u4-percent-cylinder": { colors: [0x68dded, 0xffbf6a], kind: "cylinder", world: "percent" },
  "u5-polyhedral-forge": { colors: [0xffce72, 0xff7898], kind: "golem", world: "forge" },
  "u6-kinetic-slicer": { colors: [0x8de8d3, 0x7ba7ff], kind: "blade", world: "slicer" },
  "u6-assembly-matrix": { colors: [0x83e3a7, 0xffc567], kind: "assembly", world: "assembly" },
  "u7-abyssal-drift": { colors: [0x65dfec, 0xa792ff], kind: "submarine", world: "abyss" },
  "u8-aero-torque": { colors: [0xffd16e, 0x87dcff], kind: "gyro", world: "torque" },
  "u9-flux-plotter": { colors: [0x85e7d3, 0xc097ff], kind: "plot", world: "plot" },
};

const noop = Object.freeze({ celebrate() {}, stumble() {}, dispose() {} });

function makeBody(kind, color, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.22,
    metalness: 0.42,
    roughness: 0.28,
  });
  let geometry;
  if (kind === "knot") geometry = new THREE.TorusKnotGeometry(0.53, 0.17, 72, 10, 2, 3);
  else if (kind === "cylinder") geometry = new THREE.CylinderGeometry(0.48, 0.58, 1.05, 12, 1, true);
  else if (kind === "dodecahedron") geometry = new THREE.DodecahedronGeometry(0.68, 0);
  else if (kind === "blade") geometry = new THREE.OctahedronGeometry(0.72, 0);
  else if (kind === "submarine") geometry = new THREE.SphereGeometry(0.63, 14, 10);
  else if (kind === "gyro") geometry = new THREE.TorusGeometry(0.54, 0.14, 8, 32);
  else if (kind === "assembly") geometry = new THREE.BoxGeometry(0.78, 0.78, 0.78);
  else if (kind === "plot") geometry = new THREE.IcosahedronGeometry(0.65, 1);
  else geometry = new THREE.OctahedronGeometry(0.7, 0);
  return new THREE.Mesh(geometry, mat);
}

function addForgeDetails(group, color) {
  const hornMaterial = new THREE.MeshStandardMaterial({
    color: 0xffb863,
    emissive: 0x7b271d,
    emissiveIntensity: 0.25,
    metalness: 0.38,
    roughness: 0.32,
  });
  const hornGeometry = new THREE.ConeGeometry(0.14, 0.38, 5);
  const leftHorn = new THREE.Mesh(hornGeometry, hornMaterial);
  leftHorn.position.set(-0.37, 0.57, 0);
  leftHorn.rotation.z = 0.46;
  const rightHorn = new THREE.Mesh(hornGeometry, hornMaterial);
  rightHorn.position.set(0.37, 0.57, 0);
  rightHorn.rotation.z = -0.46;
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xfff2bf });
  const eyeGeometry = new THREE.SphereGeometry(0.065, 8, 6);
  const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  leftEye.position.set(-0.2, 0.11, 0.56);
  const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  rightEye.position.set(0.2, 0.11, 0.56);
  group.add(leftHorn, rightHorn, leftEye, rightEye);
}

function addSpecialParts(group, kind, secondary) {
  if (kind === "submarine") {
    const fin = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.5, 5),
      new THREE.MeshStandardMaterial({ color: 0x8ee8dc, emissive: 0x154f64, metalness: 0.2, roughness: 0.38 }),
    );
    fin.position.x = -0.66;
    fin.rotation.z = Math.PI / 2;
    group.add(fin);
  } else if (kind === "gyro") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.93, 0.045, 6, 36),
      new THREE.MeshBasicMaterial({ color: 0x87dcff, transparent: true, opacity: 0.76 }),
    );
    ring.rotation.x = Math.PI / 2.7;
    group.add(ring);
    secondary.push(ring);
  } else if (kind === "assembly") {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshStandardMaterial({ color: 0xffc567, metalness: 0.25, roughness: 0.36 }));
    block.position.set(0.55, 0.46, 0.1);
    group.add(block);
  } else if (kind === "plot") {
    const axisMaterial = new THREE.LineBasicMaterial({ color: 0xb3f6e4, transparent: true, opacity: 0.72 });
    const axisGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.85, -0.65, 0),
      new THREE.Vector3(0.85, -0.65, 0),
      new THREE.Vector3(0, -0.65, 0),
      new THREE.Vector3(0, 0.82, 0),
    ]);
    group.add(new THREE.LineSegments(axisGeometry, axisMaterial));
  }
}

function addWorld(scene, world, primary, secondary) {
  const group = new THREE.Group();
  scene.add(group);
  const lineMat = (color, opacity = 0.34) => new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const floorMat = new THREE.MeshBasicMaterial({ color: primary, transparent: true, opacity: 0.08, side: THREE.DoubleSide });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.5, 40), floorMat);
  floor.position.z = -1.7;
  group.add(floor);
  const ringMat = new THREE.MeshBasicMaterial({ color: primary, transparent: true, opacity: 0.32 });
  const platform = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.018, 5, 64), ringMat);
  platform.position.z = -1.3;
  group.add(platform);

  const addLine = (points, material = lineMat(secondary)) => {
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), material));
  };
  if (world === "circuit") {
    const pts = [];
    for (let i = -2; i <= 2; i++) { pts.push(new THREE.Vector3(i * 0.48, -0.86, -1.1), new THREE.Vector3(i * 0.48, -1.35, -1.1)); }
    addLine(pts, lineMat(primary, 0.5));
    for (let i = 0; i < 5; i++) {
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? secondary : primary }));
      node.position.set((i - 2) * 0.48, -1.36, -1.08); group.add(node);
    }
  } else if (world === "pulse") {
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) {
      const node = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: (x + y) % 2 ? primary : secondary, transparent: true, opacity: 0.55 }));
      node.position.set(x * 0.42, y * 0.42 - 1.14, -1.05); group.add(node);
    }
  } else if (world === "mixer") {
    for (const x of [-0.9, 0.9]) {
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 6, 18), new THREE.MeshBasicMaterial({ color: x < 0 ? primary : secondary, transparent: true, opacity: 0.8 }));
      gear.position.set(x, -1.12, -1.12); group.add(gear);
      const hub = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), new THREE.MeshBasicMaterial({ color: x < 0 ? primary : secondary }));
      hub.position.set(x, -1.12, -1.02); group.add(hub);
    }
  } else if (world === "percent") {
    const gauge = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.025, 5, 48), lineMat(primary, 0.72));
    gauge.position.y = -0.14; gauge.position.z = -1.17; group.add(gauge);
    const ticks = [];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.08 + i * 0.084);
      ticks.push(new THREE.Vector3(Math.cos(a) * 1.1, -0.14 + Math.sin(a) * 1.1, -1.08), new THREE.Vector3(Math.cos(a) * 1.28, -0.14 + Math.sin(a) * 1.28, -1.08));
    }
    addLine(ticks, lineMat(secondary, 0.68));
  } else if (world === "forge") {
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.15, 0.22), new THREE.MeshStandardMaterial({ color: 0x29364c, metalness: 0.6, roughness: 0.38 }));
    anvil.position.set(0, -1.26, -1.1); group.add(anvil);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 0.35, 6), anvil.material);
    foot.position.set(0, -1.5, -1.1); group.add(foot);
  } else if (world === "slicer") {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.75), new THREE.MeshBasicMaterial({ color: secondary, transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
    plane.position.set(0, -0.55, -1.12); plane.rotation.z = -0.22; group.add(plane);
    addLine([new THREE.Vector3(-1.2, -0.28, -1.02), new THREE.Vector3(1.2, -0.8, -1.02)], lineMat(primary, 0.7));
  } else if (world === "assembly") {
    const blocks = [];
    for (let y = 0; y < 2; y++) for (let x = -1; x <= 1; x++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.2), new THREE.MeshStandardMaterial({ color: (x + y) % 2 ? primary : secondary, metalness: 0.18, roughness: 0.55 }));
      b.position.set(x * 0.42, -1.04 - y * 0.38, -1.08); group.add(b); blocks.push(b);
    }
  } else if (world === "abyss") {
    for (let i = 0; i < 12; i++) {
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.028 + (i % 3) * 0.008, 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? primary : secondary, transparent: true, opacity: 0.7 }));
      bubble.position.set(Math.sin(i * 8.1) * 1.55, -1.55 + (i % 4) * 0.2, -1.2 + (i % 3) * 0.08); group.add(bubble);
    }
  } else if (world === "torque") {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: primary }));
    beam.position.set(0, -1.02, -1.1); beam.rotation.z = 0.08; group.add(beam);
    const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 3), new THREE.MeshStandardMaterial({ color: secondary, metalness: 0.32, roughness: 0.4 }));
    fulcrum.position.set(0, -1.33, -1.12); group.add(fulcrum);
  } else if (world === "plot") {
    const grid = [];
    for (let i = -2; i <= 2; i++) {
      grid.push(new THREE.Vector3(i * 0.42, -1.25, -1.15), new THREE.Vector3(i * 0.42, -0.35, -1.15));
      grid.push(new THREE.Vector3(-0.84, -0.8 + i * 0.2, -1.15), new THREE.Vector3(0.84, -0.8 + i * 0.2, -1.15));
    }
    addLine(grid, lineMat(secondary, 0.3));
    addLine([new THREE.Vector3(-0.7, -1.08, -1.05), new THREE.Vector3(-0.28, -0.82, -1.05), new THREE.Vector3(0.16, -0.64, -1.05), new THREE.Vector3(0.65, -0.28, -1.05)], lineMat(primary, 0.82));
  }
  return group;
}

/** A low-cost, themed 3D game companion shared by all ten machine games. */
export function attachEngineScene(mount, gameId, reducedMotion = false) {
  if (!mount || !THEMES[gameId]) return noop;
  let renderer;
  try {
    const theme = THEMES[gameId];
    const [primary, secondaryColor] = theme.colors;
    const kind = theme.kind;
    const scene = new THREE.Scene();
    const width = Math.max(1, mount.clientWidth || 96);
    const height = Math.max(1, mount.clientHeight || 88);
    const aspect = width / height;
    const camera = new THREE.OrthographicCamera(-1.68 * aspect, 1.68 * aspect, 1.68, -1.68, 0.1, 30);
    camera.position.set(0, 0, 8);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;pointer-events:none";
    mount.replaceChildren(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe7f7ff, 0x18223f, 1.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(-2, 3, 5);
    scene.add(key);
    addWorld(scene, theme.world, primary, secondaryColor);

    const root = new THREE.Group();
    scene.add(root);
    const body = makeBody(kind, primary, secondaryColor);
    root.add(body);
    const secondary = [];
    if (kind === "golem") addForgeDetails(root, primary);
    addSpecialParts(root, kind, secondary);

    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(1.03, 0.035, 8, 44),
      new THREE.MeshBasicMaterial({ color: primary, transparent: true, opacity: 0.68 }),
    );
    ringA.rotation.set(0.68, 0.2, 0.24);
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.018, 6, 44),
      new THREE.MeshBasicMaterial({ color: secondaryColor, transparent: true, opacity: 0.48 }),
    );
    ringB.rotation.set(1.02, 0.4, -0.35);
    root.add(ringA, ringB);
    secondary.push(ringA, ringB);

    const satellites = [];
    const satelliteGeometry = new THREE.OctahedronGeometry(0.095, 0);
    const satelliteMaterial = new THREE.MeshStandardMaterial({ color: secondaryColor, emissive: secondaryColor, emissiveIntensity: 0.48, metalness: 0.2, roughness: 0.28 });
    for (let i = 0; i < 4; i++) {
      const satellite = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
      satellite.position.set(Math.cos(i * Math.PI / 2) * 1.34, Math.sin(i * Math.PI / 2) * 1.04, i % 2 ? 0.24 : -0.12);
      root.add(satellite);
      satellites.push(satellite);
    }

    let rafId = 0;
    let lastRender = 0;
    let live = !reducedMotion && !document.hidden;
    let onScreen = true;
    let disposed = false;
    let pulse = 0;
    let tilt = 0;
    let orbitX = 0;
    let orbitY = 0;
    let drag = null;
    let label = "Interactive 3D game model. Drag to rotate. Use the arrow keys to look around; Home resets the view.";
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute("aria-label", label);
    const draw = () => renderer.render(scene, camera);
    draw();

    const frame = (time) => {
      rafId = 0;
      if (disposed || !live || !onScreen) return;
      if (time - lastRender >= 32) {
        const dt = Math.min(0.06, (time - lastRender || 32) / 1000);
        lastRender = time;
        const t = time * 0.001;
        root.rotation.y = t * 0.58 + tilt + orbitY;
        root.rotation.x = 0.16 + Math.sin(t * 1.7) * 0.12 + orbitX;
        root.position.y = Math.sin(t * 2.1) * 0.09;
        body.rotation.z = Math.sin(t * 1.3) * 0.08;
        ringA.rotation.z += dt * 0.82;
        ringB.rotation.x += dt * 0.54;
        for (let i = 0; i < satellites.length; i++) {
          const a = t * (i % 2 ? -0.9 : 0.72) + i * Math.PI / 2;
          satellites[i].position.x = Math.cos(a) * 1.34;
          satellites[i].position.y = Math.sin(a) * 1.04;
          satellites[i].rotation.x += dt * 1.5;
          satellites[i].rotation.y += dt * 1.9;
        }
        if (pulse > 0) pulse = Math.max(0, pulse - dt * 2.4);
        root.scale.setScalar(1 + pulse * 0.17);
        if (pulse === 0 && tilt !== 0) tilt *= Math.max(0, 1 - dt * 5);
        draw();
      }
      rafId = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!reducedMotion && live && onScreen && !disposed && !rafId) rafId = requestAnimationFrame(frame);
    };
    const onPointerDown = (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      renderer.domElement.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      renderer.domElement.focus({ preventScroll: true });
    };
    const onPointerMove = (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      orbitY += (event.clientX - drag.x) * 0.009;
      orbitX = Math.max(-0.85, Math.min(0.85, orbitX + (event.clientY - drag.y) * 0.009));
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (reducedMotion) draw();
      else start();
    };
    const onPointerEnd = (event) => { if (drag?.id === event.pointerId) drag = null; };
    const onKey = (event) => {
      const step = 0.18;
      if (event.key === "ArrowLeft") orbitY -= step;
      else if (event.key === "ArrowRight") orbitY += step;
      else if (event.key === "ArrowUp") orbitX = Math.max(-0.85, orbitX - step);
      else if (event.key === "ArrowDown") orbitX = Math.min(0.85, orbitX + step);
      else if (event.key === "Home") { orbitX = 0; orbitY = 0; }
      else return;
      event.preventDefault();
      if (reducedMotion) draw();
      else start();
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerEnd);
    renderer.domElement.addEventListener("pointercancel", onPointerEnd);
    renderer.domElement.addEventListener("keydown", onKey);
    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const onVisibility = () => {
      live = !document.hidden && !reducedMotion;
      if (live) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const intersection = typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          onScreen = entries[entries.length - 1]?.isIntersecting ?? true;
          if (onScreen) start();
          else stop();
        })
      : null;
    intersection?.observe(mount);
    const resize = typeof ResizeObserver === "function"
      ? new ResizeObserver(() => {
          const w = Math.max(1, mount.clientWidth || 96);
          const h = Math.max(1, mount.clientHeight || 88);
          const a = w / h;
          camera.left = -1.68 * a;
          camera.right = 1.68 * a;
          camera.top = 1.68;
          camera.bottom = -1.68;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          if (reducedMotion) draw();
        })
      : null;
    resize?.observe(mount);
    start();

    return {
      celebrate() {
        pulse = 1;
        tilt = 0;
      },
      stumble() {
        tilt = 0.28;
        pulse = 0.32;
      },
      setLabel(value) {
        if (value) label = value;
        renderer.domElement.setAttribute("aria-label", label);
      },
      get orbit() {
        return { x: orbitX, y: orbitY };
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        stop();
        document.removeEventListener("visibilitychange", onVisibility);
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointermove", onPointerMove);
        renderer.domElement.removeEventListener("pointerup", onPointerEnd);
        renderer.domElement.removeEventListener("pointercancel", onPointerEnd);
        renderer.domElement.removeEventListener("keydown", onKey);
        intersection?.disconnect();
        resize?.disconnect();
        scene.traverse((object) => {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose());
            else object.material.dispose();
          }
        });
        renderer.dispose();
      },
    };
  } catch {
    renderer?.dispose();
    return noop;
  }
}
