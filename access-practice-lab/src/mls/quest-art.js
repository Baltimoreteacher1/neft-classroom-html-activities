// Math Literacy Studio: the art behind the Language Quest, in one place.
//
// Two pictures, each drawn twice from the same geometry: here as a static inline SVG (the whole experience without Rive)
// and by scripts/rive/generate-mls-rml.mjs as the Rive source rive/mls-compass/ and rive/mls-bridge/. Change a number
// here, rerun the generator and both stay identical.
//
//   Compass  four WIDA domain stations (Listen, Speak, Read, Write) around a math hub. Each station has a ring the host
//            fills with that domain's finished share (0..1); `focus` (0 none, 1..4) lifts one station; `audio` moves
//            the listening bars only while speech is really playing; `celebrate` fires once when all four are done.
//   Bridge   the sentence bridge in the Write station: eight plank slots between the Math cliff and the Words cliff.
//            `progress` (tiles in the right order / all tiles) fills the planks; `wobble` fires on a tile in the wrong
//            place; `cross` walks the learner over when the sentence is complete.
//
// Nothing here decides anything: the numbers come from quest-model.js. Pure, no DOM.

export const DOMAIN_ORDER = ["listen", "speak", "read", "write"];

/** Site domain ramps (ds.css --listen-fill etc.). `ink` is the colour drawn on top of `fill`. */
export const DOMAIN_COLORS = Object.freeze({
  listen: { fill: "#0d7a80", soft: "#d8f0ef", ink: "#ffffff" },
  speak: { fill: "#c0452a", soft: "#fce4db", ink: "#ffffff" },
  read: { fill: "#2b5f9e", soft: "#e1ecf8", ink: "#ffffff" },
  write: { fill: "#a5670a", soft: "#fbf0e3", ink: "#ffffff" },
});

export const INK = {
  navy: "#17324D",
  paper: "#f3f7fb",
  track: "#DADEE3",
  amber: "#F2C15B",
  teal: "#1FA6A2",
  line: "#C9CFD6",
  white: "#FFFFFF",
};

/* ------------------------------------------------------------------------------------------------ compass */
export const COMPASS = Object.freeze({
  w: 360,
  h: 240,
  hub: { x: 180, y: 120, r: 42 },
  r: 30, // station disc
  ring: 38, // progress ring radius
  ringW: 6,
  halo: 47,
  stations: [
    { id: "listen", x: 70, y: 62 },
    { id: "speak", x: 290, y: 62 },
    { id: "read", x: 70, y: 178 },
    { id: "write", x: 290, y: 178 },
  ],
});

/** Icon geometry, relative to a station centre. Every part is a polygon or a rounded rectangle so Rive and SVG match. */
export const ICONS = Object.freeze({
  // three equalizer bars: the listening bars that move while speech plays
  listen: {
    bars: [
      { x: -11, h: 14 },
      { x: 0, h: 24 },
      { x: 11, h: 18 },
    ],
    bw: 6,
  },
  // a speech bubble with a tail and three dots
  speak: {
    bubble: { w: 34, h: 24, r: 7, y: -3 },
    tail: [
      [-8, 8],
      [-13, 16],
      [-1, 8],
    ],
    dots: [-9, 0, 9],
  },
  // an open book: two pages meeting at the spine
  read: {
    left: [
      [-17, -10],
      [-1, -6],
      [-1, 14],
      [-17, 10],
    ],
    right: [
      [1, -6],
      [17, -10],
      [17, 10],
      [1, 14],
    ],
  },
  // a pencil leaning right: body, tip
  write: {
    body: [
      [-14, 9],
      [7, -12],
      [13, -6],
      [-8, 15],
    ],
    tip: [
      [-14, 9],
      [-8, 15],
      [-17, 18],
    ],
  },
});

/** The hub's math glyph: a tape diagram of 2 parts over 3 parts (the same block size), relative to the hub centre. */
export const HUB_TAPE = Object.freeze({
  block: 14,
  gap: 2,
  rows: [
    { n: 2, y: -16, color: INK.teal },
    { n: 3, y: 2, color: INK.amber },
  ],
});

/** The point on the segment hub -> station where the connector meets the station ring. */
export function connector(st) {
  const { hub } = COMPASS;
  const dx = st.x - hub.x;
  const dy = st.y - hub.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: hub.x + ux * (hub.r + 2),
    y1: hub.y + uy * (hub.r + 2),
    x2: st.x - ux * (COMPASS.ring + 5),
    y2: st.y - uy * (COMPASS.ring + 5),
  };
}

const f = (n) => Number(n.toFixed(2));
const poly = (pts, dx, dy) => pts.map(([x, y]) => `${f(x + dx)},${f(y + dy)}`).join(" ");
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

function iconSVG(id, x, y, ink) {
  const I = ICONS[id];
  if (id === "listen")
    return I.bars
      .map(
        (b) =>
          `<rect x="${f(x + b.x - I.bw / 2)}" y="${f(y - b.h / 2)}" width="${I.bw}" height="${b.h}" rx="3" fill="${ink}"/>`,
      )
      .join("");
  if (id === "speak") {
    const B = I.bubble;
    return (
      `<rect x="${f(x - B.w / 2)}" y="${f(y + B.y - B.h / 2)}" width="${B.w}" height="${B.h}" rx="${B.r}" fill="${ink}"/>` +
      `<polygon points="${poly(I.tail, x, y)}" fill="${ink}"/>` +
      I.dots
        .map(
          (d) =>
            `<circle cx="${f(x + d)}" cy="${f(y + B.y)}" r="2.6" fill="${DOMAIN_COLORS.speak.fill}"/>`,
        )
        .join("")
    );
  }
  if (id === "read")
    return `<polygon points="${poly(I.left, x, y)}" fill="${ink}"/><polygon points="${poly(I.right, x, y)}" fill="${ink}"/>`;
  return `<polygon points="${poly(I.body, x, y)}" fill="${ink}"/><polygon points="${poly(I.tip, x, y)}" fill="${INK.navy}"/>`;
}

/**
 * The static compass. `v` = { listen, speak, read, write } (0..1 each) and `focus` (0 none, 1..4 = DOMAIN_ORDER index + 1).
 * Decorative: the host gives it role="img" and an aria-label in words.
 */
export function compassSVG(v = {}) {
  const { w, h, hub, r, ring, ringW, halo } = COMPASS;
  const focus = Number(v.focus) || 0;
  const circ = 2 * Math.PI * ring;
  const parts = [];
  parts.push(
    `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${INK.paper}" stroke="${INK.track}" stroke-width="2"/>`,
  );
  for (const st of COMPASS.stations) {
    const c = connector(st);
    const done = clamp01(v[st.id]);
    parts.push(
      `<line x1="${f(c.x1)}" y1="${f(c.y1)}" x2="${f(c.x2)}" y2="${f(c.y2)}" stroke="${INK.line}" stroke-width="3" stroke-linecap="round"/>`,
    );
    if (done > 0)
      parts.push(
        `<line x1="${f(c.x1)}" y1="${f(c.y1)}" x2="${f(c.x2)}" y2="${f(c.y2)}" stroke="${DOMAIN_COLORS[st.id].fill}" stroke-width="3" stroke-linecap="round" opacity="${f(done)}"/>`,
      );
  }
  // hub
  parts.push(
    `<circle cx="${hub.x}" cy="${hub.y}" r="${hub.r}" fill="${INK.white}" stroke="${INK.navy}" stroke-width="3"/>`,
  );
  const T = HUB_TAPE;
  for (const row of T.rows) {
    const total = row.n * T.block + (row.n - 1) * T.gap;
    for (let i = 0; i < row.n; i++)
      parts.push(
        `<rect x="${f(hub.x - total / 2 + i * (T.block + T.gap))}" y="${hub.y + row.y}" width="${T.block}" height="${T.block}" rx="3" fill="${row.color}" stroke="${INK.navy}" stroke-width="1.5"/>`,
      );
  }
  COMPASS.stations.forEach((st, i) => {
    const col = DOMAIN_COLORS[st.id];
    const done = clamp01(v[st.id]);
    const on = focus === i + 1;
    const s = on ? 1.1 : 1;
    parts.push(
      `<g transform="translate(${st.x} ${st.y}) scale(${s}) translate(${-st.x} ${-st.y})">`,
    );
    if (on)
      parts.push(
        `<circle cx="${st.x}" cy="${st.y}" r="${halo}" fill="${col.fill}" opacity="0.22"/>`,
      );
    parts.push(
      `<circle cx="${st.x}" cy="${st.y}" r="${ring}" fill="none" stroke="${INK.track}" stroke-width="${ringW}"/>`,
    );
    if (done > 0)
      parts.push(
        `<circle cx="${st.x}" cy="${st.y}" r="${ring}" fill="none" stroke="${col.fill}" stroke-width="${ringW}" stroke-linecap="round" stroke-dasharray="${f(circ * done)} ${f(circ)}" transform="rotate(-90 ${st.x} ${st.y})"/>`,
      );
    parts.push(`<circle cx="${st.x}" cy="${st.y}" r="${r}" fill="${col.fill}"/>`);
    parts.push(iconSVG(st.id, st.x, st.y, col.ink));
    if (done >= 1)
      parts.push(
        `<circle cx="${st.x + 27}" cy="${st.y - 27}" r="10" fill="${INK.navy}"/><polyline points="${st.x + 22},${st.y - 27} ${st.x + 26},${st.y - 23} ${st.x + 32},${st.y - 31}" fill="none" stroke="${INK.white}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
      );
    parts.push(`</g>`);
  });
  return `<svg class="mlq-art-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${parts.join("")}</svg>`;
}

/* ------------------------------------------------------------------------------------------------ bridge */
export const BRIDGE = Object.freeze({
  w: 360,
  h: 150,
  deckY: 88, // top of the planks
  plankH: 14,
  slots: 8,
  left: { x: 0, w: 66 }, // Math cliff
  right: { x: 294, w: 66 }, // Words cliff
  cliffTop: 84,
  walker: { y: 66, from: 34, to: 326 },
});

/** Plank i's rectangle (x, width), spread evenly over the gap. */
export function plankRect(i) {
  const B = BRIDGE;
  const x0 = B.left.x + B.left.w + 4;
  const x1 = B.right.x - 4;
  const pitch = (x1 - x0) / B.slots;
  return { x: x0 + i * pitch + 1.5, w: pitch - 3 };
}

/** How many planks are lit for a progress share: whole planks only, so the picture is never half a word ahead. */
export const planksLit = (progress) => Math.round(clamp01(progress) * BRIDGE.slots);

/** The static bridge. `progress` 0..1; `crossed` puts the walker on the Words cliff. */
export function bridgeSVG({ progress = 0, crossed = false } = {}) {
  const B = BRIDGE;
  const lit = planksLit(progress);
  const parts = [];
  parts.push(
    `<rect x="1" y="1" width="${B.w - 2}" height="${B.h - 2}" rx="16" fill="${INK.paper}" stroke="${INK.track}" stroke-width="2"/>`,
  );
  // water
  parts.push(
    `<rect x="${B.left.w}" y="118" width="${B.right.x - B.left.w}" height="22" fill="${DOMAIN_COLORS.listen.soft}"/>`,
  );
  // cliffs
  parts.push(
    `<rect x="${B.left.x + 8}" y="${B.cliffTop}" width="${B.left.w - 8}" height="${B.h - B.cliffTop - 8}" rx="6" fill="${INK.teal}"/>`,
  );
  parts.push(
    `<rect x="${B.right.x}" y="${B.cliffTop}" width="${B.right.w - 8}" height="${B.h - B.cliffTop - 8}" rx="6" fill="${INK.amber}"/>`,
  );
  // cliff signs: tape (math) and lines (words)
  parts.push(
    `<rect x="20" y="102" width="14" height="10" rx="2" fill="${INK.white}"/><rect x="36" y="102" width="14" height="10" rx="2" fill="${INK.white}"/>`,
  );
  parts.push(
    `<rect x="306" y="100" width="36" height="4" rx="2" fill="${INK.navy}"/><rect x="306" y="108" width="26" height="4" rx="2" fill="${INK.navy}"/><rect x="306" y="116" width="32" height="4" rx="2" fill="${INK.navy}"/>`,
  );
  // rope
  parts.push(
    `<line x1="${B.left.w}" y1="${B.deckY - 14}" x2="${B.right.x}" y2="${B.deckY - 14}" stroke="${INK.line}" stroke-width="2"/>`,
  );
  for (let i = 0; i < B.slots; i++) {
    const p = plankRect(i);
    const on = i < lit;
    parts.push(
      `<rect x="${f(p.x)}" y="${B.deckY}" width="${f(p.w)}" height="${B.plankH}" rx="3" fill="${on ? DOMAIN_COLORS.write.fill : INK.white}" stroke="${on ? INK.navy : INK.line}" stroke-width="1.5"${on ? "" : ' stroke-dasharray="3 3"'}/>`,
    );
  }
  // walker
  const wx = crossed ? B.walker.to : B.walker.from;
  parts.push(
    `<circle cx="${wx}" cy="${B.walker.y}" r="8" fill="${INK.navy}"/><rect x="${wx - 7}" y="${B.walker.y + 9}" width="14" height="10" rx="4" fill="${INK.navy}"/>`,
  );
  return `<svg class="mlq-art-svg" viewBox="0 0 ${B.w} ${B.h}" width="${B.w}" height="${B.h}" aria-hidden="true" focusable="false">${parts.join("")}</svg>`;
}
