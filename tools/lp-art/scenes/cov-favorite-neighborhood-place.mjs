import {
  bench,
  building,
  circle,
  cloud,
  dog,
  ellipse,
  fence,
  ground,
  HAIR,
  haze,
  light,
  P,
  path,
  person,
  rect,
  rrect,
  SKIN,
  shade,
  sky,
  slide,
  stroke,
  tree,
} from "../../../access-practice-lab/src/art/kit.js";
import { apple, crate } from "../lib/a.mjs";
import { tomatoBed } from "../lib/b.mjs";
import { handAt } from "../lib/c.mjs";
import { shopFront } from "../lib/d.mjs";

// Cover for "My favorite place in our neighborhood": a sunny street corner with three places a student might pick.
// Left: a small park with a slide, a garden bed and neighbors on a bench. Middle: the brick library with its sign
// and steps. Right: a corner market with fruit crates. In front, a girl walks with her notebook beside her
// grandpa, who has their dog on a leash.

const W = 640;
const H = 400;
const WALK = 300; // back edge of the sidewalk

export default {
  file: "cov-favorite-neighborhood-place.svg",
  w: W,
  h: H,
  title:
    "A sunny neighborhood street with a small park, a brick library and a corner market. A girl holding a notebook walks along the sidewalk with her grandpa and their dog.",
  draw() {
    let s = sky(W, WALK, "day");
    s += cloud(90, 50, 0.8) + cloud(420, 36, 0.65, { tone: "#f4f7f9" });
    // far houses and trees for depth
    for (const [x, h, c] of [
      [170, 120, "#e9d2b0"],
      [440, 140, "#d9c2a4"],
      [560, 110, "#cfd9d6"],
    ])
      s +=
        rect(x, WALK - h, 90, h, haze(c, 0.45)) +
        rect(x - 4, WALK - h - 8, 98, 9, haze(shade(c, 0.3), 0.45));
    s += tree(140, WALK - 40, 0.9, { seed: 4, tone: haze(P.leaf, 0.35) });

    // PARK (left): grass, fence, slide, garden bed, bench with neighbors
    s += path(`M0 ${WALK - 70} Q120 ${WALK - 84} 236 ${WALK - 70} V${WALK} H0Z`, P.grass);
    s += ground(236, WALK - 70, 70, "grass", { seed: 3 }).replace(
      /<rect[^>]*width="236"[^>]*>/,
      "",
    );
    s += tree(46, WALK - 34, 1.05, { seed: 2 });
    s += tree(210, WALK - 46, 0.85, { seed: 7, tone: P.leafDark });
    s += slide(96, WALK - 46, 74, { color: P.gold });
    s += tomatoBed(10, WALK - 8, 76, { n: 3, h: 18 });
    s += bench(128, WALK - 4, 92, { color: P.wood });
    s += person(150, WALK - 28, 84, {
      age: "adult",
      skin: SKIN[0],
      hair: HAIR[5],
      hairStyle: "bun",
      top: P.teal,
      bottom: "#3e4a5c",
      pose: "sit",
      facing: 1,
    });
    s += person(196, WALK - 28, 86, {
      age: "adult",
      skin: SKIN[3],
      hair: HAIR[0],
      hairStyle: "short",
      top: P.gold,
      bottom: P.navy,
      pose: "sit",
      facing: -1,
      beard: true,
    });
    s += fence(0, 236, WALK + 4, 26);

    // LIBRARY (middle): brick, columns, steps, sign
    const lx = 246;
    const lw = 190;
    s += building(lx, WALK - 14, lw, 196, {
      color: P.brick,
      roof: "gable",
      roofColor: P.navy,
      windows: [3, 2],
      door: false,
      sign: "Library",
    });
    // columns and big doors
    for (const cx of [lx + 34, lx + 70, lx + 120, lx + 156])
      s +=
        rect(cx - 7, WALK - 104, 14, 90, P.ivory) +
        rect(cx + 2, WALK - 104, 5, 90, shade(P.ivory, 0.12));
    s += rect(lx + 22, WALK - 112, lw - 44, 10, P.ivory);
    s +=
      rect(lx + 80, WALK - 76, 30, 62, P.teal) +
      rect(lx + 95, WALK - 76, 2, 62, shade(P.teal, 0.3)) +
      circle(lx + 92, WALK - 44, 2, P.goldLight) +
      circle(lx + 99, WALK - 44, 2, P.goldLight);
    for (let i = 0; i < 3; i++)
      s += rect(
        lx + 10 - i * 8,
        WALK - 14 + i * 5,
        lw - 20 + i * 16,
        5,
        i % 2 ? "#ddd6c8" : P.stone,
      );
    // book return bin
    s +=
      rrect(lx + lw - 30, WALK - 40, 22, 36, 4, P.blue) +
      rect(lx + lw - 26, WALK - 32, 14, 4, P.navy);

    // MARKET (right)
    s += shopFront(452, WALK, 188, 170, {
      color: "#f1d9b5",
      awning: P.green,
      signArt: apple(546 - 10, WALK - 145, 8, P.red) + apple(546 + 10, WALK - 145, 8, P.gold),
      windowArt:
        circle(490, WALK - 68, 9, P.orange) +
        circle(510, WALK - 66, 9, P.red) +
        circle(530, WALK - 68, 9, P.gold),
    });
    s += crate(470, WALK + 6, 56, 26, P.wood);
    for (let i = 0; i < 5; i++) s += apple(478 + i * 10, WALK - 22 + (i % 2) * 3, 6, P.red);
    s += crate(532, WALK + 6, 56, 26, P.woodDark);
    for (let i = 0; i < 5; i++) s += circle(540 + i * 10, WALK - 22 + (i % 2) * 3, 6, P.orange);

    // sidewalk and curb
    s += rect(0, WALK, W, H - WALK, P.pavement);
    let joints = "";
    for (let x = -20; x < W; x += 80) joints += `M${x + 40} ${WALK}L${x} ${H}`;
    s += stroke(joints, shade(P.pavement, 0.18), 1.4, 'opacity=".7"');
    s += stroke(`M0 ${WALK + 46}H${W}`, shade(P.pavement, 0.15), 1.4, 'opacity=".6"');
    s += rect(0, WALK, W, 4, light(P.pavement, 0.3));

    // walkers in front: grandpa with the dog's leash, the girl with her notebook
    const gx = 356;
    const gh = 178;
    s += person(gx, H - 8, gh, {
      age: "elder",
      skin: SKIN[1],
      hair: HAIR[5],
      hairStyle: "bald",
      top: P.blue,
      bottom: "#5a6b8c",
      pose: "walk",
      facing: 1,
      glasses: true,
    });
    const [hx, hy] = handAt(gx, H - 8, gh, { pose: "walk", facing: 1, age: "elder" });
    s += person(452, H - 12, 136, {
      skin: SKIN[1],
      hair: HAIR[2],
      hairStyle: "hijab",
      top: P.coral,
      bottom: "#3e4a5c",
      pose: "read",
      facing: 1,
      backpack: P.gold,
      item:
        rect(-12, -10, 24, 18, P.teal, 'rx="2"') +
        rect(-9, -8, 18, 14, "#ffffff") +
        stroke("M-6 -4h12M-6 0h12M-6 4h8", "#9aa7b4", 1.1),
    });
    s += dog(560, H - 14, 0.9, { color: "#c58b4f", facing: 1 });
    s += stroke(
      `M${hx.toFixed(1)} ${hy.toFixed(1)} Q${hx + 60} ${H - 30} 584 ${H - 46}`,
      P.coral,
      2,
    );
    s += circle(hx, hy, 5.5, SKIN[1]);
    return s;
  },
};
