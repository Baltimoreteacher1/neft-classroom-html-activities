// biome-ignore-all lint/correctness/noUndeclaredVariables: PAGES, VOLUME, page, solved, mountGates ... are the book's own script-scope globals
/* Panel View: a full-screen, one-panel-at-a-time reader for every illustrated graphic novel.
 *
 * Loaded lazily by gn-layer.js. The book's engine is never edited and nothing is authored twice: the
 * shots are cut at run time from the book's own PAGES markup, and gates are mounted by the engine's own
 * mountGates(), so a gate solved here is solved in the page view too (same badges, same saved work).
 *
 *   shot    one screen: a chapter title, a panel, a reader gate, or the end card
 *   beat    one balloon, caption or narration inside a panel shot, revealed in reading order
 *
 * Lettering stays live HTML inside the document, so Easy read, vocabulary pop-ups and larger text
 * (all owned by gn-layer.js) work here with no extra code. Read-aloud uses the browser's own speech.
 * Gates never block moving on: that is the books' rule, and it is kept.
 *
 * The functions above `start()` are pure and tested by tools/gn-cinema.test.mjs.
 */

import { BOARDS } from "./gn-boards.js";
import { isHeldUnit } from "./gn-lines.js";
import {
  englishVoices,
  RATES,
  readRate,
  SPEED_NAMES,
  toSpeech,
  voiceFor,
  writeRate,
} from "./gn-speech.js";

// ------------------------------------------------------------------ cutting pages into shots
const TITLE_SEL = ".splashtitle";
const textLength = (el) => el.textContent.replace(/\s+/g, "").length;

/** The words of one Panel View line. A line break is a space: textContent alone runs the words together. */
export function beatText(el) {
  const copy = el.cloneNode(true);
  for (const n of copy.querySelectorAll(".who,[data-gn-m]")) n.remove();
  for (const br of copy.querySelectorAll("br")) br.replaceWith(" ");
  return copy.textContent.replace(/\s+/g, " ").trim();
}

/** Cut the book's PAGES into shots. `parse(html)` returns a detached element holding the markup. */
export function cutShots(pages, parse) {
  const shots = [];
  pages.forEach((p, i) => {
    const root = parse(p.html);
    const comic = root.querySelector(".gn-comic");
    if (!comic) return; // end matter (crew, journal, certificate) is read in the page view
    const own = [];
    const title = root.querySelector(TITLE_SEL);
    const intro = [];
    const after = [];
    let seen = false;
    for (const el of root.children) {
      if (el === comic) {
        seen = true;
        continue;
      }
      for (const cap of el.matches(".caption") ? [el] : el.querySelectorAll(".caption"))
        (seen ? after : intro).push(cap);
    }
    if (title) {
      const kicker = root.querySelector(".kicker");
      own.push({
        type: "title",
        page: i,
        ch: p.ch,
        kicker: kicker ? kicker.textContent : "",
        title: title.innerHTML,
        art: comic.querySelector(".gn-art"),
        notes: intro,
      });
    }
    let waiting = title ? [] : intro;
    let last = null;
    for (const el of comic.children) {
      if (el.matches(".gn-panel")) {
        last = { type: "panel", page: i, ch: p.ch, el, notes: [], before: waiting };
        waiting = [];
        own.push(last);
      } else if (textLength(el)) {
        if (last) last.notes.push(el);
        else waiting.push(el);
      }
    }
    if (last) last.notes.push(...waiting, ...after);
    if (p.gate) {
      // the panel that introduces the gate shares the gate's screen, so the question has its speaker
      if (last) own.splice(own.indexOf(last), 1);
      own.push({ type: "gate", page: i, ch: p.ch, gate: p.gate, panel: last });
    }
    shots.push(...own);
  });
  shots.push({ type: "end", page: pages.length - 1, ch: "The End" });
  return shots;
}

/** First shot at or after a page (end matter resolves to the end card). */
export function shotForPage(shots, page) {
  const i = shots.findIndex((s) => s.page >= page);
  return i < 0 ? shots.length - 1 : i;
}

// ------------------------------------------------------------------ balloon placement
const hit = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/**
 * Keep a balloon where its author put it unless it would cover a face, a sign or another balloon; then
 * take the nearest free spot. `loud` is the painted sound effects. Boxes are {x,y,w,h} in panel pixels. Returns null when nowhere is clean.
 */
export function placeBalloon(box, { w, h, faces, taken, signs = [], loud = [], floor = 0 }) {
  const pad = 10;
  const fit = (v, max) => Math.min(Math.max(v, pad), Math.max(pad, max - pad));
  const cost = (b) => {
    let c = Math.hypot(b.x - box.x, b.y - box.y) / Math.hypot(w, h);
    for (const f of faces) c += (hit(b, f) / (f.w * f.h)) * 12;
    for (const t of taken) c += hit(b, t) > 0 ? 40 : 0;
    for (const s of signs) c += (hit(b, s) / (s.w * s.h)) * 6;
    for (const s of loud) c += hit(b, s) > 0 ? 3 + (hit(b, s) / (b.w * b.h)) * 6 : 0;
    // a later line above and left of an earlier one would be read first
    if (b.y + b.h / 2 < floor) c += 0.8;
    return c;
  };
  let best = { ...box, x: fit(box.x, w - box.w), y: fit(box.y, h - box.h) };
  let bestCost = cost(best);
  const COLS = 12;
  const ROWS = 10;
  for (let r = 0; r <= ROWS; r++)
    for (let c = 0; c <= COLS; c++) {
      const b = {
        ...box,
        x: fit(pad + ((w - box.w - 2 * pad) * c) / COLS, w - box.w),
        y: fit(pad + ((h - box.h - 2 * pad) * r) / ROWS, h - box.h),
      };
      const k = cost(b);
      if (k < bestCost - 0.02) {
        best = b;
        bestCost = k;
      }
    }
  const covers = faces.some((f) => hit(best, f) / (f.w * f.h) > 0.2);
  const collides = taken.some((t) => hit(best, t) > 4);
  return covers || collides ? null : best;
}

/** Tail from the balloon edge toward a point: base left, tip, base right (null when they touch). */
export function tailFor(b, to, reach = 44) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const dx = to.x - cx;
  const dy = to.y - cy;
  const sideways = Math.abs(dx) / (b.w / 2) > Math.abs(dy) / (b.h / 2);
  const half = 11;
  const inset = 20;
  const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));
  let base;
  let along;
  if (sideways) {
    base = {
      x: dx > 0 ? b.x + b.w - 2 : b.x + 2,
      y: clamp(to.y, b.y + inset, b.y + b.h - inset),
    };
    along = { x: 0, y: half };
  } else {
    base = {
      // start a little toward the balloon's middle, so the tail leans the way a drawn one does
      x: clamp(to.x - Math.sign(dx) * 20, b.x + inset + half, b.x + b.w - inset - half),
      y: dy > 0 ? b.y + b.h - 2 : b.y + 2,
    };
    along = { x: half, y: 0 };
  }
  const len = Math.hypot(to.x - base.x, to.y - base.y);
  if (len < 14) return null;
  const k = Math.min(1, reach / len);
  return {
    a: { x: base.x - along.x, y: base.y - along.y },
    tip: { x: base.x + (to.x - base.x) * k, y: base.y + (to.y - base.y) * k },
    b: { x: base.x + along.x, y: base.y + along.y },
  };
}

/** Does a tail's tip or shaft lie over a box? */
export function crosses(t, box) {
  const base = { x: (t.a.x + t.b.x) / 2, y: (t.a.y + t.b.y) / 2 };
  for (let k = 0; k <= 8; k++) {
    const x = base.x + ((t.tip.x - base.x) * k) / 8;
    const y = base.y + ((t.tip.y - base.y) * k) / 8;
    if (hit({ x: x - 3, y: y - 3, w: 6, h: 6 }, box) > 0) return true;
  }
  return false;
}

/**
 * Who is who in the panels that show several faces: "book file/frame" -> speaker -> [x%, y%] of the
 * mouth, read off the drawings. Everywhere else a lone face is the speaker's, or the author's own tail
 * direction is kept. A speaker who is not listed here gets no aimed tail, never a guess; one who is not
 * in the picture (null) gets no tail.
 */
export const SPEAKERS = {
  "axiom-city-vol-02-the-crooked-census/p2-stall": { MAYA: [57, 60] },
  "axiom-city-vol-02-the-crooked-census/p3-window": { "CLERK PIMM": [83, 41] },
  "axiom-city-vol-02-the-crooked-census/p7-stakeout": { DEV: [15, 73], ZARA: [80, 64] },
  "axiom-city-vol-02-the-crooked-census/p9-chart": { MAYA: [32, 82] },
  "axiom-city-vol-02-the-crooked-census/p15-party": { ROSA: [26, 57] },
  "axiom-city-vol-03-full-velocity/p2-banner": { SIENNA: [32, 66], CHLOE: [69, 62] },
  "axiom-city-vol-03-full-velocity/p3-tent": { "BRAM (TEAM TORQUE)": [18, 54], KOFI: [66, 61] },
  "axiom-city-vol-03-full-velocity/p5-trial": { KOFI: [83, 54] },
  "axiom-city-vol-03-full-velocity/p7-kitchen": { ROHAN: [45, 53] },
  "axiom-city-vol-03-full-velocity/p11-race": { SIENNA: [36, 57] },
  "axiom-city-vol-03-full-velocity/p15-finish": { SIENNA: [15, 70] },
  "axiom-city-vol-07-below-zero/p15-relight": { FREYA: [58, 74], JAMAL: [70, 68] },
  "axiom-city-l6-3-the-power-dial/p2-board": { ANDRE: [32, 61] },
  "axiom-city-l6-3-the-power-dial/p4-swap": { GLITCH: [51, 60] },
  "axiom-city-l6-4-the-order-lock/p2-board": { ANDRE: [31, 67] },
  "axiom-city-l6-4-the-order-lock/p4-lock": { ANDRE: [20, 74], GLITCH: [74, 43] },
  "axiom-city-u1-e1-benchmark-and-brass/p2-maya": { MAYA: [48, 63] },
  "axiom-city-u1-e1-benchmark-and-brass/p3-journal": { "MS. ORTIZ": [80, 46], THEO: [26, 58] },
  "axiom-city-u1-e1-benchmark-and-brass/p5-door": { ZARA: [25, 60], THEO: [69, 58] },
  "axiom-city-u6-e2-the-power-ring/p3-board": { ANDRE: [23, 57] },
  "axiom-city-u6-e2-the-power-ring/p10-align": { MATEO: [37, 74] },
  "axiom-city-u6-e3-the-twin-doors/p3-glitch": { MATEO: [88, 60] },
  "agent-academy-l6-1-snack-ops/p1-briefing": { IVY: [25, 66], CHIP: [48, 70] },
  "agent-academy-l6-1-snack-ops/p2-board": { IVY: [25, 65] },
  "agent-academy-l6-1-snack-ops/p6-win": { CHIP: [57, 70] },
  "agent-academy-l6-10-the-case-of-the-mixed-up-mix/p1-spill": { OZZIE: [57, 59], CHIP: [39, 50] },
  "agent-academy-l6-10-the-case-of-the-mixed-up-mix/p2-board": { IVY: [22, 56] },
  "agent-academy-l6-10-the-case-of-the-mixed-up-mix/p6-win": { CHIP: [47, 64] },
  "agent-academy-l6-11-mission-planner/p1-map": { IVY: [36, 53], CHIP: [60, 75] },
  "agent-academy-l6-11-mission-planner/p2-fork": { FARAH: [45, 50] },
  "agent-academy-l6-11-mission-planner/p3-canteen": { FARAH: [49, 36] },
  "agent-academy-l6-11-mission-planner/p6-win": { CHIP: [59, 27] },
  "agent-academy-l6-12-meet-on-the-rooftop/p1-roof": { FARAH: [45, 57], CHIP: [76, 14] },
  "agent-academy-l6-12-meet-on-the-rooftop/p3-loops": { IVY: null },
  "agent-academy-l6-12-meet-on-the-rooftop/p2-screen": { IVY: [52, 61] },
  "agent-academy-l6-12-meet-on-the-rooftop/p6-win": { CHIP: [30, 19] },
  "agent-academy-l6-13-the-academy-gazette-scoop/p1-newsroom": { IVY: [50, 59] },
  "agent-academy-l6-13-the-academy-gazette-scoop/p6-win": { CHIP: [70, 13] },
  "agent-academy-l6-14-the-gadget-blueprint/p1-workshop": { OZZIE: [26, 54] },
  "agent-academy-l6-14-the-gadget-blueprint/p6-win": { CHIP: [53, 65] },
  "agent-academy-l6-15-the-spy-swap-meet/p1-market": { OZZIE: [80, 52] },
  "agent-academy-l6-15-the-spy-swap-meet/p6-win": { CHIP: [73, 17] },
  "agent-academy-l6-2-duel-of-the-decoders/p1-stage": { CHIP: [54, 68], VALE: [87, 49] },
  "agent-academy-l6-2-duel-of-the-decoders/p2-board": { IVY: [58, 53] },
  "agent-academy-l6-2-duel-of-the-decoders/p6-win": { CHIP: [56, 20] },
  "agent-academy-l6-5-the-cipher-writer/p1-vault": { FARAH: [25, 49], CHIP: [62, 29] },
  "agent-academy-l6-5-the-cipher-writer/p3-plug": { OZZIE: [40, 43] },
  "agent-academy-l6-5-the-cipher-writer/p6-win": { CHIP: [65, 16] },
  "agent-academy-l6-6-the-twin-messages/p1-court": { CHIP: [52, 43], VALE: [89, 53] },
  "agent-academy-l6-6-the-twin-messages/p6-win": { CHIP: [32, 30] },
  "agent-academy-l6-7-the-two-key-safe/p1-room": { IVY: [66, 66], CHIP: [75, 17], FARAH: [43, 66] },
  "agent-academy-l6-7-the-two-key-safe/p6-win": { CHIP: [28, 69] },
  "agent-academy-l6-8-the-broken-code-machine/p1-lab": { OZZIE: [36, 46], CHIP: [57, 37] },
  "agent-academy-l6-8-the-broken-code-machine/p2-gears": { IVY: [63, 42] },
  "agent-academy-l6-8-the-broken-code-machine/p6-win": { CHIP: [54, 32] },
  "agent-academy-l6-9-bigger-than-you-think/p1-start": { IVY: [20, 61], CHIP: [73, 52] },
  "agent-academy-l6-9-bigger-than-you-think/p2-cable": { FARAH: [32, 49] },
  "agent-academy-l6-9-bigger-than-you-think/p6-win": { CHIP: [51, 59] },
  "dungeon-delvers-l7-1-floor-minus-three/p1-lift": { SOL: [56, 62], PIP: [77, 40] },
  "dungeon-delvers-l7-1-floor-minus-three/p2-drop": { ANYA: [61, 51] },
  "dungeon-delvers-l7-1-floor-minus-three/p6-win": { PIP: [52, 48] },
  "dungeon-delvers-l7-2-the-loot-ledger/p1-ledger": { BAO: [50, 62], PIP: [31, 70] },
  "dungeon-delvers-l7-2-the-loot-ledger/p2-rod": { SOL: [25, 51] },
  "dungeon-delvers-l7-2-the-loot-ledger/p6-win": { PIP: [52, 33] },
  "dungeon-delvers-l7-3-the-closest-exit/p1-tunnel": { PIP: [52, 61], BAO: [61, 68] },
  "dungeon-delvers-l7-3-the-closest-exit/p6-win": { KWAME: [66, 55] },
  "dungeon-delvers-l7-6-the-rope-bridge/p1-chasm": { SOL: [65, 38], PIP: [52, 77] },
  "dungeon-delvers-l7-6-the-rope-bridge/p1-slime": { KWAME: [62, 42] },
  "dungeon-delvers-l7-6-the-rope-bridge/p2-map": { SOL: [27, 40] },
  "dungeon-delvers-l7-6-the-rope-bridge/p6-win": { KWAME: [43, 38], PIP: [53, 19] },
  "dungeon-delvers-l7-7-design-your-dungeon-room/p1-table": { SOL: [66, 45], PIP: [54, 58] },
  "dungeon-delvers-l7-7-design-your-dungeon-room/p2-pins": { SOL: [59, 51] },
  "dungeon-delvers-l7-7-design-your-dungeon-room/p4-rug": { KWAME: [52, 45] },
  "dungeon-delvers-l7-7-design-your-dungeon-room/p6-win": { KWAME: [43, 44], PIP: [51, 22] },
  "dungeon-delvers-l7-8-portal-jump/p1-hall": { SOL: [59, 69], PIP: [52, 54] },
  "dungeon-delvers-l7-8-portal-jump/p2-slime": { BAO: [77, 46] },
  "dungeon-delvers-l7-8-portal-jump/p6-win": { KWAME: [39, 44], PIP: [65, 21] },
  "dungeon-delvers-l7-9-mirror-world-escape/p1-hall": { SOL: [84, 64], PIP: [83, 47] },
  "dungeon-delvers-l7-9-mirror-world-escape/p3-chalk": { ANYA: null },
  "dungeon-delvers-l7-9-mirror-world-escape/p6-win": { KWAME: [42, 48], PIP: [53, 24] },
  "mars-colony-alpha-l9-1-who-depends-on-whom/p1-brief": { OKAFOR: [34, 38], PEBBLE: [86, 70] },
  "mars-colony-alpha-l9-1-who-depends-on-whom/p2-takoda": { TAKODA: [50, 52] },
  "mars-colony-alpha-l9-1-who-depends-on-whom/p4-radio": { IDRIS: [36, 56] },
  "mars-colony-alpha-l9-1-who-depends-on-whom/p6-win": { PEBBLE: [49, 62] },
  "mars-colony-alpha-l9-2-the-rover-trail/p1-tracks": { ESME: [26, 46] },
  "mars-colony-alpha-l9-2-the-rover-trail/p6-win": { OKAFOR: [47, 23], PEBBLE: [32, 48] },
  "mars-colony-alpha-l9-3-hack-the-habitat-door/p1-door": { ESME: [63, 47] },
  "mars-colony-alpha-l9-3-hack-the-habitat-door/p1-takoda": { TAKODA: [66, 60] },
  "mars-colony-alpha-l9-3-hack-the-habitat-door/p6-win": { TAKODA: [89, 44] },
  "mars-colony-alpha-l9-4-the-last-supply-drop/p1-radio": { OKAFOR: [34, 47] },
  "mars-colony-alpha-l9-4-the-last-supply-drop/p2-argue": { TAKODA: [26, 33] },
  "mars-colony-alpha-l9-4-the-last-supply-drop/p4-water": { IDRIS: [63, 62] },
  "mars-colony-alpha-l9-4-the-last-supply-drop/p6-win": { PEBBLE: [57, 10] },
  "screamline-park-l8-1-the-is-it-true-booth/p1-booth": { "MR. KRANK": [44, 39], BANDIT: [86, 63] },
  "screamline-park-l8-1-the-is-it-true-booth/p2-tokens": { HANA: [44, 40] },
  "screamline-park-l8-1-the-is-it-true-booth/p4-bandit": { BANDIT: [63, 44] },
  "screamline-park-l8-1-the-is-it-true-booth/p3-board": { ODALYS: [24, 41] },
  "screamline-park-l8-1-the-is-it-true-booth/p6-win": { BANDIT: [92, 71] },
  "screamline-park-l8-2-the-wobbly-balance-ride/p1-ride": { "MR. KRANK": [36, 48], RAFI: [70, 65] },
  "screamline-park-l8-2-the-wobbly-balance-ride/p3-rafi": { RAFI: [50, 59] },
  "screamline-park-l8-2-the-wobbly-balance-ride/p5-bandit": { BANDIT: [50, 43] },
  "screamline-park-l8-2-the-wobbly-balance-ride/p6-hana": { HANA: [50, 55] },
  "screamline-park-l8-2-the-wobbly-balance-ride/p8-win": { BANDIT: [52, 42] },
  "screamline-park-l8-3-the-prize-machine-hack/p1-arcade": { "MR. KRANK": [89, 40], GUS: [51, 66] },
  "screamline-park-l8-3-the-prize-machine-hack/p2-gears": { RAFI: [28, 45] },
  "screamline-park-l8-3-the-prize-machine-hack/p4-bandit": { BANDIT: [70, 58] },
  "screamline-park-l8-3-the-prize-machine-hack/p8-win": { BANDIT: [26, 16] },
  "screamline-park-l8-4-the-height-rule-hall/p1-hall": { "MR. KRANK": [51, 45], BANDIT: [65, 7] },
  "screamline-park-l8-4-the-height-rule-hall/p3-sign": { HANA: [67, 45] },
  "screamline-park-l8-4-the-height-rule-hall/p5-bandit": { BANDIT: [51, 24] },
  "screamline-park-l8-4-the-height-rule-hall/p7-win": { GUS: [67, 72] },
  "screamline-park-l8-5-the-sign-shop/p1-gate": { "MR. KRANK": [28, 41], BANDIT: [51, 60] },
  "screamline-park-l8-5-the-sign-shop/p3-shop": { HANA: [35, 49] },
  "screamline-park-l8-5-the-sign-shop/p7-win": { BANDIT: [68, 15] },
  "screamline-park-l8-6-the-coaster-queue/p1-coaster": { "MR. KRANK": [47, 43], HANA: [70, 58], BANDIT: [19, 57] },
  "screamline-park-l8-6-the-coaster-queue/p2-race": { HANA: [55, 44] },
  "screamline-park-l8-6-the-coaster-queue/p7-win": { BANDIT: [55, 70] },
  "screamline-park-l8-7-the-park-report/p1-news": { "MR. KRANK": [43, 34], ODALYS: [76, 64], BANDIT: [18, 27] },
  "screamline-park-l8-7-the-park-report/p2-stands": { GUS: [77, 46] },
  "screamline-park-l8-7-the-park-report/p7-win": { BANDIT: [89, 66] },
};

/** Which board each sign belongs on: indexes into `boards`, or -1 for a plaque of its own. */
export function seatSigns(entry, points) {
  if (entry?.all) return points.map(() => 0);
  if (!entry?.near) return points.map(() => -1);
  const gap = ([l, t, w, h], [x, y]) =>
    Math.hypot(Math.max(l - x, 0, x - l - w), Math.max(t - y, 0, y - t - h));
  return points.map((p) => {
    const d = entry.near.map((b) => gap(b, p));
    const i = d.indexOf(Math.min(...d));
    return d[i] <= 14 ? i : -1;
  });
}

// ------------------------------------------------------------------ HD art
/**
 * Read a book's HD pack (tools/gn-art-hd.py): 4-byte header length, JSON header, AVIF bytes.
 * Returns id -> {bytes, crop}, or null when the pack was made from another version of the atlas.
 */
export function readPack(buffer, atlas) {
  if (buffer.byteLength < 8) return null;
  const n = new DataView(buffer).getUint32(0, true);
  if (4 + n > buffer.byteLength) return null;
  let head;
  try {
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n)));
  } catch {
    return null;
  }
  if (head.atlas !== atlas) return null;
  const out = new Map();
  for (const [id, [at, size, top, bottom]] of Object.entries(head.frames)) {
    if (4 + n + at + size > buffer.byteLength) return null;
    out.set(id, {
      bytes: new Uint8Array(buffer, 4 + n + at, size),
      crop: bottom === undefined ? null : { top, bottom },
    });
  }
  return out;
}

// ------------------------------------------------------------------ read aloud
// what is said, and in which voice, lives in gn-speech.js (shared with the page view)
export { toSpeech, voiceFor };

export const readingTime = (text) => 1100 + (text.match(/\S+/g) || []).length * 340;

// ------------------------------------------------------------------ runtime
const icon = (d) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  next: icon('<path d="M9 5l7 7-7 7"/>'),
  play: icon('<path d="M7 5l12 7-12 7z" fill="currentColor"/>'),
  pause: icon('<path d="M8 5v14M16 5v14"/>'),
  voice: icon('<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6M19.500 6a8 8 0 010 12"/>'),
  map: icon('<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>'),
  page: icon('<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>'),
  full: icon('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
};

let started = false;
export function start() {
  if (started || typeof document === "undefined") return;
  if (typeof PAGES === "undefined" || typeof mountGates !== "function") return;
  if (typeof GN_ART === "undefined") return; // only the illustrated books have panels to show
  started = true;

  const doc = document;
  const $ = (s, r = doc) => r.querySelector(s);
  const make = (tag, cls, html) => {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (html != null) el.innerHTML = html;
    return el;
  };
  const parse = (html) => {
    const t = doc.createElement("template");
    t.innerHTML = `<div>${html}</div>`;
    return t.content.firstElementChild;
  };
  const say = (msg) => {
    const l = doc.getElementById("live");
    if (l) l.textContent = msg;
  };
  const calm = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (typeof prefs !== "undefined" && prefs.motion === false);
  const sfx = (name) => {
    if (typeof SND !== "undefined" && SND[name]) SND[name](); // silent unless the reader turned Sound on
  };

  const sheet = make("link");
  sheet.rel = "stylesheet";
  sheet.href = "/graphic-novels/_shared/gn-cinema.css";
  doc.head.append(sheet);

  const shots = cutShots(PAGES, parse);
  const canSpeak = "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
  let root = null;
  let at = 0;
  let beat = -1;
  let beats = [];
  let frame = null;
  let drawn = 528; // the panel's width in px on the book page, where its balloons were placed
  let auto = false;
  let voices = false;
  let timer = 0;
  let speakingId = 0;
  let inerted = [];
  let opener = null;
  const held = typeof VOLUME !== "undefined" && isHeldUnit(VOLUME.unit);
  let ownFull = false; // full screen we turned on, and so turn off on leaving
  let gateWatch = null;

  // ---- HD art: twice the size, lit; laid over the atlas frame so nothing flashes or goes missing ----
  let pack = null;
  function loadPack() {
    if (navigator.connection?.saveData) return;
    const [path, v] = GN_ART.src.split("?v=");
    fetch(`${path.replace(/([^/]+)\.\w+$/, "hd/$1.bin")}?v=${v}`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then(async (buf) => {
        const got = buf && readPack(buf, v);
        if (!got) return;
        pack = got;
        const [first] = pack.values();
        if (!(await hdUrl(first))) return void (pack = null); // no AVIF here: the atlas stays
        for (const art of doc.querySelectorAll(".gn-art")) sharpen(art);
        new MutationObserver((list) => {
          for (const m of list)
            for (const n of m.addedNodes)
              if (n.nodeType === 1) {
                if (n.matches(".gn-art")) sharpen(n);
                else for (const art of n.querySelectorAll(".gn-art")) sharpen(art);
              }
        }).observe(doc.body, { childList: true, subtree: true });
        if (root && !root.hidden) layout();
      })
      .catch(() => {}); // offline or missing: the atlas is the art
  }
  /** One panel is decoded at a time, when it is needed. */
  function hdUrl(f) {
    f.url ||= (async () => {
      const url = URL.createObjectURL(new Blob([f.bytes], { type: "image/avif" }));
      const im = new Image();
      im.src = url;
      return im.decode().then(
        () => url,
        () => null,
      );
    })();
    return f.url;
  }
  async function sharpen(art) {
    if (art.dataset.frame || art.closest(".gnc-map")) return;
    const f = frameOf(art);
    const hd = f && pack?.get(f[0]);
    if (!hd) return;
    art.dataset.frame = f[0];
    const url = await hdUrl(hd);
    if (!url) return;
    const st = art.style;
    const old = [st.backgroundImage, st.backgroundSize, st.backgroundPosition];
    st.backgroundImage = `url(${url}),${old[0]}`;
    st.backgroundSize = `100% 100%,${old[1]}`;
    st.backgroundPosition = `0 0,${old[2]}`;
  }
  // ---- signs: live lettering set on the boards that are really in the drawing ----
  const MIN_SIGN = 13;
  function letterSigns(panel) {
    const art = $(".gn-art", panel);
    const id = art && frameOf(art)?.[0];
    let signs = [...panel.querySelectorAll(".gn-sign")];
    if (!id || !signs.length || panel.dataset.lettered !== undefined || !art.clientWidth) return;
    panel.dataset.lettered = "";
    const entry = BOARDS[book]?.[id];
    const boards = entry?.all ? [entry.all] : entry?.near || [];
    signs = signs.flatMap((s) => labels(s, boards));
    const seats = seatSigns(
      entry,
      signs.map((s) => [parseFloat(s.style.left) || 50, parseFloat(s.style.top) || 50]),
    );
    const host = signs[0].parentElement;
    const plates = new Map();
    entry?.at?.forEach((to, i) => {
      if (to && signs[i]) signs[i].dataset.at = to.join(" ");
    });
    signs.forEach((s, i) => {
      s.dataset.place = s.getAttribute("style") || "";
      const b = s.dataset.at ? null : boards[seats[i]];
      if (!b) return plaque(s);
      if (!plates.has(b)) {
        const plate = make("div", `gn-board ${b[4] ? "is-light" : "is-dark"}`);
        plate.style.cssText = `left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`;
        plates.set(b, plate);
        host.append(plate);
      }
      s.removeAttribute("style");
      s.classList.add("is-set");
      plates.get(b).append(s);
    });
    fitSigns(panel);
  }
  /** A row of labels: one to a board, in reading order, or each where the author spaced it. */
  function labels(row, boards) {
    const n = row.children.length;
    if (row.style.display !== "flex" || n < 2) return [row];
    const [l, t, w] = ["left", "top", "width"].map((k) => parseFloat(row.style[k]) || 50);
    const seated = n === boards.length;
    row.hidden = true;
    row.dataset.place = row.getAttribute("style") || "";
    row.style.display = "none";
    return [...row.children].map((item, i) => {
      const s = make("div", `gn-sign gn-plate${row.classList.contains("gn-key") ? " gn-key" : ""}`);
      s.dataset.gnSkip = "";
      s.dataset.label = "";
      s.innerHTML = item.innerHTML;
      for (const n of s.querySelectorAll("[style]")) n.removeAttribute("style");
      const [x, y] = seated
        ? [boards[i][0] + boards[i][2] / 2, boards[i][1] + boards[i][3] / 2]
        : [l - w / 2 + (w * i) / (n - 1), t];
      if (!seated) s.dataset.at = `${x} ${y}`;
      s.style.cssText = `left:${x}%;top:${y}%`;
      row.after(s);
      return s;
    });
  }
  function plaque(s) {
    s.classList.remove("is-set");
    s.classList.add("is-plaque");
    const [, l = 50] = s.dataset.place.match(/left:\s*([\d.]+)%/) || [];
    const [, t = 50] = s.dataset.place.match(/top:\s*([\d.]+)%/) || [];
    if (s.dataset.at) {
      const [ax, ay] = s.dataset.at.split(" ").map(Number);
      // its own width, not what is left between its centre and the panel's edge; then all of it on the panel
      s.style.cssText = `left:${ax}%;top:${ay}%;width:max-content;max-width:46%;translate:-50% -50%`;
      const host = s.offsetParent;
      if (host?.clientWidth) {
        const inside = (v, size, all) => {
          const half = (size / all) * 50 + 1.5;
          return half > 50 ? 50 : Math.min(Math.max(v, half), 100 - half);
        };
        s.style.left = `${inside(ax, s.offsetWidth, host.clientWidth)}%`;
        // stacked balloons make the panel taller than the art the sign sits on
        const art = s.classList.contains("gn-key") && $(".gn-art", host)?.clientHeight;
        s.style.top = `${inside(ay, s.offsetHeight, art || host.clientHeight)}%`;
      }
      return;
    }
    // keep the whole plaque on the panel: anchor it by the side it is nearer to
    const x = Number(l);
    const y = Number(t);
    s.style.cssText = `${x > 66 ? `right:${Math.max(2, 100 - x - 14)}%;left:auto` : x < 34 ? `left:${Math.max(2, x - 14)}%` : `left:${x}%`};${y > 74 ? `bottom:${Math.max(2, 100 - y - 8)}%;top:auto` : y < 22 ? `top:${Math.max(2, y - 8)}%` : `top:${y}%`};translate:${x > 66 || x < 34 ? 0 : "-50%"} ${y > 74 || y < 22 ? 0 : "-50%"}`;
  }
  /** The largest lettering that stays inside each board; a sign that would be too small gets a plaque. */
  function fitSigns(panel) {
    const w = $(".gn-art", panel).clientWidth;
    if (!w) return;
    const row = panel.querySelectorAll(".gn-board [data-label]").length;
    for (const plate of panel.querySelectorAll(".gn-board")) {
      // a centred line spills to the left as well, which scrollWidth does not count
      const over = () =>
        plate.scrollHeight > plate.clientHeight + 1 ||
        plate.scrollWidth > plate.clientWidth + 1 ||
        [...plate.children].some((s) => s.scrollWidth > plate.clientWidth + 1);
      let lo = MIN_SIGN;
      let hi = Math.max(lo, Math.min(w * 0.052, 60));
      plate.style.fontSize = `${lo}px`;
      if (over()) {
        const host = plate.parentElement;
        for (const s of [...plate.children]) {
          host.append(s);
          plaque(s);
        }
        plate.remove();
        continue;
      }
      while (hi - lo > 0.5) {
        const mid = (lo + hi) / 2;
        plate.style.fontSize = `${mid}px`;
        if (over()) hi = mid;
        else lo = mid;
      }
      plate.style.fontSize = `${lo}px`;
    }
    // plaques for a whole row collide on a phone page: a row marked .gn-flow reads as one strip under the art
    // (Panel View has no room under the art, so it keeps the plaques)
    const strip = panel.querySelector(".gn-sign.gn-key.gn-flow[hidden]");
    if (strip && $(".is-plaque[data-label]", panel) && w < 380 && !root?.contains(panel)) {
      for (const s of panel.querySelectorAll("[data-label]")) s.remove();
      for (const b of panel.querySelectorAll(".gn-board:empty")) b.remove();
      strip.hidden = false;
      strip.setAttribute("style", strip.dataset.place);
      return;
    }
    // a row of labels is lettered alike, by its tightest board
    const plates = [...panel.querySelectorAll(".gn-board")].filter((p) => $("[data-label]", p));
    if (plates.length && plates.length === row)
      for (const p of plates) p.dataset.size = Math.min(...plates.map((x) => parseFloat(x.style.fontSize)));
    for (const p of plates) if (p.dataset.size) p.style.fontSize = `${p.dataset.size}px`;
    for (const s of panel.querySelectorAll(".is-plaque"))
      s.style.fontSize = `${Math.min(Math.max(MIN_SIGN, w * 0.024), 28)}px`;
  }
  const pageSigns = () => {
    for (const p of doc.querySelectorAll("#pageL .gn-panel, #pageR .gn-panel")) letterSigns(p);
  };

  const cropOf = (art) => {
    if ($(".gn-sign", frame)) return null; // it may be lettered on the box
    const f = frameOf(art);
    return (f && pack?.get(f[0])?.crop) || null;
  };

  // ---- shell ----
  function shell() {
    root = make("div", "gnc");
    root.id = "gnCinema";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Panel View");
    root.hidden = true;
    root.innerHTML = `
      <div class="gnc-room" aria-hidden="true"><canvas class="gnc-bg" width="26" height="16"></canvas></div>
      <header class="gnc-top" data-gn-skip>
        <p class="gnc-where"></p>
        <div class="gnc-tools">
          <span class="gnc-seg" role="group" aria-label="Reading level" hidden>
            <button type="button" data-gn-mode="regular">Regular</button><button type="button" data-gn-mode="easy">Easy read</button>
          </span>
          <button type="button" class="gnc-btn" data-do="map">${ICON.map}<span>Story map</span></button>
          <button type="button" class="gnc-btn" data-do="close">${ICON.page}<span>Page view</span></button>
        </div>
      </header>
      <div class="gnc-stage" tabindex="-1"></div>
      <footer class="gnc-bar" data-gn-skip>
        <button type="button" class="gnc-btn gnc-go" data-do="back" aria-label="Back">${ICON.back}</button>
        <button type="button" class="gnc-btn" data-do="auto" aria-pressed="false">${ICON.play}<span>Auto</span></button>
        <button type="button" class="gnc-btn" data-do="voices" aria-pressed="false">${ICON.voice}<span>Read aloud</span></button>
        <div class="gnc-track" role="progressbar" aria-label="Story progress" aria-valuemin="1"></div>
        <button type="button" class="gnc-btn gnc-go gnc-next" data-do="next"><span>Next</span>${ICON.next}</button>
      </footer>
      <div class="gnc-map" hidden data-gn-skip role="dialog" aria-modal="true" aria-label="Story map"></div>`;
    doc.body.append(root);
    if (!canSpeak) $('[data-do="voices"]', root).hidden = true;
    if (!held) extras();
    const hudEasy = $("#hud .gn-seg");
    if (hudEasy) {
      const seg = $(".gnc-seg", root);
      seg.hidden = false;
      for (const b of seg.children) {
        const twin = $(`[data-gn-mode="${b.dataset.gnMode}"]`, hudEasy);
        b.setAttribute("aria-pressed", twin.getAttribute("aria-pressed"));
        b.addEventListener("click", () => {
          twin.click(); // gn-layer owns the mode; it repaints every leaf, ours included
          layout();
        });
      }
    }
    const track = $(".gnc-track", root);
    track.setAttribute("aria-valuemax", String(shots.length));
    track.innerHTML = shots.map((s) => `<i data-type="${s.type}"></i>`).join("");
    root.addEventListener("click", onClick);
    for (const t of ["touchstart", "touchend"]) root.addEventListener(t, onTouch, { passive: true });
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", () => !root.hidden && layout());
    doc.fonts?.ready?.then(() => !root.hidden && layout());
  }

  // ---- input. The book's own window listeners would turn the page behind; stop events at the dialog. ----
  let touchX = null;
  let touchY = 0;
  let swiped = false;
  function onTouch(e) {
    e.stopPropagation();
    const t = e.changedTouches[0];
    if (e.type === "touchstart") {
      swiped = false;
      touchX = e.target.closest(".gatemount,.gnc-map") ? null : t.clientX;
      touchY = t.clientY;
      return;
    }
    if (touchX === null) return;
    const dx = t.clientX - touchX;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - touchY) * 1.5) {
      swiped = true;
      move(dx < 0 ? 1 : -1);
    }
    touchX = null;
  }
  const mapOpen = () => !$(".gnc-map", root).hidden;
  const bookModalOpen = () => $(".modal.open") || !($("#gnPopup")?.hidden ?? true);
  function onKey(e) {
    if (!root || root.hidden || bookModalOpen()) return;
    const typing = e.target.matches?.("input,textarea,select,[contenteditable]");
    const onButton = e.target.matches?.("button,a[href],[role='button'],[tabindex='0']");
    if (e.key === "Tab") return trap(e);
    if (e.key === "Escape") {
      if (mapOpen()) closeMap();
      else close();
    } else if (!mapOpen() && !typing && (e.key === "ArrowRight" || e.key === "PageDown")) move(1);
    else if (!mapOpen() && !typing && (e.key === "ArrowLeft" || e.key === "PageUp")) move(-1);
    else if (!mapOpen() && !typing && !onButton && (e.key === " " || e.key === "Enter")) move(1);
    else {
      if (/^(Arrow|Page)/.test(e.key)) e.stopImmediatePropagation();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function trap(e) {
    const scope = mapOpen() ? $(".gnc-map", root) : root;
    const f = [...scope.querySelectorAll("button,input,select,textarea,a[href],[tabindex='0']")].filter(
      (n) => !n.disabled && n.getClientRects().length && getComputedStyle(n).visibility !== "hidden",
    );
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    const inside = scope.contains(doc.activeElement);
    if (e.shiftKey && (!inside || doc.activeElement === first)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (!inside || doc.activeElement === last)) {
      e.preventDefault();
      first.focus();
    }
  }
  function onClick(e) {
    const act = e.target.closest("[data-do]")?.dataset.do;
    if (act === "next") move(1);
    else if (act === "back") move(-1);
    else if (act === "close") close();
    else if (act === "map") openMap();
    else if (act === "map-close") closeMap();
    else if (act === "auto") setAuto(!auto);
    else if (act === "voices") setVoices(!voices);
    else if (act === "full") toggleFull();
    else if (act === "restart") go(0);
    else if (act === "endmatter") close(Number(e.target.closest("[data-page]").dataset.page));
    else if (act === "jump") {
      closeMap();
      go(Number(e.target.closest("[data-shot]").dataset.shot));
    } else if (!swiped && e.target.closest(".gnc-shot[data-tap]") && !e.target.closest("button,input,a"))
      move(1);
    swiped = false;
  }

  /** Reading speed and real full screen, for every book except the held ones. */
  function extras() {
    const speed = make(
      "select",
      "gnc-btn gnc-speed",
      RATES.map((r, i) => `<option value="${r}">${SPEED_NAMES[i]}</option>`).join(""),
    );
    speed.setAttribute("aria-label", "Reading speed");
    speed.setAttribute("data-nsr-ignore", ""); // a setting, not saved work
    speed.hidden = true;
    speed.addEventListener("change", () => {
      writeRate(Number(speed.value));
      setVoices(voices); // say the line again at the new speed
    });
    $('[data-do="voices"]', root).after(speed);
    if (!doc.fullscreenEnabled) return;
    const full = make("button", "gnc-btn", `${ICON.full}<span>Full screen</span>`);
    full.type = "button";
    full.dataset.do = "full";
    full.setAttribute("aria-pressed", "false");
    $(".gnc-tools", root).prepend(full);
    doc.addEventListener("fullscreenchange", () => {
      full.setAttribute("aria-pressed", String(!!doc.fullscreenElement));
      if (!doc.fullscreenElement) ownFull = false;
    });
  }
  function toggleFull() {
    if (doc.fullscreenElement) return void doc.exitFullscreen();
    // the whole document, so vocabulary pop-ups still show over the panel
    doc.documentElement
      .requestFullscreen()
      .then(() => {
        ownFull = true;
      })
      .catch(() => {});
  }

  // ---- open and close ----
  function open(from) {
    if (!root) shell();
    opener = from || null;
    // One copy of a gate at a time: the widgets look themselves up by id.
    for (const p of doc.querySelectorAll("#pageL,#pageR")) p.innerHTML = "";
    inerted = [...doc.querySelectorAll("#cover,#hud,#stage,#prevBtn,#nextBtn")].filter((n) => !n.inert);
    for (const n of inerted) n.inert = true;
    root.hidden = false;
    doc.body.classList.add("gnc-open");
    const speed = $(".gnc-speed", root);
    if (speed) speed.value = String(readRate());
    const saved = Number(storage.get(K("shot"), -1));
    const start = shots[saved] && shots[saved].page === page ? saved : shotForPage(shots, page);
    go(start);
    $(".gnc-stage", root).focus({ preventScroll: true });
  }
  function close(toPage) {
    hush();
    setAuto(false);
    if (mapOpen()) closeMap();
    unwatchGate();
    $(".gnc-stage", root).innerHTML = "";
    root.hidden = true;
    doc.body.classList.remove("gnc-open", "gnc-gate");
    if (ownFull && doc.fullscreenElement) doc.exitFullscreen();
    for (const n of inerted) n.inert = false;
    if (Number.isInteger(toPage)) page = toPage;
    openBook(); // the engine's own render, at the page this shot came from
    const back = opener && opener.getClientRects().length ? opener : $("#hud [data-gnc-open]");
    back?.focus();
  }

  // ---- moving ----
  function move(dir) {
    clearTimeout(timer);
    if (dir > 0 && beat < beats.length - 1) return reveal(beat + 1);
    const to = at + dir;
    if (to < 0 || to >= shots.length) return;
    go(to, dir);
  }
  function go(i, dir = 1) {
    hush();
    clearTimeout(timer);
    unwatchGate();
    at = Math.min(Math.max(i, 0), shots.length - 1);
    const s = shots[at];
    page = s.page;
    storage.set(K("page"), page);
    storage.set(K("shot"), at);
    beats = [];
    beat = -1;
    frame = null;
    refits = 0;
    const stage = $(".gnc-stage", root);
    const host = make("div", `gnc-shot gnc-${s.type}`);
    host.dataset.dir = dir < 0 ? "back" : "on";
    doc.body.classList.toggle("gnc-gate", s.type === "gate");
    ({ title: buildTitle, panel: buildPanel, gate: buildGate, end: buildEnd })[s.type](s, host);
    stage.replaceChildren(host);
    stage.scrollTop = 0;
    if (s.type === "gate") watchGate(host, s);
    chrome(s);
    const ahead = frameOf(artOf(shots[at + 1] || {}))?.[0];
    if (ahead && pack?.has(ahead)) hdUrl(pack.get(ahead));
    if (dir) sfx("flip");
    // after the mutation observer in gn-layer has applied Easy read and vocabulary
    requestAnimationFrame(() => {
      if (stage.firstElementChild !== host) return;
      layout();
      host.classList.add("is-in");
      if (beats.length) reveal(dir < 0 ? beats.length - 1 : 0, dir < 0);
      else settle();
    });
  }
  function chrome(s) {
    const [a, ...b] = s.ch.split("·");
    const where = $(".gnc-where", root);
    where.textContent = "";
    where.append(make("b", "", a.trim()));
    if (b.length) where.append(` ${b.join("·").replace(/&amp;/g, "&").trim()}`);
    const track = $(".gnc-track", root);
    track.setAttribute("aria-valuenow", String(at + 1));
    track.setAttribute("aria-valuetext", `Part ${at + 1} of ${shots.length}`);
    [...track.children].forEach((d, i) => {
      d.className = i < at ? "past" : i === at ? "now" : "";
      if (shots[i].gate) d.classList.toggle("solved", solved.has(shots[i].gate));
    });
    $('[data-do="back"]', root).disabled = at === 0;
    $('[data-do="next"]', root).disabled = at === shots.length - 1;
    light(s);
  }
  /** The panel's own colours light the room: a 26-pixel copy of the art, stretched. No blur to paint. */
  let atlas = null;
  function light(s) {
    atlas ||= Object.assign(new Image(), { src: GN_ART.src });
    const f = frameOf(artOf(s))?.[1];
    if (!f) return;
    const draw = () => {
      if (shots[at] !== s) return;
      const c = $(".gnc-bg", root);
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(atlas, f[0], f[1], f[2], f[3], 0, 0, c.width, c.height);
    };
    if (atlas.complete && atlas.naturalWidth) draw();
    else atlas.addEventListener("load", draw, { once: true });
  }
  const book = GN_ART.src.replace(/^.*\//, "").replace(/\.\w+(\?.*)?$/, "");
  const frameOf = (art) => {
    if (art?.dataset.frame) return [art.dataset.frame, GN_ART.f[art.dataset.frame]];
    const pos = art?.style.backgroundPosition;
    if (!pos) return null;
    if (!frameOf.ids)
      frameOf.ids = new Map(
        Object.entries(GN_ART.f).map((e) => [parse(ART(e[0])).firstElementChild.style.backgroundPosition, e]),
      );
    return frameOf.ids.get(pos) || null;
  };
  const artOf = (s) =>
    s.type === "title" ? s.art : (s.el || s.panel?.el)?.querySelector(".gn-art") || null;

  // ---- shots ----
  function buildTitle(s, host) {
    host.dataset.tap = "";
    const splash = make("div", "gnc-splash");
    const art = s.art?.cloneNode(true);
    if (art) {
      art.removeAttribute("role");
      art.setAttribute("aria-hidden", "true");
      splash.append(art);
    }
    const lockup = make("div", "gnc-lockup");
    const kicker = make("p", "gnc-kicker");
    kicker.textContent = s.kicker;
    lockup.append(kicker, make("h2", "gnc-name splashtitle", s.title));
    for (const n of s.notes) {
      const c = n.cloneNode(true);
      c.removeAttribute("style");
      lockup.append(c);
    }
    splash.append(lockup);
    host.append(splash);
    fitSplash(splash);
  }
  /** A splash is a cover: fill the stage, whatever shape the art is. */
  function fitSplash(splash) {
    const art = $(".gn-art", splash);
    if (!art) return;
    const stage = $(".gnc-stage", root).getBoundingClientRect();
    const [aw, ah] = art.style.aspectRatio.split("/").map(Number);
    const boxW = Math.min(stage.width - 10, stage.height * 1.9);
    const boxH = Math.min(stage.height - 10, boxW * 1.3);
    const k = Math.max(boxW / aw, boxH / ah);
    splash.style.width = `${boxW}px`;
    splash.style.height = `${boxH}px`;
    // fill the box; crop from the bottom, where the title goes, never the heads
    art.style.width = `${aw * k}px`;
    art.style.height = `${ah * k}px`;
    art.style.marginLeft = `${(boxW - aw * k) / 2}px`;
  }
  function panelInto(s, host) {
    const src = s.el;
    // px sizes in a book were drawn for its page column; restate them relative to the panel
    drawn = src.classList.contains("gn-half") ? 262 : src.classList.contains("gn-third") ? 172 : 528;
    frame = make("div", "gnc-frame panel gn-panel");
    const cam = make("div", "gnc-cam");
    const talk = make("div", "gnc-talk");
    const list = [];
    const line = (el) => {
      const n = el.cloneNode(true);
      n.classList.add("gnc-line");
      return n;
    };
    for (const n of s.before) list.push({ el: line(n), note: true });
    for (const el of src.children) {
      if (el.matches(".gn-art")) cam.append(el.cloneNode(true));
      else if (el.matches(".gn-sign")) {
        cam.append(el.cloneNode(true));
      } else if (el.matches(".sfx")) {
        // sized as a share of the panel, like everything else drawn on it
        const n = line(el);
        const m = n.style.fontSize.match(/^([\d.]+)(rem|px)$/);
        const px = m ? Number(m[1]) * (m[2] === "rem" ? 16 : 1) : 40;
        n.style.fontSize = `calc(var(--gnc-w) * ${((px * 1.25) / drawn).toFixed(4)})`;
        list.push({ el: n, sfx: true });
      }
      else if (textLength(el)) list.push({ el: line(el), note: el.matches(".caption") });
      else cam.append(el.cloneNode(true));
    }
    for (const n of s.notes) list.push({ el: line(n), note: true, strip: true });
    frame.append(cam);
    host.append(frame, talk);
    for (const b of list) {
      b.style = b.el.getAttribute("style") || "";
      b.who = b.el.querySelector(".who")?.textContent.trim() || "";
    }
    return list;
  }
  function buildPanel(s, host) {
    host.dataset.tap = "";
    beats = panelInto(s, host);
  }
  function buildGate(s, host) {
    if (s.panel) {
      const side = make("div", "gnc-side");
      beats = panelInto(s.panel, side);
      host.append(side);
    }
    const desk = make("div", "gnc-desk");
    const mount = make("div", "gatemount");
    mount.dataset.gate = s.gate;
    desk.append(mount);
    host.append(desk);
    mountGates(desk);
  }
  function buildEnd(_s, host) {
    const done = BADGES.filter((b) => solved.has(b.id)).length;
    const last = PAGES.map((p, i) => ({ p, i })).filter(({ p }) => /^End Matter/.test(p.ch));
    const card = make("div", "gnc-card");
    card.innerHTML = `<p class="gnc-kicker">${VOLUME.unit}</p><h2 class="gnc-name">The End</h2>
      <p class="gnc-count">You opened <b>${done}</b> of <b>${BADGES.length}</b> gates.</p>
      <div class="gnc-badges">${BADGES.map((b) => `<span class="badge ${solved.has(b.id) ? "earned" : ""}" role="img" aria-label="${b.label}${solved.has(b.id) ? ", earned" : ", not yet"}"><svg viewBox="0 0 100 100"><use href="${b.icon}"/></svg></span>`).join("")}</div>
      <div class="gnc-endgo"></div>`;
    const row = $(".gnc-endgo", card);
    const add = (label, attrs) => {
      const b = make("button", "gnc-btn");
      b.type = "button";
      b.textContent = label;
      Object.assign(b.dataset, attrs);
      row.append(b);
    };
    const open1 = shots.findIndex((s) => s.gate && !solved.has(s.gate));
    if (open1 >= 0) add("Go to a locked gate", { do: "jump", shot: open1 });
    for (const { p, i } of last)
      add(p.ch.replace(/^End Matter\s*·\s*/, "").replace(/&amp;/g, "&"), { do: "endmatter", page: i });
    add("Read again", { do: "restart" });
    host.append(card);
  }

  // ---- lettering ----
  const box = (el, o) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
  };
  /** Lay the balloons on the art when they fit; otherwise list them beside or below it. */
  function layout() {
    const splash = $(".gnc-splash", root);
    if (splash) fitSplash(splash);
    if (!frame) return;
    const host = frame.parentElement;
    const talk = $(".gnc-talk", host);
    const art = $(".gn-art", frame);
    let [aw, ah] = (art.style.aspectRatio || "16/9").split("/").map(Number);
    // a tall panel drawn with an empty lettering box shows just its scene: the words go beside it here
    const crop = cropOf(art);
    if (crop) ah *= crop.bottom - crop.top;
    art.style.marginTop = crop ? `${(-crop.top * ah * 100) / (crop.bottom - crop.top) / aw}%` : "";
    const inGate = host.classList.contains("gnc-side");
    frame.querySelector(".gnc-tails")?.remove();
    host.classList.remove("is-listed");
    resetSigns(frame, talk);
    const room = inGate
      ? { width: host.clientWidth - 8, height: $(".gnc-stage", root).clientHeight * 0.62 }
      : { width: host.clientWidth, height: host.clientHeight - 14 }; // the frame's own border and outline
    const size = (w, h) => {
      const k = Math.min(w / aw, h / ah);
      return { w: Math.floor(aw * k), h: Math.floor(ah * k) };
    };
    const full = size(Math.min(room.width, 1240), room.height);
    const strips = beats.filter((b) => b.strip).map((b) => b.el);
    if (!inGate && !crop && full.w >= 620 && overlay(full, talk, strips)) return;
    list(talk, size, room, inGate, crop);
  }
  /** Signs go back to where the book put them, so each layout letters them afresh. */
  function resetSigns(panel, talk) {
    const cam = $(".gnc-cam", panel) || panel;
    for (const s of [...cam.querySelectorAll(".gn-sign"), ...(talk?.querySelectorAll(".gn-sign") || [])]) {
      if (s.dataset.label !== undefined) {
        s.remove();
        continue;
      }
      if (s.dataset.place === undefined) continue;
      s.hidden = false;
      s.classList.remove("is-set", "is-plaque", "is-card");
      s.setAttribute("style", s.dataset.place);
      cam.append(s);
    }
    for (const b of cam.querySelectorAll(".gn-board")) b.remove();
    delete panel.dataset.lettered;
  }
  function list(talk, size, room, inGate, crop) {
    const host = frame.parentElement;
    host.classList.add("is-listed");
    const beside = !inGate && room.width > room.height * 1.15;
    host.classList.toggle("is-beside", beside);
    const s = beside
      ? size(room.width * 0.58, room.height)
      : size(room.width - 8, inGate ? room.height : room.height * 0.56);
    frame.style.width = `${s.w}px`;
    frame.style.setProperty("--gnc-w", `${s.w}px`);
    frame.style.height = crop ? `${s.h}px` : "";
    letterSigns(frame);
    // on small art a plaque would hide the drawing: it reads as a card with the talk instead
    if (s.w < 620)
      for (const sign of frame.querySelectorAll(".is-plaque")) {
        sign.classList.add("is-card");
        sign.removeAttribute("style");
        talk.append(sign);
      }
    for (const b of beats) {
      if (b.sfx) {
        b.el.setAttribute("style", b.style);
        frame.append(b.el);
        continue;
      }
      b.el.removeAttribute("style");
      b.el.style.maxWidth = "none"; // gn-layer caps balloons that stand on the art
      talk.append(b.el);
      const p = b.who && speakerAt(b.who, frame.clientWidth, $(".gn-art", frame).clientHeight);
      b.target = p ? { x: p.x / frame.clientWidth, y: p.y / $(".gn-art", frame).clientHeight } : null;
    }
    paintBeats();
  }
  /** Where a speaker's mouth is, in panel pixels, when the drawing leaves no doubt. */
  function speakerAt(who, w, h) {
    const id = frameOf($(".gn-art", frame))?.[0];
    const known = SPEAKERS[`${book}/${id}`];
    if (known) {
      const p = known[who.toUpperCase()];
      return p ? { x: (p[0] / 100) * w, y: (p[1] / 100) * h } : null;
    }
    const faces = frame.querySelectorAll(".gn-face");
    const talkers = new Set(beats.filter((b) => b.who && !b.el.matches(".vex")).map((b) => b.who));
    if (faces.length !== 1 || talkers.size !== 1 || !talkers.has(who)) return null;
    const n = (k) => parseFloat(faces[0].style[k]) / 100;
    return { x: (n("left") + n("width") / 2) * w, y: (n("top") + n("height") * 0.8) * h };
  }
  function overlay(dim, talk, strips) {
    talk.append(...strips);
    for (const el of strips) el.removeAttribute("style");
    if (strips.length) {
      // the caption under the art takes the room it needs, plus the gap and the frame's border and outline
      const room = frame.parentElement.clientHeight - talk.offsetHeight - 30;
      const k = Math.min(1, room / dim.h);
      dim = { w: Math.floor(dim.w * k), h: Math.floor(dim.h * k) };
    }
    frame.style.width = `${dim.w}px`;
    frame.style.setProperty("--gnc-w", `${dim.w}px`);
    frame.style.height = "";
    const o = frame.getBoundingClientRect();
    const inner = { left: o.left + frame.clientLeft, top: o.top + frame.clientTop };
    const w = frame.clientWidth;
    const h = frame.querySelector(".gn-art").clientHeight;
    // the entrance animation scales the frame; measure in unscaled pixels
    const zoom = o.width / frame.offsetWidth || 1;
    const measure = (el) => {
      const b = box(el, inner);
      return { x: b.x / zoom, y: b.y / zoom, w: b.w / zoom, h: b.h / zoom };
    };
    // lettering may be mid "pop": its layout box is the true size, the painted one is not
    const place = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    const faces = [...frame.querySelectorAll(".gn-face")].map((f) => {
      const n = (k) => parseFloat(f.style[k]) / 100;
      return { x: n("left") * w, y: n("top") * h, w: n("width") * w, h: n("height") * h };
    });
    // people read off the drawing where the book has no face boxes: a head sits around and above its mouth
    if (!faces.length)
      for (const p of Object.values(SPEAKERS[`${book}/${frameOf($(".gn-art", frame))?.[0]}`] || {}).filter(Boolean))
        faces.push({ x: (p[0] / 100 - 0.05) * w, y: (p[1] / 100 - 0.14) * h, w: 0.1 * w, h: 0.18 * h });
    letterSigns(frame);
    const loud = [];
    for (const b of beats.filter((x) => x.sfx)) {
      b.el.setAttribute("style", b.style);
      frame.append(b.el);
      loud.push(place(b.el));
    }
    const signs = [...frame.querySelectorAll(".gn-board, .is-plaque")].map(measure);
    const taken = [];
    const placed = [];
    const tails = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    tails.setAttribute("class", "gnc-tails");
    tails.setAttribute("aria-hidden", "true");
    tails.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let floor = 0;
    for (const b of beats) {
      if (b.strip) continue;
      const el = b.el;
      el.setAttribute("style", b.style);
      frame.append(el);
      if (b.sfx) continue;
      if (b.note) {
        // captions keep their corner: a box flush with the panel edge
        taken.push(place(el));
        continue;
      }
      const tx = b.style.match(/--tx:\s*([\d.]+)(%|px)?/);
      const wide = /left:/.test(b.style) && /right:/.test(b.style.replace(/tail-r/, ""));
      if (wide) {
        el.style.right = "auto";
        el.style.maxWidth = "56%";
      }
      el.style.width = "max-content";
      const authored = place(el);
      if (wide && tx?.[2] === "%")
        authored.x = Math.min(Math.max((w * Number(tx[1])) / 100 - authored.w / 2, 10), w - authored.w - 10);
      // where the author's tail pointed
      const off = tx ? (tx[2] === "%" ? (authored.w * Number(tx[1])) / 100 : (Number(tx[1]) * w) / drawn) : 28;
      const tip = el.classList.contains("gn-side")
        ? { x: authored.x + authored.w + 26, y: authored.y + authored.h / 2 }
        : {
            x: el.classList.contains("tail-r") ? authored.x + authored.w - off : authored.x + off,
            y: authored.y + authored.h + 40,
          };
      const spot = placeBalloon(authored, { w, h, faces, taken, signs, loud, floor });
      if (!spot) return false;
      taken.push(spot);
      floor = spot.y;
      el.style.cssText = `left:${(spot.x / w) * 100}%;top:${(spot.y / h) * 100}%;width:${Math.ceil(spot.w) + 1}px;max-width:none;right:auto;bottom:auto`;
      placed.push({ b, el, spot, tip, authored });
    }
    // tails last, once every balloon has its place: no tail runs over another balloon's words
    for (const { b, el, spot, tip, authored } of placed) {
      let target = b.who ? speakerAt(b.who, w, h) : null;
      // the balloon covers or touches the speaker's own mouth: point out over the nearer long edge instead
      const around = { ...spot, y: spot.y - 16, h: spot.h + 32 };
      if (target && hit({ ...target, w: 1, h: 1 }, around) > 0)
        target = { x: target.x, y: spot.y > h - spot.y - spot.h ? spot.y - 30 : spot.y + spot.h + 30 };
      b.target = target && { x: target.x / w, y: target.y / h };
      const moved = { x: tip.x + spot.x - authored.x, y: tip.y + spot.y - authored.y };
      // a balloon at the foot of the panel speaks upward, to the people above it
      if (!target && moved.y > h - 14) moved.y = spot.y - 40;
      const near = target && faces.find((f) => hit({ ...target, w: 1, h: 1 }, f) > 0);
      const reach = near ? Math.max(18, Math.min(56, faceGap(spot, near) - 6)) : target ? 48 : 28;
      const away = SPEAKERS[`${book}/${frameOf($(".gn-art", frame))?.[0]}`]?.[b.who?.toUpperCase()] === null;
      const others = taken.filter((o) => o !== spot);
      let t = away ? null : tailFor(spot, target || moved, reach);
      for (let k = reach; t && others.some((o) => crosses(t, o)); t = k >= 14 ? tailFor(spot, target || moved, k) : null) k -= 6;
      if (t) {
        const p = doc.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute(
          "d",
          `M${t.a.x} ${t.a.y}Q${(t.a.x + t.tip.x) / 2} ${(t.a.y + t.tip.y) / 2} ${t.tip.x} ${t.tip.y}Q${(t.b.x * 2 + t.tip.x) / 3} ${(t.b.y * 2 + t.tip.y) / 3} ${t.b.x} ${t.b.y}`,
        );
        if (el.classList.contains("vex")) p.setAttribute("class", "vex");
        tails.append(p);
        b.tail = p;
      }
    }
    frame.append(tails);
    paintBeats();
    watchBalloons();
    return true;
  }
  /** Lettering that settles late (a font arriving, a word being underlined) moves its tail with it. */
  let balloons = null;
  let refits = 0;
  function watchBalloons() {
    balloons?.disconnect();
    if (refits > 3) return;
    const was = new Map(beats.filter((b) => b.tail).map((b) => [b.el, b.el.offsetHeight]));
    balloons = new ResizeObserver(() => {
      if (![...was].some(([el, h]) => el.isConnected && Math.abs(el.offsetHeight - h) > 2)) return;
      balloons.disconnect();
      refits++;
      layout();
    });
    for (const el of was.keys()) balloons.observe(el);
  }
  /** Distance from a balloon's edge to a face's edge, so a tail stops short of the face. */
  function faceGap(b, f) {
    const dx = Math.max(f.x - (b.x + b.w), b.x - (f.x + f.w), 0);
    const dy = Math.max(f.y - (b.y + b.h), b.y - (f.y + f.h), 0);
    return Math.hypot(dx, dy);
  }

  // ---- beats ----
  function paintBeats() {
    beats.forEach((b, i) => {
      b.el.classList.toggle("is-on", i <= beat);
      b.el.classList.toggle("is-now", i === beat && !b.sfx);
      b.tail?.classList.toggle("is-on", i <= beat);
    });
  }
  function reveal(i, silent) {
    clearTimeout(timer);
    beat = i;
    // a sound effect lands together with the line after it
    while (beats[beat]?.sfx && beat < beats.length - 1) beat++;
    paintBeats();
    const b = beats[beat];
    aim(b);
    if (b.el.closest(".gnc-talk") && !shots[at].gate)
      b.el.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    if (!silent) sfx("blip");
    settle(silent);
  }
  /** The camera leans toward whoever is speaking. */
  function aim(b) {
    const cam = frame && $(".gnc-cam", frame);
    if (!cam) return;
    const t = b?.target;
    cam.style.transformOrigin = t ? `${t.x * 100}% ${t.y * 100}%` : "50% 50%";
    cam.style.transform = t && !calm() ? "scale(1.05)" : "";
  }
  const textOf = (b) => beatText(b.el);
  /** After every step: announce it, speak it if asked, and plan the next one when Auto is on. */
  function settle(silent) {
    const s = shots[at];
    const b = beats[beat];
    let text = "";
    if (b) {
      text = textOf(b);
      const alt = beat === 0 ? `${artOf(s)?.getAttribute("aria-label") || ""} ` : "";
      if (!voices) say(`${alt}${b.who ? `${b.who}: ` : ""}${text}`);
    } else if (s.type === "title") {
      text = `${s.kicker}. ${parse(s.title).textContent}`;
      if (!voices) say(text);
    } else if (s.type === "end") say("The end.");
    if (silent) return;
    const id = ++speakingId;
    const then = () => {
      if (id !== speakingId || !auto) return;
      const lastBeat = beat >= beats.length - 1;
      if (at === shots.length - 1 || (s.type === "gate" && lastBeat)) return setAuto(false);
      timer = setTimeout(() => move(1), voices ? 380 : 0);
    };
    if (voices && text) speak(b, text, then);
    else if (auto) timer = setTimeout(then, readingTime(text));
  }

  // ---- read aloud ----
  let voiceList = [];
  const loadVoices = () => {
    voiceList = englishVoices(speechSynthesis, { keepAll: held });
  };
  function speak(b, text, then) {
    if (!voiceList.length) loadVoices();
    speechSynthesis.cancel();
    const { say: words, map } = toSpeech(text);
    const u = new SpeechSynthesisUtterance(words);
    const v = voiceFor(b?.who);
    u.lang = "en-US";
    if (voiceList.length) u.voice = voiceList[v.pick % voiceList.length];
    u.pitch = v.pitch;
    u.rate = held ? v.rate : readRate();
    if (b)
      u.onboundary = (e) => {
        const m = map.filter((x) => x.at <= e.charIndex).pop();
        if (m) highlight(b.el, m.from, m.to);
      };
    u.onend = () => {
      highlight(null);
      then();
    };
    u.onerror = (e) => {
      highlight(null);
      if (e.error !== "canceled" && e.error !== "interrupted") then();
    };
    speechSynthesis.speak(u);
  }
  /** Follow-along word: painted with the CSS Highlight API, so the text nodes are never touched. */
  function highlight(el, from, to) {
    if (!window.CSS?.highlights || typeof Highlight !== "function") return;
    CSS.highlights.delete("gnc-word");
    if (!el) return;
    const walk = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => {
        if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
        if (n.matches(".who,[data-gn-m]")) return NodeFilter.FILTER_REJECT;
        return n.tagName === "BR" ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      },
    });
    // positions count collapsed whitespace, exactly as beatText() does
    const range = doc.createRange();
    let pos = 0;
    let space = true;
    let open = false;
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.nodeType === 1) {
        if (!space) pos++;
        space = true;
        continue;
      }
      for (let i = 0; i < n.data.length; i++) {
        const ws = /\s/.test(n.data[i]);
        if (ws && space) continue;
        space = ws;
        if (pos === from) {
          range.setStart(n, i);
          open = true;
        }
        pos++;
        if (open && pos === to) {
          range.setEnd(n, i + 1);
          CSS.highlights.set("gnc-word", new Highlight(range));
          return;
        }
      }
    }
  }
  function hush() {
    speakingId++;
    if (canSpeak) speechSynthesis.cancel();
    highlight(null);
  }
  function setVoices(on) {
    voices = on;
    $('[data-do="voices"]', root).setAttribute("aria-pressed", String(on));
    const speed = $(".gnc-speed", root);
    if (speed) speed.hidden = !on;
    hush();
    clearTimeout(timer);
    settle();
  }
  function setAuto(on) {
    if (auto === on) return;
    auto = on;
    clearTimeout(timer);
    const b = $('[data-do="auto"]', root);
    b.setAttribute("aria-pressed", String(on));
    b.innerHTML = `${on ? ICON.pause : ICON.play}<span>${on ? "Pause" : "Auto"}</span>`;
    if (on) settle();
  }

  // ---- gates ----
  function watchGate(host, s) {
    const mount = $(".gatemount", host);
    const was = solved.has(s.gate);
    const next = $('[data-do="next"]', root);
    gateWatch = new MutationObserver(() => {
      if (was || !solved.has(s.gate) || host.classList.contains("is-solved")) return;
      host.classList.add("is-solved");
      const burst = make("div", "gnc-burst", "<span>Unlocked!</span>");
      burst.setAttribute("aria-hidden", "true");
      burst.dataset.gnSkip = "";
      $(".gnc-desk", host).append(burst);
      next.classList.add("is-ready");
      chrome(s);
    });
    gateWatch.observe(mount, { childList: true });
  }
  function unwatchGate() {
    gateWatch?.disconnect();
    gateWatch = null;
    $('[data-do="next"]', root)?.classList.remove("is-ready");
  }

  // ---- story map ----
  function openMap() {
    setAuto(false);
    hush();
    const map = $(".gnc-map", root);
    const groups = new Map();
    shots.forEach((s, i) => {
      if (s.type === "title") return;
      const key = s.ch.replace(/\s*·\s*Reader Gate$/i, "").split("·")[0].trim();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push([s, i]);
    });
    map.innerHTML =
      '<div class="gnc-maphead"><h2>Story map</h2><button type="button" class="gnc-btn" data-do="map-close">Close</button></div>';
    for (const [name, items] of groups) {
      const sec = make("section");
      const h = make("h3");
      h.textContent = name.replace(/&amp;/g, "&");
      const row = make("div", "gnc-thumbs");
      for (const [s, i] of items) {
        const b = make("button", "gnc-thumb");
        b.type = "button";
        b.dataset.do = "jump";
        b.dataset.shot = String(i);
        if (i === at) b.setAttribute("aria-current", "true");
        const art = artOf(s)?.cloneNode(true);
        const open1 = s.gate && solved.has(s.gate);
        const gate = s.gate ? GATES[s.gate].title.replace(/<[^>]+>/g, "") : "";
        b.setAttribute(
          "aria-label",
          s.gate ? `${gate}${open1 ? ", solved" : ""}` : art?.getAttribute("aria-label") || "The end",
        );
        if (art) {
          art.removeAttribute("role");
          art.removeAttribute("aria-label");
          art.innerHTML = "";
          b.append(art);
        } else b.append(make("span", "gnc-fin", "The End"));
        if (s.gate) {
          const tag = make("span", `gnc-tag${open1 ? " solved" : ""}`);
          tag.textContent = open1 ? "Solved" : "Math gate";
          b.append(tag);
        }
        row.append(b);
      }
      sec.append(h, row);
      map.append(sec);
    }
    map.hidden = false;
    const cur = $("[aria-current]", map);
    (cur || $("button", map)).focus();
    cur?.scrollIntoView({ block: "center" });
  }
  function closeMap() {
    const map = $(".gnc-map", root);
    map.hidden = true;
    map.innerHTML = "";
    $('[data-do="map"]', root).focus();
  }

  loadPack();
  for (const id of ["pageL", "pageR"]) {
    const el = doc.getElementById(id);
    if (!el) continue;
    new MutationObserver(pageSigns).observe(el, { childList: true, subtree: true });
    // a page that opens or changes width is lettered again for its new size
    let width = 0;
    new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      for (const p of el.querySelectorAll("[data-lettered]")) resetSigns(p);
      pageSigns();
    }).observe(el);
  }
  pageSigns();
  doc.fonts?.ready?.then(() => {
    for (const p of doc.querySelectorAll("[data-lettered]")) fitSigns(p);
  });

  // ---- ways in ----
  const enter = (cls, label) => {
    const b = make("button", cls);
    b.type = "button";
    b.dataset.gncOpen = "";
    b.textContent = label;
    b.addEventListener("click", () => open(b));
    return b;
  };
  $("#coverActions")?.append(enter("bigbtn alt", "PANEL VIEW"));
  const hud = $("#hud .hudbtns");
  hud?.prepend(enter("hudbtn", "Panel view"));
}
