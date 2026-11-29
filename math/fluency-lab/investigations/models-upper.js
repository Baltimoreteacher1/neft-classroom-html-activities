// Grades 7 and 8 investigation models: a ratio table with units, an equal-sector spinner, two linear plans on a graph and
// table, and a right triangle with squares on its sides. Every number is computed exactly (rational.js) from the state.
import { div, frac, fracText, mul, show } from "./engine.js";
import { C, action, box, pick, qty, refuse, text } from "./model-kit.js";

// Grade 7 · unit rate: scaling both quantities keeps the rate; the unit rate is the amount for ONE of the second. -------
export const ratetable = {
  kind: "ratetable",
  init: ({ a, b }) => ({ a, b, p: 0, flip: false }),
  actions: (s) => [
    action("double", "Double both", "Duplicar ambos"),
    action("halve", "Halve both", "Reducir ambos a la mitad"),
    s.flip
      ? action("flip", "Show the first rate again", "Mostrar de nuevo la primera tasa")
      : action(
          "flip",
          "Flip: how much of the second quantity for 1 of the first?",
          "Voltear: ¿cuánto del segundo por 1 del primero?",
        ),
  ],
  act(s, id) {
    if (id === "double")
      return s.p >= 2
        ? refuse(
            "The table stops at four times the starting amounts.",
            "La tabla se detiene en cuatro veces las cantidades iniciales.",
          )
        : { state: { ...s, p: s.p + 1 } };
    if (id === "halve")
      return s.p <= -1
        ? refuse(
            "The table stops at half of the starting amounts.",
            "La tabla se detiene en la mitad de las cantidades iniciales.",
          )
        : { state: { ...s, p: s.p - 1 } };
    if (id === "flip") return { state: { ...s, flip: !s.flip } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, units, predicting }) {
    const k = s.p >= 0 ? frac(2 ** s.p) : frac(1, 2 ** -s.p);
    const A = mul(frac(s.a[0], s.a[1]), k);
    const B = mul(frac(s.b[0], s.b[1]), k);
    const perB = div(frac(s.a[0], s.a[1]), frac(s.b[0], s.b[1]));
    const perA = div(frac(s.b[0], s.b[1]), frac(s.a[0], s.a[1]));
    const u1 = pick(lang, units.top.en, units.top.es);
    const u2 = pick(lang, units.bottom.en, units.bottom.es);
    const o1 = pick(lang, units.topOne.en, units.topOne.es);
    const o2 = pick(lang, units.bottomOne.en, units.bottomOne.es);
    const oneB = B.n === 1 && B.d === 1;
    let body = `<rect x="20" y="14" width="300" height="100" fill="#fff" stroke="${C.ink}" stroke-width="2"/><line x1="20" y1="48" x2="320" y2="48" stroke="${C.ink}"/><line x1="170" y1="14" x2="170" y2="114" stroke="${C.ink}"/>`;
    body += text(95, 38, u1, { size: 15 }) + text(245, 38, u2, { size: 15 });
    body +=
      text(95, 78, show(A), { size: 20, fill: C.a }) +
      text(245, 78, show(B), { size: 20, fill: C.b });
    body += text(
      170,
      138,
      predicting
        ? ""
        : s.flip
          ? `${fracText(perA)} ${u2} / ${o1}`
          : `${show(perB)} ${u1} / ${o2}`,
      { size: 16, fill: C.c },
    );
    const q1 = (v) => qty(show(v), v, o1, u1, lang);
    const q2 = (v) => qty(show(v), v, o2, u2, lang);
    const rate = s.flip
      ? pick(
          lang,
          `${q2(perA)} per ${o1}. This is ${u2} per ${o1}, a different rate from ${u1} per ${o2}.`,
          `${q2(perA)} por cada ${o1}. Esto es ${u2} por ${o1}, una tasa distinta de ${u1} por ${o2}.`,
        )
      : pick(
          lang,
          `${oneB ? `When ${u2} reach 1, ${u1} reach ${show(A)}: ` : ""}${q1(perB)} per ${o2}.`,
          `${oneB ? `Cuando ${u2} llegan a 1, ${u1} llegan a ${show(A)}: ` : ""}${q1(perB)} por ${o2}.`,
        );
    const scaled =
      s.p === 0
        ? ""
        : pick(
            lang,
            ` Both amounts were multiplied by ${show(k)}, so the rate does not change.`,
            ` Ambas cantidades se multiplicaron por ${show(k)}, así que la tasa no cambia.`,
          );
    const row = pick(lang, `${q1(A)} in ${q2(B)}.${scaled} `, `${q1(A)} en ${q2(B)}.${scaled} `);
    return {
      svg: box(340, 150, body),
      text: predicting ? row.trim() : row + rate,
      facts: { A: show(A), B: show(B), perB: show(perB), perA: show(perA), atOne: oneB },
    };
  },
};

// Grade 7 · probability: equal sectors make the theoretical probability a count over a count; a few spins need not match. -
const SPINS = [0, 5, 7, 1, 4, 6, 2, 0, 7, 5];
export const spinner = {
  kind: "spinner",
  init: ({ sectors, blue }) => ({ sectors, blue, trials: false }),
  actions: (s) => [
    action("blue+", "Color one more sector blue", "Pintar un sector más de azul"),
    action("blue-", "Color one sector back", "Quitar el azul de un sector"),
    s.trials
      ? action("trials", "Hide the 10 spins", "Ocultar los 10 giros")
      : action("trials", "Show a fixed set of 10 spins", "Mostrar un conjunto fijo de 10 giros"),
  ],
  act(s, id) {
    if (id === "blue+")
      return s.blue >= s.sectors - 1
        ? refuse(
            "Keep at least one sector that is not blue.",
            "Deja al menos un sector que no sea azul.",
          )
        : { state: { ...s, blue: s.blue + 1 } };
    if (id === "blue-")
      return s.blue <= 1
        ? refuse("Keep at least one blue sector.", "Deja al menos un sector azul.")
        : { state: { ...s, blue: s.blue - 1 } };
    if (id === "trials") return { state: { ...s, trials: !s.trials } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, predicting }) {
    const n = s.sectors;
    const cx = 100;
    const cy = 90;
    const r = 78;
    let body = "";
    for (let i = 0; i < n; i += 1) {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
      const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const p = (a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
      const blue = i < s.blue;
      body += `<path d="M ${cx} ${cy} L ${p(a0)} A ${r} ${r} 0 0 1 ${p(a1)} Z" fill="${blue ? "#bfd3f6" : "#fff"}" stroke="${C.ink}" stroke-width="2"/>`;
      const am = (a0 + a1) / 2;
      body += text(
        cx + r * 0.62 * Math.cos(am),
        cy + r * 0.62 * Math.sin(am) + 5,
        blue ? "B" : "",
        { size: 15, fill: C.b },
      );
    }
    const spins = SPINS.map((x) => x % n);
    const trialsBlue = spins.filter((x) => x < s.blue).length;
    if (s.trials) {
      body +=
        text(262, 40, `${trialsBlue} / 10`, { size: 22, fill: C.a }) +
        text(262, 66, pick(lang, "in these spins", "en estos giros"), { size: 13 });
      for (let i = 0; i < 10; i += 1)
        body += `<circle cx="${222 + (i % 5) * 20}" cy="${96 + Math.floor(i / 5) * 22}" r="8" fill="${spins[i] < s.blue ? C.b : "#fff"}" stroke="${C.ink}" stroke-width="1.5"/>`;
    } else body += text(262, 90, predicting ? "?" : `${s.blue}/${n}`, { size: 24, fill: C.b });
    const theory = frac(s.blue, n);
    const line = predicting
      ? pick(
          lang,
          `${n} equal sectors, ${s.blue} blue. Each sector is equally likely.`,
          `${n} sectores iguales, ${s.blue} azules. Cada sector es igualmente probable.`,
        )
      : s.trials
        ? pick(
          lang,
          `In this fixed set of 10 spins, ${trialsBlue} landed on blue (${trialsBlue}/10). The theoretical probability is still ${s.blue}/${n}${theory.d !== n ? ` = ${fracText(theory)}` : ""}. A small set of spins does not have to match it.`,
          `En este conjunto fijo de 10 giros, ${trialsBlue} cayeron en azul (${trialsBlue}/10). La probabilidad teórica sigue siendo ${s.blue}/${n}${theory.d !== n ? ` = ${fracText(theory)}` : ""}. Un conjunto pequeño de giros no tiene que coincidir con ella.`,
        )
      : pick(
          lang,
          `${n} equal sectors, ${s.blue} blue. Each sector is equally likely, so P(blue) = ${s.blue}/${n}${theory.d !== n ? ` = ${fracText(theory)}` : ""}.`,
          `${n} sectores iguales, ${s.blue} azules. Cada sector es igualmente probable, así que P(azul) = ${s.blue}/${n}${theory.d !== n ? ` = ${fracText(theory)}` : ""}.`,
        );
    return {
      svg: box(340, 180, body),
      text: line,
      facts: { blue: s.blue, sectors: n, theory: fracText(theory), trialsBlue, trialsN: 10 },
    };
  },
};

// Grade 8 · slope: the intercept says where a line starts, the slope says how fast it grows. -----------------------------
export const lines = {
  kind: "lines",
  init: ({ planA, planB }) => ({ planA, planB, x: 0 }),
  actions: () => [
    action("x+", "Next step", "Siguiente paso"),
    action("x-", "Previous step", "Paso anterior"),
  ],
  act(s, id, params) {
    const max = params.xmax ?? 6;
    if (id === "x+")
      return s.x >= max
        ? refuse(`The table stops at x = ${max}.`, `La tabla se detiene en x = ${max}.`)
        : { state: { ...s, x: s.x + 1 } };
    if (id === "x-")
      return s.x <= 0
        ? refuse("x starts at 0.", "x empieza en 0.")
        : { state: { ...s, x: s.x - 1 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, units, params, predicting }) {
    if (predicting) {
      const eq = (p) => `y = ${p.b} + ${p.m}x`;
      const axes = `<line x1="40" y1="140" x2="300" y2="140" stroke="${C.ink}"/><line x1="40" y1="20" x2="40" y2="140" stroke="${C.ink}"/>`;
      return { svg: box(340, 172, axes), text: pick(lang, `Plan A: ${eq(s.planA)}. Plan B: ${eq(s.planB)}.`, `Plan A: ${eq(s.planA)}. Plan B: ${eq(s.planB)}.`), facts: { x: s.x } };
    }
    const xmax = params.xmax ?? 6;
    const y = (p, x) => p.b + p.m * x;
    const top = Math.max(y(s.planA, xmax), y(s.planB, xmax));
    const X = (x) => 40 + (x / xmax) * 260;
    const Y = (v) => 140 - (v / top) * 120;
    let body = `<line x1="40" y1="140" x2="300" y2="140" stroke="${C.ink}"/><line x1="40" y1="20" x2="40" y2="140" stroke="${C.ink}"/>`;
    body += `<polyline points="${[0, xmax].map((x) => `${X(x)},${Y(y(s.planA, x))}`).join(" ")}" fill="none" stroke="${C.a}" stroke-width="3"/>`;
    body += `<polyline points="${[0, xmax].map((x) => `${X(x)},${Y(y(s.planB, x))}`).join(" ")}" fill="none" stroke="${C.b}" stroke-width="3" stroke-dasharray="8 5"/>`;
    body += `<circle cx="${X(s.x)}" cy="${Y(y(s.planA, s.x))}" r="6" fill="${C.a}"/><circle cx="${X(s.x)}" cy="${Y(y(s.planB, s.x))}" r="6" fill="${C.b}"/>`;
    body +=
      text(X(xmax) - 4, Y(y(s.planA, xmax)) - 8, "A", { size: 15, fill: C.a }) +
      text(X(xmax) - 4, Y(y(s.planB, xmax)) + 18, "B", { size: 15, fill: C.b });
    body += text(170, 160, `x = ${s.x}`, { size: 14 });
    const a = y(s.planA, s.x);
    const b = y(s.planB, s.x);
    const cross = frac(s.planA.b - s.planB.b, s.planB.m - s.planA.m);
    const hi = a > b ? "A" : b > a ? "B" : null;
    const unitW = pick(lang, units.y.en, units.y.es);
    const per = pick(lang, units.per.en, units.per.es);
    const startsHigher = s.planA.b > s.planB.b ? "A" : "B";
    const fasterGrowth = s.planA.m > s.planB.m ? "A" : "B";
    const line = pick(
      lang,
      `At x = ${s.x}: plan A has y = ${a} and plan B has y = ${b} (y is in ${unitW})${hi ? `; plan ${hi} is higher` : "; they are equal"}. Plan ${startsHigher} starts higher (${s.planA.b} versus ${s.planB.b}). Plan ${fasterGrowth} grows faster (${Math.max(s.planA.m, s.planB.m)} per ${per} versus ${Math.min(s.planA.m, s.planB.m)}). The plans are equal at x = ${fracText(cross)}.`,
      `Con x = ${s.x}: el plan A tiene y = ${a} y el plan B tiene y = ${b} (y está en ${unitW})${hi ? `; el plan ${hi} es mayor` : "; son iguales"}. El plan ${startsHigher} empieza más alto (${s.planA.b} frente a ${s.planB.b}). El plan ${fasterGrowth} crece más rápido (${Math.max(s.planA.m, s.planB.m)} por ${per} frente a ${Math.min(s.planA.m, s.planB.m)}). Los planes son iguales en x = ${fracText(cross)}.`,
    );
    return {
      svg: box(340, 172, body),
      text: line,
      facts: { x: s.x, a, b, startsHigher, fasterGrowth, higher: hi ?? "tie", cross: fracText(cross) },
    };
  },
};

// Grade 8 · Pythagorean theorem: areas of the squares on the legs add to the area of the square on the long side. ------
export const pythagoras = {
  kind: "pythagoras",
  init: ({ a, b }) => ({ a, b, right: true }),
  actions: (s) => [
    action("a+", "Longer leg a", "Cateto a más largo"),
    action("a-", "Shorter leg a", "Cateto a más corto"),
    action("b+", "Longer leg b", "Cateto b más largo"),
    action("b-", "Shorter leg b", "Cateto b más corto"),
    s.right
      ? action(
          "corner",
          "Open the corner wider than a right angle",
          "Abrir la esquina más que un ángulo recto",
        )
      : action(
          "corner",
          "Make the corner a right angle",
          "Volver a hacer la esquina un ángulo recto",
        ),
  ],
  act(s, id) {
    const step = { "a+": ["a", 1], "a-": ["a", -1], "b+": ["b", 1], "b-": ["b", -1] }[id];
    if (step) {
      const next = s[step[0]] + step[1];
      return next < 1 || next > 12
        ? refuse(
            "Legs in this model run from 1 to 12.",
            "Los catetos de este modelo van de 1 a 12.",
          )
        : { state: { ...s, [step[0]]: next } };
    }
    if (id === "corner") return { state: { ...s, right: !s.right } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, predicting }) {
    const sumSq = s.a * s.a + s.b * s.b;
    const c = Math.sqrt(sumSq);
    const whole = Number.isInteger(c);
    // Unit coordinates (y down). The right-angle corner O is at the origin; "wide" leans the b leg past 90 degrees.
    const theta = s.right ? Math.PI / 2 : (110 * Math.PI) / 180;
    const O = [0, 0];
    const B = [s.a, 0];
    const Cc = [s.b * Math.cos(theta), -s.b * Math.sin(theta)];
    const centroid = [(O[0] + B[0] + Cc[0]) / 3, (O[1] + B[1] + Cc[1]) / 3];
    const square = (P, Q) => {
      const dx = Q[0] - P[0];
      const dy = Q[1] - P[1];
      const mid = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
      const out = (mid[0] - centroid[0]) * -dy + (mid[1] - centroid[1]) * dx >= 0 ? [-dy, dx] : [dy, -dx];
      return [P, Q, [Q[0] + out[0], Q[1] + out[1]], [P[0] + out[0], P[1] + out[1]]];
    };
    const sqA = square(O, B);
    const sqB = square(Cc, O);
    const sqC = square(B, Cc);
    const all = [O, B, Cc, ...sqA, ...sqB, ...sqC];
    const minX = Math.min(...all.map((p) => p[0]));
    const maxX = Math.max(...all.map((p) => p[0]));
    const minY = Math.min(...all.map((p) => p[1]));
    const maxY = Math.max(...all.map((p) => p[1]));
    const k = Math.min(316 / (maxX - minX), 176 / (maxY - minY));
    const P = (p) => [(12 + (p[0] - minX) * k).toFixed(1), (12 + (p[1] - minY) * k).toFixed(1)];
    const poly = (pts, fill, stroke) => `<polygon points="${pts.map((p) => P(p).join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    const mid = (pts) => P([(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2]);
    const label = (pts, str, fill) => {
      const [x, y] = mid(pts);
      return text(Number(x), Number(y) + 5, str, { size: 15, fill });
    };
    let body = poly(sqA, "#eaf0fd", C.b) + poly(sqB, "#fdf0ea", C.a) + poly(sqC, s.right ? "#e6f4f1" : "#fff", s.right ? C.c : C.line);
    body += poly([O, B, Cc], "#fff", C.ink);
    body += label(sqA, String(s.a * s.a), C.b) + label(sqB, String(s.b * s.b), C.a) + label(sqC, s.right && !predicting ? String(sumSq) : "?", C.c);
    const approx = (Math.round(c * 10) / 10).toString();
    const line = predicting
      ? pick(
          lang,
          `A right triangle with legs ${s.a} and ${s.b}. The squares on the legs have areas ${s.a * s.a} and ${s.b * s.b}.`,
          `Un triángulo rectángulo con catetos ${s.a} y ${s.b}. Los cuadrados sobre los catetos tienen áreas ${s.a * s.a} y ${s.b * s.b}.`,
        )
      : s.right
        ? pick(
          lang,
          `A right triangle with legs ${s.a} and ${s.b}. The squares on the legs have areas ${s.a * s.a} and ${s.b * s.b}. Their sum, ${sumSq}, is the AREA of the square on the long side, not its length. The long side is that square’s side: √${sumSq} ${whole ? `= ${c}` : `≈ ${approx}`}.`,
          `Un triángulo rectángulo con catetos ${s.a} y ${s.b}. Los cuadrados sobre los catetos tienen áreas ${s.a * s.a} y ${s.b * s.b}. Su suma, ${sumSq}, es el ÁREA del cuadrado sobre el lado largo, no su longitud. El lado largo es el lado de ese cuadrado: √${sumSq} ${whole ? `= ${c}` : `≈ ${approx}`}.`,
        )
      : pick(
          lang,
          `The corner is now wider than a right angle. The squares on the legs still have areas ${s.a * s.a} and ${s.b * s.b}, but their sum, ${sumSq}, is no longer the area of the square on the long side, which is now longer. The rule works only when the corner is a right angle.`,
          `La esquina ahora es más abierta que un ángulo recto. Los cuadrados sobre los catetos siguen teniendo áreas ${s.a * s.a} y ${s.b * s.b}, pero su suma, ${sumSq}, ya no es el área del cuadrado sobre el lado largo, que ahora es más largo. La regla solo funciona cuando la esquina es un ángulo recto.`,
        );
    return { svg: box(340, 200, body), text: line, facts: { a: s.a, b: s.b, aSq: s.a * s.a, bSq: s.b * s.b, sumSq, c: whole ? c : null, right: s.right } };
  },
};
