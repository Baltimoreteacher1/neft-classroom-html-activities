// The exact figure of each Forge Run round, in math units. Pure: no DOM, no three.js.
// The arena draws these numbers and scales the whole figure by one factor, so proportions on
// screen are the proportions in the question.

/** mode 0 parallelogram, 1 triangle, 2 box (surface area), 3 box (volume). */
export function figureFor(mode, vars) {
  if (mode === 0) {
    const { b, h } = vars;
    const slant = Math.min(1.5, b * 0.35);
    return {
      type: "para",
      b,
      h,
      footX: slant,
      points: [
        [0, 0],
        [b, 0],
        [b + slant, h],
        [slant, h],
      ],
    };
  }
  if (mode === 1) {
    const { b, h } = vars;
    const apex = b * 0.38;
    return {
      type: "tri",
      b,
      h,
      footX: apex,
      points: [
        [0, 0],
        [b, 0],
        [apex, h],
      ],
    };
  }
  const { l, w, h } = vars;
  return { type: mode === 2 ? "net" : "cubes", l, w, h };
}

/**
 * The proof played after a correct answer.
 * Parallelogram: the left triangle slides one base length right and leaves a b x h rectangle.
 * Triangle: a half-turn copy about the middle of the right side completes a b x h parallelogram.
 */
export function proofPieces(figure) {
  const { b, h, footX, points } = figure;
  if (figure.type === "para")
    return {
      stay: [
        [footX, 0],
        [b, 0],
        [b + footX, h],
        [footX, h],
      ],
      move: [
        [0, 0],
        [footX, 0],
        [footX, h],
      ],
      shift: b,
    };
  return { stay: points, move: points, pivot: [(b + footX) / 2, h / 2] };
}

/** Grid lines one math unit apart across a convex polygon, anchored at (anchorX, 0). */
export function unitLines(points, anchorX) {
  const lines = [];
  for (const axis of [0, 1]) {
    const other = 1 - axis;
    const values = points.map((point) => point[axis]);
    const low = Math.min(...values);
    const high = Math.max(...values);
    const anchor = axis === 0 ? anchorX : 0;
    for (let at = anchor + Math.ceil(low - anchor); at < high; at++) {
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const c = points[(i + 1) % points.length];
        if (a[axis] === c[axis]) continue;
        const t = (at - a[axis]) / (c[axis] - a[axis]);
        if (t >= 0 && t <= 1) cuts.push(a[other] + (c[other] - a[other]) * t);
      }
      if (cuts.length < 2) continue;
      const from = Math.min(...cuts);
      const to = Math.max(...cuts);
      if (to - from < 1e-6) continue;
      lines.push(
        axis === 0
          ? [
              [at, from],
              [at, to],
            ]
          : [
              [from, at],
              [to, at],
            ],
      );
    }
  }
  return lines;
}
