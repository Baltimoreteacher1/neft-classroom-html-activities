import {
  circle,
  cloud,
  contact,
  ellipse,
  g,
  ground,
  haze,
  hills,
  light,
  P,
  path,
  rng,
  shade,
  sky,
  stroke,
  tr,
  tree,
  tuft,
  vgrad,
} from "../../../access-practice-lab/src/art/kit.js";
import { rock } from "../lib/a.mjs";

// Late fall in the woods, the first cold day. Three animals each get ready in their own way: a black bear walks
// toward a den under a rocky bank, a gray squirrel buries an acorn beside an oak, and a line of geese flies across
// the sky. The picture shows the animals getting ready; it does not explain how each way helps them.

/** A black bear walking on all fours, facing left. (x, y) = ground under its middle. */
const bear = (x, y, s = 1) => {
  const c = "#3a302b";
  const d = shade(c, 0.25);
  const l = light(c, 0.18);
  let b = contact(0, 0, 70, 9, 0.25);
  // far legs
  b +=
    path("M-38 -30 C-42 -16 -44 -8 -42 -2 H-28 C-28 -12 -26 -20 -24 -28Z", d) +
    path("M26 -30 C28 -18 30 -8 30 -2 H44 C44 -12 42 -22 40 -30Z", d);
  // body
  b += path(
    "M-52 -46 C-50 -76 -10 -86 22 -80 C50 -76 64 -58 58 -36 C54 -22 30 -18 0 -20 C-28 -20 -54 -24 -52 -46Z",
    c,
  );
  b += path("M-40 -70 C-14 -84 24 -84 44 -70 C20 -76 -10 -76 -40 -64Z", l, 'opacity=".5"');
  // near legs
  b += path(
    "M-48 -40 C-50 -24 -52 -10 -52 -2 Q-52 2 -46 2 H-34 Q-30 2 -32 -4 C-32 -14 -30 -24 -26 -32Z",
    c,
  );
  b += path("M32 -38 C36 -24 36 -12 36 -2 Q36 2 42 2 H52 Q56 2 55 -4 C54 -18 56 -30 56 -42Z", c);
  b += stroke("M-50 0 h3M-45 0 h3M-40 0 h3M38 0 h3M43 0 h3M48 0 h3", "#8a7a66", 1.4);
  // head
  b += path(
    "M-48 -56 C-62 -70 -84 -66 -92 -54 C-96 -46 -92 -38 -80 -38 C-68 -36 -52 -40 -46 -46Z",
    c,
  );
  b += ellipse(-90, -47, 10, 8, "#8a6a52") + ellipse(-97, -50, 4, 3, "#1b1b22");
  b += circle(-74, -56, 2.4, "#f6efe2") + circle(-74, -56, 1.4, "#1b1b22");
  b += circle(-62, -68, 7, c) + circle(-62, -68, 3.4, "#6b5545");
  return tr(x, y, b, s);
};

/** The den: a dark opening under a rocky bank with roots hanging over it. */
const den = (x, y) => {
  let b = path(
    `M${x - 150} ${y} C${x - 140} ${y - 90} ${x - 20} ${y - 130} ${x + 120} ${y - 110} C${x + 170} ${y - 100} ${x + 190} ${y - 60} ${x + 190} ${y}Z`,
    vgrad([
      [0, "#9b8a74"],
      [1, "#7d6c58"],
    ]),
  );
  b += path(
    `M${x - 140} ${y - 40} C${x - 100} ${y - 100} ${x} ${y - 120} ${x + 110} ${y - 104}`,
    "none",
    'stroke="#b9a88f" stroke-width="5" opacity=".5"',
  );
  b += path(`M${x - 30} ${y} C${x - 34} ${y - 60} ${x + 50} ${y - 66} ${x + 54} ${y}Z`, "#2a2320");
  b += path(`M${x - 22} ${y} C${x - 24} ${y - 48} ${x + 40} ${y - 54} ${x + 44} ${y}Z`, "#1a1614");
  b += stroke(
    `M${x - 6} ${y - 58} q-4 14 2 26M${x + 18} ${y - 62} q4 16 -2 30M${x + 36} ${y - 56} q2 10 -4 18`,
    P.barkDark,
    2.2,
  );
  b +=
    rock(x - 70, y - 4, 46, 22, "#a89a86") +
    rock(x + 96, y - 2, 56, 26, "#a39480") +
    rock(x + 140, y - 60, 40, 18, "#b3a590");
  return g(b);
};

/** A gray squirrel on its hind legs, tucking an acorn into a small hole. Facing right. */
const squirrel = (x, y, s = 1) => {
  const c = "#8d8f93";
  const d = shade(c, 0.25);
  let b = contact(4, 0, 22, 4, 0.25);
  b += path(
    "M-10 -10 C-40 -10 -44 -50 -26 -66 C-14 -76 -4 -64 -14 -54 C-24 -44 -22 -24 -8 -20Z",
    light(c, 0.1),
  );
  b += path(
    "M-20 -60 C-30 -50 -30 -30 -16 -22",
    "none",
    `stroke="${light(c, 0.4)}" stroke-width="3" opacity=".6"`,
  );
  b += ellipse(2, -20, 14, 18, c) + ellipse(6, -16, 8, 11, "#e8e2d8");
  b += ellipse(0, -2, 10, 4, d);
  b += circle(10, -40, 10, c) + path("M6 -50 l2 -9 l5 8Z", c) + ellipse(19, -37, 4, 3, d);
  b += circle(13, -42, 1.8, "#1b1b22") + circle(12.4, -42.6, 0.6, "#ffffff");
  b += stroke("M8 -26 Q18 -18 22 -8", d, 4);
  // acorn in its paws, held over the hole
  b += ellipse(24, -6, 4, 5, "#a8703f") + path("M19 -9 q5 -6 10 0Z", "#6b452b");
  return tr(x, y, b, s);
};

/** Fallen leaves scattered over the ground. */
const leaves = () => {
  const R = rng(17);
  let s = "";
  const cs = [P.orange, P.coral, P.gold, "#c9772e"];
  for (let i = 0; i < 44; i++) {
    const x = R() * 640;
    const y = 300 + R() * 96;
    const a = Math.round(R() * 180);
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="2.4" fill="${cs[i % 4]}" opacity=".85" transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return s;
};

/** A goose in flight, side view, facing left. */
const goose = (x, y, s, up) => {
  const wing = up
    ? "M0 -2 C-4 -16 6 -26 16 -30 C12 -18 10 -8 6 0Z"
    : "M0 0 C-2 10 8 18 18 20 C12 10 10 4 6 0Z";
  return tr(
    x,
    y,
    ellipse(4, 0, 14, 5, "#8a7a66") +
      ellipse(8, 1.5, 9, 3, "#e8e2d8") +
      stroke("M-8 -1 Q-16 -4 -22 -4", "#2a2320", 3.4) +
      circle(-23, -4, 3, "#2a2320") +
      path("M-26 -4 l-5 1 l5 1Z", "#2a2320") +
      path(wing, "#6f6252") +
      path("M17 -1 l6 -2 l0 4Z", "#2a2320"),
    s,
  );
};

export default {
  file: "cov-animals-ready-for-winter.svg",
  w: 640,
  h: 400,
  title:
    "A forest in late fall with leaves on the ground. A black bear walks toward a den under a rocky bank, a gray squirrel holds an acorn beside an oak tree, and a line of geese flies across the sky.",
  draw: () =>
    sky(640, 300, "morning") +
    cloud(150, 70, 0.8, { tone: "#f4f6f7" }) +
    cloud(560, 50, 0.6, { tone: "#eef1f3" }) +
    // geese in a long V flying away
    [
      [300, 92, 0.9, 1],
      [330, 78, 0.85, 0],
      [360, 66, 0.8, 1],
      [390, 56, 0.75, 0],
      [330, 108, 0.85, 0],
      [362, 122, 0.8, 1],
      [394, 134, 0.75, 0],
    ]
      .map(([x, y, s, u]) => goose(x, y, s, u))
      .join("") +
    hills(640, 236, { color: "#b9a46a", far: 0.5, seed: 4, amp: 24 }) +
    tree(40, 252, 0.5, { kind: "autumn", seed: 2, tone: haze("#d98a3a", 0.35) }) +
    tree(250, 244, 0.42, { kind: "pine", seed: 4, tone: haze("#2f6b4f", 0.4) }) +
    tree(600, 250, 0.5, { kind: "autumn", seed: 6, tone: haze("#c9653a", 0.35) }) +
    tree(470, 246, 0.44, { kind: "bare", seed: 3 }) +
    ground(640, 262, 138, "grass", { seed: 9 }) +
    path("M0 262 H640 V400 H0Z", "#b98a4a", 'opacity=".35"') +
    den(170, 318) +
    // the big oak on the right with the squirrel at its foot
    tree(520, 342, 1.1, { kind: "autumn", seed: 5, tone: "#d9873a" }) +
    tuft(360, 330, 1.2, "#8a7a3a") +
    tuft(612, 360, 1.1, "#8a7a3a") +
    leaves() +
    ellipse(472, 364, 8, 2.8, "#5a3b26") +
    squirrel(446, 366, 0.86) +
    bear(318, 356, 1),
};
