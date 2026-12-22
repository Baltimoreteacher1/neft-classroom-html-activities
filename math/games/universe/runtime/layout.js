// Where the stage, the HUD, the captions and the touch controls go, for any
// viewport. Pure arithmetic: no DOM, so it is unit tested in node.
//
//   wide   mouse and keyboard on a landscape screen: a 16:9 stage, HUD on top of it
//   side   a phone held sideways: thumbs work in gutters beside the stage
//   stack  portrait, or a tablet: objective bar, stage, captions, touch controls
//
// W x H is the stage in world units and the canvas's drawing size; `scale` is
// CSS px per unit. Every world is authored 540 units tall or a little more
// (bounds.h is 620), so H stays in 540..620 and W follows the shape of the screen.

export const BASE_W = 960;
export const BASE_H = 540;
/** A full world's height: a taller stage would only show empty ground. */
const MAX_H = 620;
/** Narrowest view that still shows the player and the next machine together. */
const MIN_W = 500;
const BAR = 88;
const CAPTION = 84;
const PADS = 96;
const PAD_LEFT = 136;
const PAD_RIGHT = 72;
/** A coarse-pointer screen shorter than this is a phone on its side, not a tablet. */
const PHONE_H = 520;

/**
 * @param {{vw: number, vh: number, touch: boolean}} v viewport in CSS px; `touch`: touch controls are shown
 * @returns {{mode: "wide"|"side"|"stack", W: number, H: number, scale: number,
 *   x: number, y: number, w: number, h: number, bar: number, strip: number, pads: number}}
 *   x, y, w, h: the stage in CSS px; bar, strip, pads: heights around it (stack only).
 */
export function stageLayout({ vw, vh, touch }) {
  vw = Math.max(1, vw);
  vh = Math.max(1, vh);
  const box = (mode, W, H, scale, x, y, rest) => ({
    mode,
    W: Math.round(W),
    H: Math.round(H),
    scale,
    x,
    y,
    w: W * scale,
    h: H * scale,
    bar: 0,
    strip: 0,
    pads: 0,
    ...rest,
  });
  if (vh >= vw || (touch && vh >= PHONE_H)) {
    const pads = touch ? PADS : 0;
    // A short or landscape screen has no room to spare: captions lie over the ground instead.
    const strip = vh > vw && vh >= 600 ? CAPTION : 0;
    const bar = Math.min(BAR, vh * 0.2);
    const room = Math.max(1, vh - bar - strip - pads);
    const scale = Math.min(vw / MIN_W, room / BASE_H);
    const H = Math.min(MAX_H, room / scale);
    const h = H * scale;
    // Whatever is left over goes to the captions, so the stage meets the bar.
    return box("stack", vw / scale, H, scale, 0, bar, {
      bar,
      strip: strip && strip + room - h,
      pads,
    });
  }
  if (touch && vw - PAD_LEFT - PAD_RIGHT >= vh) {
    const scale = vh / BASE_H;
    // Very long phones: a stage wider than 2.2:1 only shows more of the sky.
    const w = Math.min(vw - PAD_LEFT - PAD_RIGHT, vh * 2.2);
    const x = PAD_LEFT + (vw - PAD_LEFT - PAD_RIGHT - w) / 2;
    return box("side", w / scale, BASE_H, scale, x, 0);
  }
  const scale = Math.min(vw / BASE_W, vh / BASE_H);
  return box("wide", BASE_W, BASE_H, scale, 0, 0);
}

/**
 * Bring a game's focus point in to fit a view narrower or shorter than the
 * 960x540 it was framed for. Games push the focus away from the player to frame
 * a machine or a sign; the same push on a phone would push the player out.
 * @param {{x: number, y: number, face?: number}} f
 * @param {{x: number, y: number, w: number, h: number} | undefined} body the player
 * @param {number} vw @param {number} vh visible world units
 */
export function fitFocus(f, body, vw, vh) {
  if (!body || !(body.w > 0) || (vw >= BASE_W && vh >= BASE_H)) return f;
  const kx = Math.min(1, vw / BASE_W);
  const ky = Math.min(1, vh / BASE_H);
  const cx = body.x + body.w / 2;
  // The camera holds the focus 56% of the way down; the player's feet stay above the edge.
  const y = Math.max(body.y + (f.y - body.y) * ky, body.y + body.h + 24 - vh * 0.44);
  return { x: cx + (f.x - cx) * kx, y, face: (f.face || 0) * kx };
}
