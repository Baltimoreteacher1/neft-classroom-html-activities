// 3D Phonics Cube & Phoneme Prism Forge (access-practice-lab/src/sor/phonics-3d.js)
//
// Uses the repo's self-hosted Three.js runtime via loadThree() (vendor-loader.js -> zero external requests).
// Renders tactile, beveled 3D phonics cubes on a classroom wooden word tray with smooth 90° spin animations,
// physical Slide-and-Blend convergence, and a glowing golden 3D Silent-E arch when final "e" wakes up a vowel.
//
// Accessibility & Chromebook contract (threejs-interactive-worlds & accessible-game-interface-design):
//   - <canvas aria-hidden="true" tabindex="-1"> is strictly visual enhancement.
//   - Every cube spin, sound preview, blend action, challenge check, and camera view is driven by semantic HTML
//     buttons with aria-live announcements.
//   - Pauses requestAnimationFrame when off-screen or tab-hidden; honors prefers-reduced-motion: reduce;
//     disposes every geometry, material, texture, and WebGLRenderer cleanly on unmount.

import { loadThree } from "../platform/vendor-loader.js";
import { canSpeak, speak } from "../speech.js";
import { esc, icon as rawIcon } from "../util.js";
import { FORGE_3D_MODES, FORGE_REAL_WORDS, K_LETTER_CARDS } from "./k2-data.js";
import { mountBlendingTrainRive } from "./sor-rive.js";

const icon = (name) => {
  const marked = rawIcon(name);
  return marked[Object.getOwnPropertySymbols(marked)[0]];
};

// Palette tokens (strictly zero purple/violet/indigo)
const PALETTE = {
  cons: { fill: "#0e7c7b", edge: "#08595a", text: "#ffffff", hex: 0x0e7c7b, label: "Consonant" },
  vowel: { fill: "#c2452d", edge: "#8b2e1c", text: "#ffffff", hex: 0xc2452d, label: "Vowel" },
  team: { fill: "#f2c15b", edge: "#c4962f", text: "#17324d", hex: 0xf2c15b, label: "Team / Ending" },
  empty: { fill: "#e8eef2", edge: "#94a3b8", text: "#475569", hex: 0xe8eef2, label: "Optional" },
};

const SOUND_SPEECH = Object.fromEntries(K_LETTER_CARDS.map((c) => [c.g, c.say]));
Object.assign(SOUND_SPEECH, {
  sh: "shhh, as in ship",
  ch: "ch, as in chin",
  th: "th, as in thumb",
  wh: "wh, as in whale",
  st: "sss-t, as in stop",
  fl: "fff-l, as in flag",
  tr: "t-rrr, as in train",
  ai: "long a, as in rain",
  ee: "long e, as in tree",
  oa: "long o, as in boat",
  ar: "ar, as in star",
  or: "or, as in corn",
  oo: "oo, as in moon",
  ed: "past ending e-d",
  ing: "ing, as in ring",
});

function slotRole(slotIndex, grapheme, modeKey) {
  if (!grapheme) return "empty";
  if (slotIndex === 1) return grapheme.length > 1 ? "team" : "vowel";
  if (slotIndex === 3) return "team";
  return grapheme.length > 1 && modeKey !== "k" ? "team" : "cons";
}

function createDefaultForgeState(gradeKey = "k") {
  const key = FORGE_3D_MODES[gradeKey] ? gradeKey : "k";
  const cfg = FORGE_3D_MODES[key];
  const first = cfg.challenges[0];
  return {
    gradeKey: key,
    playMode: "challenge", // "challenge" | "sandbox"
    challengeIdx: 0,
    indices: [
      Math.max(0, cfg.onsets.indexOf(first.slots[0])),
      Math.max(0, cfg.vowels.indexOf(first.slots[1])),
      Math.max(0, cfg.codas.indexOf(first.slots[2])),
      Math.max(0, cfg.endings.indexOf(first.slots[3])),
    ],
    blended: false,
    cameraPreset: "iso", // "iso" | "front" | "top"
    feedback: "",
    feedbackKind: "neutral",
    solvedCount: 0,
    spinCounts: [0, 0, 0, 0],
  };
}

const forgeStates = new Map();

export function getForgeState(hostId = "default", defaultGrade = "k") {
  if (!forgeStates.has(hostId)) {
    forgeStates.set(hostId, createDefaultForgeState(defaultGrade));
  }
  return forgeStates.get(hostId);
}

export function setForgeGrade(hostId, gradeKey) {
  const next = createDefaultForgeState(gradeKey);
  const prev = forgeStates.get(hostId);
  if (prev) next.solvedCount = prev.solvedCount;
  forgeStates.set(hostId, next);
  return next;
}

export function currentForgeWord(st) {
  const cfg = FORGE_3D_MODES[st.gradeKey];
  const slots = [
    cfg.onsets[st.indices[0] % cfg.onsets.length] || "",
    cfg.vowels[st.indices[1] % cfg.vowels.length] || "",
    cfg.codas[st.indices[2] % cfg.codas.length] || "",
    cfg.endings[st.indices[3] % cfg.endings.length] || "",
  ];
  const word = slots.join("");
  const hasFourth = cfg.endings.length > 1;
  const isMagicE = slots[3] === "e" && slots[1].length === 1;
  const realInfo = FORGE_REAL_WORDS[word] || null;
  return { cfg, slots, word, hasFourth, isMagicE, realInfo };
}

export function renderPhonics3DHTML(hostId = "main", defaultGrade = "k", opts = {}) {
  const st = getForgeState(hostId, defaultGrade);
  const { cfg, slots, word, hasFourth, isMagicE, realInfo } = currentForgeWord(st);
  const challenge = cfg.challenges[st.challengeIdx % cfg.challenges.length];
  const slotNames = ["First Sound", "Vowel Core", "Ending Sound", st.gradeKey === "1" ? "Magic Silent-e" : "Word Ending"];
  const visibleSlots = hasFourth ? [0, 1, 2, 3] : [0, 1, 2];

  return `
    <section class="sor-forge3d" data-sor-forge="${esc(hostId)}" data-forge-grade="${esc(st.gradeKey)}" aria-labelledby="forge3d-title-${esc(hostId)}">
      <div class="sor-forge3d-head">
        <div>
          <span class="sor-kicker">${icon("sparkle")} 3D PHONICS WORD FORGE · TACTILE SOUND CUBES</span>
          <h3 id="forge3d-title-${esc(hostId)}">Spin, Slide &amp; Blend 3D Sound Cubes</h3>
          <p>Rotate each 3D cube by tapping it or using the arrow controls, then slide the cubes together to hear and see the sounds blend into a word.</p>
        </div>
        <div class="sor-forge3d-modes" role="group" aria-label="Choose 3D Word Forge level and mode">
          ${opts.lockGrade ? "" : `
            <div class="sor-forge3d-pillgroup" role="group" aria-label="Cube grade set">
              <button type="button" class="sor-pill-btn ${st.gradeKey === "k" ? "active" : ""}" data-forge-set-grade="k" aria-pressed="${st.gradeKey === "k"}">K · CVC</button>
              <button type="button" class="sor-pill-btn ${st.gradeKey === "1" ? "active" : ""}" data-forge-set-grade="1" aria-pressed="${st.gradeKey === "1"}">Gr 1 · Blends &amp; Silent-e</button>
              <button type="button" class="sor-pill-btn ${st.gradeKey === "2" ? "active" : ""}" data-forge-set-grade="2" aria-pressed="${st.gradeKey === "2"}">Gr 2 · Teams &amp; Suffixes</button>
            </div>
          `}
          <div class="sor-forge3d-pillgroup" role="group" aria-label="Activity mode">
            <button type="button" class="sor-pill-btn ${st.playMode === "challenge" ? "active" : ""}" data-forge-mode="challenge" aria-pressed="${st.playMode === "challenge"}">Picture Mystery (${st.solvedCount} solved)</button>
            <button type="button" class="sor-pill-btn ${st.playMode === "sandbox" ? "active" : ""}" data-forge-mode="sandbox" aria-pressed="${st.playMode === "sandbox"}">Free Spin &amp; Real/Alien Lab</button>
          </div>
        </div>
      </div>

      ${st.playMode === "challenge" ? `
        <div class="sor-forge3d-challenge">
          <div class="sor-forge3d-clue-pic" aria-hidden="true">${challenge.pic}</div>
          <div class="sor-forge3d-clue-body">
            <span class="sor-kicker">MYSTERY WORD ${st.challengeIdx + 1} OF ${cfg.challenges.length}</span>
            <h4>Build the word that means: <strong>${esc(challenge.clue)}</strong></h4>
            <p class="sor-forge3d-es">Spanish friend / meaning: <span lang="es"><strong>${esc(challenge.es)}</strong></span></p>
          </div>
          <div class="sor-forge3d-clue-actions">
            <button type="button" class="sor-secondary-button" data-forge-say="${esc(challenge.word)}" aria-label="Hear target mystery word">${icon("volume")} Hear target word</button>
            <button type="button" class="sor-secondary-button" data-forge-next-challenge>Next mystery ${icon("arrow-right")}</button>
          </div>
        </div>
      ` : `
        <div class="sor-forge3d-challenge is-sandbox">
          <div class="sor-forge3d-clue-pic" aria-hidden="true">${realInfo ? realInfo[0] : "🛸"}</div>
          <div class="sor-forge3d-clue-body">
            <span class="sor-kicker">${realInfo ? "REAL ENGLISH WORD DISCOVERED!" : "ALIEN PSEUDOWORD · PURE DECODING PRACTICE"}</span>
            <h4><strong>${esc(word)}</strong> — ${realInfo ? esc(realInfo[1]) : "Not in our everyday dictionary, yet 100% decodable sound-by-sound!"}</h4>
            ${realInfo ? `<p class="sor-forge3d-es">Spanish meaning: <span lang="es"><strong>${esc(realInfo[2])}</strong></span></p>` : `<p class="sor-forge3d-es">Reading made-up words proves you can decode the letters without guessing!</p>`}
          </div>
          <div class="sor-forge3d-clue-actions">
            <button type="button" class="sor-secondary-button" data-forge-say="${esc(word)}">${icon("volume")} Hear "${esc(word)}"</button>
          </div>
        </div>
      `}

      <div class="sor-forge3d-stage-grid">
        <!-- 3D WebGL Viewport + Orthographic Fallback Layer -->
        <div class="sor-forge3d-viewport" data-forge-viewport>
          <div class="sor-forge3d-cam-bar" role="group" aria-label="3D camera view presets">
            <span>View:</span>
            <button type="button" class="sor-cam-btn ${st.cameraPreset === "iso" ? "active" : ""}" data-forge-cam="iso" aria-pressed="${st.cameraPreset === "iso"}">Tabletop 3D</button>
            <button type="button" class="sor-cam-btn ${st.cameraPreset === "front" ? "active" : ""}" data-forge-cam="front" aria-pressed="${st.cameraPreset === "front"}">Front</button>
            <button type="button" class="sor-cam-btn ${st.cameraPreset === "top" ? "active" : ""}" data-forge-cam="top" aria-pressed="${st.cameraPreset === "top"}">Top</button>
          </div>
          <div class="sor-forge3d-canvas-host" data-forge-canvas-host>
            <!-- Fallback / initial orthographic 2.5D block preview (kept accessible & shown if WebGL is unavailable) -->
            <div class="sor-forge3d-fallback ${st.blended ? "is-blended" : ""}" data-forge-fallback aria-label="Current cubes spell ${esc(word)}">
              ${isMagicE ? `<div class="sor-forge3d-magic-arch" aria-hidden="true"><span>Magic Silent-e wakes up long vowel!</span></div>` : ""}
              <div class="sor-forge3d-cube-row">
                ${visibleSlots.map((idx) => {
                  const g = slots[idx];
                  const role = slotRole(idx, g, st.gradeKey);
                  return `<div class="sor-forge2d-cube is-${role}">
                    <span class="sor-forge2d-dots" aria-hidden="true">${"●".repeat(idx + 1)}</span>
                    <strong>${esc(g || "—")}</strong>
                    <small>${esc(slotNames[idx])}</small>
                  </div>`;
                }).join("")}
              </div>
            </div>
          </div>
          <p class="sor-forge3d-tip">Tip: Click any 3D cube to rotate it, or use the tactile controls on the right.</p>
        </div>

        <!-- Accessible Tactile Keyboard & Touch Cube Controls + Rive Blending Companion -->
        <div class="sor-forge3d-controls">
          <div class="sor-forge-spinners" role="group" aria-label="Sound cube spinners">
            ${visibleSlots.map((idx) => {
              const g = slots[idx];
              const role = slotRole(idx, g, st.gradeKey);
              return `
                <div class="sor-cube-spinner is-${role}">
                  <div class="sor-cube-spinner-top">
                    <span class="sor-cube-dot-badge" aria-hidden="true">${idx + 1}</span>
                    <span class="sor-cube-label">${esc(slotNames[idx])}</span>
                    ${g ? `<button type="button" class="sor-mini-speak" data-forge-say-sound="${esc(g)}" aria-label="Hear sound ${esc(g)}">${icon("volume")}</button>` : ""}
                  </div>
                  <div class="sor-cube-spinner-body">
                    <button type="button" class="sor-spin-arrow" data-forge-spin="${idx}:-1" aria-label="Previous ${esc(slotNames[idx])}">◀</button>
                    <output class="sor-cube-readout" aria-live="polite">${esc(g || "none")}</output>
                    <button type="button" class="sor-spin-arrow" data-forge-spin="${idx}:1" aria-label="Next ${esc(slotNames[idx])}">▶</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <!-- Rive Continuous Blending Train Companion -->
          <div class="sor-rive-blend-card" data-sor-blend-stage>
            <div class="sor-rive-blend-fallback" data-sor-rive-fallback>
              <div class="sor-blend-readout-row">
                <span>${slots.filter(Boolean).join(" · ")}</span>
                <strong>→ ${esc(word)}</strong>
              </div>
            </div>
          </div>

          <div class="sor-forge3d-action-bar">
            <button type="button" class="sor-primary-button" data-forge-blend>
              ${icon("sparkle")} ${st.blended ? "Separate cubes" : "Slide & Blend 3D Cubes"}
            </button>
            ${st.playMode === "challenge" ? `
              <button type="button" class="sor-check-button" data-forge-check>
                ${icon("check")} Check "${esc(word)}"
              </button>
            ` : ""}
          </div>

          <div class="sor-forge3d-status ${st.feedback ? `is-${st.feedbackKind}` : ""}" role="status" aria-live="polite">
            ${st.feedback ? esc(st.feedback) : `Current cubes: ${slots.filter(Boolean).join(" + ")} = ${esc(word)}.`}
          </div>
        </div>
      </div>
    </section>
  `;
}

// Active WebGL scene registry keyed by DOM container so we dispose cleanly on rerender/route change.
const activeScenes = new WeakMap();

function makeCubeFaceTexture(THREE, grapheme, role, slotIdx) {
  const pal = PALETTE[role] || PALETTE.cons;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext("2d");

  // Rounded enamel block face
  g.fillStyle = pal.edge;
  g.fillRect(0, 0, 256, 256);

  g.fillStyle = pal.fill;
  g.beginPath();
  if (g.roundRect) g.roundRect(14, 14, 228, 228, 34);
  else g.rect(14, 14, 228, 228);
  g.fill();

  // Subtle top highlight bevel
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.beginPath();
  if (g.roundRect) g.roundRect(22, 20, 212, 34, 16);
  else g.rect(22, 20, 212, 34);
  g.fill();

  // Position dots (1..4) in top-left corner so color is never the sole cue
  g.fillStyle = pal.text;
  for (let d = 0; d <= slotIdx; d++) {
    g.beginPath();
    g.arc(38 + d * 18, 40, 6, 0, Math.PI * 2);
    g.fill();
  }

  // Grapheme letter(s) in early-reader single-storey style
  g.fillStyle = pal.text;
  const text = grapheme || "·";
  const fontSize = text.length >= 3 ? 86 : text.length === 2 ? 106 : 128;
  g.font = `700 ${fontSize}px "Andika", "Nunito", system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 138);

  // Subtle bottom baseline bar so b/d/p/q orientation is unmistakable in 3D!
  g.fillStyle = pal.text;
  g.globalAlpha = 0.45;
  g.fillRect(68, 206, 120, 7);
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  if ("colorSpace" in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

async function mountThreeScene(section, st) {
  const canvasHost = section.querySelector("[data-forge-canvas-host]");
  if (!canvasHost || typeof window === "undefined") return null;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let THREE;
  try {
    THREE = await loadThree();
  } catch {
    return null;
  }
  if (!section.isConnected) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "default" });
  } catch {
    // Headless or WebGL-disabled device: keep the semantic 2.5D HTML block fallback visible!
    return null;
  }

  const width = Math.max(280, canvasHost.clientWidth || 460);
  const height = 270;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.domElement.className = "sor-forge3d-webgl";
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.tabIndex = -1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);

  const applyCamera = (preset) => {
    if (preset === "front") {
      camera.position.set(0, 0.55, 7.6);
    } else if (preset === "top") {
      camera.position.set(0, 7.2, 1.4);
    } else {
      camera.position.set(0, 2.35, 7.1);
    }
    camera.lookAt(0, 0.15, 0);
  };
  applyCamera(st.cameraPreset);

  // Warm classroom lighting
  const ambient = new THREE.AmbientLight(0xffffff, 0.95);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xfff9ed, 1.15);
  keyLight.position.set(4, 7, 6);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xd9f0ec, 0.5);
  rimLight.position.set(-5, 3, -3);
  scene.add(rimLight);

  // Maple wooden classroom tray underneath the cubes
  const trayGeo = new THREE.BoxGeometry(6.8, 0.34, 2.4);
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xecdfc2, roughness: 0.65, metalness: 0.04 });
  const trayMesh = new THREE.Mesh(trayGeo, trayMat);
  trayMesh.position.set(0, -0.92, 0);
  scene.add(trayMesh);

  const ledgeGeo = new THREE.BoxGeometry(6.95, 0.22, 0.22);
  const ledgeMat = new THREE.MeshStandardMaterial({ color: 0xcdb98d, roughness: 0.7 });
  const frontLedge = new THREE.Mesh(ledgeGeo, ledgeMat);
  frontLedge.position.set(0, -0.74, 1.12);
  scene.add(frontLedge);

  // Magic Silent-E 3D golden arch (torus half-ring from cube 4 to vowel cube 2)
  const archGeo = new THREE.TorusGeometry(1.12, 0.085, 14, 36, Math.PI);
  const archMat = new THREE.MeshStandardMaterial({
    color: 0xf2c15b,
    emissive: 0xc4962f,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.2,
  });
  const archMesh = new THREE.Mesh(archGeo, archMat);
  archMesh.position.set(0.55, 0.78, 0);
  archMesh.visible = false;
  scene.add(archMesh);

  const cubeGeo = new THREE.BoxGeometry(1.26, 1.26, 1.26);
  const cubes = [];
  const disposables = [trayGeo, trayMat, ledgeGeo, ledgeMat, archGeo, archMat, cubeGeo];

  const { slots, hasFourth, isMagicE } = currentForgeWord(st);
  const count = hasFourth ? 4 : 3;

  for (let i = 0; i < count; i++) {
    const role = slotRole(i, slots[i], st.gradeKey);
    const tex = makeCubeFaceTexture(THREE, slots[i], role, i);
    const sideMat = new THREE.MeshStandardMaterial({
      color: PALETTE[role]?.hex || 0x0e7c7b,
      roughness: 0.42,
      metalness: 0.05,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.04,
    });
    // Put letter texture on front, top, back, bottom so spinning X-axis reveals crisp letters!
    const materials = [sideMat, sideMat, faceMat, faceMat, faceMat, faceMat];
    const mesh = new THREE.Mesh(cubeGeo, materials);
    mesh.userData = { slotIndex: i, targetRotX: 0, targetX: 0, tex, sideMat, faceMat };
    scene.add(mesh);
    cubes.push(mesh);
    disposables.push(tex, sideMat, faceMat);
  }

  const computeTargets = () => {
    const cur = currentForgeWord(st);
    const spacing = st.blended ? 1.3 : 1.66;
    const mid = (cubes.length - 1) / 2;
    cubes.forEach((mesh, idx) => {
      mesh.userData.targetX = (idx - mid) * spacing;
      mesh.userData.targetRotX = reducedMotion ? 0 : st.spinCounts[idx] * (Math.PI * 2);
      if (reducedMotion) {
        mesh.position.x = mesh.userData.targetX;
        mesh.rotation.x = 0;
      }
    });
    archMesh.visible = Boolean(cur.isMagicE);
    archMesh.position.x = (2 - mid) * spacing;
  };
  computeTargets();
  cubes.forEach((m) => {
    m.position.x = m.userData.targetX;
    m.position.y = -0.08;
  });

  // Hide 2D fallback visually once WebGL mounts, keeping aria-label on host
  canvasHost.classList.add("has-webgl");
  canvasHost.appendChild(renderer.domElement);

  // Pointer click/tap raycasting on 3D cubes
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onCanvasClick = (ev) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(cubes, false)[0];
    if (hit && typeof hit.object?.userData?.slotIndex === "number") {
      const idx = hit.object.userData.slotIndex;
      const btn = section.querySelector(`[data-forge-spin="${idx}:1"]`);
      btn?.click();
    }
  };
  renderer.domElement.addEventListener("click", onCanvasClick);

  let rafId = 0;
  let inView = true;
  let disposed = false;

  const renderFrame = () => {
    rafId = 0;
    if (disposed) return;
    let moving = false;
    const t = performance.now() * 0.0025;
    cubes.forEach((mesh, idx) => {
      const dx = mesh.userData.targetX - mesh.position.x;
      const dr = mesh.userData.targetRotX - mesh.rotation.x;
      if (Math.abs(dx) > 0.003 || Math.abs(dr) > 0.003) {
        mesh.position.x += dx * 0.22;
        mesh.rotation.x += dr * 0.2;
        moving = true;
      } else {
        mesh.position.x = mesh.userData.targetX;
        mesh.rotation.x = mesh.userData.targetRotX;
      }
      mesh.position.y = reducedMotion ? -0.08 : -0.08 + Math.sin(t + idx * 0.8) * 0.025;
    });
    if (archMesh.visible && !reducedMotion) {
      archMesh.scale.setScalar(1 + Math.sin(t * 1.6) * 0.03);
    }
    renderer.render(scene, camera);
    if (inView && !document.hidden && (!reducedMotion || moving)) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  const kick = () => {
    if (!disposed && !rafId) rafId = requestAnimationFrame(renderFrame);
  };

  const io = typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver((entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) kick();
      }, { threshold: 0.05 })
    : null;
  io?.observe(canvasHost);

  const onVis = () => {
    if (!document.hidden && inView) kick();
  };
  document.addEventListener("visibilitychange", onVis);

  const onResize = () => {
    if (disposed || !canvasHost.isConnected) return;
    const w = Math.max(280, canvasHost.clientWidth || 460);
    camera.aspect = w / height;
    camera.updateProjectionMatrix();
    renderer.setSize(w, height);
    kick();
  };
  window.addEventListener("resize", onResize);

  const onContextLost = (e) => {
    e.preventDefault();
    canvasHost.classList.remove("has-webgl");
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);

  kick();

  return {
    syncState() {
      const cur = currentForgeWord(st);
      cubes.forEach((mesh, idx) => {
        const g = cur.slots[idx];
        const role = slotRole(idx, g, st.gradeKey);
        const nextTex = makeCubeFaceTexture(THREE, g, role, idx);
        mesh.userData.tex?.dispose?.();
        mesh.userData.tex = nextTex;
        mesh.userData.faceMat.map = nextTex;
        mesh.userData.faceMat.needsUpdate = true;
        mesh.userData.sideMat.color.setHex(PALETTE[role]?.hex || 0x0e7c7b);
        disposables.push(nextTex);
      });
      applyCamera(st.cameraPreset);
      computeTargets();
      kick();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("click", onCanvasClick);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      disposables.forEach((d) => d?.dispose?.());
      renderer.dispose();
      renderer.domElement.remove();
      canvasHost.classList.remove("has-webgl");
    },
  };
}

export function unmountPhonics3D(root) {
  if (!root) return;
  root.querySelectorAll?.("[data-sor-forge]").forEach((sec) => {
    activeScenes.get(sec)?.dispose();
    activeScenes.delete(sec);
  });
}

export function mountPhonics3D(root, ctx, opts = {}) {
  if (!root) return;
  root.querySelectorAll("[data-sor-forge]").forEach((section) => {
    const hostId = section.dataset.sorForge || "main";
    const defaultGrade = section.dataset.forgeGrade || "k";
    const st = getForgeState(hostId, defaultGrade);
    const say = (txt, rate = 0.85) => {
      if (txt && canSpeak()) speak(txt, { rate });
    };

    const syncRive = () => {
      const cur = currentForgeWord(st);
      const boxesTotal = cur.hasFourth ? (cur.slots[3] ? 4 : 3) : 3;
      return mountBlendingTrainRive(section, "[data-sor-blend-stage]", {
        boxesTotal,
        boxesFilled: boxesTotal,
        blendProgress: st.blended ? 100 : 15,
        magicE: cur.isMagicE,
        wordComplete: st.blended || st.feedbackKind === "positive",
      });
    };
    let riveCtl = syncRive();

    // Boot 3D scene asynchronously
    let sceneCtl = null;
    mountThreeScene(section, st).then((ctl) => {
      if (!section.isConnected) {
        ctl?.dispose();
        return;
      }
      sceneCtl = ctl;
      if (ctl) activeScenes.set(section, ctl);
    });

    const rerenderHost = () => {
      sceneCtl?.dispose();
      activeScenes.delete(section);
      riveCtl?.dispose();
      if (opts.onRerender) opts.onRerender();
      else ctx?.rerender?.();
    };

    section.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;

      if (btn.dataset.forgeSetGrade) {
        setForgeGrade(hostId, btn.dataset.forgeSetGrade);
        rerenderHost();
        return;
      }
      if (btn.dataset.forgeMode) {
        st.playMode = btn.dataset.forgeMode;
        st.feedback = "";
        rerenderHost();
        return;
      }
      if (btn.dataset.forgeSay) {
        say(btn.dataset.forgeSay, 0.82);
        return;
      }
      if (btn.dataset.forgeSaySound) {
        const g = btn.dataset.forgeSaySound;
        say(SOUND_SPEECH[g] || g, 0.82);
        return;
      }
      if (btn.hasAttribute("data-forge-next-challenge")) {
        const cfg = FORGE_3D_MODES[st.gradeKey];
        st.challengeIdx = (st.challengeIdx + 1) % cfg.challenges.length;
        st.blended = false;
        st.feedback = "";
        st.feedbackKind = "neutral";
        rerenderHost();
        return;
      }
      if (btn.dataset.forgeCam) {
        st.cameraPreset = btn.dataset.forgeCam;
        section.querySelectorAll("[data-forge-cam]").forEach((b) => {
          const on = b.dataset.forgeCam === st.cameraPreset;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        sceneCtl?.syncState();
        return;
      }
      if (btn.dataset.forgeSpin) {
        const [idxStr, dirStr] = btn.dataset.forgeSpin.split(":");
        const idx = Number(idxStr);
        const dir = Number(dirStr);
        const cfg = FORGE_3D_MODES[st.gradeKey];
        const lists = [cfg.onsets, cfg.vowels, cfg.codas, cfg.endings];
        const list = lists[idx] || [""];
        st.indices[idx] = (st.indices[idx] + dir + list.length) % list.length;
        st.spinCounts[idx] += dir;
        st.blended = false;
        st.feedback = "";
        const g = list[st.indices[idx]];
        if (g) say(SOUND_SPEECH[g] || g, 0.85);
        rerenderHost();
        requestAnimationFrame(() => {
          root.querySelector(`[data-sor-forge="${hostId}"] [data-forge-spin="${idx}:${dir}"]`)?.focus();
        });
        return;
      }
      if (btn.hasAttribute("data-forge-blend")) {
        st.blended = !st.blended;
        const cur = currentForgeWord(st);
        if (st.blended) {
          say(cur.word, 0.8);
          st.feedback = `Blended: ${cur.slots.filter(Boolean).join(" + ")} → ${cur.word}!`;
          st.feedbackKind = "positive";
        } else {
          st.feedback = `Segmented into sound cubes: ${cur.slots.filter(Boolean).join(" · ")}.`;
          st.feedbackKind = "neutral";
        }
        rerenderHost();
        return;
      }
      if (btn.hasAttribute("data-forge-check")) {
        const cur = currentForgeWord(st);
        const target = cur.cfg.challenges[st.challengeIdx % cur.cfg.challenges.length];
        if (cur.word === target.word) {
          st.blended = true;
          st.solvedCount++;
          st.feedback = `Yes! ${cur.slots.filter(Boolean).join(" + ")} spells "${target.word}" (${target.clue}).`;
          st.feedbackKind = "positive";
          say(target.word, 0.82);
        } else {
          st.feedback = `Your cubes spell "${cur.word}". Listen to each sound in "${target.word}" and spin the cube that needs to change!`;
          st.feedbackKind = "coaching";
        }
        rerenderHost();
      }
    });
  });
}
