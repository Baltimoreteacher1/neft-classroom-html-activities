// Ratio Rush — where signs go when the screen is too small to shrink them with
// the world. Pure geometry in stage units: no DOM, so node tests it.

const GAP = 2;
const hit = (a, b) => a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP;

/**
 * Give every sign its own spot, as near as it can be to where it wants to stand.
 * A numbered tick belongs to its place on the line: it stays there or is left out.
 * @param {{x:number,y:number,w:number,h:number,tick?:boolean}[]} items at their wished-for spots
 * @param {{x0:number,x1:number,y0:number,y1:number}} area the part of the stage nothing else covers
 * @param {{x:number,y:number,w:number,h:number}[]} things countable pictures signs keep off
 * @returns {({x:number,y:number,w:number,h:number}|null)[]} in the order of `items`
 */
export function place(items, area, things = []) {
  const all = items.map((_, i) => i).sort((a, b) => !!items[a].tick - !!items[b].tick);
  const size = (i) => items[i].w * items[i].h;
  const byTick = (get) => [...all].sort((a, b) => !!items[a].tick - !!items[b].tick || get(a) - get(b));
  // Biggest first keeps each nearest its wish. A crowded stage is filled from
  // the top instead, so no gap too small for a board is left between two.
  const tries = [
    [byTick((i) => -size(i)), false],
    [byTick((i) => items[i].y), false],
    [byTick((i) => items[i].y), true],
  ];
  let got;
  for (const [order, pack] of tries) {
    got = attempt(items, order, area, things, pack);
    if (got.fits) break;
  }
  return got.out;
}

function attempt(items, order, area, things, pack) {
  const out = items.map(() => null);
  const signs = [];
  let fits = true;
  const inside = (r) => r.x >= area.x0 && r.x + r.w <= area.x1 && r.y >= area.y0 && r.y + r.h <= area.y1;
  for (const i of order) {
    const it = items[i];
    const free = (r) => inside(r) && !signs.some((o) => hit(r, o)) && (it.tick || !things.some((o) => hit(r, o)));
    const wish = pack && !it.tick ? { x: it.x, y: area.y0, w: it.w, h: it.h } : { x: it.x, y: it.y, w: it.w, h: it.h };
    let spot = wish;
    if (it.tick) {
      if (!free(spot)) continue;
    } else if (!free(spot)) {
      // Flush against the edges of the area or of whatever is already there.
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const xs = [clamp(wish.x, area.x0, area.x1 - it.w), area.x0, area.x1 - it.w];
      const ys = [clamp(wish.y, area.y0, area.y1 - it.h), area.y0, area.y1 - it.h];
      for (const o of [...signs, ...things]) {
        xs.push(o.x + o.w + GAP + 0.01, o.x - it.w - GAP - 0.01);
        ys.push(o.y + o.h + GAP + 0.01, o.y - it.h - GAP - 0.01);
      }
      let best = Infinity;
      let found = null;
      for (const x of xs)
        for (const y of ys) {
          const d = (x - wish.x) ** 2 + (y - wish.y) ** 2;
          if (d < best && free({ x, y, w: it.w, h: it.h })) {
            best = d;
            found = { x, y, w: it.w, h: it.h };
          }
        }
      // No room for a moment (the picture is still moving): wait rather than cover.
      if (!found) {
        fits = false;
        continue;
      }
      spot = found;
    }
    signs.push(spot);
    out[i] = spot;
  }
  return { out, fits };
}

/** World-to-stage scale under which signs stop shrinking: 16-unit lettering stays about 12 CSS px. */
export const signScale = (cssPerUnit) => 0.78 / cssPerUnit;

/** Where the sample train of the third freight signal stands, from the signal: it stops short of the crane (x 425). */
export const SAMPLE = { x: 46, rail: 244, per: 7, scale: 0.88, step: 56, row: 62, car: 58, tall: 56 };
export function sampleBox(count) {
  const { x, rail, per, scale, step, row, car, tall } = SAMPLE;
  const rows = Math.ceil(count / per);
  const height = ((rows - 1) * row + tall) * scale;
  return { x, y: -rail - height, w: ((Math.min(count, per) - 1) * step + car) * scale, h: height + 26 };
}
