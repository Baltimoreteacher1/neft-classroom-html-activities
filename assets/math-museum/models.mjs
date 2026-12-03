// Original SVG exhibits for the Math Museum. Pure functions: no DOM, no storage.
const TEAL = "#0f766e";
const AMBER = "#b45309";
const INK = "#1f2937";
const svg = (body, label) =>
  `<svg viewBox="0 0 240 160" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" style="background:white;width:100%;height:auto"><title>${label}</title>${body}</svg>`;
const rect = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="white" stroke-width="1"/>`;
const tiles = (a, b) => {
  let out = "";
  for (let i = 0; i < a + b; i++) out += rect(8 + (i % 12) * 19, 8 + Math.floor(i / 12) * 19, 17, 17, i < a ? TEAL : AMBER);
  return out;
};
const bars = (vals, max) => vals.map((v, i) => rect(30 + i * 70, 140 - (v / max) * 120, 50, (v / max) * 120, i % 2 ? AMBER : TEAL) + `<text x="${55 + i * 70}" y="${134 - (v / max) * 120}" text-anchor="middle" font-size="12" fill="${INK}">${v}</text>`).join("");
const L = (en, es) => ({ en, es });

// Each room: title, concept, labels, min, max, start, build(values) -> model pieces.
export const ROOMS = {
  1: { title: L("Mosaic Hall", "Sala de mosaicos"), concept: L("Two colors can be compared by counting each part and the whole.", "Dos colores se comparan contando cada parte y el total."),
    labels: [L("Teal tiles", "Baldosas verdes"), L("Amber tiles", "Baldosas ámbar")], min: [1, 1], max: [12, 12], start: [4, 3],
    build: (v) => ({ svg: tiles(v[0], v[1]), eq: `${v[0]} + ${v[1]} = ${v[0] + v[1]}`, answer: v[0] + v[1],
      notice: L(`The mosaic has ${v[0]} teal and ${v[1]} amber tiles.`, `El mosaico tiene ${v[0]} baldosas verdes y ${v[1]} ámbar.`),
      question: L("How many tiles are in the mosaic?", "¿Cuántas baldosas tiene el mosaico?"),
      hint: L("Count each color, then combine the two counts.", "Cuenta cada color y luego junta los dos conteos."),
      explain: L("I changed the tiles and saw that...", "Cambié las baldosas y vi que..."), talk: L("Which color would you add to make the colors equal?", "¿Qué color agregarías para igualar los colores?") }) },
  2: { title: L("Statistics Gallery", "Galería de estadística"), concept: L("The range shows how spread out the data is.", "El rango muestra qué tan dispersos están los datos."),
    labels: [L("Bar 1", "Barra 1"), L("Bar 2", "Barra 2"), L("Bar 3", "Barra 3")], min: [1, 1, 1], max: [20, 20, 20], start: [6, 12, 9],
    build: (v) => ({ svg: bars(v, 20), eq: `${Math.max(...v)} − ${Math.min(...v)} = ${Math.max(...v) - Math.min(...v)}`, answer: Math.max(...v) - Math.min(...v),
      notice: L(`The three bars are ${v.join(", ")}.`, `Las tres barras son ${v.join(", ")}.`),
      question: L("What is the range (largest minus smallest)?", "¿Cuál es el rango (mayor menos menor)?"),
      hint: L("Find the tallest and shortest bars first.", "Primero busca la barra más alta y la más baja."),
      explain: L("When I moved one bar, the range...", "Cuando moví una barra, el rango..."), talk: L("Can you change a bar without changing the range?", "¿Puedes cambiar una barra sin cambiar el rango?") }) },
  3: { title: L("Ratio Tapestry", "Tapiz de razones"), concept: L("A ratio pattern can be repeated to make equivalent ratios.", "Un patrón de razón se puede repetir para hacer razones equivalentes."),
    labels: [L("Teal tiles", "Baldosas verdes"), L("Amber tiles", "Baldosas ámbar"), L("Copies of the pattern", "Copias del patrón")], min: [1, 1, 1], max: [5, 5, 4], start: [2, 3, 3],
    build: (v) => ({ svg: tiles(v[0] * v[2], v[1] * v[2]), eq: `${v[0]} : ${v[1]} = ${v[0] * v[2]} : ${v[1] * v[2]}`, answer: (v[0] + v[1]) * v[2],
      notice: L(`The pattern ${v[0]} teal to ${v[1]} amber is repeated ${v[2]} times.`, `El patrón de ${v[0]} verdes por ${v[1]} ámbar se repite ${v[2]} veces.`),
      question: L("How many tiles are there in all copies?", "¿Cuántas baldosas hay en todas las copias?"),
      hint: L("Find the tiles in one pattern, then repeat it.", "Halla las baldosas de un patrón y luego repítelo."),
      explain: L("The ratio stays the same because...", "La razón se mantiene porque..."), talk: L("How do you know the colors stay in the same ratio?", "¿Cómo sabes que los colores mantienen la misma razón?") }) },
  4: { title: L("Percent Window", "Ventana de porcentajes"), concept: L("A percent is a part out of 100 that scales to any whole.", "Un porcentaje es una parte de 100 que se ajusta a cualquier total."),
    labels: [L("Percent", "Porcentaje"), L("Whole amount", "Cantidad total")], min: [5, 10], max: [100, 80], start: [25, 40],
    build: (v) => { let g = ""; for (let i = 0; i < 100; i++) g += rect(20 + (i % 10) * 20, 6 + Math.floor(i / 10) * 14, 18, 12, i < v[0] ? TEAL : "#d1d5db");
      return { svg: svg(g, `${v[0]} of 100 squares shaded`).replace(/^<svg[^>]*>|<\/svg>$/g, ""), eq: `${v[0]}% of ${v[1]} = ${v[0] * v[1] / 100}`, answer: v[0] * v[1] / 100,
      notice: L(`${v[0]} of 100 squares are shaded. The whole amount is ${v[1]}.`, `${v[0]} de 100 cuadros están sombreados. El total es ${v[1]}.`),
      question: L(`What is ${v[0]}% of ${v[1]}?`, `¿Cuánto es ${v[0]}% de ${v[1]}?`),
      hint: L("Think of the percent as a fraction out of 100.", "Piensa en el porcentaje como una fracción de 100."),
      explain: L("A percent of a whole means...", "Un porcentaje de un total significa..."), talk: L("What happens to the answer if the whole doubles?", "¿Qué le pasa a la respuesta si el total se duplica?") }; } },
  5: { title: L("Prism Pavilion", "Pabellón de prismas"), concept: L("Volume counts unit cubes in layers.", "El volumen cuenta cubos unitarios en capas."),
    labels: [L("Length", "Largo"), L("Width", "Ancho"), L("Height", "Alto")], min: [1, 1, 1], max: [8, 8, 8], start: [4, 3, 2],
    build: (v) => { const [l, w, h] = v; const d = 8; const pts = (x, y) => `${x},${y}`; const X = 40, Y = 120, s = 14;
      const front = `<polygon points="${pts(X, Y)} ${pts(X + l * s, Y)} ${pts(X + l * s, Y - h * s)} ${pts(X, Y - h * s)}" fill="${TEAL}" stroke="white"/>`;
      const side = `<polygon points="${pts(X + l * s, Y)} ${pts(X + l * s + w * d, Y - w * d)} ${pts(X + l * s + w * d, Y - h * s - w * d)} ${pts(X + l * s, Y - h * s)}" fill="${AMBER}" stroke="white"/>`;
      const top = `<polygon points="${pts(X, Y - h * s)} ${pts(X + l * s, Y - h * s)} ${pts(X + l * s + w * d, Y - h * s - w * d)} ${pts(X + w * d, Y - h * s - w * d)}" fill="#5eead4" stroke="white"/>`;
      return { svg: front + side + top, eq: `${l} × ${w} × ${h} = ${l * w * h}`, answer: l * w * h,
      notice: L(`The prism is ${l} long, ${w} wide and ${h} tall.`, `El prisma mide ${l} de largo, ${w} de ancho y ${h} de alto.`),
      question: L("What is the volume in cubic units?", "¿Cuál es el volumen en unidades cúbicas?"),
      hint: L("Find the cubes in one layer, then count the layers.", "Halla los cubos de una capa y cuenta las capas."),
      explain: L("When one side grew, the volume...", "Cuando un lado creció, el volumen..."), talk: L("Which side change adds the most cubes?", "¿Qué cambio de lado agrega más cubos?") }; } },
  6: { title: L("Expression Studio", "Estudio de expresiones"), concept: L("An expression gives a rule you can evaluate for any value.", "Una expresión da una regla que puedes evaluar con cualquier valor."),
    labels: [L("Value of x", "Valor de x"), L("Times x", "Veces x"), L("Plus", "Más")], min: [0, 1, 0], max: [10, 6, 10], start: [3, 2, 4],
    build: (v) => ({ svg: bars([v[1] * v[0], v[2]], Math.max(60, v[1] * v[0], v[2]) ), eq: `${v[1]}x + ${v[2]} with x = ${v[0]} → ${v[1] * v[0] + v[2]}`, answer: v[1] * v[0] + v[2],
      notice: L(`The expression is ${v[1]}x + ${v[2]} and x is ${v[0]}.`, `La expresión es ${v[1]}x + ${v[2]} y x es ${v[0]}.`),
      question: L(`What is ${v[1]}x + ${v[2]} when x = ${v[0]}?`, `¿Cuánto es ${v[1]}x + ${v[2]} cuando x = ${v[0]}?`),
      hint: L("Multiply first, then add.", "Multiplica primero y luego suma."),
      explain: L("Changing x changed the value because...", "Cambiar x cambió el valor porque..."), talk: L("What value of x makes the expression 20?", "¿Qué valor de x hace que la expresión sea 20?") }) },
  7: { title: L("Coordinate Garden", "Jardín de coordenadas"), concept: L("An ordered pair names a place by moving right, then up.", "Un par ordenado nombra un lugar moviéndose a la derecha y luego arriba."),
    labels: [L("Right (x)", "Derecha (x)"), L("Up (y)", "Arriba (y)")], min: [0, 0], max: [10, 6], start: [4, 3],
    build: (v) => { let g = `<line x1="20" y1="140" x2="230" y2="140" stroke="${INK}"/><line x1="20" y1="140" x2="20" y2="10" stroke="${INK}"/>`;
      g += `<line x1="20" y1="${140 - v[1] * 20}" x2="${20 + v[0] * 20}" y2="${140 - v[1] * 20}" stroke="${AMBER}" stroke-dasharray="4"/><line x1="${20 + v[0] * 20}" y1="140" x2="${20 + v[0] * 20}" y2="${140 - v[1] * 20}" stroke="${AMBER}" stroke-dasharray="4"/><circle cx="${20 + v[0] * 20}" cy="${140 - v[1] * 20}" r="6" fill="${TEAL}"/>`;
      return { svg: g, eq: `(${v[0]}, ${v[1]})`, answer: v[0] + v[1],
      notice: L(`The point is at (${v[0]}, ${v[1]}).`, `El punto está en (${v[0]}, ${v[1]}).`),
      question: L("How many units in all are moved from the origin?", "¿Cuántas unidades en total se mueve desde el origen?"),
      hint: L("Add the move right and the move up.", "Suma el movimiento a la derecha y hacia arriba."),
      explain: L("The first number moves... and the second moves...", "El primer número mueve... y el segundo mueve..."), talk: L("How does the point move if only y changes?", "¿Cómo se mueve el punto si solo cambia y?") }; } },
  8: { title: L("Balance Room", "Sala de equilibrio"), concept: L("An equation stays true when both sides are treated the same way.", "Una ecuación sigue siendo verdadera si ambos lados se tratan igual."),
    labels: [L("Added amount", "Cantidad sumada"), L("Total", "Total")], min: [1, 5], max: [9, 20], start: [4, 12],
    build: (v) => ({ svg: `<line x1="20" y1="110" x2="220" y2="110" stroke="${INK}" stroke-width="3"/><polygon points="120,110 105,145 135,145" fill="${INK}"/>` + rect(40, 110 - 12 - v[0] * 3, 50, 12 + v[0] * 3, TEAL) + rect(150, 110 - v[1] * 3, 50, v[1] * 3, AMBER), eq: `x + ${v[0]} = ${v[1]} → x = ${v[1] - v[0]}`, answer: v[1] - v[0],
      notice: L(`The equation is x + ${v[0]} = ${v[1]}.`, `La ecuación es x + ${v[0]} = ${v[1]}.`),
      question: L("What value of x keeps the scale balanced?", "¿Qué valor de x mantiene la balanza equilibrada?"),
      hint: L("Take the same amount from both sides.", "Quita la misma cantidad de ambos lados."),
      explain: L("I kept the balance by...", "Mantuve el equilibrio al..."), talk: L("How could you check that your x works?", "¿Cómo comprobarías que tu x funciona?") }) },
  9: { title: L("Relationship Atrium", "Atrio de relaciones"), concept: L("In y = m × x, every x gives one y, in a steady pattern.", "En y = m × x, cada x da una y, con un patrón constante."),
    labels: [L("Rate (m)", "Tasa (m)"), L("Input (x)", "Entrada (x)")], min: [1, 1], max: [8, 10], start: [3, 4],
    build: (v) => { const pts = [0, 1, 2, 3, 4].map((x) => [x, v[0] * x]); const mx = v[0] * 4 || 1; return { svg: pts.map(([x, y]) => `<circle cx="${30 + x * 45}" cy="${140 - (y / mx) * 120}" r="5" fill="${TEAL}"/>`).join("") + `<line x1="30" y1="140" x2="210" y2="${140 - 120}" stroke="${AMBER}"/>`,
      eq: `y = ${v[0]} × ${v[1]} = ${v[0] * v[1]}`, answer: v[0] * v[1], table: pts,
      notice: L(`The rule is y = ${v[0]}x and x is ${v[1]}.`, `La regla es y = ${v[0]}x y x es ${v[1]}.`),
      question: L("What is y for this input?", "¿Cuánto es y para esta entrada?"),
      hint: L("Multiply the rate by the input.", "Multiplica la tasa por la entrada."),
      explain: L("When x goes up by 1, y goes up by...", "Cuando x sube 1, y sube..."), talk: L("What does the rate tell you about the graph?", "¿Qué te dice la tasa sobre la gráfica?") }; } },
  10: { title: L("Number Line Terrace", "Terraza de la recta numérica"), concept: L("Adding integers is moving along a number line.", "Sumar enteros es moverse por una recta numérica."),
    labels: [L("Start", "Inicio"), L("Move", "Movimiento")], min: [-10, -10], max: [10, 10], start: [-3, 5],
    build: (v) => { const X = (n) => 120 + n * 10; return { svg: `<line x1="20" y1="90" x2="220" y2="90" stroke="${INK}"/><circle cx="${X(v[0])}" cy="90" r="6" fill="${TEAL}"/><circle cx="${X(v[0] + v[1])}" cy="90" r="6" fill="${AMBER}"/><line x1="${X(v[0])}" y1="70" x2="${X(v[0] + v[1])}" y2="70" stroke="${AMBER}" stroke-width="3"/>`,
      eq: `${v[0]} + (${v[1]}) = ${v[0] + v[1]}`, answer: v[0] + v[1],
      notice: L(`Start at ${v[0]} and move ${v[1]}.`, `Empieza en ${v[0]} y muévete ${v[1]}.`),
      question: L("Where do you land?", "¿Dónde aterrizas?"),
      hint: L("A positive move goes right and a negative move goes left.", "Un movimiento positivo va a la derecha y uno negativo a la izquierda."),
      explain: L("I landed there because...", "Aterricé ahí porque..."), talk: L("What move brings you back to zero?", "¿Qué movimiento te regresa a cero?") }; } },
};
export const ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Lesson ids like "3-2" map to a room; otherwise the provided unit or room 1. */
export function unitFor(lesson, unit) {
  const m = /^(\d{1,2})(?:-|$)/.exec(String(lesson || ""));
  const n = Number(m ? m[1] : unit);
  return ROOMS[n] ? n : 1;
}
/** Clamp slider values into the room's bounds, falling back to starting values. */
export function valuesFor(unit, raw) {
  const r = ROOMS[unit];
  return r.start.map((s, i) => {
    const n = Math.round(Number(Array.isArray(raw) ? raw[i] : s));
    return Number.isFinite(n) ? Math.min(r.max[i], Math.max(r.min[i], n)) : s;
  });
}
const nz = (n) => (Object.is(n, -0) ? 0 : n);
/** Build one exhibit: svg, text in `lang`, correct answer. `lens` adds the equation. */
export function exhibit(unit, raw, lang = "en", lens = false) {
  const room = ROOMS[unit];
  const l = lang === "es" ? "es" : "en";
  const v = valuesFor(unit, raw);
  const m = room.build(v);
  const inner = m.svg.startsWith("<svg") ? m.svg : svg(m.svg, m.notice[l]);
  return { svg: inner, equation: m.eq, answer: nz(m.answer), notice: m.notice[l], question: m.question[l], hint: m.hint[l], explain: m.explain[l], talk: m.talk[l], table: m.table || null, lens };
}
