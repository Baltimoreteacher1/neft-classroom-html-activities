// Harborview 3D world: a low-poly coastal town built from primitives, so the
// game ships with no external art and no network requests.

import * as THREE from "/assets/vendor/three-0.160.0/build/three.module.js";

const SAND = "#e6d6ba";
const GRASS = "#a9c6a1";
const DEEP = "#2b7f93";
const SHALLOW = "#5db3b6";

const DISTRICTS = {
  home: { x: -20, z: 8 },
  neighborhood: { x: -6, z: 12 },
  market: { x: 8, z: 8 },
  cafe: { x: 19, z: 2 },
  library: { x: 11, z: -10 },
  garden: { x: -4, z: -12 },
  townhall: { x: -19, z: -4 },
};

/* ── small builders ─────────────────────────────────────────────────── */

function box(w, h, d, color, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.85,
      metalness: 0,
      flatShading: true,
    }),
  );
  mesh.castShadow = opts.shadow !== false;
  mesh.receiveShadow = true;
  return mesh;
}

function cylinder(rTop, rBottom, h, color, segments = 10) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBottom, h, segments),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function canvasTexture(draw, w = 256, h = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  draw(ctx, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function stripes(colorA, colorB) {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colorB;
    for (let x = -h; x < w + h; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 24, 0);
      ctx.lineTo(x + 24 - h, h);
      ctx.lineTo(x - h, h);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function labelSprite(text, color = "#17324D") {
  const texture = canvasTexture(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(247,244,236,0.94)";
      const radius = 22;
      ctx.beginPath();
      ctx.roundRect(10, 26, w - 20, h - 52, radius);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "600 44px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, w / 2, h / 2 + 2);
    },
    384,
    128,
  );
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(4.2, 1.4, 1);
  return sprite;
}

function tree(height = 2.4, foliage = "#5f9463") {
  const group = new THREE.Group();
  const trunk = cylinder(0.16, 0.22, height * 0.55, "#8a6a4b", 7);
  trunk.position.y = height * 0.27;
  group.add(trunk);
  const tier = cylinder(0, 0.9, height * 0.6, foliage, 8);
  tier.position.y = height * 0.55;
  group.add(tier);
  const top = cylinder(0, 0.65, height * 0.45, foliage, 8);
  top.position.y = height * 0.85;
  group.add(top);
  return group;
}

function palm(height = 3) {
  const group = new THREE.Group();
  const trunk = cylinder(0.1, 0.18, height, "#a3825f", 6);
  trunk.position.y = height / 2;
  trunk.rotation.z = 0.08;
  group.add(trunk);
  const frond = new THREE.MeshStandardMaterial({ color: "#4f8a5d", roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.9, 4), frond);
    leaf.position.set(0, height, 0);
    leaf.rotation.z = Math.PI / 2.3;
    leaf.rotation.y = (i / 5) * Math.PI * 2;
    leaf.position.x = Math.cos((i / 5) * Math.PI * 2) * 0.55;
    leaf.position.z = Math.sin((i / 5) * Math.PI * 2) * 0.55;
    leaf.castShadow = true;
    group.add(leaf);
  }
  return group;
}

function awning(width, depth, a = "#f2c15b", b = "#f7f4ec") {
  const texture = stripes(a, b);
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(Math.max(1, Math.round(width / 2)), 1);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.16, depth),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }),
  );
  mesh.castShadow = true;
  mesh.rotation.x = -0.12;
  return mesh;
}

/* ── avatar ─────────────────────────────────────────────────────────── */

const HAIR = {
  short: (color) => {
    const cap = box(0.72, 0.34, 0.72, color);
    cap.position.y = 0.42;
    return cap;
  },
  wave: (color) => {
    const group = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 10, 0, Math.PI * 2, 0, Math.PI / 1.7),
      new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }),
    );
    cap.position.y = 0.38;
    cap.castShadow = true;
    group.add(cap);
    for (let i = 0; i < 4; i += 1) {
      const curl = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
      );
      curl.position.set(-0.28 + i * 0.18, 0.16 + (i % 2) * 0.08, 0.3);
      curl.castShadow = true;
      group.add(curl);
    }
    return group;
  },
  braids: (color) => {
    const group = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 12, 10, 0, Math.PI * 2, 0, Math.PI / 1.8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }),
    );
    cap.position.y = 0.36;
    group.add(cap);
    for (const side of [-1, 1]) {
      const braid = cylinder(0.09, 0.06, 0.7, color, 6);
      braid.position.set(side * 0.34, 0.02, -0.02);
      group.add(braid);
    }
    return group;
  },
  bun: (color) => {
    const group = new THREE.Group();
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 12, 10, 0, Math.PI * 2, 0, Math.PI / 1.8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }),
    );
    cap.position.y = 0.36;
    group.add(cap);
    const knot = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8),
      new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
    );
    knot.position.set(0, 0.5, -0.34);
    group.add(knot);
    return group;
  },
};

export function createAvatar(palette = {}, body = "medium") {
  const group = new THREE.Group();
  const skin = palette.skin || "#c58c62";
  const shirt = palette.shirt || "#1fa6a2";
  const pants = palette.pants || "#17324d";
  const style = palette.hairStyle || (HAIR[palette.hair] ? palette.hair : "short");
  const hairColor = palette.hairColor || (HAIR[palette.hair] ? "#2b1c14" : palette.hair) || "#2b1c14";
  const width = body === "small" ? 0.78 : body === "large" ? 1.12 : 0.94;

  const torso = box(0.9 * width, 0.95, 0.55, shirt);
  torso.position.y = 1.02;
  group.add(torso);

  const hips = box(0.86 * width, 0.22, 0.52, pants);
  hips.position.y = 0.5;
  group.add(hips);

  const legMaterial = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.9, flatShading: true });
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.86, 0.32), legMaterial);
    leg.position.set(side * 0.22 * width, 0.12, 0);
    leg.geometry.translate(0, -0.3, 0);
    leg.castShadow = true;
    legs.push(leg);
    group.add(leg);
  }

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.7, 0.22),
      new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.9, flatShading: true }),
    );
    arm.position.set(side * 0.56 * width, 1.18, 0);
    arm.geometry.translate(0, -0.3, 0);
    arm.castShadow = true;
    arms.push(arm);
    group.add(arm);
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshStandardMaterial({ color: skin, roughness: 0.9, flatShading: true }),
    );
    hand.position.set(side * 0.56 * width, 0.52, 0);
    group.add(hand);
  }

  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 20),
    new THREE.MeshBasicMaterial({ color: "#17324d", transparent: true, opacity: 0.16, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  group.add(contact);

  const neck = cylinder(0.1, 0.1, 0.12, skin, 6);
  neck.position.y = 1.55;
  group.add(neck);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 14, 12),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.85, flatShading: true }),
  );
  head.position.y = 1.82;
  head.castShadow = true;
  group.add(head);

  const eyeMaterial = new THREE.MeshStandardMaterial({ color: "#24323F", roughness: 0.5 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMaterial);
    eye.position.set(side * 0.12, 1.85, 0.31);
    group.add(eye);
  }

  const hairFactory = HAIR[style] || HAIR.short;
  const hair = hairFactory(hairColor);
  hair.position.y = 1.82;
  group.add(hair);

  if (palette.apron) {
    const apron = box(0.62 * width, 0.8, 0.06, palette.apron);
    apron.position.set(0, 0.92, 0.3);
    group.add(apron);
  }

  group.userData = { legs, arms, head, torso, height: 2.1 };
  return group;
}

/* ── world ──────────────────────────────────────────────────────────── */

export function createWorld({ container, onInteract, onObject, onVicinity, getHour, reduceMotion }) {
  let motionOff = typeof reduceMotion === "function" ? Boolean(reduceMotion()) : Boolean(reduceMotion);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#dfeef0");
  scene.fog = new THREE.Fog("#dfeef0", 46, 96);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
  let yaw = Math.PI * 0.24;
  let distance = 18;
  camera.position.set(0, 16, 22);
  camera.lookAt(0, 0, 0);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.prepend(renderer.domElement);
  } catch {
    return null;
  }

  const hemi = new THREE.HemisphereLight("#f7f4ec", "#c9ab84", 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff3dc", 2.6);
  sun.position.set(18, 28, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -34;
  sun.shadow.camera.right = 34;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -34;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const ambient = new THREE.AmbientLight("#ffffff", 0.16);
  scene.add(ambient);

  // Water and island.
  const waterTexture = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = DEEP;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = SHALLOW;
    ctx.globalAlpha = 0.4;
    for (let y = 0; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x < w; x += 32) {
        ctx.quadraticCurveTo(x + 8, y + Math.sin(x / 20) * 4, x + 32, y);
      }
      ctx.stroke();
    }
  }, 512, 512);
  waterTexture.wrapS = THREE.RepeatWrapping;
  waterTexture.wrapT = THREE.RepeatWrapping;
  waterTexture.repeat.set(16, 16);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshStandardMaterial({ map: waterTexture, roughness: 0.28, metalness: 0.05 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.55;
  water.receiveShadow = true;
  scene.add(water);

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(31, 33, 1.2, 48),
    new THREE.MeshStandardMaterial({ color: SAND, roughness: 1 }),
  );
  island.position.y = -0.6;
  island.receiveShadow = true;
  scene.add(island);

  const grassTexture = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = GRASS;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.10)" : "rgba(60,100,60,0.10)";
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 3);
    }
  }, 256, 256);
  grassTexture.wrapS = THREE.RepeatWrapping;
  grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(10, 10);
  const lawn = new THREE.Mesh(
    new THREE.CircleGeometry(27.5, 48),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 1 }),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.02;
  lawn.receiveShadow = true;
  scene.add(lawn);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.name = "ground";
  scene.add(ground);

  const colliders = [];

  function addCollider(x, z, r) {
    colliders.push({ x, z, r });
  }

  // Boardwalk between districts.
  const path = new THREE.MeshStandardMaterial({ color: "#d8bd95", roughness: 0.95 });
  const links = [
    ["home", "neighborhood"],
    ["neighborhood", "market"],
    ["market", "cafe"],
    ["market", "library"],
    ["library", "garden"],
    ["garden", "townhall"],
    ["townhall", "home"],
    ["home", "market"],
  ];
  for (const [a, b] of links) {
    const A = DISTRICTS[a];
    const B = DISTRICTS[b];
    const dx = B.x - A.x;
    const dz = B.z - A.z;
    const length = Math.hypot(dx, dz);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, length), path);
    walk.position.set((A.x + B.x) / 2, 0.06, (A.z + B.z) / 2);
    walk.rotation.y = Math.atan2(dx, dz);
    walk.receiveShadow = true;
    scene.add(walk);
  }

  // Pier south of the market.
  const pier = box(3.4, 0.18, 12, "#c9a97f");
  pier.position.set(8, 0.1, 18);
  scene.add(pier);
  for (const z of [13, 16, 19, 22]) {
    const post = cylinder(0.15, 0.15, 1.4, "#8f7350", 6);
    post.position.set(6.4, -0.4, z);
    scene.add(post);
    const post2 = post.clone();
    post2.position.x = 9.6;
    scene.add(post2);
  }

  const interactables = [];
  const props = [];

  function register(mesh, data) {
    mesh.userData.pick = data;
    interactables.push(mesh);
    mesh.traverse((child) => {
      child.userData.pick = data;
    });
  }

  function prop(mesh, data) {
    scene.add(mesh);
    register(mesh, { type: "object", ...data });
    props.push(mesh);
    return mesh;
  }

  function districtLabel(id, name, y = 4.4) {
    const d = DISTRICTS[id];
    const sprite = labelSprite(name);
    sprite.position.set(d.x, y, d.z);
    scene.add(sprite);
    return sprite;
  }

  /* Home ───────────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.home;
    const house = new THREE.Group();
    const walls = box(4.2, 2.6, 3.4, "#e9c9a6");
    walls.position.y = 1.3;
    house.add(walls);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 1.7, 4),
      new THREE.MeshStandardMaterial({ color: "#c4705c", roughness: 0.9, flatShading: true }),
    );
    roof.position.y = 3.4;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    house.add(roof);
    const door = box(0.9, 1.6, 0.1, "#7c5a3c");
    door.position.set(0, 0.8, 1.72);
    house.add(door);
    for (const side of [-1, 1]) {
      const window = box(0.8, 0.7, 0.1, "#cfe9ee");
      window.position.set(side * 1.3, 1.6, 1.72);
      house.add(window);
    }
    house.position.set(d.x, 0, d.z);
    house.rotation.y = 0.35;
    scene.add(house);
    addCollider(d.x, d.z, 2.8);

    const fence = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const post = cylinder(0.07, 0.07, 0.8, "#f7f4ec", 5);
      post.position.set(d.x + 2.8 + i * 0.55, 0.4, d.z + 2.4);
      fence.add(post);
    }
    scene.add(fence);

    const bed = prop(box(1.6, 0.3, 0.9, "#8f6c4a"), {
      id: "home-bed",
      name: "Your bed",
      line: "A small bed with a patchwork quilt. A note says: festival starts in two days.",
      words: ["festival"],
    });
    bed.position.set(d.x + 1.4, 0.15, d.z - 1.4);

    const journal = prop(box(0.5, 0.08, 0.66, "#f2c15b"), {
      id: "home-journal",
      name: "Living journal",
      line: "Your journal for useful expressions. Every phrase you save appears here.",
      words: ["because"],
    });
    journal.position.set(d.x - 1.5, 0.75, d.z + 2.2);

    const shell = prop(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 14), new THREE.MeshStandardMaterial({ color: "#f7f4ec", roughness: 0.7 })), {
      id: "home-shell",
      name: "Shell",
      line: "A white shell from the harbor. Hold it to your ear and you hear the tide.",
      words: [],
    });
    shell.rotation.x = Math.PI / 2;
    shell.position.set(d.x - 2.4, 0.1, d.z + 2.8);

    districtLabel("home", "Home", 4.8);
  }

  /* Neighborhood ────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.neighborhood;
    for (const [dx, dz, color] of [
      [-3, -2, "#cfe3cf"],
      [2.6, 1.4, "#f3d79a"],
    ]) {
      const house = box(3, 2.2, 2.4, color);
      house.position.set(d.x + dx, 1.1, d.z + dz);
      scene.add(house);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.3, 1.2, 4),
        new THREE.MeshStandardMaterial({ color: "#7f6a58", roughness: 0.95, flatShading: true }),
      );
      roof.position.set(d.x + dx, 2.8, d.z + dz);
      roof.rotation.y = Math.PI / 4;
      house.add(roof);
      roof.position.set(0, 1.7, 0);
      addCollider(d.x + dx, d.z + dz, 2.2);
    }
    for (let i = 0; i < 5; i += 1) {
      const t = i % 2 === 0 ? tree(2.6) : palm(2.8);
      t.position.set(d.x - 5.5 + i * 2.6, 0, d.z - 4.2);
      scene.add(t);
      addCollider(t.position.x, t.position.z, 0.5);
    }
    const benchMesh = new THREE.Group();
    const seat = box(1.8, 0.14, 0.5, "#b07a4c");
    seat.position.y = 0.55;
    benchMesh.add(seat);
    const back = box(1.8, 0.5, 0.12, "#b07a4c");
    back.position.set(0, 0.8, -0.22);
    benchMesh.add(back);
    benchMesh.position.set(d.x - 0.4, 0, d.z + 3.6);
    scene.add(benchMesh);
    register(benchMesh, { type: "object", id: "neigh-bench", name: "Bench", line: "A bench faces the water. Kai's poster is pinned to the board beside it.", words: ["invitation"] });

    const board = new THREE.Group();
    const frame = box(1.9, 1.3, 0.12, "#8f6c4a");
    frame.position.y = 1.5;
    board.add(frame);
    const paper = box(1.6, 1.02, 0.04, "#f7f4ec");
    paper.position.set(0, 1.5, 0.08);
    board.add(paper);
    for (const side of [-1, 1]) {
      const leg = cylinder(0.06, 0.06, 1.4, "#8f6c4a", 5);
      leg.position.set(side * 0.7, 0.7, 0);
      board.add(leg);
    }
    board.position.set(d.x + 3.4, 0, d.z + 3.4);
    board.rotation.y = -0.3;
    scene.add(board);
    register(board, { type: "object", id: "neigh-board", name: "Festival notice board", line: "The poster says: Harborview Festival, Saturday 10 a.m., Market Square.", words: ["festival", "invitation"] });

    districtLabel("neighborhood", "Neighborhood", 5.2);
  }

  /* Market ───────────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.market;
    const floor = box(8.4, 0.14, 6.4, "#c8a67c");
    floor.position.set(d.x, 0.07, d.z);
    scene.add(floor);
    for (const [dx, dz, color] of [
      [-2.4, -1.4, "#f2c15b"],
      [0.4, 1.4, "#1fa6a2"],
      [2.6, -1.2, "#e8705a"],
    ]) {
      const stall = new THREE.Group();
      const counter = box(2.4, 0.9, 1.2, "#f7f4ec");
      counter.position.y = 0.45;
      stall.add(counter);
      const canopy = awning(2.9, 1.8, color, "#f7f4ec");
      canopy.position.y = 2.1;
      stall.add(canopy);
      for (const side of [-1, 1]) {
        const pole = cylinder(0.06, 0.06, 2.1, "#8f6c4a", 5);
        pole.position.set(side * 1.2, 1.05, -0.7);
        stall.add(pole);
      }
      const goods = box(1.8, 0.3, 0.8, "#e3c7a2");
      goods.position.set(0, 1.05, 0.15);
      stall.add(goods);
      stall.position.set(d.x + dx, 0, d.z + dz);
      stall.rotation.y = -0.4 + dx * 0.08;
      scene.add(stall);
      addCollider(d.x + dx, d.z + dz, 1.6);
    }
    const crateData = [
      ["market-flour", "Flour sacks", "Sacks of flour stack here. The bulk bin behind them is empty today.", ["flour", "soldout"]],
      ["market-jam", "Jam shelf", "Jars of berry jam with handwritten labels.", ["jam", "label"]],
      ["market-butter", "Butter case", "A cold case of butter wrapped in paper.", ["butter"]],
      ["market-scale", "Scale", "A brass scale for weighing flour by the pound.", ["pound", "unitrate"]],
      ["market-list", "Shopping list", "Your list: 3 flour, 2 jam, 1 butter.", ["quantity"]],
    ];
    crateData.forEach(([id, name, line, words], i) => {
      const m = prop(box(0.8, 0.6, 0.8, "#c08a52"), { id, name, line, words });
      m.position.set(d.x - 3.2 + i * 1.5, 0.3, d.z + 3.1);
    });
    for (let i = 0; i < 3; i += 1) {
      const barrel = cylinder(0.3, 0.3, 0.7, "#9a6a45", 10);
      barrel.position.set(d.x + 3.6, 0.35, d.z + 2.8 - i * 0.8);
      scene.add(barrel);
    }
    districtLabel("market", "Market", 5);
  }

  /* Café ─────────────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.cafe;
    const building = new THREE.Group();
    const walls = box(5.4, 3, 4.2, "#f3d79a");
    walls.position.y = 1.5;
    building.add(walls);
    const roof = box(5.8, 0.3, 4.6, "#c4705c");
    roof.position.y = 3.15;
    building.add(roof);
    const door = box(1.2, 2, 0.1, "#5b7f7d");
    door.position.set(0, 1, 2.14);
    building.add(door);
    const sign = awning(3.4, 1.4, "#1fa6a2", "#f7f4ec");
    sign.position.set(0, 2.5, 2.5);
    building.add(sign);
    for (const side of [-1, 1]) {
      const table = cylinder(0.5, 0.5, 0.1, "#f7f4ec", 12);
      table.position.set(side * 3.4, 0.8, 2.4);
      building.add(table);
      const post = cylinder(0.08, 0.08, 0.8, "#8f6c4a", 6);
      post.position.set(side * 3.4, 0.4, 2.4);
      building.add(post);
    }
    building.position.set(d.x, 0, d.z);
    scene.add(building);
    addCollider(d.x, d.z, 3.4);

    const card = prop(box(0.6, 0.04, 0.42, "#f7f4ec"), {
      id: "cafe-recipe",
      name: "Recipe card",
      line: "Festival cake. Mix, fold, bake 30 minutes, cool. Serves 40.",
      words: ["recipe", "sequence"],
    });
    card.position.set(d.x - 3.4, 0.86, d.z + 2.4);
    card.rotation.y = 0.2;

    const oven = prop(box(1.2, 1.1, 1, "#6b7f86"), {
      id: "cafe-oven",
      name: "Oven",
      line: "The oven is warm. 180 degrees Celsius, says the dial.",
      words: ["recipe"],
    });
    oven.position.set(d.x + 4.6, 0.55, d.z - 0.4);

    const calendar = prop(box(0.5, 0.7, 0.05, "#f7f4ec"), {
      id: "cafe-calendar",
      name: "Festival calendar",
      line: "Two days until the festival. Forty guests are expected.",
      words: ["festival", "customer"],
    });
    calendar.position.set(d.x - 1.6, 1.7, d.z + 2.12);

    districtLabel("cafe", "Café", 5.2);
  }

  /* Library ──────────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.library;
    const base = box(6, 3.4, 4.6, "#cfd9ea");
    base.position.set(d.x, 1.7, d.z);
    scene.add(base);
    const roof = box(6.4, 0.3, 5, "#8b9bb4");
    roof.position.set(d.x, 3.5, d.z);
    scene.add(roof);
    for (let i = 0; i < 4; i += 1) {
      const column = cylinder(0.22, 0.22, 3, "#f7f4ec", 10);
      column.position.set(d.x - 2.1 + i * 1.4, 1.5, d.z + 2.5);
      scene.add(column);
    }
    const steps = box(4.4, 0.25, 1.2, "#e3dccd");
    steps.position.set(d.x, 0.12, d.z + 3.1);
    scene.add(steps);
    addCollider(d.x, d.z, 3.6);

    const archive = prop(box(0.9, 1.4, 0.7, "#8f6c4a"), {
      id: "library-archive",
      name: "Archive box",
      line: "Three sources: a harbor log, a 1955 newspaper and a town record.",
      words: ["archive", "source", "sequence"],
    });
    archive.position.set(d.x - 3.6, 0.7, d.z + 1.6);

    const globe = prop(new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), new THREE.MeshStandardMaterial({ color: "#1fa6a2", roughness: 0.6 })), {
      id: "library-globe",
      name: "Globe",
      line: "The globe shows coastal cities. Some families in Harborview came from far away.",
      words: [],
    });
    globe.position.set(d.x + 2.6, 1.1, d.z + 2.4);

    districtLabel("library", "Academy and library", 5.4);
  }

  /* Garden ───────────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.garden;
    const soil = box(7, 0.18, 5, "#8a6242");
    soil.position.set(d.x, 0.09, d.z);
    scene.add(soil);
    for (let row = 0; row < 3; row += 1) {
      for (let i = 0; i < 4; i += 1) {
        const plant = new THREE.Group();
        const stem = cylinder(0.03, 0.03, 0.5, "#5f9463", 5);
        stem.position.y = 0.25;
        plant.add(stem);
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 6, 5),
          new THREE.MeshStandardMaterial({ color: row === 1 ? "#7fb069" : "#5f9463", roughness: 1, flatShading: true }),
        );
        leaf.position.y = 0.52;
        leaf.scale.set(1, 0.7, 1);
        plant.add(leaf);
        plant.position.set(d.x - 2.6 + i * 1.6, 0.18, d.z - 1.4 + row * 1.4);
        scene.add(plant);
      }
    }
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.8, 2.4),
      new THREE.MeshStandardMaterial({ color: "#bfe6e6", transparent: true, opacity: 0.32, roughness: 0.1 }),
    );
    glass.position.set(d.x + 3.4, 1, d.z - 1.4);
    scene.add(glass);
    const frame = box(3.4, 0.08, 2.4, "#6b8f8a");
    frame.position.set(d.x + 3.4, 1.95, d.z - 1.4);
    scene.add(frame);

    const chart = prop(box(1.1, 0.9, 0.08, "#f7f4ec"), {
      id: "garden-chart",
      name: "Trial chart",
      line: "Trial A: 4 cm. Trial B: 7 cm. Same soil, same seed, more water in B.",
      words: ["variable", "growth", "trial", "average"],
    });
    chart.position.set(d.x + 3.4, 1.4, d.z - 0.2);
    chart.rotation.y = 0.2;

    const can = prop(cylinder(0.2, 0.26, 0.4, "#1fa6a2", 10), {
      id: "garden-can",
      name: "Watering can",
      line: "A watering can with a measure on the side: 100 mL and 200 mL.",
      words: ["variable", "quantity"],
    });
    can.position.set(d.x - 3.4, 0.2, d.z - 2.2);

    districtLabel("garden", "Innovation garden", 4.6);
  }

  /* Town hall ─────────────────────────────────────────────────────────── */
  {
    const d = DISTRICTS.townhall;
    const base = box(6.2, 3.2, 4.8, "#e6d2c3");
    base.position.set(d.x, 1.6, d.z);
    scene.add(base);
    const portico = box(3, 2.4, 1.4, "#f7f4ec");
    portico.position.set(d.x, 1.2, d.z + 2.6);
    scene.add(portico);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#1fa6a2", roughness: 0.6, flatShading: true }),
    );
    dome.position.set(d.x, 3.2, d.z);
    dome.castShadow = true;
    scene.add(dome);
    const flagPole = cylinder(0.04, 0.04, 2, "#8f8f8f", 6);
    flagPole.position.set(d.x + 2.4, 4.4, d.z + 1.6);
    scene.add(flagPole);
    const flag = box(0.9, 0.55, 0.04, "#f2c15b", { shadow: false });
    flag.position.set(d.x + 2.85, 5.2, d.z + 1.6);
    scene.add(flag);
    addCollider(d.x, d.z, 3.8);

    const boardData = [
      ["council-budget", "Budget sheet", "Total: $1,000. Lights $600. Benches $400. Sign $300.", ["budget", "proposal"]],
      ["council-survey", "Resident survey", "120 residents: lights 52%, benches 31%, sign 17%.", ["evidence", "budget"]],
    ];
    boardData.forEach(([id, name, line, words], i) => {
      const m = prop(box(0.7, 0.9, 0.08, "#f7f4ec"), { id, name, line, words });
      m.position.set(d.x - 2.2 + i * 1.6, 1.4, d.z + 2.4);
    });

    districtLabel("townhall", "Town hall", 6.2);
  }

  /* Small props, each one a real one-line interaction ─────────────────── */
  const EXTRA_PROPS = [
    { d: "home", id: "home-rug", name: "Woven rug", line: "A rug from the market, woven in teal and amber.", words: [], shape: "box", size: [2.4, 0.04, 1.6], color: "#c4705c", dx: 0.4, dz: 2.6, y: 0.04 },
    { d: "home", id: "home-mug", name: "Mug", line: "A mug of warm milk. The recipe card says to cool the cake before serving.", words: ["recipe"], shape: "cyl", size: [0.12, 0.1, 0.18, "#f7f4ec"], dx: -1.5, dz: 2.6, y: 0.92 },
    { d: "home", id: "home-kettle", name: "Kettle", line: "The kettle whistles. Omar's café opens at eight.", words: [], shape: "cyl", size: [0.22, 0.26, 0.3, "#8f9a9e"], dx: -1.9, dz: 2.2, y: 0.9 },
    { d: "home", id: "home-window", name: "Window box", line: "Basil and mint grow in a box on the sill.", words: [], shape: "box", size: [1.2, 0.3, 0.35], color: "#7fb069", dx: 1.4, dz: 1.8, y: 1.9 },
    { d: "home", id: "home-coat", name: "Coat hook", line: "Your raincoat hangs by the door. The harbor weather turns fast.", words: [], shape: "box", size: [0.12, 0.9, 0.12], color: "#1fa6a2", dx: 1.2, dz: 1.9, y: 1.5 },
    { d: "neighborhood", id: "neigh-lamp", name: "Street lamp", line: "The lamp is on. Festival crews will string lights along this path.", words: ["festival"], shape: "cyl", size: [0.08, 0.1, 3, "#17324d"], dx: 3.8, dz: -0.6, y: 1.5 },
    { d: "neighborhood", id: "neigh-bike", name: "Bicycle", line: "A bicycle leans on the fence. Two wheels, one basket.", words: [], shape: "box", size: [1.2, 0.9, 0.35], color: "#e8705a", dx: -4.2, dz: 3.2, y: 0.5, rotY: 0.5 },
    { d: "neighborhood", id: "neigh-mail", name: "Mailbox", line: "A letter inside names the festival date: Saturday at ten.", words: ["invitation"], shape: "box", size: [0.35, 0.5, 0.3], color: "#1fa6a2", dx: 1.8, dz: 3.9, y: 0.9 },
    { d: "neighborhood", id: "neigh-flowers", name: "Flower box", line: "Marigolds for the festival stalls. Marisol ordered them.", words: ["order"], shape: "box", size: [1.4, 0.3, 0.4], color: "#f2c15b", dx: -1.6, dz: 3.8, y: 0.6 },
    { d: "market", id: "market-basket", name: "Shopping basket", line: "A basket with a handle. It holds three bags and two jars.", words: ["bag", "jar", "quantity"], shape: "box", size: [0.7, 0.4, 0.5], color: "#c9a97f", dx: -3.4, dz: 2.2, y: 0.25 },
    { d: "market", id: "market-net", name: "Fishing net", line: "A net dries on the rail. The boats come in before the market opens.", words: [], shape: "box", size: [1.6, 0.8, 0.1], color: "#8fa7a0", dx: 3.8, dz: 1.4, y: 0.9, rotY: 0.4 },
    { d: "market", id: "market-board", name: "Price board", line: "Today: flour $4 a bag, jam $3.50 a jar, butter $2.25 a box.", words: ["price", "total"], shape: "box", size: [1.2, 0.9, 0.08], color: "#17324d", dx: -2.6, dz: 3.6, y: 1.6 },
    { d: "market", id: "market-lemons", name: "Lemon crate", line: "Lemons from the south coast. Each crate holds a dozen.", words: ["dozen"], shape: "box", size: [0.9, 0.5, 0.7], color: "#f2c15b", dx: 1.8, dz: 3.5, y: 0.25 },
    { d: "market", id: "market-broom", name: "Broom", line: "The aisle is swept before each market morning.", words: ["aisle"], shape: "cyl", size: [0.04, 0.06, 1.5, "#8f6c4a"], dx: 4.2, dz: 3.2, y: 0.75 },
    { d: "cafe", id: "cafe-menu", name: "Menu board", line: "Today: bean stew, rice plate, festival cake. Prices include tax.", words: ["price", "order"], shape: "box", size: [1.6, 1, 0.08], color: "#17324d", dx: -1.8, dz: 2.2, y: 1.7 },
    { d: "cafe", id: "cafe-tray", name: "Pastry tray", line: "A tray of small cakes. Omar counts them twice before the festival.", words: ["quantity"], shape: "box", size: [1, 0.08, 0.6], color: "#d9b381", dx: 3.4, dz: 2.4, y: 0.9 },
    { d: "cafe", id: "cafe-plant", name: "Café plant", line: "A fig tree in a clay pot. Omar waters it every morning.", words: [], shape: "cyl", size: [0.3, 0.24, 0.5, "#b07a4c"], dx: -2.8, dz: 1.4, y: 0.25 },
    { d: "cafe", id: "cafe-clock", name: "Wall clock", line: "It is nearly ten. The delivery was due at nine.", words: ["delay"], shape: "cyl", size: [0.3, 0.3, 0.08, "#f7f4ec"], dx: 2.4, dz: 2.2, y: 2.4, rotY: 0 },
    { d: "library", id: "library-cart", name: "Return cart", line: "Returned books wait in a cart. Each spine has a label.", words: ["label", "source"], shape: "box", size: [1.2, 0.9, 0.6], color: "#8f6c4a", dx: -1.8, dz: 3.2, y: 0.45 },
    { d: "library", id: "library-catalog", name: "Card catalog", line: "Index cards sort the archive by year and by street.", words: ["archive", "sequence"], shape: "box", size: [1, 1.4, 0.6], color: "#b07a4c", dx: 2.6, dz: 3, y: 0.7 },
    { d: "library", id: "library-lamp", name: "Reading lamp", line: "A green lamp for the reading room. The light is soft.", words: [], shape: "cyl", size: [0.06, 0.12, 1.3, "#17324d"], dx: -3.2, dz: 2.6, y: 0.65 },
    { d: "garden", id: "garden-compost", name: "Compost bin", line: "Food scraps become soil for the next trial.", words: ["trial"], shape: "box", size: [1, 1, 1], color: "#6b7f4f", dx: 3.8, dz: 2.2, y: 0.5 },
    { d: "garden", id: "garden-seeds", name: "Seed packets", line: "Bean seeds, same variety, two packets. The label says so.", words: ["variable", "label"], shape: "box", size: [0.5, 0.2, 0.3], color: "#f7f4ec", dx: -3.6, dz: 1.2, y: 0.3 },
    { d: "garden", id: "garden-weather", name: "Weather station", line: "Rainfall: 12 mm this week. Temperature: 18 degrees.", words: ["evidence"], shape: "cyl", size: [0.1, 0.1, 2.2, "#cfd9ea"], dx: -1.2, dz: -3.2, y: 1.1 },
    { d: "garden", id: "garden-pot", name: "Clay pots", line: "Pots stack by the greenhouse. Each one has a number.", words: [], shape: "cyl", size: [0.35, 0.28, 0.4, "#c07a52"], dx: 1.4, dz: 3.4, y: 0.2 },
    { d: "townhall", id: "town-fountain", name: "Fountain", line: "Coins in the fountain go to the festival fund.", words: ["budget", "festival"], shape: "cyl", size: [1.1, 1.3, 0.5, "#cfd9ea"], dx: 2.8, dz: 4.2, y: 0.25 },
    { d: "townhall", id: "town-ballot", name: "Ballot box", line: "A slot on top and a paper seal. Votes are counted by the clerk.", words: ["council"], shape: "box", size: [0.7, 0.8, 0.6], color: "#17324d", dx: -2.6, dz: 4, y: 0.4 },
    { d: "townhall", id: "town-notice", name: "Notice board", line: "Council meets Thursday. The budget vote is the last item.", words: ["council", "budget", "agenda"], shape: "box", size: [1.6, 1.1, 0.1], color: "#e6d2c3", dx: 0.4, dz: 4.4, y: 1.5 },
  ];

  for (const p of EXTRA_PROPS) {
    const base = DISTRICTS[p.d];
    const mesh =
      p.shape === "cyl"
        ? cylinder(p.size[0], p.size[1], p.size[2], p.size[3], 10)
        : box(p.size[0], p.size[1], p.size[2], p.color);
    mesh.position.set(base.x + p.dx, p.y, base.z + p.dz);
    mesh.rotation.y = p.rotY || 0;
    prop(mesh, { id: p.id, name: p.name, line: p.line, words: p.words });
  }

  /* NPCs and the player ──────────────────────────────────────────────── */
  const npcMeshes = new Map();
  const npcPalettes = {
    omar: { skin: "#8d5a3b", hair: "#2b1c14", hairStyle: "short", shirt: "#f7f4ec", pants: "#17324d", apron: "#e8705a" },
    marisol: { skin: "#6f4326", hair: "#1d1410", hairStyle: "braids", shirt: "#1fa6a2", pants: "#24323f" },
    chen: { skin: "#f0c9a4", hair: "#3a302b", hairStyle: "bun", shirt: "#f2c15b", pants: "#17324d" },
    rivera: { skin: "#c58c62", hair: "#4a3324", hairStyle: "wave", shirt: "#cfd9ea", pants: "#24323f" },
    kai: { skin: "#a9744d", hair: "#1a2a2f", hairStyle: "short", shirt: "#e8705a", pants: "#17324d" },
    bennett: { skin: "#e2b592", hair: "#8c8c8c", hairStyle: "short", shirt: "#17324d", pants: "#24323f" },
  };
  const npcPlacements = {
    omar: [18.4, 5.4],
    marisol: [7.4, 5.2],
    chen: [-3.2, -9.4],
    rivera: [10.2, -7.2],
    kai: [-5.2, 9.4],
    bennett: [-18.4, -1.4],
  };

  for (const [id, palette] of Object.entries(npcPalettes)) {
    const npc = createAvatar(palette);
    const [x, z] = npcPlacements[id];
    npc.position.set(x, 0, z);
    npc.userData.npcId = id;
    npc.userData.baseY = 0;
    npc.userData.phase = Math.random() * 6;
    scene.add(npc);
    register(npc, { type: "npc", id });
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.95, 24),
      new THREE.MeshBasicMaterial({ color: "#1FA6A2", transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.06, z);
    marker.userData.pulse = true;
    scene.add(marker);
    const sprite = labelSprite(id.charAt(0).toUpperCase() + id.slice(1), "#17324D");
    sprite.position.set(x, 2.75, z);
    sprite.scale.set(2.6, 0.9, 1);
    scene.add(sprite);
    npcMeshes.set(id, { group: npc, marker, sprite });
    addCollider(x, z, 0.6);
  }

  const playerGroup = new THREE.Group();
  let avatar = createAvatar({}, "medium");
  playerGroup.add(avatar);
  scene.add(playerGroup);
  let playerX = -20;
  let playerZ = 11;

  const lumi = new THREE.Group();
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 12),
    new THREE.MeshStandardMaterial({ color: "#f2c15b", emissive: "#f2c15b", emissiveIntensity: 1.4, roughness: 0.4 }),
  );
  lumi.add(orb);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.03, 8, 24),
    new THREE.MeshStandardMaterial({ color: "#1fa6a2", emissive: "#1fa6a2", emissiveIntensity: 0.9 }),
  );
  halo.rotation.x = Math.PI / 2.4;
  lumi.add(halo);
  scene.add(lumi);

  /* ── interaction and movement ───────────────────────────────────── */

  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let target = null;
  let dragging = false;
  let dragMoved = 0;
  let last = performance.now();
  let nearbyNpc = null;
  let nearbyObject = null;
  let running = true;

  function setPlayerPosition(x, z) {
    playerX = x;
    playerZ = z;
    playerGroup.position.set(x, 0, z);
    target = null;
  }
  setPlayerPosition(playerX, playerZ);

  function raycastAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(interactables.concat([ground]), true);
  }

  function hitData(hit) {
    let node = hit.object;
    while (node && !node.userData?.pick) node = node.parent;
    return node?.userData?.pick || null;
  }

  function onPointerDown(event) {
    dragging = true;
    dragMoved = 0;
    renderer.domElement.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    if (event.buttons && Math.abs(event.movementX) + Math.abs(event.movementY) > 0) {
      dragMoved += Math.abs(event.movementX) + Math.abs(event.movementY);
      yaw -= event.movementX * 0.006;
    }
  }

  function onPointerUp(event) {
    if (!dragging) return;
    dragging = false;
    if (dragMoved > 10) return;
    const hits = raycastAt(event.clientX, event.clientY);
    for (const hit of hits) {
      const data = hitData(hit);
      if (!data) continue;
      if (data.type === "npc") {
        onInteract?.(data.id);
        return;
      }
      if (data.type === "object" && data.id) {
        walkTo(hit.point.x, hit.point.z);
        onObject?.(data);
        return;
      }
    }
    const groundHit = hits.find((hit) => hit.object === ground);
    if (groundHit) walkTo(groundHit.point.x, groundHit.point.z);
  }

  function onWheel(event) {
    event.preventDefault();
    distance = THREE.MathUtils.clamp(distance + event.deltaY * 0.02, 10, 40);
  }

  function onKeyDown(event) {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === "e") {
      if (nearbyNpc) onInteract?.(nearbyNpc);
      else if (nearbyObject) onObject?.(nearbyObject);
    }
    if (key === "q") yaw += 0.18;
    if (key === "r") yaw -= 0.18;
    if (key === "+" || key === "=") distance = Math.max(10, distance - 2);
    if (key === "-") distance = Math.min(40, distance + 2);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  function walkTo(x, z) {
    const radius = Math.hypot(x, z);
    if (radius > 30) {
      x = (x / radius) * 30;
      z = (z / radius) * 30;
    }
    target = { x, z };
  }

  function resolveCollisions(x, z) {
    for (const c of colliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + 0.45;
      if (d < min && d > 0.001) {
        x = c.x + (dx / d) * min;
        z = c.z + (dz / d) * min;
      }
    }
    const radius = Math.hypot(x, z);
    if (radius > 30) {
      x = (x / radius) * 30;
      z = (z / radius) * 30;
    }
    return { x, z };
  }

  let lastVicinity = "";
  function updateVicinity() {
    let bestNpc = null;
    let bestNpcDist = 3.4;
    for (const [id, entry] of npcMeshes) {
      const d = Math.hypot(playerX - entry.group.position.x, playerZ - entry.group.position.z);
      if (d < bestNpcDist) {
        bestNpc = id;
        bestNpcDist = d;
      }
    }
    let bestObject = null;
    let bestObjDist = 2.6;
    for (const p of props) {
      const d = Math.hypot(playerX - p.position.x, playerZ - p.position.z);
      if (d < bestObjDist) {
        bestObject = p.userData.pick;
        bestObjDist = d;
      }
    }
    nearbyNpc = bestNpc;
    nearbyObject = bestObject;
    const key = `${bestNpc || ""}|${bestObject?.id || ""}`;
    if (key !== lastVicinity) {
      lastVicinity = key;
      onVicinity?.({ npc: bestNpc, object: bestObject });
    }
  }

  function setAvatar(palette, body) {
    playerGroup.remove(avatar);
    avatar = createAvatar(palette, body);
    playerGroup.add(avatar);
  }

  function setHour(hour) {
    const daylight = hour >= 7 && hour < 17.5;
    const dusk = hour >= 17.5 && hour < 19.5;
    const night = hour >= 19.5 || hour < 6.5;
    const sky = night ? "#1b2b44" : dusk ? "#e9a97a" : "#dfeef0";
    scene.background.set(sky);
    scene.fog.color.set(sky);
    hemi.intensity = night ? 0.5 : dusk ? 0.9 : 1.05;
    sun.intensity = night ? 0.35 : dusk ? 1.3 : 2.6;
    sun.color.set(night ? "#8fa7d8" : dusk ? "#ffbe86" : "#fff3dc");
    ambient.intensity = night ? 0.35 : 0.25;
    for (const entry of npcMeshes.values()) entry.marker.material.opacity = night ? 0.4 : 0.75;
    if (!daylight && !dusk) {
      // Keep the world readable at night: a soft fill light follows the player.
      fill.intensity = 0.55;
      fill.position.set(playerX, 6, playerZ);
    } else {
      fill.intensity = 0;
    }
  }
  const fill = new THREE.PointLight("#f7f4ec", 0, 22, 1.8);
  scene.add(fill);

  function resize() {
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  let elapsed = 0;
  function frame(now) {
    if (!running) return;
    // 30 frames a second is enough for this camera, and it keeps a classroom
    // Chromebook cool. Behind a full-screen sheet the town barely moves, so it
    // drops to 4 frames a second until the sheet closes.
    const budget = document.body.classList.contains("sheet-open") ? 250 : 32;
    if (now - last < budget) {
      requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    elapsed += dt;

    const speed = 5.6 * dt;
    let vx = 0;
    let vz = 0;
    if (keys.has("w") || keys.has("arrowup")) vz -= 1;
    if (keys.has("s") || keys.has("arrowdown")) vz += 1;
    if (keys.has("a") || keys.has("arrowleft")) vx -= 1;
    if (keys.has("d") || keys.has("arrowright")) vx += 1;
    if (vx || vz) {
      target = null;
      const length = Math.hypot(vx, vz) || 1;
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      const dx = (vx * cos - vz * sin) * (speed / length);
      const dz = (vx * sin + vz * cos) * (speed / length);
      const next = resolveCollisions(playerX + dx, playerZ + dz);
      playerX = next.x;
      playerZ = next.z;
      playerGroup.rotation.y = Math.atan2(dx, dz);
      avatar.userData.walk = (avatar.userData.walk || 0) + dt * 9;
    } else if (target) {
      const dx = target.x - playerX;
      const dz = target.z - playerZ;
      const d = Math.hypot(dx, dz);
      if (d < 0.25) target = null;
      else {
        const step = Math.min(speed, d);
        const next = resolveCollisions(playerX + (dx / d) * step, playerZ + (dz / d) * step);
        playerX = next.x;
        playerZ = next.z;
        playerGroup.rotation.y = Math.atan2(dx, dz);
        avatar.userData.walk = (avatar.userData.walk || 0) + dt * 9;
      }
    } else {
      avatar.userData.walk = 0;
    }
    playerGroup.position.set(playerX, 0, playerZ);

    const swing = motionOff ? 0 : Math.sin(avatar.userData.walk || 0) * 0.5;
    (avatar.userData.legs || []).forEach((leg, i) => {
      leg.rotation.x = i === 0 ? swing : -swing;
    });
    (avatar.userData.arms || []).forEach((arm, i) => {
      arm.rotation.x = i === 0 ? -swing * 0.7 : swing * 0.7;
    });

    if (!motionOff) {
      for (const [id, entry] of npcMeshes) {
        const phase = (entry.group.userData.phase || 0) + elapsed;
        entry.group.position.y = Math.sin(phase * 1.4) * 0.02;
        entry.marker.rotation.z = elapsed * 0.4;
        if (id === nearbyNpc) entry.marker.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.06);
        else entry.marker.scale.setScalar(1);
      }
      lumi.position.set(
        playerX + Math.cos(elapsed * 0.9) * 0.85,
        2.05 + Math.sin(elapsed * 1.7) * 0.12,
        playerZ + Math.sin(elapsed * 0.9) * 0.85,
      );
      halo.rotation.z = elapsed * 1.2;
      waterTexture.offset.x = elapsed * 0.006;
      waterTexture.offset.y = elapsed * 0.004;
    } else {
      lumi.position.set(playerX + 0.85, 2.05, playerZ);
    }

    const camX = playerX + Math.sin(yaw) * distance;
    const camZ = playerZ + Math.cos(yaw) * distance;
    const camY = distance * 0.72 + 3;
    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), motionOff ? 1 : Math.min(1, dt * 5));
    camera.lookAt(playerX, 1.15, playerZ);
    sun.position.set(playerX + 18, 28, playerZ + 12);
    sun.target.position.set(playerX, 0, playerZ);
    sun.target.updateMatrixWorld();

    updateVicinity();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function focusDistrict(id) {
    const d = DISTRICTS[id];
    if (!d) return;
    setPlayerPosition(d.x + 2.5, d.z + 3.5);
  }

  function lookAt(x, z) {
    yaw = Math.atan2(playerX - x, playerZ - z);
  }

  setHour(9);

  return {
    setAvatar,
    setPlayerPosition,
    getPlayer: () => ({ x: playerX, z: playerZ }),
    focusDistrict,
    lookAt,
    setHour,
    setReduceMotion(value) {
      motionOff = Boolean(value);
    },
    walkTo,
    rotate: (amount) => {
      yaw += amount;
    },
    zoom: (amount) => {
      distance = THREE.MathUtils.clamp(distance + amount, 10, 40);
    },
    recenter: () => {
      distance = 18;
      yaw = Math.PI * 0.24;
    },
    dispose() {
      running = false;
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
