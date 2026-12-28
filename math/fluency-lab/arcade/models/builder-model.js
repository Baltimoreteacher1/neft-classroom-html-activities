// Block Builder: a floor of cube stacks and missions checked by geometry. No rendering here.
import { L, between, oneOf, shuffled } from "../kit.js";

export const SIZE = 8;
export const MAX_H = 6;

export const emptyFloor = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
export const cloneFloor = (floor) => floor.map((row) => [...row]);
export const floorOf = (cells) => {
  const floor = emptyFloor();
  for (const [x, z, h] of cells) floor[x][z] = h;
  return floor;
};
export function prismFloor(l, w, h) {
  const floor = emptyFloor();
  for (let x = 0; x < l; x += 1) for (let z = 0; z < w; z += 1) floor[x][z] = h;
  return floor;
}

// Everything a mission may ask about a build.
export function measure(floor) {
  const stacks = [];
  for (let x = 0; x < SIZE; x += 1)
    for (let z = 0; z < SIZE; z += 1) if (floor[x][z]) stacks.push({ x, z, h: floor[x][z] });
  const cubes = stacks.reduce((sum, s) => sum + s.h, 0);
  let box = null;
  if (stacks.length) {
    const xs = stacks.map((s) => s.x);
    const zs = stacks.map((s) => s.z);
    const l = Math.max(...xs) - Math.min(...xs) + 1;
    const w = Math.max(...zs) - Math.min(...zs) + 1;
    if (stacks.length === l * w && stacks.every((s) => s.h === stacks[0].h))
      box = { l, w, h: stacks[0].h };
  }
  return {
    cubes,
    towers: stacks.map((s) => s.h).sort((a, b) => a - b),
    box,
    surface: box ? 2 * (box.l * box.w + box.l * box.h + box.w * box.h) : null,
    perimeter: box ? 2 * (box.l + box.w) : null,
  };
}
const dims = (box) => [box.l, box.w, box.h].sort((a, b) => a - b).join("x");

const ok = { ok: true };
const no = (en, es) => ({ ok: false, note: L(en, es) });
const plural = (n, one, many) => (n === 1 ? one : many);
const cubesNote = (m, n) =>
  no(
    `Your build uses ${m.cubes} ${plural(m.cubes, "cube", "cubes")}. The mission asks for ${n}.`,
    `Tu construcción usa ${m.cubes} ${plural(m.cubes, "cubo", "cubos")}. La misión pide ${n}.`,
  );
const notFlat = () =>
  no(
    "Make one full rectangle, one cube tall, with no gaps.",
    "Haz un solo rectángulo completo, de un cubo de alto, sin huecos.",
  );
const notBox = () =>
  no(
    "Make one solid box: every layer the same rectangle, with no gaps.",
    "Haz una sola caja sólida: cada capa es el mismo rectángulo, sin huecos.",
  );

// Each mission: what to build, a hint that names a strategy (never the answer), a check, and one solution for tests.
const MISSIONS = {
  tower: (n) => ({
    text: L(`Build one tower with exactly ${n} cubes.`, `Construye una torre con exactamente ${n} cubos.`),
    hint: L("Count out loud each time you add a cube.", "Cuenta en voz alta cada vez que agregas un cubo."),
    check: (m) =>
      m.towers.length !== 1
        ? no(`You have ${m.towers.length} towers. Use just one.`, `Tienes ${m.towers.length} torres. Usa solo una.`)
        : m.cubes === n ? ok : cubesNote(m, n),
    solution: () => floorOf([[3, 3, n]]),
  }),
  total: (n) => ({
    text: L(`Build anything you like with exactly ${n} cubes.`, `Construye lo que quieras con exactamente ${n} cubos.`),
    hint: L("Make a group of 5 first. Then count on.", "Haz primero un grupo de 5. Luego sigue contando."),
    check: (m) => (m.cubes === n ? ok : cubesNote(m, n)),
    solution: () => floorOf(Array.from({ length: n }, (_, i) => [i % SIZE, Math.floor(i / SIZE), 1])),
  }),
  twoTowers: (total, a) => ({
    text: L(
      `Build two towers that use ${total} cubes in all. One tower has ${a}.`,
      `Construye dos torres que usen ${total} cubos en total. Una torre tiene ${a}.`,
    ),
    hint: L(`Build the tower of ${a} first. Then count on until you reach ${total}.`, `Construye primero la torre de ${a}. Luego sigue contando hasta ${total}.`),
    check: (m) =>
      m.towers.length !== 2
        ? no(`You have ${m.towers.length} ${plural(m.towers.length, "tower", "towers")}. The mission needs two.`, `Tienes ${m.towers.length} ${plural(m.towers.length, "torre", "torres")}. La misión necesita dos.`)
        : !m.towers.includes(a)
          ? no(`One tower should have ${a} cubes.`, `Una torre debe tener ${a} cubos.`)
          : m.cubes === total ? ok : cubesNote(m, total),
    solution: () => floorOf([[2, 3, a], [5, 3, total - a]]),
  }),
  taller: (a, d) => ({
    text: L(
      `Build a tower of ${a}. Then build a second tower that is ${d} taller.`,
      `Construye una torre de ${a}. Luego construye otra que tenga ${d} más de alto.`,
    ),
    hint: L("Make the second tower match the first. Then add the extra cubes.", "Haz la segunda torre igual a la primera. Luego agrega los cubos de más."),
    check: (m) =>
      m.towers.length === 2 && m.towers[0] === a && m.towers[1] === a + d
        ? ok
        : no(`Your towers have ${m.towers.join(" and ") || "no"} cubes. Compare them again.`, `Tus torres tienen ${m.towers.join(" y ") || "cero"} cubos. Compáralas otra vez.`),
    solution: () => floorOf([[2, 3, a], [5, 3, a + d]]),
  }),
  rows: (r, c) => ({
    text: L(`Build a flat rectangle with ${r} rows of ${c} cubes.`, `Construye un rectángulo plano con ${r} filas de ${c} cubos.`),
    hint: L(`Make one row of ${c}. Then copy that row.`, `Haz una fila de ${c}. Luego copia esa fila.`),
    check: (m) => {
      if (!m.box || m.box.h !== 1) return notFlat();
      const [a, b] = [m.box.l, m.box.w];
      return (a === r && b === c) || (a === c && b === r)
        ? ok
        : no(`Yours is ${a} by ${b}. Count the rows and the cubes in each row.`, `El tuyo es de ${a} por ${b}. Cuenta las filas y los cubos en cada fila.`);
    },
    solution: () => prismFloor(r, c, 1),
  }),
  rect: (n) => ({
    text: L(`Build a flat rectangle with an area of ${n} squares.`, `Construye un rectángulo plano con un área de ${n} cuadrados.`),
    hint: L(`Think of two numbers that multiply to ${n}. They are your rows and columns.`, `Piensa en dos números que multiplicados den ${n}. Son tus filas y columnas.`),
    check: (m) => (!m.box || m.box.h !== 1 ? notFlat() : m.cubes === n ? ok : no(`Your rectangle covers ${m.cubes} squares. The mission asks for ${n}.`, `Tu rectángulo cubre ${m.cubes} cuadrados. La misión pide ${n}.`)),
    solution: () => { const [a, b] = flatPairs(n)[0]; return prismFloor(a, b, 1); },
  }),
  rectAgain: (n) => ({
    text: L(`Now build a different rectangle with the same area: ${n} squares.`, `Ahora construye un rectángulo diferente con la misma área: ${n} cuadrados.`),
    hint: L("Turning the first one does not count. Look for another pair of factors.", "Girar el primero no cuenta. Busca otro par de factores."),
    check: (m, before) => {
      if (!m.box || m.box.h !== 1) return notFlat();
      if (m.cubes !== n) return no(`Your rectangle covers ${m.cubes} squares. The mission asks for ${n}.`, `Tu rectángulo cubre ${m.cubes} cuadrados. La misión pide ${n}.`);
      return before?.box && dims(before.box) === dims(m.box) ? no("That is the same rectangle as before. Try other side lengths.", "Es el mismo rectángulo de antes. Prueba otros lados.") : ok;
    },
    solution: (before) => {
      const [a, b] = flatPairs(n).find(([l, w]) => dims({ l, w, h: 1 }) !== (before?.box ? dims(before.box) : ""));
      return prismFloor(a, b, 1);
    },
  }),
  rectPerimeter: (n, p) => ({
    text: L(`Build a flat rectangle with area ${n} and perimeter ${p}.`, `Construye un rectángulo plano con área ${n} y perímetro ${p}.`),
    hint: L("List the factor pairs for the area. Then add the sides of each one.", "Haz una lista de los pares de factores del área. Luego suma los lados de cada uno."),
    check: (m) =>
      !m.box || m.box.h !== 1
        ? notFlat()
        : m.cubes === n && m.perimeter === p
          ? ok
          : no(`Yours has area ${m.cubes} and perimeter ${m.perimeter}.`, `El tuyo tiene área ${m.cubes} y perímetro ${m.perimeter}.`),
    solution: () => { const [a, b] = flatPairs(n).find(([l, w]) => 2 * (l + w) === p); return prismFloor(a, b, 1); },
  }),
  box: (v) => ({
    text: L(`Build a solid box with a volume of ${v} cubes, at least 2 layers tall.`, `Construye una caja sólida con un volumen de ${v} cubos, de 2 capas o más.`),
    hint: L("Volume is the cubes in one layer times the number of layers.", "El volumen es los cubos de una capa por el número de capas."),
    check: (m) => (!m.box || m.box.h < 2 ? notBox() : m.cubes === v ? ok : volumeNote(m, v)),
    solution: () => prismFloor(...boxes(v)[0]),
  }),
  boxAgain: (v) => ({
    text: L(`Now build a different box with the same volume: ${v} cubes, at least 2 layers tall.`, `Ahora construye una caja diferente con el mismo volumen: ${v} cubos, de 2 capas o más.`),
    hint: L("Change the height first. Then find a base that fits.", "Cambia primero la altura. Luego busca una base que sirva."),
    check: (m, before) => {
      if (!m.box || m.box.h < 2) return notBox();
      if (m.cubes !== v) return volumeNote(m, v);
      return before?.box && dims(before.box) === dims(m.box) ? no("That box has the same three edges as before. Change them.", "Esa caja tiene las mismas tres aristas de antes. Cámbialas.") : ok;
    },
    solution: (before) => prismFloor(...boxes(v).find(([l, w, h]) => dims({ l, w, h }) !== (before?.box ? dims(before.box) : ""))),
  }),
  boxHeight: (v, h) => ({
    text: L(`Build a box with volume ${v} that is exactly ${h} layers tall.`, `Construye una caja con volumen ${v} que tenga exactamente ${h} capas de alto.`),
    hint: L(`Share ${v} cubes equally among ${h} layers. That is the area of the base.`, `Reparte ${v} cubos por igual en ${h} capas. Esa es el área de la base.`),
    check: (m) => (!m.box ? notBox() : m.box.h !== h ? no(`Your box is ${m.box.h} layers tall.`, `Tu caja tiene ${m.box.h} capas de alto.`) : m.cubes === v ? ok : volumeNote(m, v)),
    solution: () => prismFloor(...boxes(v).find((b) => b[2] === h)),
  }),
  boxSurface: (v, s) => ({
    text: L(`Build a box with volume ${v} and surface area ${s}.`, `Construye una caja con volumen ${v} y área de superficie ${s}.`),
    hint: L("Boxes shaped more like a cube have less surface. Long, thin boxes have more.", "Las cajas parecidas a un cubo tienen menos superficie. Las largas y delgadas tienen más."),
    check: (m) =>
      !m.box
        ? notBox()
        : m.cubes === v && m.surface === s
          ? ok
          : no(`Yours has volume ${m.cubes} and surface area ${m.surface}.`, `La tuya tiene volumen ${m.cubes} y área de superficie ${m.surface}.`),
    solution: () => prismFloor(...boxes(v, 1).find(([l, w, h]) => 2 * (l * w + l * h + w * h) === s)),
  }),
  scale: (l, w, h, k) => ({
    text: L(`A box is ${l} by ${w} by ${h}. Build the box with every edge ${k} times as long.`, `Una caja mide ${l} por ${w} por ${h}. Construye la caja con cada arista ${k} veces más larga.`),
    hint: L(`Multiply all three edges by ${k}, the height too.`, `Multiplica las tres aristas por ${k}, también la altura.`),
    check: (m) =>
      !m.box
        ? notBox()
        : dims(m.box) === dims({ l: l * k, w: w * k, h: h * k })
          ? ok
          : no(`Yours is ${m.box.l} by ${m.box.w} by ${m.box.h}. Compare each edge with the first box.`, `La tuya mide ${m.box.l} por ${m.box.w} por ${m.box.h}. Compara cada arista con la primera caja.`),
    solution: () => prismFloor(l * k, w * k, h * k),
  }),
};
function volumeNote(m, v) {
  return no(`Your box holds ${m.cubes} cubes. The mission asks for ${v}.`, `Tu caja tiene ${m.cubes} cubos. La misión pide ${v}.`);
}
export function flatPairs(n) {
  const out = [];
  for (let a = 1; a <= SIZE; a += 1) if (n % a === 0 && n / a <= SIZE && a <= n / a) out.push([a, n / a]);
  return out;
}
export function boxes(v, minH = 2) {
  const out = [];
  for (let h = minH; h <= MAX_H; h += 1)
    if (v % h === 0) for (const [l, w] of flatPairs(v / h)) out.push([l, w, h]);
  return out;
}
export const mission = (kind, ...args) => ({ kind, args, ...MISSIONS[kind](...args) });

export function missionsFor(grade, rng = Math.random) {
  const two = (list) => shuffled(list, rng).slice(0, 2);
  if (grade === 0) {
    const [a, b] = two([3, 4, 5]);
    const t = between(6, 9, rng);
    return [mission("tower", a), mission("total", t), mission("tower", b), mission("twoTowers", 5, between(1, 4, rng)), mission("total", 10)];
  }
  if (grade === 1) {
    const total = between(7, 9, rng);
    return [mission("tower", between(4, 6, rng)), mission("twoTowers", 10, between(4, 6, rng)), mission("taller", between(2, 3, rng), between(1, 3, rng)), mission("twoTowers", total, total - between(3, 5, rng)), mission("total", between(11, 15, rng))];
  }
  if (grade === 2) {
    const [r, c] = [between(2, 4, rng), between(3, 5, rng)];
    return [mission("twoTowers", between(9, 11, rng), 6), mission("rows", r, c), mission("taller", 2, between(2, 4, rng)), mission("rows", between(2, 5, rng), 5), mission("total", between(16, 20, rng))];
  }
  if (grade <= 4) {
    const area = oneOf([12, 16, 24], rng);
    const [l, w] = oneOf(grade === 3 ? [[3, 5], [2, 6], [3, 6]] : [[4, 6], [3, 8], [4, 7], [3, 4]], rng);
    return [
      mission("rows", between(3, 5, rng), between(4, 7, rng)),
      mission("rect", area),
      mission("rectAgain", area),
      mission("rectPerimeter", l * w, 2 * (l + w)),
      grade === 3 ? mission("rect", oneOf([18, 20, 21], rng)) : mission("box", oneOf([8, 12], rng)),
    ];
  }
  if (grade === 5) {
    const v = oneOf([12, 16, 24], rng);
    return [mission("box", oneOf([8, 12, 18], rng)), mission("boxHeight", oneOf([24, 30, 36], rng), 3), mission("box", v), mission("boxAgain", v), mission("boxHeight", oneOf([24, 32, 40], rng), 4)];
  }
  const surface = () => {
    const v = oneOf([12, 16, 18, 24], rng);
    const [l, w, h] = oneOf(boxes(v), rng);
    return mission("boxSurface", v, 2 * (l * w + l * h + w * h));
  };
  const v = oneOf([16, 24, 36], rng);
  if (grade === 6) return [mission("boxHeight", oneOf([24, 36], rng), 2), mission("box", v), mission("boxAgain", v), surface(), mission("scale", 1, 2, 1, 2)];
  return [mission("box", v), mission("boxAgain", v), surface(), mission("scale", ...oneOf([[1, 2, 1], [2, 2, 1], [1, 3, 2]], rng), 2), mission("scale", ...oneOf([[1, 1, 1], [1, 2, 1], [2, 1, 1]], rng), 3)];
}
