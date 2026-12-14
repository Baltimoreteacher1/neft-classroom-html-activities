// Shared 2.5D isometric geometry, palette, and deterministic SVG fallbacks for the four language domain studios
// (Listening, Reading, Speaking, Writing) on thelanguagepage.com.
//
// Pure module (no DOM): imported by scripts/rive/generate-domain-studios-rml.mjs so the compiled Rive (.riv) state
// machines and the HTML/SVG fallbacks share exact coordinates and palette tokens and can never drift.
// Palette honors living-language standards: navy #17324D, teal #1FA6A2, off-white #F7F4EC, amber #F2C15B,
// coral #C85A38 (Speaking accent), slate ink #24323F. Zero violet, purple, or indigo.

export const STUDIO_BOX = Object.freeze({ w: 360, h: 210, cx: 180, cy: 112 });

export const STUDIO_INK = Object.freeze({
  navy: "#17324D",
  navyDeep: "#0E2236",
  teal: "#1FA6A2",
  tealDark: "#137A77",
  tealSoft: "#DDF3F1",
  paper: "#F7F4EC",
  cream: "#FFFDF8",
  amber: "#F2C15B",
  amberDark: "#C78D1E",
  amberSoft: "#FDF3D7",
  coral: "#C85A38",
  coralSoft: "#FBE9E2",
  slate: "#24323F",
  line: "#C9D6DF",
  track: "#DCE5EC",
  white: "#FFFFFF",
});

export const DOMAIN_STUDIO_META = Object.freeze({
  Listening: {
    id: "studio-listening",
    artboard: "StudioListening",
    accent: STUDIO_INK.teal,
    accentDark: STUDIO_INK.tealDark,
    soft: STUDIO_INK.tealSoft,
    title: ["3D Sound & Signal Stage", "Escenario 3D de sonido y señales"],
    nodes: [
      ["Context", "Contexto"],
      ["Signal Clue", "Palabra clave"],
      ["Key Detail", "Detalle clave"],
      ["Outcome", "Resultado"],
    ],
  },
  Reading: {
    id: "studio-reading",
    artboard: "StudioReading",
    accent: STUDIO_INK.navy,
    accentDark: STUDIO_INK.navyDeep,
    soft: "#E4ECF4",
    title: ["3D Reading Atelier & Evidence Prism", "Taller 3D de lectura y prisma de evidencia"],
    nodes: [
      ["First Read", "Primera lectura"],
      ["Evidence Pin", "Evidencia fijada"],
      ["Structure", "Estructura"],
      ["Keystone Idea", "Idea central"],
    ],
  },
  Speaking: {
    id: "studio-speaking",
    artboard: "StudioSpeaking",
    accent: STUDIO_INK.coral,
    accentDark: "#9E4326",
    soft: STUDIO_INK.coralSoft,
    title: ["3D Expression Amphitheater", "Anfiteatro 3D de expresión oral"],
    nodes: [
      ["Plan Idea", "Planear idea"],
      ["Key Words", "Palabras clave"],
      ["Speak & Record", "Hablar y grabar"],
      ["Self-Check", "Autoevaluación"],
    ],
  },
  Writing: {
    id: "studio-writing",
    artboard: "StudioWriting",
    accent: STUDIO_INK.amberDark,
    accentDark: "#8F6210",
    soft: STUDIO_INK.amberSoft,
    title: ["3D Composition Architect", "Arquitecto 3D de composición"],
    nodes: [
      ["Claim Base", "Base de idea"],
      ["Evidence", "Evidencia"],
      ["Connectors", "Conectores"],
      ["Polished Draft", "Borrador revisado"],
    ],
  },
});

export const STUDIO_DOMAINS = Object.freeze(["Listening", "Reading", "Speaking", "Writing"]);

export function normalizeDomain(domain = "") {
  const s = String(domain || "").trim().toLowerCase();
  if (s.startsWith("listen")) return "Listening";
  if (s.startsWith("read")) return "Reading";
  if (s.startsWith("speak")) return "Speaking";
  if (s.startsWith("writ")) return "Writing";
  return "Listening";
}

/** Isometric 2.5D projection helper: maps studio floor (u, v, z) into 2D screen coordinates. */
export function isoPoint(u, v, z = 0, cx = STUDIO_BOX.cx, cy = 128) {
  const x = cx + (u - v) * 0.866;
  const y = cy + (u + v) * 0.45 - z;
  return [Number(x.toFixed(2)), Number(y.toFixed(2))];
}

/** Returns 3 visible faces (top, left, right) of an isometric 3D box centered at (u, v) with base z0 and height h. */
export function isoBoxFaces({ u = 0, v = 0, z = 0, wu = 40, wv = 40, h = 24, cx = STUDIO_BOX.cx, cy = 128 }) {
  const hu = wu / 2;
  const hv = wv / 2;
  const tBack = isoPoint(u - hu, v - hv, z + h, cx, cy);
  const tRight = isoPoint(u + hu, v - hv, z + h, cx, cy);
  const tFront = isoPoint(u + hu, v + hv, z + h, cx, cy);
  const tLeft = isoPoint(u - hu, v + hv, z + h, cx, cy);
  const bRight = isoPoint(u + hu, v - hv, z, cx, cy);
  const bFront = isoPoint(u + hu, v + hv, z, cx, cy);
  const bLeft = isoPoint(u - hu, v + hv, z, cx, cy);
  return {
    top: [tBack, tRight, tFront, tLeft],
    left: [tLeft, tFront, bFront, bLeft],
    right: [tFront, tRight, bRight, bFront],
    centerTop: isoPoint(u, v, z + h, cx, cy),
  };
}

export const BEACON_SPOTS = Object.freeze([
  { u: -64, v: -28, front: false },
  { u: 36, v: -54, front: false },
  { u: -54, v: 44, front: true },
  { u: 54, v: 44, front: true },
]);

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const ptsAttr = (pts) => pts.map(([x, y]) => `${x},${y}`).join(" ");

function boxSVG(faces, { topFill, leftFill, rightFill, stroke = STUDIO_INK.navy, sw = 1.6 }) {
  return `<polygon points="${ptsAttr(faces.left)}" fill="${leftFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>` +
    `<polygon points="${ptsAttr(faces.right)}" fill="${rightFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>` +
    `<polygon points="${ptsAttr(faces.top)}" fill="${topFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

/**
 * Deterministic 2.5D isometric SVG fallback for every domain studio stage.
 * Renders immediately before Rive/Three.js hydrate, and remains authoritative under ?rive=off or reduced motion.
 */
export function studioFallbackSVG(domainInput, values = {}, label = "") {
  const domain = normalizeDomain(domainInput);
  const meta = DOMAIN_STUDIO_META[domain];
  const progress = Math.max(0, Math.min(1, Number(values.progress) || 0));
  const stage = Math.max(0, Math.min(3, Math.round(Number(values.stage) || 0)));
  const active = Boolean(values.playing || values.scanning || values.speaking || values.drafting);
  const litCount = Math.round(progress * 4);

  const plinth = isoBoxFaces({ u: 0, v: 4, z: 0, wu: 164, wv: 132, h: 14, cy: 138 });
  const innerFloor = isoBoxFaces({ u: 0, v: 4, z: 14, wu: 142, wv: 112, h: 2, cy: 138 });

  let centerArt = "";
  if (domain === "Listening") {
    const tower = isoBoxFaces({ u: 0, v: 2, z: 16, wu: 42, wv: 42, h: 48, cy: 138 });
    const cap = isoBoxFaces({ u: 0, v: 2, z: 64, wu: 26, wv: 26, h: 10, cy: 138 });
    const [cx, cy] = tower.centerTop;
    const rings = [34, 56, 78]
      .map(
        (rx, i) =>
          `<ellipse cx="180" cy="124" rx="${rx * 1.35}" ry="${rx * 0.62}" fill="none" stroke="${STUDIO_INK.teal}" stroke-width="${active ? 2.4 : 1.5}" stroke-dasharray="${active ? "none" : "5 4"}" opacity="${active ? 0.72 - i * 0.16 : 0.34 - i * 0.08}"/>`,
      )
      .join("");
    centerArt =
      rings +
      boxSVG(tower, {
        topFill: STUDIO_INK.teal,
        leftFill: STUDIO_INK.navy,
        rightFill: STUDIO_INK.tealDark,
      }) +
      boxSVG(cap, {
        topFill: stage >= 3 ? STUDIO_INK.amber : STUDIO_INK.cream,
        leftFill: STUDIO_INK.amberDark,
        rightFill: STUDIO_INK.navy,
      }) +
      `<circle cx="${cx}" cy="${cy + 18}" r="8" fill="${STUDIO_INK.amber}" stroke="${STUDIO_INK.navy}" stroke-width="1.8"/>`;
  } else if (domain === "Reading") {
    const desk = isoBoxFaces({ u: 0, v: 6, z: 16, wu: 82, wv: 60, h: 12, cy: 138 });
    const pageL = isoBoxFaces({ u: -20, v: 6, z: 28, wu: 36, wv: 48, h: 6, cy: 138 });
    const pageR = isoBoxFaces({ u: 20, v: 6, z: 28, wu: 36, wv: 48, h: 6, cy: 138 });
    const pillars = [-34, 0, 34]
      .map((u, idx) => {
        const lit = progress >= (idx + 1) / 3;
        const h = lit ? 34 + stage * 3 : 20;
        const p = isoBoxFaces({ u, v: -26, z: 16, wu: 18, wv: 18, h, cy: 138 });
        return boxSVG(p, {
          topFill: lit ? STUDIO_INK.amber : STUDIO_INK.cream,
          leftFill: lit ? STUDIO_INK.teal : "#CBD8E3",
          rightFill: lit ? STUDIO_INK.tealDark : "#B0C2D1",
        });
      })
      .join("");
    const keystone = isoBoxFaces({
      u: 0,
      v: -26,
      z: 56 + (stage >= 3 ? 6 : 0),
      wu: 68,
      wv: 20,
      h: 10,
      cy: 138,
    });
    centerArt =
      pillars +
      boxSVG( keystone, {
        topFill: stage >= 3 || progress >= 0.95 ? STUDIO_INK.amber : STUDIO_INK.cream,
        leftFill: STUDIO_INK.navy,
        rightFill: STUDIO_INK.tealDark,
      }) +
      boxSVG(desk, {
        topFill: STUDIO_INK.navy,
        leftFill: STUDIO_INK.navyDeep,
        rightFill: "#23476B",
      }) +
      boxSVG(pageL, { topFill: STUDIO_INK.cream, leftFill: "#E8E2D2", rightFill: "#DDD5C1" }) +
      boxSVG(pageR, { topFill: STUDIO_INK.cream, leftFill: "#E8E2D2", rightFill: "#DDD5C1" });
  } else if (domain === "Speaking") {
    const tier1 = isoBoxFaces({ u: 0, v: 4, z: 16, wu: 92, wv: 74, h: 10, cy: 138 });
    const tier2 = isoBoxFaces({ u: 0, v: 4, z: 26, wu: 58, wv: 48, h: 12, cy: 138 });
    const pod = isoBoxFaces({ u: 0, v: 4, z: 38, wu: 24, wv: 24, h: 28, cy: 138 });
    const [mx, my] = pod.centerTop;
    const arcs = [22, 36, 50]
      .map(
        (r, i) =>
          `<path d="M ${mx - r} ${my - 4} A ${r} ${r * 0.72} 0 0 1 ${mx + r} ${my - 4}" fill="none" stroke="${i === 1 ? STUDIO_INK.amber : STUDIO_INK.coral}" stroke-width="${active ? 3 : 2}" stroke-linecap="round" opacity="${active ? 0.88 - i * 0.2 : 0.42 - i * 0.1}"/>`,
      )
      .join("");
    centerArt =
      boxSVG(tier1, { topFill: STUDIO_INK.coralSoft, leftFill: "#E6C7BA", rightFill: "#D5AE9E" }) +
      boxSVG(tier2, { topFill: STUDIO_INK.amberSoft, leftFill: STUDIO_INK.coral, rightFill: "#9E4326" }) +
      boxSVG(pod, { topFill: STUDIO_INK.navy, leftFill: STUDIO_INK.navyDeep, rightFill: "#264B70" }) +
      arcs +
      `<rect x="${mx - 7}" y="${my - 18}" width="14" height="22" rx="7" fill="${STUDIO_INK.coral}" stroke="${STUDIO_INK.navy}" stroke-width="2"/>`;
  } else {
    // Writing: 4 interlocking 3D isometric architectural blocks
    const baseClaim = isoBoxFaces({ u: 0, v: 8, z: 16, wu: 94, wv: 66, h: 14, cy: 138 });
    const colL = isoBoxFaces({
      u: -26,
      v: 8,
      z: 30,
      wu: 26,
      wv: 26,
      h: progress >= 0.35 ? 28 : 14,
      cy: 138,
    });
    const colR = isoBoxFaces({
      u: 26,
      v: 8,
      z: 30,
      wu: 26,
      wv: 26,
      h: progress >= 0.6 ? 28 : 14,
      cy: 138,
    });
    const span = isoBoxFaces({
      u: 0,
      v: 8,
      z: progress >= 0.75 ? 58 : 46,
      wu: 82,
      wv: 28,
      h: 11,
      cy: 138,
    });
    const spire = isoBoxFaces({
      u: 0,
      v: 8,
      z: 69,
      wu: 24,
      wv: 24,
      h: stage >= 3 || progress >= 0.95 ? 18 : 8,
      cy: 138,
    });
    centerArt =
      boxSVG(baseClaim, {
        topFill: progress >= 0.15 ? STUDIO_INK.teal : STUDIO_INK.cream,
        leftFill: progress >= 0.15 ? STUDIO_INK.navy : "#CBD6E0",
        rightFill: progress >= 0.15 ? STUDIO_INK.tealDark : "#B4C3D0",
      }) +
      boxSVG(colL, {
        topFill: progress >= 0.35 ? STUDIO_INK.amber : STUDIO_INK.white,
        leftFill: progress >= 0.35 ? STUDIO_INK.teal : "#DCE6EE",
        rightFill: progress >= 0.35 ? STUDIO_INK.tealDark : "#C5D4E0",
      }) +
      boxSVG(colR, {
        topFill: progress >= 0.6 ? STUDIO_INK.amber : STUDIO_INK.white,
        leftFill: progress >= 0.6 ? STUDIO_INK.teal : "#DCE6EE",
        rightFill: progress >= 0.6 ? STUDIO_INK.tealDark : "#C5D4E0",
      }) +
      boxSVG(span, {
        topFill: progress >= 0.75 ? STUDIO_INK.amber : STUDIO_INK.cream,
        leftFill: progress >= 0.75 ? STUDIO_INK.amberDark : "#D5E0E8",
        rightFill: progress >= 0.75 ? STUDIO_INK.navy : "#BCCBD8",
      }) +
      boxSVG(spire, {
        topFill: stage >= 3 || progress >= 0.95 ? STUDIO_INK.amber : STUDIO_INK.white,
        leftFill: stage >= 3 || progress >= 0.95 ? STUDIO_INK.teal : "#D5E0E8",
        rightFill: stage >= 3 || progress >= 0.95 ? STUDIO_INK.navy : "#BCCBD8",
      });
  }

  const renderBeacon = (spot, idx) => {
    const lit = idx < litCount;
    const ped = isoBoxFaces({ u: spot.u, v: spot.v, z: 16, wu: 20, wv: 20, h: lit ? 16 : 9, cy: 138 });
    const [gx, gy] = ped.centerTop;
    return (
      boxSVG(ped, {
        topFill: lit ? STUDIO_INK.amber : STUDIO_INK.white,
        leftFill: lit ? meta.accent : "#CBD6E0",
        rightFill: lit ? meta.accentDark : "#B4C3D0",
      }) +
      `<circle cx="${gx}" cy="${gy - 7}" r="${lit ? 5.5 : 3.8}" fill="${lit ? STUDIO_INK.amber : STUDIO_INK.track}" stroke="${STUDIO_INK.navy}" stroke-width="1.5"/>`
    );
  };
  const backBeacons = BEACON_SPOTS.map((s, i) => (!s.front ? renderBeacon(s, i) : "")).join("");
  const frontBeacons = BEACON_SPOTS.map((s, i) => (s.front ? renderBeacon(s, i) : "")).join("");

  const pct = Math.round(progress * 100);
  const a11y = label
    ? `role="img" aria-label="${esc(label)}"`
    : `aria-hidden="true" focusable="false"`;

  return `<svg class="ds3-fallback-svg" viewBox="0 0 ${STUDIO_BOX.w} ${STUDIO_BOX.h}" ${a11y}>` +
    `<defs>` +
    `<linearGradient id="ds3Bg-${domain}" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="${STUDIO_INK.cream}"/>` +
    `<stop offset="58%" stop-color="${STUDIO_INK.paper}"/>` +
    `<stop offset="100%" stop-color="${meta.soft}"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect x="1" y="1" width="${STUDIO_BOX.w - 2}" height="${STUDIO_BOX.h - 2}" rx="18" fill="url(#ds3Bg-${domain})" stroke="${STUDIO_INK.line}" stroke-width="1.5"/>` +
    `<ellipse cx="180" cy="176" rx="134" ry="22" fill="${STUDIO_INK.navy}" opacity="0.08"/>` +
    boxSVG(plinth, {
      topFill: STUDIO_INK.cream,
      leftFill: "#D5E2EC",
      rightFill: "#BCCFDE",
    }) +
    boxSVG(innerFloor, {
      topFill: meta.soft,
      leftFill: STUDIO_INK.track,
      rightFill: STUDIO_INK.line,
      sw: 1.1,
    }) +
    backBeacons +
    centerArt +
    frontBeacons +
    `<g transform="translate(16, 18)">` +
    `<rect x="0" y="0" width="84" height="22" rx="11" fill="${STUDIO_INK.navy}"/>` +
    `<circle cx="13" cy="11" r="4.5" fill="${active ? STUDIO_INK.amber : STUDIO_INK.teal}"/>` +
    `<text x="23" y="15" fill="${STUDIO_INK.white}" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="10.5" font-weight="700">2.5D · ${pct}%</text>` +
    `</g>` +
    `</svg>`;
}
