/** A pen over the picture, for a student's own working. Strokes are kept as shares of the box, so they survive a resize. */
export function createInk(canvas, onChange) {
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
    for (const { c, pts } of strokes) {
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * width, pts[0][1] * height);
      for (const [x, y] of pts.length > 1 ? pts : [pts[0], pts[0]]) ctx.lineTo(x * width, y * height);
      ctx.stroke();
    }
  }
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r];
  };
  const rub = (e) => {
    const [x, y, r] = at(e);
    const kept = strokes.filter(({ pts }) => !pts.some(([a, b]) => Math.hypot((a - x) * r.width, (b - y) * r.height) < 16));
    if (kept.length === strokes.length) return;
    strokes = kept;
    paint();
    onChange(strokes.length);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || tool === "move") return;
    canvas.setPointerCapture(e.pointerId);
    line = tool === "pen" ? { c: color, pts: [at(e).slice(0, 2)] } : {};
    if (tool !== "pen") return rub(e);
    strokes.push(line);
    paint();
    onChange(strokes.length);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!line) return;
    if (!line.pts) return rub(e);
    line.pts.push(at(e).slice(0, 2));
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
