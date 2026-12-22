// The Final Reality — where everything stands, for every screen shape. No DOM, no drawing.
// The picture and the finger ask the same function, so a thing is touched where it is seen.

/** The tray's width on a wide screen, in stage units. */
export const TRAY = 290;
/** The machine's own space. */
export const MW = 600;
export const MH = 440;

const L = { W: 0, H: 0, mode: "", wide: true, k: 1, ox: 0, oy: 0, scene: 0, deck: 0, wren: { x: 0, y: 0, s: 1 }, lever: { x: 0, y: 0 }, sun: { x: 0, y: 0, r: 0 }, wheels: [], person: null, sceneW: 0 };

const WIDE = [[112, 374, 84], [215, 236, 88], [368, 156, 82], [342, 330, 70], [618, 330, 70], [592, 156, 82], [745, 236, 88], [848, 374, 84]];

/** @param {{W: number, H: number, mode: string, sceneW?: number}} view */
export function place(view) {
  const s = view.sceneW || 0;
  if (L.W === view.W && L.H === view.H && L.mode === view.mode && L.sceneW === s) return L;
  L.W = view.W;
  L.H = view.H;
  L.mode = view.mode;
  L.sceneW = s;
  L.wide = view.mode !== "stack";
  if (L.wide) {
    L.scene = view.mode === "side" ? s || L.W : L.W - TRAY - 6;
    L.k = Math.min(1.04, (L.scene - 16) / MW);
    L.ox = (L.scene - MW * L.k) / 2 - 4;
    L.oy = L.H - 460 * L.k;
    L.deck = L.oy + 404 * L.k;
    L.wren = { x: L.ox + 26, y: L.deck + 14, s: 1.3 };
    L.lever = { x: L.ox + 82 * L.k, y: L.deck + 8 };
    const kx = L.W / 960;
    L.sun = { x: 480 * kx, y: 268, r: 62 };
    L.wheels = WIDE.map(([x, y, r]) => ({ x: x * kx, y, r }));
    L.person = { x: 480 * kx, y: 474, s: 0.98 };
  } else {
    L.scene = L.W;
    L.k = Math.min(1, L.W / 500);
    L.ox = -101 * L.k + (L.W - 500 * L.k) / 2;
    L.oy = L.H - 520 * L.k;
    L.deck = L.oy + 404 * L.k;
    L.wren = { x: 46, y: L.H - 4, s: 0.95 };
    L.lever = { x: 112, y: L.H - 10 };
    const cy = L.H * 0.565;
    const ry = L.H * 0.325;
    L.sun = { x: L.W / 2, y: cy - 24, r: 52 };
    L.wheels = Array.from({ length: 8 }, (_, i) => {
      const a = ((112.5 + i * 45) * Math.PI) / 180;
      return { x: L.W / 2 + Math.cos(a) * 176, y: cy + Math.sin(a) * ry, r: 64 };
    });
    L.person = { x: L.W / 2, y: cy + ry - 12, s: 0.8 };
  }
  return L;
}
/** The index 0 to 7 of the great wheel for task i of a level. */
export const wheelOf = (w, i) => (w.level % 2) * 4 + i;
