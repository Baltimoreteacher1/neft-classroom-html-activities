// Geometry models (Grades 5-8): coordinate plane, area and volume, transformations, similarity, Pythagorean
// theorem. Pure: problem and state are plain JSON; points are integer grid coordinates.
import {
  L,
  R,
  clamp,
  fmt,
  parseNumber,
  parsePoint,
  q,
  right,
  rng,
  say,
  wrong,
} from "./model-kit.js";

const signed = (n) => (n < 0 ? `−${-n}` : String(n));
const pt = (x, y) => `(${signed(x)}, ${signed(y)})`;

// ── 1. Coordinate plane ──────────────────────────────────────────────────
export const coordinatePlane = {
  id: "coordinate-plane",
  grade: 6,
  title: L("Coordinate plane", "Plano de coordenadas"),
  answer: (p) => (p.mode === "plot" ? "state" : "typed"),
  generate(seed) {
    const r = rng(seed);
    let x = r.sign() * r.int(1, 8);
    let y = r.sign() * r.int(1, 8);
    if (x === y) y = -y;
    if (x === -y && r.next() < 0.5) x = r.sign() * r.int(1, 8);
    return { seed, mode: r.pick(["plot", "read"]), x, y };
  },
  solution: (p) => [p.x, p.y],
  start: () => ({ x: 0, y: 0 }),
  controls: (p, s) => [
    {
      key: "x",
      label: L("x (left or right)", "x (izquierda o derecha)"),
      min: -10,
      max: 10,
      value: s.x,
    },
    { key: "y", label: L("y (down or up)", "y (abajo o arriba)"), min: -10, max: 10, value: s.y },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: clamp(v, -10, 10) }),
  prompt: (p) =>
    p.mode === "plot"
      ? L(`Move the point to ${pt(p.x, p.y)}.`, `Mueve el punto a ${pt(p.x, p.y)}.`)
      : L(
          "Point P is on the grid. Move the probe to it if it helps, then type its coordinates as (x, y).",
          "El punto P está en la cuadrícula. Mueve la sonda hasta él si te ayuda y escribe sus coordenadas como (x, y).",
        ),
  predict: L(
    "Which quadrant will the point be in? How do you know?",
    "¿En qué cuadrante estará el punto? ¿Cómo lo sabes?",
  ),
  check(p, s, response) {
    let x = s.x;
    let y = s.y;
    if (p.mode === "read") {
      const read = parsePoint(response);
      if (!read || !read.every(R.isInt)) return wrong("unreadable");
      [x, y] = read.map((v) => v.n);
    }
    if (x === p.x && y === p.y) return right();
    if (x === p.y && y === p.x) return wrong("swapped");
    if (x === -p.x && y === -p.y) return wrong("both-signs");
    if (x === -p.x && y === p.y) return wrong("sign-x");
    if (x === p.x && y === -p.y) return wrong("sign-y");
    return wrong();
  },
  quadrant(x, y) {
    if (x === 0 || y === 0) return 0;
    return x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
  },
  explain(p, s, lang) {
    const quad = this.quadrant(s.x, s.y);
    const where = quad
      ? say(
          L(
            `in quadrant ${["", "I", "II", "III", "IV"][quad]}`,
            `en el cuadrante ${["", "I", "II", "III", "IV"][quad]}`,
          ),
          lang,
        )
      : say(L("on an axis", "sobre un eje"), lang);
    return lang === "es"
      ? `El punto móvil está en ${pt(s.x, s.y)}, ${where}: ${Math.abs(s.x)} ${s.x < 0 ? "a la izquierda" : "a la derecha"} y ${Math.abs(s.y)} ${s.y < 0 ? "abajo" : "arriba"}.`
      : `The movable point is at ${pt(s.x, s.y)}, ${where}: ${Math.abs(s.x)} ${s.x < 0 ? "left" : "right"} and ${Math.abs(s.y)} ${s.y < 0 ? "down" : "up"}.`;
  },
  feedback: {
    swapped: L(
      "The numbers are in the wrong order. The first number is x, across; the second is y, up or down.",
      "Los números están en orden equivocado. El primero es x, horizontal; el segundo es y, vertical.",
    ),
    "sign-x": L(
      "The distance is right, but check left or right: the sign of x.",
      "La distancia es correcta, pero revisa izquierda o derecha: el signo de x.",
    ),
    "sign-y": L(
      "The distance is right, but check up or down: the sign of y.",
      "La distancia es correcta, pero revisa arriba o abajo: el signo de y.",
    ),
    "both-signs": L(
      "Both signs are switched. You are in the opposite quadrant.",
      "Los dos signos están cambiados. Estás en el cuadrante opuesto.",
    ),
  },
  hints: [
    L(
      "Start at the origin (0, 0). Move across first, then up or down.",
      "Empieza en el origen (0, 0). Muévete primero horizontalmente y luego arriba o abajo.",
    ),
    L(
      "Negative x is left of the y-axis. Negative y is below the x-axis.",
      "x negativa está a la izquierda del eje y. y negativa está debajo del eje x.",
    ),
  ],
  frame: L(
    "The point is ___ units ___ and ___ units ___, so it is ___.",
    "El punto está ___ unidades a la ___ y ___ unidades ___, así que es ___.",
  ),
};

// ── 2. Area and volume (compose and decompose) ───────────────────────────
export const areaVolume = {
  id: "area-volume",
  grade: 6,
  title: L("Area and volume", "Área y volumen"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    if (r.next() < 0.5)
      return { seed, mode: "prism", l: r.int(2, 6), w: r.int(2, 5), h: r.int(2, 5) };
    const W = r.int(6, 10);
    const H = r.int(5, 9);
    return { seed, mode: "lshape", W, H, cw: r.int(2, W - 3), ch: r.int(2, H - 3) };
  },
  solution: (p) => (p.mode === "prism" ? q(p.l * p.w * p.h) : q(p.W * p.H - p.cw * p.ch)),
  start: (p) => (p.mode === "prism" ? { cols: 1, rows: 1, layers: 0 } : { cut: 0 }),
  controls(p, s) {
    if (p.mode === "prism")
      return [
        {
          key: "cols",
          label: L("Cubes in a row", "Cubos en una fila"),
          min: 1,
          max: 8,
          value: s.cols,
        },
        { key: "rows", label: L("Rows", "Filas"), min: 1, max: 8, value: s.rows },
        { key: "layers", label: L("Layers", "Capas"), min: 0, max: 8, value: s.layers },
      ];
    return [
      {
        key: "cut",
        label: L(
          "Cut line (0 none, 1 up-down, 2 across)",
          "Línea de corte (0 ninguna, 1 vertical, 2 horizontal)",
        ),
        min: 0,
        max: 2,
        value: s.cut,
      },
    ];
  },
  set: (p, s, key, v) =>
    p.mode === "prism"
      ? { ...s, [key]: clamp(v, key === "layers" ? 0 : 1, 8) }
      : { cut: clamp(v, 0, 2) },
  prompt: (p) =>
    p.mode === "prism"
      ? L(
          `A box is ${p.l} units long, ${p.w} units wide and ${p.h} units tall. Fill it with unit cubes. What is its volume?`,
          `Una caja mide ${p.l} unidades de largo, ${p.w} de ancho y ${p.h} de alto. Llénala con cubos unitarios. ¿Cuál es su volumen?`,
        )
      : L(
          `The L-shaped floor is a ${p.W} by ${p.H} rectangle with a ${p.cw} by ${p.ch} corner missing. Cut it into rectangles. What is its area?`,
          `El piso en forma de L es un rectángulo de ${p.W} por ${p.H} al que le falta una esquina de ${p.cw} por ${p.ch}. Córtalo en rectángulos. ¿Cuál es su área?`,
        ),
  predict: L(
    "Estimate first: about how many unit squares or cubes?",
    "Estima primero: ¿más o menos cuántos cuadrados o cubos unitarios?",
  ),
  pieces(p, s) {
    if (p.mode !== "lshape" || s.cut === 0) return [];
    if (s.cut === 1)
      return [
        { x: 0, y: 0, w: p.W - p.cw, h: p.H },
        { x: p.W - p.cw, y: p.ch, w: p.cw, h: p.H - p.ch },
      ];
    return [
      { x: 0, y: p.ch, w: p.W, h: p.H - p.ch },
      { x: 0, y: 0, w: p.W - p.cw, h: p.ch },
    ];
  },
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    if (p.mode === "prism") {
      if (R.eq(t, q(p.l + p.w + p.h))) return wrong("added");
      if (R.eq(t, q(p.l * p.w))) return wrong("base-only");
      if (R.eq(t, q(2 * (p.l * p.w + p.l * p.h + p.w * p.h)))) return wrong("surface-area");
      return wrong();
    }
    if (R.eq(t, q(p.W * p.H))) return wrong("outer-rect");
    if (R.eq(t, q(2 * (p.W + p.H)))) return wrong("perimeter");
    if (R.eq(t, q(p.W * p.H + p.cw * p.ch))) return wrong("added-cut");
    return wrong();
  },
  explain(p, s, lang) {
    if (p.mode === "prism") {
      const n = s.cols * s.rows * s.layers;
      return lang === "es"
        ? `Construiste ${s.layers} capas de ${s.cols} × ${s.rows} cubos: ${n} cubos unitarios.`
        : `You built ${s.layers} layers of ${s.cols} × ${s.rows} cubes: ${n} unit cubes.`;
    }
    const pcs = this.pieces(p, s);
    if (!pcs.length)
      return say(L("The shape is not cut yet.", "La figura aún no está cortada."), lang);
    const parts = pcs.map((c) => `${c.w} × ${c.h} = ${c.w * c.h}`);
    return lang === "es"
      ? `Dos rectángulos: ${parts.join(" y ")}.`
      : `Two rectangles: ${parts.join(" and ")}.`;
  },
  feedback: {
    added: L(
      "The side lengths were added. Volume counts cubes: rows times columns times layers.",
      "Sumaste las medidas. El volumen cuenta cubos: filas por columnas por capas.",
    ),
    "base-only": L(
      "That is one layer of cubes. How many layers fill the box?",
      "Esa es una sola capa de cubos. ¿Cuántas capas llenan la caja?",
    ),
    "surface-area": L(
      "That counts the faces on the outside (surface area), not the cubes inside.",
      "Eso cuenta las caras de afuera (área de superficie), no los cubos de adentro.",
    ),
    "outer-rect": L(
      "That is the whole rectangle. The missing corner is not part of the floor.",
      "Ese es el rectángulo completo. La esquina que falta no es parte del piso.",
    ),
    perimeter: L(
      "That is the distance around (perimeter). Area counts the squares inside.",
      "Esa es la distancia alrededor (perímetro). El área cuenta los cuadrados de adentro.",
    ),
    "added-cut": L(
      "The missing corner was added. It should be taken away.",
      "Sumaste la esquina que falta. Se debe quitar.",
    ),
  },
  hints: [
    L(
      "Build or cut the shape so every piece is a rectangle or a box.",
      "Construye o corta la figura para que cada pieza sea un rectángulo o una caja.",
    ),
    L("Find each piece, then combine them.", "Halla cada pieza y luego combínalas."),
  ],
  frame: L(
    "I split it into ___ and ___, so the total is ___.",
    "La dividí en ___ y ___, así que el total es ___.",
  ),
};

// ── 3. Transformations ───────────────────────────────────────────────────
const KINDS = ["translate", "reflect-x", "reflect-y", "rotate-90", "rotate-180", "dilate-2"];
/** Applies the student's controls in a fixed order: scale, rotate (counterclockwise), reflect, translate. */
export function transformPoint([x, y], s) {
  let X = x * s.scale;
  let Y = y * s.scale;
  for (let i = 0; i < s.turns; i += 1) [X, Y] = [-Y, X];
  if (s.flipX) Y = -Y; // reflect over the x-axis
  if (s.flipY) X = -X; // reflect over the y-axis
  return [X + s.dx, Y + s.dy];
}
const ID = { dx: 0, dy: 0, flipX: 0, flipY: 0, turns: 0, scale: 1 };
const sameShape = (a, b) => a.every((v, i) => v[0] === b[i][0] && v[1] === b[i][1]);

export const transformations = {
  id: "transformations",
  grade: 8,
  title: L("Transformations", "Transformaciones"),
  answer: "state",
  generate(seed) {
    const r = rng(seed);
    const kind = r.pick(KINDS);
    const small = kind === "dilate-2";
    const x0 = r.int(1, small ? 2 : 3);
    const y0 = r.int(1, small ? 2 : 3);
    const w = small ? 2 : r.int(2, 3);
    const h = small ? 2 : r.int(2, 3);
    const tri = [
      [x0, y0],
      [x0 + w, y0],
      [x0, y0 + h],
    ];
    let dx = 0;
    let dy = 0;
    if (kind === "translate") {
      dx = r.sign() * r.int(1, 4);
      dy = r.sign() * r.int(1, 4);
      if (dx === dy) dy = -dy;
    }
    return { seed, kind, tri, dx, dy };
  },
  target(p) {
    const t = { ...ID };
    if (p.kind === "translate") Object.assign(t, { dx: p.dx, dy: p.dy });
    if (p.kind === "reflect-x") t.flipX = 1;
    if (p.kind === "reflect-y") t.flipY = 1;
    if (p.kind === "rotate-90") t.turns = 1;
    if (p.kind === "rotate-180") t.turns = 2;
    if (p.kind === "dilate-2") t.scale = 2;
    return p.tri.map((v) => transformPoint(v, t));
  },
  solution(p) {
    return this.target(p);
  },
  start: () => ({ ...ID }),
  controls: (p, s) => [
    {
      key: "dx",
      label: L("Slide right (+) or left (−)", "Desliza a la derecha (+) o a la izquierda (−)"),
      min: -8,
      max: 8,
      value: s.dx,
    },
    {
      key: "dy",
      label: L("Slide up (+) or down (−)", "Desliza arriba (+) o abajo (−)"),
      min: -8,
      max: 8,
      value: s.dy,
    },
    {
      key: "flipX",
      label: L("Reflect over the x-axis (0 or 1)", "Refleja sobre el eje x (0 o 1)"),
      min: 0,
      max: 1,
      value: s.flipX,
    },
    {
      key: "flipY",
      label: L("Reflect over the y-axis (0 or 1)", "Refleja sobre el eje y (0 o 1)"),
      min: 0,
      max: 1,
      value: s.flipY,
    },
    {
      key: "turns",
      label: L(
        "Quarter turns counterclockwise about (0, 0)",
        "Cuartos de vuelta en sentido antihorario sobre (0, 0)",
      ),
      min: 0,
      max: 3,
      value: s.turns,
    },
    {
      key: "scale",
      label: L("Scale factor from (0, 0)", "Factor de escala desde (0, 0)"),
      min: 1,
      max: 3,
      value: s.scale,
    },
  ],
  set(p, s, key, v) {
    const lim = {
      dx: [-8, 8],
      dy: [-8, 8],
      flipX: [0, 1],
      flipY: [0, 1],
      turns: [0, 3],
      scale: [1, 3],
    }[key];
    return lim ? { ...s, [key]: clamp(v, lim[0], lim[1]) } : s;
  },
  image(p, s) {
    return p.tri.map((v) => transformPoint(v, s));
  },
  prompt(p) {
    const what = {
      translate: L(
        `Translate the triangle ${signed(p.dx)} in x and ${signed(p.dy)} in y.`,
        `Traslada el triángulo ${signed(p.dx)} en x y ${signed(p.dy)} en y.`,
      ),
      "reflect-x": L(
        "Reflect the triangle over the x-axis.",
        "Refleja el triángulo sobre el eje x.",
      ),
      "reflect-y": L(
        "Reflect the triangle over the y-axis.",
        "Refleja el triángulo sobre el eje y.",
      ),
      "rotate-90": L(
        "Rotate the triangle 90° counterclockwise about the origin.",
        "Rota el triángulo 90° en sentido antihorario alrededor del origen.",
      ),
      "rotate-180": L(
        "Rotate the triangle 180° about the origin.",
        "Rota el triángulo 180° alrededor del origen.",
      ),
      "dilate-2": L(
        "Dilate the triangle by a scale factor of 2 from the origin.",
        "Dilata el triángulo con un factor de escala de 2 desde el origen.",
      ),
    };
    return what[p.kind];
  },
  predict: L(
    "Predict: where will point A land? Write its coordinates.",
    "Predice: ¿dónde quedará el punto A? Escribe sus coordenadas.",
  ),
  check(p, s) {
    const img = this.image(p, s);
    const tgt = this.target(p);
    if (sameShape(img, tgt)) return right();
    const tries = {
      translate: [
        [{ ...ID, dx: p.dy, dy: p.dx }, "swapped-xy"],
        [{ ...ID, dx: -p.dx, dy: -p.dy }, "opposite"],
      ],
      "reflect-x": [[{ ...ID, flipY: 1 }, "wrong-axis"]],
      "reflect-y": [[{ ...ID, flipX: 1 }, "wrong-axis"]],
      "rotate-90": [[{ ...ID, turns: 3 }, "rotation-direction"]],
      "rotate-180": [
        [{ ...ID, flipX: 1 }, "reflected-not-rotated"],
        [{ ...ID, flipY: 1 }, "reflected-not-rotated"],
      ],
      "dilate-2": [[{ ...ID, dx: p.tri[0][0], dy: p.tri[0][1] }, "slid-not-scaled"]],
    }[p.kind];
    for (const [st, code] of tries) if (sameShape(img, this.image(p, st))) return wrong(code);
    if (sameShape(img, p.tri)) return wrong("no-move");
    return wrong();
  },
  explain(p, s, lang) {
    const img = this.image(p, s);
    const names = ["A′", "B′", "C′"];
    const list = img.map((v, i) => `${names[i]} ${pt(v[0], v[1])}`).join(", ");
    const pre = p.tri.map((v, i) => `${"ABC"[i]} ${pt(v[0], v[1])}`).join(", ");
    return lang === "es"
      ? `Original: ${pre}. Imagen: ${list}.`
      : `Original: ${pre}. Image: ${list}.`;
  },
  feedback: {
    "swapped-xy": L(
      "The slide amounts are switched between x and y.",
      "Las cantidades del deslizamiento están cambiadas entre x y y.",
    ),
    opposite: L(
      "The slide went the opposite way. Check the signs.",
      "El deslizamiento fue en la dirección contraria. Revisa los signos.",
    ),
    "wrong-axis": L(
      "That is a reflection over the other axis.",
      "Esa es una reflexión sobre el otro eje.",
    ),
    "rotation-direction": L(
      "That turn is clockwise. Counterclockwise turns go the other way.",
      "Ese giro es en sentido horario. El sentido antihorario va al revés.",
    ),
    "reflected-not-rotated": L(
      "That is a reflection. A 180° rotation changes the signs of both coordinates.",
      "Esa es una reflexión. Una rotación de 180° cambia el signo de las dos coordenadas.",
    ),
    "slid-not-scaled": L(
      "The triangle slid but kept its size. A dilation changes the size from the origin.",
      "El triángulo se deslizó pero no cambió de tamaño. Una dilatación cambia el tamaño desde el origen.",
    ),
    "no-move": L(
      "The image is still on top of the original. Use the controls to move it.",
      "La imagen sigue encima del original. Usa los controles para moverla.",
    ),
  },
  hints: [
    L("Follow one vertex, A. Where must it go?", "Sigue un vértice, A. ¿A dónde debe ir?"),
    L(
      "Check the rule on each coordinate: what happens to x, what happens to y?",
      "Revisa la regla en cada coordenada: ¿qué le pasa a x y qué le pasa a y?",
    ),
  ],
  frame: L(
    "Point A moved from ___ to ___ because the rule ___.",
    "El punto A pasó de ___ a ___ porque la regla ___.",
  ),
};

// ── 4. Similarity (scale factor) ─────────────────────────────────────────
const SCALES = [
  [2, 1],
  [3, 1],
  [1, 2],
  [3, 2],
  [5, 2],
];
export const similarity = {
  id: "similarity",
  grade: 7,
  title: L("Scale factor and similar figures", "Factor de escala y figuras semejantes"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const [kn, kd] = r.pick(SCALES);
    const s1 = r.pick([2, 4, 6]);
    let s2 = r.pick([2, 4, 6, 8]);
    if (s2 === s1) s2 += 2;
    return { seed, kn, kd, s1, s2 };
  },
  k: (p) => q(p.kn, p.kd),
  solution(p) {
    return R.mul(q(p.s2), this.k(p));
  },
  start: () => ({ halves: 2 }),
  controls: (p, s) => [
    {
      key: "halves",
      label: L("Scale factor (in halves)", "Factor de escala (en medios)"),
      min: 1,
      max: 8,
      value: s.halves,
    },
  ],
  set: (p, s, key, v) => ({ halves: clamp(v, 1, 8) }),
  prompt(p) {
    const w = fmt(R.mul(q(p.s1), this.k(p)));
    return L(
      `A rectangle is ${p.s1} cm wide and ${p.s2} cm tall. A similar copy is ${w} cm wide. How tall is the copy?`,
      `Un rectángulo mide ${p.s1} cm de ancho y ${p.s2} cm de alto. Una copia semejante mide ${w} cm de ancho. ¿Cuánto mide de alto la copia?`,
    );
  },
  predict: L(
    "Is the copy bigger or smaller than the original?",
    "¿La copia es más grande o más pequeña que el original?",
  ),
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    const k = this.k(p);
    const grow = R.sub(R.mul(q(p.s1), k), q(p.s1));
    if (R.eq(t, R.add(q(p.s2), grow))) return wrong("additive");
    if (R.eq(t, R.div(q(p.s2), k))) return wrong("inverted");
    return wrong();
  },
  explain(p, s, lang) {
    const k = q(s.halves, 2);
    const w = fmt(R.mul(q(p.s1), k));
    const h = fmt(R.mul(q(p.s2), k));
    return lang === "es"
      ? `Con factor de escala ${fmt(k)}, la copia mide ${w} cm por ${h} cm.`
      : `With scale factor ${fmt(k)}, the copy is ${w} cm by ${h} cm.`;
  },
  feedback: {
    additive: L(
      "The same amount was added to both sides. Similar figures multiply every length by the same factor.",
      "Sumaste la misma cantidad a los dos lados. Las figuras semejantes multiplican cada longitud por el mismo factor.",
    ),
    inverted: L(
      "The scale factor went the wrong way. Original to copy, not copy to original.",
      "El factor de escala va al revés. Del original a la copia, no de la copia al original.",
    ),
  },
  hints: [
    L(
      "Find the scale factor: copy width ÷ original width.",
      "Halla el factor de escala: ancho de la copia ÷ ancho original.",
    ),
    L(
      "Set the slider until the copy's width matches. Read the height.",
      "Mueve el control hasta que el ancho de la copia coincida. Lee la altura.",
    ),
  ],
  frame: L(
    "The scale factor is ___, so the height is ___ × ___ = ___.",
    "El factor de escala es ___, así que la altura es ___ × ___ = ___.",
  ),
};

// ── 5. Pythagorean theorem ───────────────────────────────────────────────
const TRIPLES = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [8, 6, 10],
  [4, 3, 5],
  [9, 12, 15],
];
export const pythagorean = {
  id: "pythagorean",
  grade: 8,
  title: L("Pythagorean theorem", "Teorema de Pitágoras"),
  answer: "typed",
  generate(seed) {
    const r = rng(seed);
    const [a, b, c] = r.pick(TRIPLES);
    return { seed, a, b, c, find: r.pick(["c", "b"]) };
  },
  solution: (p) => q(p.find === "c" ? p.c : p.b),
  start: () => ({ a: 1, b: 1 }),
  controls: (p, s) => [
    { key: "a", label: L("Leg a", "Cateto a"), min: 1, max: 15, value: s.a },
    { key: "b", label: L("Leg b", "Cateto b"), min: 1, max: 15, value: s.b },
  ],
  set: (p, s, key, v) => ({ ...s, [key]: clamp(v, 1, 15) }),
  prompt: (p) =>
    p.find === "c"
      ? L(
          `A right triangle has legs ${p.a} and ${p.b}. Build it. How long is the hypotenuse?`,
          `Un triángulo rectángulo tiene catetos de ${p.a} y ${p.b}. Constrúyelo. ¿Cuánto mide la hipotenusa?`,
        )
      : L(
          `A right triangle has one leg ${p.a} and hypotenuse ${p.c}. How long is the other leg?`,
          `Un triángulo rectángulo tiene un cateto de ${p.a} y una hipotenusa de ${p.c}. ¿Cuánto mide el otro cateto?`,
        ),
  predict: L(
    "Is the missing side longer or shorter than the side next to it? Why?",
    "¿El lado que falta es más largo o más corto que el lado de al lado? ¿Por qué?",
  ),
  check(p, s, response) {
    const t = parseNumber(response);
    if (!t) return wrong("unreadable");
    if (R.eq(t, this.solution(p))) return right();
    if (p.find === "c") {
      if (R.eq(t, q(p.a + p.b))) return wrong("added-legs");
      if (R.eq(t, q(p.a * p.a + p.b * p.b))) return wrong("no-root");
      return wrong();
    }
    if (R.eq(t, q(p.c - p.a))) return wrong("subtracted-sides");
    if (R.eq(t, q(p.c * p.c - p.a * p.a))) return wrong("no-root");
    if (t.d === 1 && t.n * t.n === p.c * p.c + p.a * p.a) return wrong("added-squares");
    return wrong();
  },
  explain(p, s, lang) {
    const sum = s.a * s.a + s.b * s.b;
    return lang === "es"
      ? `Catetos ${s.a} y ${s.b}. Los cuadrados sobre los catetos tienen áreas ${s.a * s.a} y ${s.b * s.b}; juntos, ${sum}. El cuadrado sobre la hipotenusa tiene la misma área.`
      : `Legs ${s.a} and ${s.b}. The squares on the legs have areas ${s.a * s.a} and ${s.b * s.b}; together ${sum}. The square on the hypotenuse has that same area.`;
  },
  feedback: {
    "added-legs": L(
      "The legs were added. The theorem adds the AREAS of the squares on the legs.",
      "Sumaste los catetos. El teorema suma las ÁREAS de los cuadrados sobre los catetos.",
    ),
    "no-root": L(
      "That is the area of the square on the side. The side length is the number that squares to it.",
      "Esa es el área del cuadrado sobre el lado. La longitud es el número que al cuadrado da esa área.",
    ),
    "subtracted-sides": L(
      "Side lengths cannot be subtracted directly. Subtract the areas of the squares.",
      "No se restan las longitudes directamente. Resta las áreas de los cuadrados.",
    ),
    "added-squares": L(
      "The hypotenuse is the longest side, so its square is the biggest. Subtract, do not add.",
      "La hipotenusa es el lado más largo, así que su cuadrado es el mayor. Resta, no sumes.",
    ),
  },
  hints: [
    L(
      "Build the triangle. Compare the areas of the three squares.",
      "Construye el triángulo. Compara las áreas de los tres cuadrados.",
    ),
    L(
      "a² + b² = c². Find the area first, then the side.",
      "a² + b² = c². Halla primero el área y luego el lado.",
    ),
  ],
  frame: L(
    "The squares have areas ___ and ___, so the missing square is ___ and the side is ___.",
    "Los cuadrados tienen áreas ___ y ___, así que el cuadrado que falta es ___ y el lado es ___.",
  ),
};
