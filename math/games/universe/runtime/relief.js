// Normal-mapped, rough surfaces for the baked materials. Each material gets one
// tile: a height field, its normals, and the light off them (key from the upper
// left). The tile is computed once per page and laid over every object painted in
// that material, so it costs nothing per frame.
import { sheet } from "./surface.js";

const SIZE = 128;
/** depth: how tall the grain is. rough: 0 mirror-tight highlight, 1 none. grain: bump spacing. */
export const SURFACES = {
  metal: { depth: 0.9, rough: 0.28, grain: [32, 3] },
  brass: { depth: 0.8, rough: 0.24, grain: [32, 3] },
  copper: { depth: 1.1, rough: 0.34, grain: [16, 4] },
  wood: { depth: 1.4, rough: 0.62, grain: [42, 3] },
  enamel: { depth: 0.5, rough: 0.16, grain: [16, 16] },
  cloth: { depth: 1.2, rough: 0.92, grain: [3, 3] },
  stone: { depth: 2.4, rough: 0.8, grain: [9, 9] },
  plaster: { depth: 1.6, rough: 0.9, grain: [6, 6] },
};

/** Smooth value noise that wraps at the tile's edge, so the pattern has no seam. */
function noise(cx, cy, seed) {
  const nx = Math.max(1, Math.round(SIZE / cx));
  const ny = Math.max(1, Math.round(SIZE / cy));
  const at = (i, j) => {
    const n = Math.sin((i % nx) * 127.1 + (j % ny) * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const ease = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = (x / SIZE) * nx;
    const v = (y / SIZE) * ny;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = ease(u - i);
    const b = ease(v - j);
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a;
    const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
    return top + (low - top) * b;
  };
}

/** RGBA for one material: mid grey where flat, lighter facing the light, darker facing away. */
export function reliefPixels(kind, size = SIZE) {
  const m = SURFACES[kind];
  const [gx, gy] = m.grain;
  const big = noise(gx, gy, 1);
  const fine = noise(Math.max(2, gx / 3), Math.max(2, gy / 3), 2);
  const height = (x, y) =>
    (big((x + SIZE) % SIZE, (y + SIZE) % SIZE) * 0.7 +
      fine((x + SIZE) % SIZE, (y + SIZE) % SIZE) * 0.3) *
    m.depth;
  const L = [-0.5, -0.62, 0.6];
  // Half-vector between the light and a viewer looking straight on (Blinn-Phong).
  const hl = Math.hypot(L[0], L[1], L[2] + 1);
  const H = [L[0] / hl, L[1] / hl, (L[2] + 1) / hl];
  const shine = 2 + (1 - m.rough) ** 2 * 90;
  const flat = H[2] ** shine;
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = height(x + 1, y) - height(x - 1, y);
      const dy = height(x, y + 1) - height(x, y - 1);
      const len = Math.hypot(dx, dy, 1);
      const diffuse = (-dx * L[0] - dy * L[1] + L[2]) / len - L[2];
      const spec =
        Math.max(0, (-dx * H[0] - dy * H[1] + H[2]) / len) ** shine - flat;
      const v = 128 + diffuse * 150 + spec * (1 - m.rough) * 110;
      const i = (y * size + x) * 4;
      out[i] = out[i + 1] = out[i + 2] = v;
      out[i + 3] = 255;
    }
  return out;
}

const tiles = new Map();
function tile(kind) {
  if (!tiles.has(kind)) {
    const c = sheet(SIZE, SIZE);
    const g = c.getContext("2d");
    const img = g.createImageData?.(SIZE, SIZE);
    if (img?.data?.length === SIZE * SIZE * 4) {
      img.data.set(reliefPixels(kind));
      g.putImageData(img, 0, 0);
      tiles.set(kind, c);
    } else tiles.set(kind, null);
  }
  return tiles.get(kind);
}

/**
 * Light the surface of the object already clipped in `g`, then let it reflect its
 * surroundings: sky on top, warm ground underneath, sharper on smoother materials.
 */
export function relieve(g, kind, x, y, w, h) {
  const m = SURFACES[kind];
  if (!m) return;
  const t = tile(kind);
  const pattern = t && g.createPattern(t, "repeat");
  g.save();
  if (pattern) {
    g.globalCompositeOperation = "soft-light";
    g.fillStyle = pattern;
    g.fillRect(x, y, w, h);
  }
  const gloss = 1 - m.rough;
  const env = g.createLinearGradient(x, y, x, y + h);
  env.addColorStop(0, `rgba(196,232,255,${0.3 * gloss})`);
  env.addColorStop(0.28 + m.rough * 0.2, "rgba(196,232,255,0)");
  env.addColorStop(0.72, "rgba(255,198,128,0)");
  env.addColorStop(1, `rgba(255,198,128,${0.08 + 0.2 * gloss})`);
  g.globalCompositeOperation = "screen";
  g.fillStyle = env;
  g.fillRect(x, y, w, h);
  g.restore();
}
