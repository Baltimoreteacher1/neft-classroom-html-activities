/** A place in pixels, as a line of the picture plus how far it is toward the next one. Past the last line it is a plain distance. */
const toPlace = (px, lines) => {
  const all = [0, ...lines];
  const i = Math.max(0, all.findLastIndex((v) => v <= px));
  return i + (px - all[i]) / (i + 1 < all.length ? all[i + 1] - all[i] || 1 : 1e4);
};
const toPixels = (at, lines) => {
  const all = [0, ...lines];
  const i = Math.min(all.length - 1, Math.max(0, Math.floor(at)));
  return all[i] + (at - i) * (i + 1 < all.length ? all[i + 1] - all[i] : 1e4);
};

/** A pen over the picture, for a student's own working. Marks are tied to the lines in `edges()`, so they stay on what they were drawn on. */
export function createInk(canvas, edges, onChange) {
  const ctx = canvas.getContext("2d");
  let strokes = [];
  let tool = "move";
  let color = "#c2255c";
  let line = null;
  function paint() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = 3.5;
    const lines = edges();
    for (const { c, pts } of strokes) {
      const dots = pts.map(([x, y]) => [toPixels(x, lines.x), toPixels(y, lines.y)]);
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(...dots[0]);
      for (const dot of dots) ctx.lineTo(...dot);
      ctx.stroke();
    }
  }
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const place = (e) => {
    const [x, y] = at(e);
    const lines = edges();
    return [toPlace(x, lines.x), toPlace(y, lines.y)];
  };
  const rub = (e) => {
    const [x, y] = at(e);
    const lines = edges();
    const kept = strokes.filter(({ pts }) => !pts.some(([a, b]) => Math.hypot(toPixels(a, lines.x) - x, toPixels(b, lines.y) - y) < 16));
    if (kept.length === strokes.length) return;
    strokes = kept;
    paint();
    onChange(strokes.length);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || tool === "move") return;
    canvas.setPointerCapture(e.pointerId);
    line = tool === "pen" ? { c: color, pts: [place(e)] } : {};
    if (tool !== "pen") return rub(e);
    strokes.push(line);
    paint();
    onChange(strokes.length);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!line) return;
    if (!line.pts) return rub(e);
    line.pts.push(place(e));
    paint();
  });
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => (line = null));
  new ResizeObserver(paint).observe(canvas);
  const keep = (list) => {
    strokes = list;
    paint();
    onChange(strokes.length);
  };
  return {
    use(name, c) {
      tool = name;
      if (c) color = c;
      canvas.dataset.tool = name;
    },
    undo: () => keep(strokes.slice(0, -1)),
    clear: () => keep([]),
  };
}
