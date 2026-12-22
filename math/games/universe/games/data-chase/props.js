// The Data Chase — the measuring things the desks share. Pure drawing.

const font = (size, weight = 700) => `${weight} ${size}px "Atkinson Hyperlegible", system-ui, sans-serif`;

/** A brass rule from lo to hi. `minor` adds short ticks. Returns value -> x. */
export function numberLine(ctx, x, y, w, lo, hi, every, minor, size) {
  const ax = (v) => x + ((v - lo) / (hi - lo)) * w;
  ctx.fillStyle = "#e9c67a";
  ctx.fillRect(x - 4, y, w + 8, 3);
  if (minor) for (let v = lo; v <= hi; v += minor) ctx.fillRect(ax(v) - 0.5, y, 1, 7);
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  // Labels thin out on a short rule instead of running into each other.
  const skip = w / ((hi - lo) / every) < size * 1.9 ? 2 : 1;
  for (let v = lo, i = 0; v <= hi; v += every, i++) {
    ctx.fillStyle = "#e9c67a";
    ctx.fillRect(ax(v) - 1, y - 3, 2, 14);
    ctx.fillStyle = "#f7f4ec";
    if (i % skip === 0) ctx.fillText(String(v), ax(v), y + 13);
  }
  ctx.textBaseline = "alphabetic";
  return ax;
}

/** A dot plot standing on the line: equal values stack. */
export function dots(ctx, values, ax, base, color, r = 4) {
  const seen = new Map();
  ctx.fillStyle = color;
  for (const v of values) {
    const k = seen.get(v) || 0;
    seen.set(v, k + 1);
    ctx.beginPath();
    ctx.arc(ax(v), base - r - k * r * 2.1, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A tailor's tape of a claimed length. */
export function tape(ctx, x, y, w, text, size) {
  ctx.fillStyle = "#f2c15b";
  ctx.fillRect(x, y, w, 7);
  ctx.fillRect(x, y - 3, 2, 13);
  ctx.fillRect(x + w - 2, y - 3, 2, 13);
  ctx.fillStyle = "#f7f4ec";
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(text, x + w / 2, y + 10);
  ctx.textBaseline = "alphabetic";
}

/** One crate on the balance beam. */
export function weight(ctx, x, y, s, text, size) {
  ctx.fillStyle = "#b9683f";
  ctx.fillRect(x - s / 2, y - s, s, s);
  ctx.fillStyle = "#ffd0ad";
  ctx.fillRect(x - s / 2, y - s, s, 3);
  ctx.strokeStyle = "#4a2410";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - s / 2, y - s, s, s);
  ctx.fillStyle = "#fff6e8";
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y - s / 2);
  ctx.textBaseline = "alphabetic";
}
