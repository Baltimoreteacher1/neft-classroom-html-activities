# Math Universe art kit

How a game gets its picture from `math/games/universe/runtime/`. Compose the parts;
do not copy them. `games/fraction-food-truck/` is the worked example: `truck.js`
(what is painted once), `food.js` (what moves with the mathematics), `render.js`
(the order it all goes on).

Three rules hold everywhere.

- **Drawing reads the world and never writes it.** What is only seen (springs, timers,
  who is looking where) lives in a `Stage` object in the game's renderer. Rewind and
  replay hash the same with or without a picture; `tools/universe/art-kit.test.mjs` checks it.
- **Paint once, copy every frame.** Gradients, grain and shadows go in a `Baker`. A
  frame allocates nothing: reuse one options object per character.
- **The light comes from the upper left, and shadows are teal.** Colours come from `PAL`.
  A dusk blend that drifts to indigo fails `validate:no-purple`, which reads real pixels.

## Materials: `materials.js`

`paint(g, kind, trace, x, y, w, h, options)` fills any shape with metal, brass, copper,
wood, enamel, cloth, glass, stone or plaster. Options: `tone`, `seed`, `round: "x" | "y"`
(a cylinder), `plank`, `wear`, `rim`, `fold`, `edge`, `drop` (cast shadow).

```js
import { Baker, paint, put, rivet, rr, slab } from "../../runtime/materials.js";
const bake = new Baker();
const crate = () =>
  bake.get("crate", 90, 70, (g) => {
    paint(g, "wood", (c) => rr(c, 5, 5, 80, 60, 4), 5, 5, 80, 60, { tone: "#a06a3c", plank: 15, drop: 4 });
    rivet(g, 14, 14);
  });
put(ctx, crate(), 300, 450);
```

`put` is for props. `slab` is for big still layers (a wall, a floor): it copies them pixel
for pixel, several times cheaper. Use it only outside `scale` and `rotate`.
Budget: `bakedBytes()` under 60 MB; the food truck uses about 20.

## Light: `light.js`

```js
import { glow, pool, shaft } from "../../runtime/light.js";
glow(ctx, 640, 200, 60, "rgba(255,206,110,.8)", 0.7); // a soft halo
pool(g, 640, 520, 180, "rgba(255,190,110,.4)", 0.8, 0.2); // light added to a floor
shaft(g, 640, 90, 150, 380, "#ffcf86", 0.3); // a lamp's cone
```

Light that never moves belongs inside a bake (`g`), not in the frame. The shell adds the
final colour grade itself.

## Depth: `light.js`

```js
import { defocus, haze, skyline } from "../../runtime/light.js";
const far = () =>
  bake.get("far", 960, 240, (g, w, h) => {
    skyline(g, w, h, { tone: "#2f5f62", seed: 5, width: 62, lights: "#ffd98a" });
    haze(g, w, h, "#c98a5c", 0.05, 0.7); // thicker toward the ground
  });
const near = () =>
  bake.get("near", 300, 160, (g, w, h) =>
    defocus(g, w, h, 5, (c) => {
      c.fillStyle = "#14271f";
      c.fillRect(0, 60, 300, 100); // dark and out of focus: the plane nearest to us
    }),
  );
slab(ctx, near(), 900 - cam.x * 0.3, 470); // moves faster than the world
```

## Wren and Ori: `cast.js`

The old calls still work. Everything after `t` is optional.

```js
import { drawOri, drawWren } from "../../runtime/art.js";
const wren = { x: 0, y: 0, face: 1, vx: 0, vy: 0, ground: 1, dash: 0, landed: 99, t: 0, scale: 1.4, pose: "", hand: null, look: null };
const knob = { x: 704, y: 414 };
wren.x = p.x + p.w / 2;
wren.y = p.y + p.h; // the feet
wren.t = t;
wren.hand = pulling ? knob : null; // a hand goes to the point; the arm follows
drawWren(ctx, wren);
drawOri(ctx, { x: wren.x - 30, y: p.y - 30, face: 1, mood: "thinking", t, scale: 1.2 });
```

`pose`: `carry`, `operate`, `celebrate`, `worry`. Running, jumping, landing and idling are
read from the body, and feet stay where they land. After an outcome the shell gives Wren
the right face, so a game does not set `mood` for that. `scale` is drawing only.

## Side characters: `Person`

```js
import { Person } from "../../runtime/cast.js";
const baker = new Person({ skin: "#8d5a3a", coat: "#c7643f", hair: "scarf", hairTone: "#1f9c98", glasses: true, build: 1.1, seed: 1, habit: "sway" });
const pose = { x: 812, y: 446, t: 0, scale: 1.25, mood: "wait", look: { x: 0, y: 0 } };
pose.t = t;
baker.draw(ctx, pose); // mood: wait | glad | sad | gasp | eat
```

`hair`: `scarf`, `cap`, `curls`, `long`, `bun` or `beanie`. `habit`: `sway`, `tap`, `peek`.

## Limbs and cords: `rig.js`

```js
import { Cord, ik2 } from "../../runtime/rig.js";
const arm = {};
ik2(arm, shoulderX, shoulderY, targetX, targetY, 40, 34, 1); // arm.jx, arm.jy, arm.ex, arm.ey
const hose = new Cord(8, 12);
hose.step(valveX, valveY, wind, 900, dt); // hose.x[i], hose.y[i]
```

## Feel: `feel.js`

```js
import { Spring, strike } from "../../runtime/feel.js";
const angle = 0.8 * strike(t - pulledAt, { wind: 0.2, windT: 0.14, strikeT: 0.09, ring: 0.2, settleT: 0.5 });
const sign = new Spring(90, 9); // stiffness, damping
sign.set(-190); // drop it in from above
sign.step(0, dt); // then draw at sign.x
```

In a game class, time a reaction with the shell's own clock. It holds for an impact and
catches up after; the simulation never waits.

```js
this.cues.play(this.show.t, [
  [0.0, () => this.show.hit(0.08)],
  [0.1, () => this.camera.push(0.04)],
  [0.4, () => this.fx.burst("steam", x, y, { count: 5, speed: 120, angle: -Math.PI / 2, spread: 0.6 })],
]);
```

An `outcome` event already gets a hold, a push, a shake on a miss and Wren's face. Add only
what belongs to your scene.

## Particles: `fx.js`

`this.fx.burst(kind, x, y, { count, speed, color, angle, spread, life, size })` with
`spark`, `steam`, `drop`, `crumb`, `dust`, `ring`, `confetti`, `splat` or `heart`. `color` is
an index into `FX_COLORS`. Reduced motion and low graphics are handled inside.

```js
this.fx.burst("crumb", plate.x, plate.y, { count: 5, speed: 150, color: 7, size: 2.6 });
```

## Labels that never collide: `labels.js`

```js
import { LabelField } from "../../runtime/labels.js";
const labels = new LabelField(12);
labels.begin(cam.x, cam.y + 60, cam.x + cam.viewW, 520);
labels.reserve(wren.x, wren.y - 60, 70, 120); // keep off the hero
labels.add(ctx, words.left, 668, 350, 18, "#ffd9c4", "#e0603a"); // most important first
labels.draw(ctx);
```

A label with no room is dropped, not stacked. Use 18 units or more: that is 14 px on a phone.
Never label a count or a measure the student has been asked for.

## Title scene and shell hooks

```js
static def = { /* … */ titleSide: "left", floor: "wood" }; // words on the left; footsteps on wood
titleShot(world, wide) {
  return wide ? { x: 940, y: 372, zoom: 1.5, fx: 0.7, fy: 0.57 } : { x: 930, y: 380, zoom: 1.16, fx: 0.5, fy: 0.52 };
}
progress(world) {
  return [world.current, world.orders.length]; // the music fills out as the level is solved
}
```

(x, y) sits at the fractions (fx, fy) of the frame.

## Slow machines, and the student's settings

- `motion.calm` (reduced motion): show the finished pose, never a frozen half-movement.
- `motion.low` (low graphics): no glows, steam or foreground.
- `motion.plain`: set by the shell when two dozen frames in a row are slow. The stage drops to
  one pixel per unit. Leave out loose glows, and repaint a busy background every other frame.
- The kit can be imported in node: `surface.js` gives a canvas that paints nothing.

## Before you call it finished

Look at it at 1366x768 and 390x844, in Spanish, with each setting on, and as a strip of
frames, against `docs/games-run/QUALITY.md`. Then run the node tests and the browser validator with the
frame-time check: 30 fps at 4x throttle.
