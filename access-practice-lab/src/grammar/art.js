// Scenes for the grammar activities. A short picture code such as "o:👧📖🌳" becomes one drawn scene: the first letter is
// the place, people and animals take the action that follows them, weather goes in the sky, and "➡️" makes a two-part strip.
import * as K from "../art/kit.js";
import { hatOn, THINGS } from "./art-things.js";
import { parsePicture } from "./model.js";

const { P, circle, ellipse, light, line, path, poly, rect, rrect, shade, SKIN, stroke, tr } = K;
const W = 320;
const H = 200;
const FLOOR = 172;

// ── people ─────────────────────────────────────────────────────────────────
const girl = { skin: SKIN[3], hair: "#2a1d17", hairStyle: "puffs", top: P.gold, bottom: P.teal, skirt: true, sleeve: "short" };
const boy = { skin: SKIN[1], hair: "#4a2f20", hairStyle: "short", top: P.coral, bottom: P.navy, sleeve: "short" };
const kidC = { skin: SKIN[4], hair: "#1b1b22", hairStyle: "curly", top: P.green, bottom: "#3e4a5c", sleeve: "short" };
const woman = { age: "adult", skin: SKIN[2], hair: "#2a1d17", hairStyle: "long", top: P.teal, bottom: P.navy };
const man = { age: "adult", skin: SKIN[4], hair: "#1b1b22", hairStyle: "short", top: P.blue, bottom: "#3e4a5c", beard: true };
const PEOPLE = {
  "👧": girl,
  "👦": boy,
  "🧒": kidC,
  "👩": woman,
  "👨": man,
  "👵": { age: "elder", skin: SKIN[2], hair: "#dcd8d0", hairStyle: "bun", top: "#8a5a6a", bottom: "#4e5d6c", skirt: true, glasses: true },
  "👴": { age: "elder", skin: SKIN[2], hair: "#dcd8d0", hairStyle: "bald", top: "#6f8f6a", bottom: "#4e5d6c", glasses: true, beard: "#dcd8d0" },
  "🧑": { ...kidC, age: "adult", top: P.orange },
  "🧍": { ...woman, top: P.coral, hairStyle: "short" },
  "🙋": { ...girl, pose: "reach" },
  "🤴": { ...man, top: P.gold },
  "🧑‍🚒": { ...man, beard: false, coat: "#3b3f45", hairStyle: "cap", hair: P.red, apron: null },
  "🧑‍🎨": { ...girl, age: "adult", apron: P.ivory, skirt: false },
  "👩‍🍳": { ...woman, coat: P.white, hairStyle: "bun" },
  "🤵": { ...man, beard: false, coat: P.ink },
  "👩‍⚕️": { ...woman, coat: P.white, hairStyle: "bun" },
  "👷": { ...man, hairStyle: "cap", hair: P.gold, top: P.orange },
  "⛹️": { ...boy, top: P.blue, bottom: P.white, pose: "cheer" },
  "🧑‍🎓": { ...kidC, pose: "stand" },
};
const GROUPS = { "👫": ["👧", "👦"], "👥": ["🧑", "🧍"] };

const note = (x, y) => circle(x, y, 4.5, P.navy) + stroke(`M${x + 4} ${y} V${y - 18} q8 2 9 9`, P.navy, 2.6);
const zzz = (x, y) => K.text(x, y, "z", { size: 15, fill: P.navy }) + K.text(x + 11, y - 12, "z", { size: 20, fill: P.navy });
const drops = (w, h) => [[-w * 0.4, -h * 0.9], [w * 0.42, -h * 0.75], [-w * 0.5, -h * 0.4], [w * 0.5, -h * 0.35]].map(([x, y]) => path(`M${x} ${y - 9} q7 9 0 13 q-7 -4 0 -13Z`, P.water)).join("");
const speed = (w, h, n) => Array.from({ length: n }, (_, i) => line(-w * 0.5 - 8 - (i % 2) * 8, -h * (0.28 + i * 0.16), -w * 0.5 - 34 - (i % 2) * 8, -h * (0.28 + i * 0.16), "#7d97a6", 3.5)).join("");
const loud = (x, y) => stroke(`M${x} ${y - 10} l13 -7M${x + 3} ${y} h15M${x} ${y + 10} l13 7`, P.coral, 4);
const bubbleOf = (x, y, body) => rrect(x, y - 44, 54, 38, 11, P.white, `stroke="${P.navy}" stroke-width="2"`) + path(`M${x + 6} ${y - 8} L${x - 4} ${y + 6} L${x + 18} ${y - 8}Z`, P.white, `stroke="${P.navy}" stroke-width="2"`) + rect(x + 6, y - 11, 12, 4, P.white) + tr(x + 27, y - 12, body);
const thingAt = (code, s) => tr(0, 0, THINGS[code]().s, s);

/** A person or animal lying down under a cover, for "sleeps". */
function sleeper(look) {
  const b = THINGS["🛏️"]();
  const r = 13;
  return { w: 136, h: 82, s: b.s + circle(-36, -56, r, look.skin) + path(`M-49 -56 A13 13 0 0 1 -23 -58 Q-34 -62 -49 -56Z`, look.hair) + stroke("M-38 -55 q3 3 6 0M-30 -55 q2 3 5 0", P.ink, 1.6) + rrect(-24, -60, 82, 24, 11, light(P.teal, 0.25)) + zzz(-20, -74) };
}
function drawPerson(code, mods) {
  const look = PEOPLE[code];
  const has = (m) => mods.includes(m);
  if (has("💤")) return sleeper(look);
  const adult = look.age && look.age !== "child";
  const h = adult ? 124 : 102;
  const o = { ...look, look: "side" };
  let extra = "";
  let w = adult ? 48 : 46;
  let top = 0;
  const head = -h + h * 0.12;
  if (has("💨") || has("🏃")) ((o.pose = "run"), (extra += speed(40, h, has("⚡") ? 5 : 3)), (w = 92));
  if (has("🚶")) o.pose = "walk";
  if (has("🧣")) ((o.coat = P.navy), (o.scarf = P.gold), (extra += stroke(`M-24 ${-h * 0.62} q-5 5 0 10 q5 5 0 10M27 ${-h * 0.62} q5 5 0 10 q-5 5 0 10`, "#7d97a6", 2.6)));
  if (has("👋")) o.pose = "wave";
  if (has("🕺")) ((o.pose = "cheer"), (top = Math.max(top, 22)), (extra += note(34, -h + 6)));
  if (has("🪑")) {
    const chair = THINGS["🪑"]();
    return { w: 62, h: h * 0.92, s: chair.s + K.person(0, -42, h, { ...o, pose: "sit" }) };
  }
  if (has("📖")) ((o.pose = "read"), (o.item = tr(-2, 6, THINGS["📖"]().s, 0.42)));
  if (has("👈")) o.pose = "point";
  if (has("🫴")) o.pose = "hold";
  if (has("🎵")) ((o.mouth = "open"), (top = Math.max(top, 30)), (extra += note(26, head + 4) + note(44, head - 12)), (w = 110));
  if (has("😢")) ((o.mouth = "flat"), (extra += path(`M${h * 0.085} ${head + 8} q8 12 0 17 q-8 -5 0 -17Z`, P.water)));
  if (has("😭")) ((o.mouth = "open"), (extra += path(`M${h * 0.09} ${head + 6} q6 10 0 14 q-6 -4 0 -14Z`, P.water) + path(`M-2 ${head + 6} q6 10 0 14 q-6 -4 0 -14Z`, P.water) + loud(24, head))) ;
  if (has("😮")) o.mouth = "o";
  if (has("😡")) ((o.mouth = "flat"), (extra += stroke(`M-1 ${head - 3} l8 4M18 ${head - 3} l-7 4`, P.ink, 3.2)));
  if (has("🥱")) ((o.mouth = "open"), (o.pose = "think"));
  if (has("🎉")) o.pose = "cheer";
  if (has("🏊")) {
    const body = K.person(0, h * 0.46, h, { ...o, pose: "cheer", mouth: mods.includes("😨") ? "o" : "smile" });
    return { w: 96, h: h * 0.62, s: `<g>${body}</g>` + path(`M-48 -14 q12 -9 24 0 t24 0 t24 0 t24 0 V${h * 0.5} H-48Z`, P.water) + stroke("M-48 -14 q12 -9 24 0 t24 0 t24 0 t24 0", P.waterLight, 4), swim: true };
  }
  let s = "";
  if (has("⚽")) ((o.pose = "kick"), (extra += tr(48, 0, THINGS["⚽"]().s, 0.7)), (w = 92));
  for (const m of mods.filter((x) => x[0] === "+")) {
    const t = m.slice(1);
    const pet = t in PETS;
    const d = pet ? drawPet(t, []) : THINGS[t]();
    o.pose = "hold";
    extra += tr(pet ? 18 : 26, -h * (pet ? 0.4 : 0.48), d.s, pet ? 0.5 : Math.min(0.6, 40 / Math.max(d.w, d.h * 0.8)));
    w = Math.max(w, 74);
  }
  if (has("☂️")) {
    o.pose = "reach";
    extra = tr(h * 0.17, -h * 0.42, THINGS["☂️"]().s, 0.86) + extra;
    s = K.person(0, 0, h, { ...o, pose: "hold" }) + extra;
    return { w: 92, h: h * 1.3, s };
  }
  s += K.person(0, 0, h, o) + extra;
  if (has("🎩")) s += tr(1, -h + (adult ? 8 : 7), hatOn().s, adult ? 0.62 : 0.66);
  if (has("👑")) s += poly([[-12, -h + 4], [-14, -h - 13], [-5, -h - 5], [0, -h - 17], [6, -h - 5], [14, -h - 13], [12, -h + 4]], P.gold);
  if (has("❄️")) s += path(`M-15 ${-h + 6} Q0 ${-h - 10} 15 ${-h + 6}Z`, P.white) + path(`M-16 ${-h * 0.7} q8 -9 16 -3 q8 -6 16 3Z`, P.white) + [[-20, -60], [22, -44], [-8, -50], [12, -30]].map(([x, y]) => circle(x, y, 5, P.white)).join("");
  const about = mods.find((m) => m[0] === "~" || m[0] === "=");
  const ask = has("❔") ? "?" : has("❕") ? "!" : "";
  if (ask) ((s += bubbleOf(20, -h + 8, K.text(0, -5, ask, { size: 32, fill: ask === "?" ? P.navy : P.coral }))), (w = 136), (top = 40));
  if (about) {
    const t = THINGS[about.slice(1)]();
    const k = Math.min(62 / t.w, 46 / t.h);
    s += (about[0] === "~" ? ellipse(62, -h - 22, 44, 34, P.white, `stroke="${P.navy}" stroke-width="2"`) + circle(24, -h + 8, 6, P.white, `stroke="${P.navy}" stroke-width="2"`) + circle(16, -h + 18, 3.5, P.white, `stroke="${P.navy}" stroke-width="2"`) : "") + tr(62, -h - 2, t.s, k);
    w = 170;
    top = 58;
  }
  if (has("💬")) ((top = 40), (s += bubbleOf(20, -h + 8, stroke("M-16 -18 H16M-16 -9 H8", P.navy, 3))), (w = 136));
  if (has("💦")) s += drops(40, h);
  return { w, h: h + (has("🎩") ? 22 : top), s };
}

// ── animals ────────────────────────────────────────────────────────────────
const eye = (x, y, r = 2) => circle(x, y, r, P.ink);
const legs = (xs, h, c, w = 6) => xs.map((x) => line(x, -h, x, 0, c, w)).join("");
const curled = (c, ears) => ({ w: 78, h: 60, s: ellipse(0, -15, 34, 16, c) + stroke("M30 -12 Q44 -2 18 -1", shade(c, 0.15), 7) + circle(-20, -15, 14, light(c, 0.08)) + ears(shade(c, 0.22)) + stroke("M-27 -15 q3 3 6 0M-17 -15 q3 3 6 0", P.ink, 1.8) + zzz(-4, -38) });
const big = (c, o = {}) => {
  const d = shade(c, 0.2);
  return { w: 98, h: 72, s: K.contact(0, 0, 38, 6) + legs([-24, -14, 14, 24], 26, d, 8) + ellipse(0, -36, 34, 18, c) + (o.spots ? ellipse(-10, -40, 10, 7, o.spots) + ellipse(12, -32, 8, 6, o.spots) : "") + stroke("M-33 -40 q-10 6 -8 20", d, 4) + ellipse(38, -50, 12, 11, o.face || c) + ellipse(45, -45, 8, 6, o.nose || light(c, 0.3)) + eye(38, -53) + (o.ears || ellipse(28, -60, 7, 3.6, d)) + (o.more || "") };
};
const PETS = {
  "🐶": () => ({ w: 98, h: 58, s: K.dog(0, 0, 1) }),
  "🐱": () => ({ w: 60, h: 62, s: K.cat(0, 0, 1) }),
  "🐦": () => ({ w: 44, h: 36, s: K.bird(0, -20, 1.8) }),
  "🦆": () => ({ w: 52, h: 34, s: K.duck(0, -13, 1.5) }),
  "🪿": () => ({ w: 54, h: 62, s: legs([-4, 6], 12, P.orange, 3) + ellipse(0, -20, 24, 13, "#e9e4da") + path("M-24 -22 L-34 -32 L-16 -30Z", "#cfc8ba") + stroke("M16 -24 Q24 -38 20 -52", "#e9e4da", 8) + circle(21, -54, 7, "#e9e4da") + poly([[26, -57], [38, -53], [26, -50]], P.orange) + eye(22, -56, 1.6) }),
  "🐸": () => ({ w: 52, h: 38, s: ellipse(0, -14, 22, 14, P.green) + ellipse(-18, -5, 10, 5, shade(P.green, 0.15)) + ellipse(18, -5, 10, 5, shade(P.green, 0.15)) + circle(-9, -29, 7, P.green) + circle(9, -29, 7, P.green) + circle(-9, -30, 4, P.white) + circle(9, -30, 4, P.white) + eye(-8, -30) + eye(10, -30) + stroke("M-10 -14 q10 8 20 0", P.leafDark, 2) }),
  "🐭": () => ({ w: 48, h: 30, s: stroke("M-18 -8 q-16 2 -18 -10", "#b48a8a", 2.6) + ellipse(-2, -11, 18, 11, "#9a9fa6") + ellipse(14, -13, 10, 8, "#9a9fa6") + circle(8, -23, 6.5, "#c9b3b3", 'stroke="#9a9fa6" stroke-width="3"') + eye(17, -15, 1.7) + circle(24, -12, 2, P.coral) }),
  "🐄": () => big("#f4efe6", { spots: P.barkDark, nose: "#e8b7a6", more: stroke("M32 -62 q-2 -8 -6 -9M42 -62 q2 -8 6 -9", P.stoneDark, 3.4) }),
  "🐑": () => ({ w: 76, h: 58, s: legs([-18, -8, 10, 18], 18, P.ink, 5) + [[-20, -30], [-6, -38], [10, -36], [20, -28], [-10, -22], [8, -22], [0, -30]].map(([x, y]) => circle(x, y, 13, "#f7f3ea")).join("") + ellipse(34, -36, 9, 11, P.ink) + circle(36, -39, 1.8, P.white) + circle(30, -47, 7, "#f7f3ea") }),
  "🐺": () => ({ w: 70, h: 74, s: K.contact(0, 0, 26, 5) + path("M-22 0 Q-26 -34 -4 -42 L16 -34 14 0Z", "#7c8791") + stroke("M-20 -4 Q-40 -4 -36 -24", "#69747e", 9) + path("M-4 -38 L10 -56 26 -74 30 -66 24 -50 14 -32Z", "#7c8791") + poly([[4, -54], [-6, -62], [10, -62]], "#5d6770") + eye(17, -59, 1.8) + path("M0 0 L2 -26 12 -26 12 0Z", "#a5aeb6"), }),
  "🦊": () => ({ ...big("#d9722e", { nose: P.white, ears: poly([[28, -58], [30, -74], [38, -61]], "#b95a1f") + poly([[38, -61], [46, -73], [48, -57]], "#b95a1f"), more: stroke("M-33 -38 Q-58 -44 -54 -20", "#d9722e", 13) + circle(-54, -19, 6, P.white) + circle(52, -46, 3, P.ink) }), w: 124 }),
  "🐻": () => big("#7a5236", { ears: circle(30, -62, 5, "#5a3b26") + circle(44, -62, 5, "#5a3b26"), more: circle(51, -47, 3, P.ink) }),
  "🦉": () => ({ w: 46, h: 62, s: ellipse(0, -28, 20, 27, "#8a6240") + ellipse(0, -20, 12, 17, "#d8bb8d") + circle(-8, -42, 9, P.ivory) + circle(8, -42, 9, P.ivory) + eye(-8, -42, 4) + eye(8, -42, 4) + poly([[-4, -36], [4, -36], [0, -29]], P.gold) + poly([[-18, -48], [-16, -62], [-6, -52]], "#6f4c2f") + poly([[18, -48], [16, -62], [6, -52]], "#6f4c2f") }),
  "🐢": () => ({ w: 72, h: 36, s: ellipse(-18, -4, 8, 5, "#7fa05a") + ellipse(16, -4, 8, 5, "#7fa05a") + circle(32, -16, 9, "#7fa05a") + eye(35, -18) + path("M-28 -8 Q-26 -36 0 -36 Q26 -36 26 -8Z", "#4f7a45") + stroke("M-14 -10 L-8 -33M10 -10 L6 -34M-25 -20 H24", "#3c5f35", 2.4) }),
  "🐌": () => ({ w: 64, h: 38, s: path("M-28 0 Q-30 -9 -10 -9 H20 Q20 -24 28 -24 Q36 -22 33 -8 Q30 0 18 0Z", "#d8b98a") + stroke("M27 -22 l-3 -10M31 -22 l3 -10", "#b89a6c", 2.4) + circle(-3, -20, 17, "#a8703f") + stroke("M-3 -20 q6 -7 9 1 q0 10 -11 9 q-10 -4 -7 -15 q7 -11 18 -5", "#6b452b", 3) + eye(30, -17, 1.6) }),
  "🐒": () => ({ w: 60, h: 74, s: stroke("M-16 -10 Q-40 -10 -34 -34", P.bark, 5) + ellipse(0, -20, 18, 21, P.bark) + ellipse(2, -17, 10, 13, "#d8ae7e") + circle(4, -52, 16, P.bark) + circle(-12, -52, 6, "#d8ae7e") + circle(20, -52, 6, "#d8ae7e") + ellipse(5, -48, 11, 10, "#d8ae7e") + eye(1, -52) + eye(10, -52) + stroke("M1 -44 q4 4 9 0", P.barkDark, 2) + ellipse(-9, -2, 9, 4, P.barkDark) + ellipse(12, -2, 9, 4, P.barkDark) }),
  "🐐": () => big("#efe9dd", { nose: "#e0d4bf", more: stroke("M34 -60 q-6 -14 -16 -12M42 -61 q0 -14 -8 -18", "#8f7a5c", 4) + path("M40 -40 l6 14 l5 -13Z", "#d8cdb8") }),
  "🦇": () => ({ w: 90, h: 46, s: path("M0 -22 Q-14 -46 -44 -34 Q-34 -26 -36 -12 Q-26 -20 -18 -8 Q-10 -16 0 -4 Q10 -16 18 -8 Q26 -20 36 -12 Q34 -26 44 -34 Q14 -46 0 -22Z", "#4a4450") + circle(0, -24, 10, "#5b5462") + poly([[-9, -29], [-7, -42], [-1, -33]], "#5b5462") + poly([[9, -29], [7, -42], [1, -33]], "#5b5462") + circle(-3, -25, 1.8, P.white) + circle(4, -25, 1.8, P.white) }),
  "🐿️": () => ({ w: 56, h: 54, s: path("M-10 -4 Q-34 -10 -28 -38 Q-18 -56 -8 -40 Q-18 -30 -6 -18Z", "#c2743a") + ellipse(4, -16, 13, 16, "#a85f2c") + circle(12, -36, 10, "#a85f2c") + poly([[6, -43], [7, -53], [13, -46]], "#a85f2c") + eye(15, -38) + ellipse(6, -13, 6, 9, "#ecd3b0") }),
  "🐝": () => ({ w: 40, h: 60, s: tr(0, -38, ellipse(-5, -12, 8, 10, "#dcecf2") + ellipse(6, -12, 8, 10, "#dcecf2") + ellipse(0, 0, 15, 10, P.gold) + rect(-6, -9, 4, 18, P.ink) + rect(3, -10, 4, 20, P.ink) + circle(15, -1, 6, P.ink)) }),
  "🐜": () => ({ w: 44, h: 22, s: stroke("M-8 -8 L-16 0M0 -8 L-2 0M8 -8 L14 0M16 -14 q6 -8 10 -6", P.ink, 2) + ellipse(-12, -11, 10, 7, "#4b2f22") + circle(1, -10, 5, "#4b2f22") + circle(12, -12, 7, "#4b2f22") }),
  "🐧": () => ({ w: 42, h: 62, s: ellipse(0, -28, 19, 28, P.ink) + ellipse(2, -24, 13, 22, P.white) + circle(0, -50, 12, P.ink) + eye(-1, -51, 0) + circle(5, -52, 2, P.white) + poly([[10, -51], [21, -47], [10, -45]], P.orange) + ellipse(-7, -1, 8, 4, P.orange) + ellipse(9, -1, 8, 4, P.orange) }),
  "🐋": () => ({ w: 150, h: 70, s: path("M-60 -18 Q-40 -60 20 -56 Q70 -50 72 -22 Q66 0 10 0 Q-40 0 -60 -18Z", "#4d7f9c") + path("M-56 -20 Q-74 -34 -84 -52 Q-68 -50 -60 -40 Q-58 -52 -48 -58 Q-44 -40 -50 -26Z", "#4d7f9c") + path("M72 -22 Q66 0 10 0 Q-10 0 -26 -5 Q30 -2 72 -22Z", "#d7e6ee") + eye(50, -28, 3) }),
  "🦈": () => ({ w: 100, h: 46, s: path("M-44 -18 Q0 -42 46 -14 Q10 4 -44 -18Z", "#7d8c98") + poly([[-4, -28], [4, -46], [16, -27]], "#6b7a86") + poly([[-40, -18], [-54, -34], [-50, -6]], "#6b7a86") + eye(32, -18, 2.4) }),
  "👶": () => ({ w: 58, h: 56, s: ellipse(0, -14, 24, 15, "#f0d27a") + ellipse(-18, -4, 10, 6, SKIN[2]) + ellipse(18, -4, 10, 6, SKIN[2]) + circle(0, -38, 18, SKIN[2]) + stroke("M0 -56 q6 -6 8 0", "#4a2f20", 3) + eye(-6, -38) + eye(7, -38) + circle(-11, -32, 3, P.coralLight, 'opacity=".5"') + circle(12, -32, 3, P.coralLight, 'opacity=".5"') }),
};
const EARS = { "🐱": (d) => poly([[-31, -23], [-30, -37], [-21, -27]], d) + poly([[-18, -27], [-11, -37], [-9, -23]], d), "🐶": (d) => ellipse(-31, -14, 5, 10, d) };
const CURL = { "🐱": "#e8954a", "🐶": "#a8703f" };
/** Where the face is, for a mouth, a tear or a hat. */
const FACE = { "🐶": [33, -44, -56], "🐱": [9, -42, -54], "👶": [0, -36, -55], "🐺": [26, -68, -70], "🐒": [5, -50, -66], "🐦": [12, -29, -38], "🦊": [40, -50, -66] };

function drawPet(code, mods) {
  const has = (m) => mods.includes(m);
  if (has("💤") && code === "👶") return { w: 62, h: 66, s: PETS["👶"]().s + rect(-12, -42, 24, 8, SKIN[2]) + stroke("M-10 -38 q4 4 8 0M3 -38 q4 4 8 0", P.ink, 2) + zzz(12, -56) };
  if (has("💤") && CURL[code]) return curled(CURL[code], EARS[code]);
  let { w, h, s } = code === "🐶" && (has("💨") || has("🏃")) ? { w: 98, h: 58, s: K.dog(0, 0, 1, { pose: "run" }) } : PETS[code]();
  if (code === "🐦" && has("🕊️")) s = tr(0, 0, K.bird(0, -20, 1.8) + path("M-6 -24 Q-22 -46 -2 -42 Q6 -34 4 -22Z", shade(P.coral, 0.15)));
  const [fx, fy, top] = FACE[code] || [w * 0.3, -h * 0.75, -h];
  if (has("💤")) s += zzz(fx + 8, fy - 16);
  if (has("💨") || has("🏃")) ((s += speed(w, h, 3)), (w += 44));
  if (has("🎵")) ((s += note(fx + 18, fy - 8) + note(fx + 36, fy - 22)), (h += 34), (w += 60));
  if (has("📢")) ((s += loud(fx + 20, fy)), (w += 36));
  if (has("😀")) s += stroke(`M${fx - 2} ${fy + 8} q7 8 14 0`, P.ink, 2.4) + path(`M${fx + 16} ${fy - 22} l3 6 l6 1 l-5 4 l1 6 l-5 -3 l-5 3 l1 -6 l-5 -4 l6 -1Z`, P.gold);
  if (has("😊")) s += stroke(`M${fx - 7} ${fy + 8} q7 8 14 0`, P.ink, 2.4);
  if (has("😢")) s += path(`M${fx + 1} ${fy + 2} q6 10 0 14 q-6 -4 0 -14Z`, P.water) + path(`M${fx - 9} ${fy + 2} q6 10 0 14 q-6 -4 0 -14Z`, P.water);
  if (has("😭")) ((s += ellipse(fx, fy + 7, 6, 7, "#7a2f2a") + path(`M${fx - 12} ${fy + 4} q5 9 0 12 q-5 -3 0 -12ZM${fx + 13} ${fy + 4} q5 9 0 12 q-5 -3 0 -12Z`, P.water) + loud(fx + 24, fy)), (w += 34));
  if (has("😡")) s += stroke(`M${fx - 8} ${fy - 8} l7 4M${fx + 9} ${fy - 8} l-7 4`, P.ink, 2.6);
  if (has("💦")) s += drops(w, h) + ellipse(0, 0, w * 0.5, 5, P.water, 'opacity=".5"');
  if (has("🎩")) ((s += tr(fx - 2, top + 4, hatOn().s, 0.62)), (h += 18));
  if (has("🧼")) s += [[-14, -40], [-4, -22], [10, -12], [-20, -16], [4, -34]].map(([x, y]) => circle(x, y, 7, "#ffffff", 'opacity=".9" stroke="#9cc4d6" stroke-width="1.5"')).join("");
  if (has("+🍌")) s += tr(26, -24, THINGS["🍌"]().s, 0.6);
  if (has("💬")) ((s += bubbleOf(fx + 8, fy - 14, stroke("M-16 -18 H16M-16 -9 H8", P.navy, 3))), (h += 44), (w += 80));
  if (has("🍽️")) ((s += tr(w * 0.5 + 18, 0, THINGS["🥣"]().s, 0.6)), (w += 50));
  return { w, h, s };
}

// ── layout ─────────────────────────────────────────────────────────────────
const SKY = new Set(["☀️", "🌧️", "🌨️", "☁️", "🌙", "🌕", "🌈", "✨"]);
const MODS = new Set(["💨", "🏃", "💤", "🎵", "👋", "😀", "😊", "😢", "😭", "😡", "😮", "🕺", "🎉", "👀", "💬", "💦", "🏊", "📢", "😨", "🥱", "🧼", "⚡", "🚶", "⬆️", "🧣", "❔", "❕", "👈", "👑", "❄️", "🫴", "🕊️"]);
/** Things a person holds or wears when they come right after that person. */
const HELD = new Set(["📖", "🎩", "☂️", "⚽", "🪑"]);
const isActor = (t) => t in PEOPLE || t in PETS;

function figures(row) {
  const out = [];
  let carry = "";
  // "🐶🐶💨" means both dogs run, so an action reaches back over a group of the same kind.
  const give = (m) => {
    const last = out.at(-1);
    const before = last.mods.length;
    for (let i = out.length - 1; i >= 0 && out[i].t === last.t && (out[i] === last || (out[i].mods.length < before + 1 && !last.single)); i -= 1) if (!out[i].mods.includes(m)) out[i].mods.push(m);
  };
  for (const x of row) {
    const t = x.t;
    const last = out.at(-1);
    if (x.tag) last && !last.name ? (last.name = t) : out.push({ tag: t, mods: [] });
    else if (last?.actor && t === "🤲") carry = "+";
    else if (last?.person && t === "💭") carry = "~";
    else if (carry) (last.mods.push(`${carry}${t}`), (carry = ""));
    else if (last?.actor && (MODS.has(t) || (HELD.has(t) && last.person))) give(t);
    else if (last?.actor && t === "🎩") last.mods.push(t);
    else if (GROUPS[t]) GROUPS[t].forEach((g) => out.push({ t: g, actor: true, person: true, mods: [] }));
    else out.push({ t, actor: isActor(t), person: t in PEOPLE, mods: [] });
  }
  return out.map((f) => {
    const d = f.tag ? { w: 60, h: 24, s: K.tag(0, -12, f.tag, { size: 15 }) } : f.person ? drawPerson(f.t, f.mods) : f.actor ? drawPet(f.t, f.mods) : THINGS[f.t]?.();
    if (!d) throw new Error(`no drawing for ${f.t}`);
    if (f.mods.includes("⬆️")) Object.assign(d, { h: d.h + 30, s: K.contact(0, 0, d.w * 0.3) + tr(0, -28, d.s) + stroke(`M${-d.w * 0.3} -18 v12M0 -18 v12M${d.w * 0.3} -18 v12`, "#7d97a6", 3.5) });
    return f.name ? { ...d, w: Math.max(d.w, f.name.length * 10 + 26), h: d.h + 26, s: d.s + K.tag(0, -d.h - 14, f.name, { size: 15 }) } : d;
  });
}
function backdrop(bg, w, sky) {
  const wet = sky.includes("🌧️");
  const snow = sky.includes("🌨️");
  const night = bg === "n" || sky.includes("🌙") || sky.includes("🌕");
  let s = "";
  if (bg === "p") s += rect(0, 0, w, H, "#f8f4ea") + rect(0, FLOOR - 8, w, H, "#ebe2cf");
  else if (bg === "r" || bg === "s") {
    s += rect(0, 0, w, H, bg === "r" ? "#f4e8d4" : "#e6eff0") + rect(0, FLOOR - 16, w, H, bg === "r" ? "#d3ac7c" : "#c9b898") + rect(0, FLOOR - 19, w, 4, P.white);
    if (bg === "s" && w > 200) s += rrect(96, 18, 128, 58, 4, P.woodDark) + rrect(101, 23, 118, 48, 2, "#2f5d50") + K.text(160, 53, "A B C", { size: 20, fill: "#e9f2ec" });
    if (bg === "r" && (wet || sky.length)) s += tr(w - 46, 98, rrect(-32, -82, 64, 70, 4, P.white) + rect(-27, -77, 54, 60, wet ? "#8fa6b5" : "#bfe0ee") + (wet ? stroke("M-18 -70 l-4 12M-4 -66 l-4 12M10 -72 l-4 12M18 -52 l-4 12M-12 -44 l-4 12M4 -42 l-4 12", "#eef6fa", 2.4) : circle(12, -62, 8, P.gold)) + rect(-2, -77, 4, 60, P.white));
    return s;
  } else {
    const top = night ? "#1d3b5a" : wet ? "#9fb2bf" : snow ? "#c9d7df" : "#a9d6ea";
    const low = night ? "#41698a" : wet ? "#cdd8dd" : snow ? "#e9eff2" : "#e4f3f5";
    s += rect(0, 0, w, 70, top) + rect(0, 70, w, 60, K.mix(top, low, 0.5)) + rect(0, 115, w, 90, low);
    if (bg === "w") s += rect(0, FLOOR - 26, w, 60, night ? P.waterDark : P.water) + stroke(`M0 ${FLOOR - 8} q14 -7 28 0 ${"t28 0 ".repeat(Math.ceil(w / 28))}`, P.waterLight, 2.5);
    else {
      const g = night ? "#2f5a4a" : snow ? "#f4f8fa" : P.grass;
      s += ellipse(w * 0.2, FLOOR - 14, w * 0.5, 34, snow ? "#e3ebef" : K.haze(g, night ? 0.1 : 0.35)) + ellipse(w * 0.85, FLOOR - 12, w * 0.45, 26, snow ? "#dbe5ea" : K.haze(g, night ? 0.05 : 0.25)) + rect(0, FLOOR - 14, w, 50, g);
    }
  }
  if (night) s += [[30, 22], [86, 44], [150, 18], [214, 40], [262, 16], [120, 66], [290, 62]].filter(([x]) => x < w - 8).map(([x, y]) => circle(x, y, 2.4, "#fdf3cf")).join("");
  if (sky.includes("🌕")) s += circle(w - 42, 38, 22, "#fbf0c8") + circle(w - 49, 33, 4, "#ecdda6") + circle(w - 36, 45, 5, "#ecdda6");
  if (sky.includes("🌙")) s += path(`M${w - 40} 18 a20 20 0 1 0 16 32 a16 16 0 0 1 -16 -32Z`, "#fbf0c8");
  if (sky.includes("☀️")) s += circle(w - 40, 36, 19, P.gold) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a} ${w - 40} 36)">${line(w - 40, 9, w - 40, 1, P.gold, 4)}</g>`).join("");
  if (sky.includes("🌈")) s += [[P.coral, 92], [P.gold, 82], [P.green, 72], [P.blue, 62]].map(([c, r]) => `<circle cx="${w / 2}" cy="150" r="${r * (w / 220)}" fill="none" stroke="${c}" stroke-width="9" opacity=".75"/>`).join("") + (bg === "p" ? "" : rect(0, FLOOR - 14, w, 50, P.grass));
  const cloud = (x, c) => circle(x, 30, 15, c) + circle(x + 18, 24, 19, c) + circle(x + 38, 31, 14, c) + rrect(x - 12, 29, 62, 16, 8, c);
  if (wet || snow || sky.includes("☁️")) s += cloud(34, night ? "#6f8798" : "#eef3f5") + (w > 200 ? cloud(190, night ? "#6f8798" : "#eef3f5") : "");
  return s;
}
/** Rain and snow fall in front of everything outdoors. */
function weather(bg, w, sky) {
  if (bg === "r" || bg === "s") return "";
  const spots = Array.from({ length: Math.round(w / 9) }, (_, i) => [((i * 0.7549) % 1) * w, 50 + ((i * 0.5698) % 1) * 118]);
  if (sky.includes("🌧️")) return spots.map(([x, y]) => line(+x.toFixed(1), +y.toFixed(1), x - 4, y + 13, "#4c86a8", 2.6, 'opacity=".75"')).join("");
  if (sky.includes("🌨️")) return spots.map(([x, y], i) => circle(x, y, 2.6 + (i % 3), P.white, `stroke="#a9bfcb" stroke-width="1"`)).join("");
  return "";
}
function panel(bg, rows, w) {
  const sky = rows.flat().filter((x) => SKY.has(x.t)).map((x) => x.t);
  const drawn = rows.map((r) => figures(r.filter((x) => !SKY.has(x.t)))).filter((r) => r.length);
  const GAP = 10;
  const widths = drawn.map((r) => r.reduce((n, d) => n + d.w, 0) + GAP * (r.length - 1));
  const restAt = (r) => (r ? Math.max(...r.map((d) => d.top ?? d.h)) : 0);
  // Rows are stacked: the last one stands on the ground and each one above rests on it. An arch or an umbrella covers it.
  const lift = drawn.map((_, i) => drawn.slice(i + 1).reduce((n, r) => n + restAt(r), 0));
  const overs = drawn.map((r) => r.some((d) => d.over));
  const tall = Math.max(1, ...drawn.map((r, i) => (overs[i] ? Math.max(...r.map((d) => d.h)) : lift[i] + Math.max(...r.map((d) => d.h)))));
  const s = Math.min(drawn.length === 1 && drawn[0].length < 3 ? 1.8 : 1.35, (w - 20) / Math.max(1, ...widths), (FLOOR - 14) / tall);
  let body = "";
  const order = drawn.map((_, i) => i).sort((a, b) => overs[b] - overs[a] || b - a);
  order.forEach((i) => {
    const r = drawn[i];
    let x = -widths[i] / 2;
    for (const d of r) {
      const up = overs[i] ? 0 : r.some((z) => z.sky) ? Math.max(lift[i], 70) : lift[i];
      body += tr(x + d.w / 2, -up, d.s);
      x += d.w + GAP;
    }
  });
  return backdrop(bg, w, sky) + tr(w / 2, FLOOR, body, s) + weather(bg, w, sky);
}

const cache = new Map();
/** The drawing for one picture code, as an SVG string. It is decorative: the button around it carries the words. */
export function sceneSVG(code) {
  if (cache.has(code)) return cache.get(code);
  const [, bg, body] = code.match(/^([a-z]):(.*)$/s);
  const arrow = body.includes("➡️");
  const parts = body.split(/➡️|\+/u);
  const pw = (W - (parts.length - 1) * 12) / parts.length;
  const inner = K.noDefs(() =>
    parts
      .map((part, i) => {
        const at = part.match(/^([a-z]):(.*)$/s);
        const pic = parsePicture(at ? part : `${bg}:${part}`);
        return `<svg x="${(i * (pw + 12)).toFixed(1)}" y="0" width="${pw.toFixed(1)}" height="${H}" viewBox="0 0 ${pw.toFixed(1)} ${H}" overflow="hidden">${panel(pic.bg, pic.rows, pw)}</svg>`;
      })
      .join(""),
  );
  const marks = arrow ? parts.slice(1).map((_, i) => tr((i + 1) * (pw + 12) - 6, 100, circle(0, 0, 17, P.navy) + stroke("M-7 0 H7M1 -6 L7 0 L1 6", P.white, 3.4))).join("") : "";
  const out = `<svg class="gp-art" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${rect(0, 0, W, H, P.white)}${inner}${marks}</svg>`;
  cache.set(code, out);
  return out;
}
