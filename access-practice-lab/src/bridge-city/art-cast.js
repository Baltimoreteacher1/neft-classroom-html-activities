// Bridge City people and Tilo the fox. A figure stands on (0, 0) and grows upward. `age` is the Path band: the same person is
// shorter or taller and never changes color, hair or chair. Names: names.js (CAST, POSES).
import { foxSVG } from "../engage/fox.js";
import { C, INK, NO, at, circle, line, oval, path, rect, shade, tone } from "./art-core.js";
import { propSVG } from "./art-props.js";

const BUILD = { "k-1": [25, 40, 30, 15], "2-3": [25, 46, 40, 16], "4-5": [24, 52, 50, 17], "6-8": [23, 58, 63, 18], adult: [23, 64, 70, 21] }; // head, body, legs, half shoulder
const PEOPLE = {
  amara: { skin: "#80502F", hair: "#2B211E", top: C.amber, low: C.teal, shoe: C.brick },
  mateo: { skin: "#D29A6C", hair: "#3A2A20", top: C.brick, low: "#3F6C8C", shoe: C.paper },
  linh: { skin: "#EDC59D", hair: "#22252B", top: C.leaf, low: C.navy, shoe: C.amber },
  yusuf: { skin: "#DDAF80", hair: "#4A3124", top: C.teal, low: "#8A6E4E", shoe: "#51606E", glasses: true },
  nia: { skin: "#96613F", hair: "#2B211E", top: "#E28A7C", low: C.navy, shoe: C.teal, chair: true },
  rosa: { skin: "#C98F62", hair: "#A9A39B", top: "#3F7F86", low: "#6B4A3A", shoe: INK, adult: true, apron: true },
  okafor: { skin: "#6E4531", hair: "#8D8781", top: "#3F6C8C", low: "#51606E", shoe: C.wood, adult: true, vest: true },
  june: { skin: "#F0CBA8", hair: "#B5532F", top: C.navy, low: "#51606E", shoe: INK, adult: true },
  haddad: { skin: "#E0B68C", hair: "#2F7F86", top: "#B98450", low: "#4B5A52", shoe: INK, adult: true, glasses: true },
  bell: { skin: "#80502F", hair: "#6E6761", top: "#A8443A", low: C.navy, shoe: INK, adult: true },
  tran: { skin: "#E9C298", hair: "#EDEAE4", top: "#8A9A5B", low: "#6B5A48", shoe: "#51606E", adult: true, glasses: true },
};
// Hands from the shoulder, left then right, as [x, y] in arm lengths; then the face.
const POSE = {
  stand: [[-0.25, 1], [0.25, 1], "calm"],
  wave: [[-0.25, 1], [0.75, -0.85], "happy"],
  point: [[-0.25, 1], [1.05, -0.1], "open"],
  think: [[0.5, 0.75], [-0.05, -0.12], "think"],
  cheer: [[-0.7, -0.85], [0.7, -0.85], "happy"],
  hold: [[0.35, 0.6], [-0.35, 0.6], "happy"],
  talk: [[-0.55, 0.6], [0.8, 0.35], "open"],
  sad: [[-0.12, 1], [0.12, 1], "sad"],
};
const limb = (d, c, w) => line(d, INK, w + 5) + line(d, c, w);

function face(mood, glasses, r) {
  const e = r * 0.36;
  const y = -r * 0.02;
  const eye = mood === "happy" ? line(`M${-e - 3.5} ${y + 1}q3.5-5 7 0M${e - 3.5} ${y + 1}q3.5-5 7 0`, INK, 2.6) : mood === "think" ? circle(-e + 2, y - 2, 2.7, INK, NO) + circle(e + 2, y - 2, 2.7, INK, NO) : circle(-e, y, 2.7, INK, NO) + circle(e, y, 2.7, INK, NO);
  const brow = mood === "sad" ? line(`M${-e - 4} ${y - 6}l7-3M${e + 4} ${y - 6}l-7-3`, INK, 2) : mood === "think" ? line(`M${-e - 4} ${y - 9}h7M${e - 3} ${y - 11}l7 2`, INK, 2) : "";
  const m = r * 0.42;
  const mouth = { calm: line(`M-5 ${m}q5 4 10 0`, INK, 2.4), happy: path(`M-7 ${m - 2}q7 11 14 0z`, "#A8443A", 'stroke-width="2"'), open: oval(0, m + 1, 4.5, 4, "#A8443A", 'stroke-width="2"'), think: line(`M-3 ${m + 1}h7`, INK, 2.4), sad: line(`M-5 ${m + 3}q5-5 10 0`, INK, 2.4) }[mood];
  const g = glasses ? circle(-e, y, 7, "none", 'stroke-width="2"') + circle(e, y, 7, "none", 'stroke-width="2"') + line(`M${-e + 7} ${y}h${2 * e - 14}`, INK, 2) : "";
  return eye + brow + mouth + g;
}
/** [behind the head, over the head] */
function hair(who, r, c) {
  const cap = (k = 0.2) => path(`M${-r} ${-r * k}A${r} ${r} 0 0 1 ${r} ${-r * k}Q${r * 0.4} ${-r * 0.75} 0 ${-r * 0.55}T${-r} ${-r * k}z`, c);
  switch (who) {
    case "amara": return [circle(-r * 0.95, -r * 0.75, r * 0.55, c) + circle(r * 0.95, -r * 0.75, r * 0.55, c), cap(0.15) + circle(-r * 0.72, -r * 0.62, 3.4, C.brick) + circle(r * 0.72, -r * 0.62, 3.4, C.brick)];
    case "mateo": return ["", path(`M${-r} ${-r * 0.1}Q${-r * 1.15} ${-r * 1.2} ${-r * 0.2} ${-r * 1.15}l6-5 3 5Q${r * 1.2} ${-r * 1.15} ${r} ${-r * 0.1}l-6-9-7 4-8-6-9 5-8-3z`, c)];
    case "linh": return [path(`M${-r * 1.12} ${r * 0.75}V${-r * 0.2}A${r * 1.12} ${r * 1.1} 0 0 1 ${r * 1.12} ${-r * 0.2}V${r * 0.75}z`, c), path(`M${-r} 0A${r} ${r} 0 0 1 ${r} 0L${r * 0.8} ${-r * 0.35}H${-r * 0.8}z`, c) + rect(r * 0.35, -r * 0.72, 10, 5, C.amber, 2)];
    case "yusuf": return ["", [-0.85, -0.45, 0, 0.45, 0.85].map((x) => circle(x * r, -r * (0.95 - Math.abs(x) * 0.5), r * 0.36, c, 'stroke-width="2"')).join("") + path(`M${-r * 0.95} ${-r * 0.3}Q0 ${-r * 1.05} ${r * 0.95} ${-r * 0.3}Q0 ${-r * 0.75} ${-r * 0.95} ${-r * 0.3}z`, c, NO)];
    case "nia": {
      const braid = (x) => line(`M${x} ${-r * 0.3}V${r * 1.45}`, INK, 10) + line(`M${x} ${-r * 0.3}V${r * 1.45}`, c, 6) + circle(x, r * 1.5, 4, C.amber);
      return [braid(-r * 1.05) + braid(r * 1.05), cap(0.05) + line(`M0 ${-r}V${-r * 0.6}`, C.amber, 2)];
    }
    case "rosa": return [circle(0, -r * 1.15, r * 0.45, c), cap(0.1) + circle(-r, r * 0.3, 3, C.amber) + circle(r, r * 0.3, 3, C.amber)];
    case "okafor": return ["", path(`M${-r * 1.02} ${-r * 0.28}A${r * 1.02} ${r} 0 0 1 ${r * 1.02} ${-r * 0.28}z`, C.amber) + rect(-r * 1.3, -r * 0.38, r * 2.6, 6, C.amber, 3) + line(`M0 ${-r * 1.25}V${-r * 0.45}`, tone(C.amber, -0.3), 4)];
    case "june": return [path(`M${-r * 1.05} ${r * 0.55}Q${-r * 1.3} ${-r * 0.6} 0 ${-r}T${r * 1.05} ${r * 0.55}z`, c), path(`M${-r * 0.95} ${-r * 0.5}L${-r * 1.15} ${-r * 1.15}Q0 ${-r * 1.65} ${r * 1.15} ${-r * 1.15}L${r * 0.95} ${-r * 0.5}z`, C.paper) + path(`M${-r} ${-r * 0.55}Q0 ${-r * 0.75} ${r} ${-r * 0.55}V${-r * 0.35}Q0 ${-r * 0.5} ${-r} ${-r * 0.35}z`, C.navy) + circle(0, -r * 0.98, 4, C.amber)];
    case "haddad": return [path(`M${-r * 1.15} ${r * 1.3}Q${-r * 1.4} ${-r * 1.2} 0 ${-r * 1.22}T${r * 1.15} ${r * 1.3}z`, c), path(`M0 ${-r * 1.22}C${r * 1.5} ${-r * 1.2} ${r * 1.3} ${r} ${r * 0.9} ${r * 1.35}H${-r * 0.9}C${-r * 1.3} ${r} ${-r * 1.5} ${-r * 1.2} 0 ${-r * 1.22}M0 ${-r * 0.78}C${-r} ${-r * 0.78} ${-r * 0.95} ${r * 0.8} 0 ${r * 0.9}S${r} ${-r * 0.78} 0 ${-r * 0.78}z`, c, 'fill-rule="evenodd"')];
    case "bell": return [circle(0, -r * 0.45, r * 1.2, c), path(`M${-r * 0.95} ${-r * 0.2}Q0 ${-r * 1.15} ${r * 0.95} ${-r * 0.2}Q0 ${-r * 0.75} ${-r * 0.95} ${-r * 0.2}z`, c, NO)];
    case "tran": return [circle(-r * 0.95, -r * 0.1, 6, c) + circle(r * 0.95, -r * 0.1, 6, c), path(`M-8 ${r * 0.62}q8 5 16 0l-4 16q-4 4-8 0z`, c) + line(`M-9 ${-r * 0.82}q9-5 18 0`, INK, 1.8)];
    default: return ["", cap()];
  }
}

export function person(who, pose = "stand", { age = "4-5", holding = "" } = {}) {
  const p = PEOPLE[who];
  const [r, body, legs0, half] = BUILD[p.adult ? "adult" : age] || BUILD["4-5"];
  const legs = p.chair ? 34 : legs0;
  const hip = -legs;
  const top = hip - body;
  const arm = body * 0.86;
  const [l, rt, mood] = POSE[pose] || POSE.stand;
  const ahead = [];
  const hand = (side, [hx, hy]) => {
    const sx = side * half;
    const sy = top + 12;
    const x = sx + hx * arm;
    const y = sy + hy * arm;
    const bend = side * 9;
    return limb(`M${sx} ${sy}Q${(sx + x) / 2 + bend} ${(sy + y) / 2 + 4} ${x} ${y}`, p.top, 11) + circle(x, y, 7, p.skin);
  };
  let s = shade(0, 0, p.chair ? 46 : 30);
  if (p.chair) s += circle(-14, -27, 26, "none", 'stroke-width="5"') + circle(-14, -27, 4, C.teal) + rect(-26, hip - 34, 9, 40, C.teal, 3);
  if (p.chair) s += limb(`M-6 ${hip + 2}H22V-14`, p.low, 13) + path("M16-14h18v9H16z", p.shoe);
  else for (const x of [-9, 9]) s += limb(`M${x} ${hip}V-6`, p.low, 12) + path(`M${x - 8} 0v-5q0-7 8-7t${x > 0 ? 12 : 8} 12z`, p.shoe);
  const [back, front] = hair(who, r, p.hair);
  const headY = top - r + 5;
  const behindArm = pose === "cheer" || pose === "wave";
  const arms = hand(-1, l) + hand(1, rt);
  if (behindArm) s += arms;
  s += at(0, headY, back);
  s += path(`M${-half} ${top + 12}Q${-half} ${top} ${-half + 10} ${top}H${half - 10}Q${half} ${top} ${half} ${top + 12}L${half + 3} ${hip + 5}H${-half - 3}z`, p.top);
  if (who === "mateo") s += line(`M${-half} ${top + 24}h${half * 2}M${-half - 1} ${top + 36}h${half * 2 + 2}`, C.cream, 4);
  if (who === "linh" || who === "bell") s += line(`M0 ${top + 2}V${hip + 4}`, tone(p.top, -0.35), 2);
  if (p.apron) s += path(`M${-half + 6} ${top + 16}h${half * 2 - 12}l3 ${body + 8}H${-half + 3}z`, C.paper);
  if (p.vest) s += path(`M${-half} ${top + 8}l10-7 8 24v${body - 20}H${-half - 3}zM${half} ${top + 8}l-10-7-8 24v${body - 20}h${half - 5}z`, "#F2A33C") + line(`M${-half - 1} ${top + 40}h13M${half + 1} ${top + 40}h-13`, C.paper, 4);
  if (who === "june") s += circle(-5, top + 22, 2, C.amber, NO) + circle(5, top + 22, 2, C.amber, NO) + circle(-5, top + 36, 2, C.amber, NO) + circle(5, top + 36, 2, C.amber, NO);
  if (p.chair) s += circle(-14, -27, 26, "none", 'stroke-width="5"') + circle(-14, -27, 21, "none", `stroke="${C.teal}" stroke-width="3"`) + circle(34, -8, 7, "#51606E");
  s += at(0, headY, rect(-7, r * 0.6, 14, 14, p.skin, 4) + circle(0, 0, r, p.skin) + face(mood, p.glasses, r) + front);
  if (!behindArm) s += arms;
  if (holding) {
    const size = pose === "hold" ? 0.95 : 0.8;
    const [hx, hy] = pose === "hold" ? [0, top + 12 + 0.6 * arm] : [half + rt[0] * arm, top + 12 + rt[1] * arm];
    ahead.push(at(hx - 24 * size, hy - 34 * size, propSVG(holding), size));
  }
  return s + ahead.join("");
}

const FOX_FILL = { fur: "#D9661F", cream: "#FFF3E2", dark: "#8F3D0D" };
const FOX_POSE = { stand: "idle", wave: "cheer", point: "encourage", think: "thinking", cheer: "cheer", hold: "idle", talk: "encourage", sad: "listening" };
/** Tilo, from the same drawing as the fox guide, with the classes turned into colors so it also works in an exported image. */
export function foxArt(pose = "idle", height = 110) {
  const inner = foxSVG(FOX_POSE[pose] || pose)
    .replace(/^<svg[^>]*>|<\/svg>$/g, "")
    .replace(/class="fx-(fur|cream|dark)"/g, (_, k) => `fill="${FOX_FILL[k]}"`)
    .replace(/class="fx-ink"/g, `fill="${INK}" stroke="${INK}" stroke-width="0"`)
    .replace(/class="fx-line"/g, `stroke="${INK}"`)
    .replace(/class="fx-mouth"/g, `fill="none" stroke="${INK}"`)
    .replace(/class="fx-arm"/g, `fill="none" stroke="${FOX_FILL.fur}" stroke-width="10"`)
    .replace(/class="fx-paws"/g, `fill="${FOX_FILL.dark}"`)
    .replace(/class="fx-wave"/g, `fill="none" stroke="${C.teal}"`)
    .replace(/class="fx-dot"/g, `fill="${C.paper}"`)
    .replace(/class="fx-star"/g, `fill="${C.amber}"`);
  const scarf = path("M40 84q20 10 40 0v9q-20 10-40 0z", C.amber) + path("M70 88h10l3 20H70z", C.amber);
  const k = height / 124;
  return shade(0, 0, 36 * k * 1.1) + at(-60 * k, -118 * k, inner + scarf, k);
}
/** Anyone in the cast. `sizeOf` is how tall they stand, so a scene can keep heads inside the picture. */
export const figure = (who, pose, opts) => (who === "tilo" ? foxArt(pose, opts?.age === "k-1" ? 112 : 104) : person(who, pose, opts));
export const heightOf = (who, age) => {
  if (who === "tilo") return 110;
  const [r, b, l] = BUILD[PEOPLE[who].adult ? "adult" : age] || BUILD["4-5"];
  return 2 * r + b + (PEOPLE[who].chair ? 34 : l);
};
