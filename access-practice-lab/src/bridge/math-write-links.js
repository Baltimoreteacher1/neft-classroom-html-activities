// Math -> Writing handoff: which writing moves apply, and the links to them. Light on purpose (no Studio content, no visuals),
// so the Fluency Lab player (src/mls/fluency-player.js) can import it without loading the Math Literacy Studio.
import { ANSWER_RE, MOVES, MOVE_LABEL, buildHandoff, writeHref } from "./math-write.js";

const pick = (lang, [en, es]) => (lang === "es" ? es : en);

/** The representation a problem draws, in words: [en, es]. Studio visual kinds (src/mls/visuals.js) and Fluency Lab model types. */
export const REPRESENTATION = {
  tenframe: ["a ten frame", "un marco de diez"],
  counters: ["counters", "fichas"],
  bond: ["a number bond", "un vínculo numérico"],
  placevalue: ["place value blocks", "bloques de valor posicional"],
  numberline: ["a number line", "una recta numérica"],
  array: ["an array", "un arreglo rectangular"],
  areamodel: ["an area model", "un modelo de área"],
  fracstrip: ["fraction strips", "tiras de fracciones"],
  fracshape: ["a fraction picture", "un dibujo de fracciones"],
  clock: ["a clock", "un reloj"],
  bar: ["a bar graph", "una gráfica de barras"],
  lineplot: ["a line plot", "un diagrama de puntos"],
  boxplot: ["a box plot", "un diagrama de caja"],
  coord: ["a coordinate plane", "un plano de coordenadas"],
  tape: ["a tape diagram", "un diagrama de cinta"],
  ratiotable: ["a ratio table", "una tabla de razones"],
  doublenl: ["a double number line", "una recta numérica doble"],
  table: ["a table", "una tabla"],
  shape: ["a drawing of the shape", "un dibujo de la figura"],
  prism: ["a drawing of the prism", "un dibujo del prisma"],
  rect: ["a drawing of the rectangle", "un dibujo del rectángulo"],
  angle: ["a drawing of the angle", "un dibujo del ángulo"],
  circle: ["a drawing of the circle", "un dibujo del círculo"],
  triangle: ["a drawing of the triangle", "un dibujo del triángulo"],
  balance: ["a balance", "una balanza"],
  tiles: ["algebra tiles", "fichas de álgebra"],
  scatter: ["a scatter plot", "un diagrama de dispersión"],
  spinner: ["a spinner", "una ruleta"],
  ruler: ["a ruler", "una regla"],
  machine: ["a function machine", "una máquina de funciones"],
  // Fluency Lab model types (math/fluency-lab)
  dotpattern: ["a dot pattern", "un patrón de puntos"],
  placeChart: ["a place value chart", "una tabla de valor posicional"],
  sequence: ["a number pattern", "un patrón numérico"],
  chain: ["a chain of steps", "una cadena de pasos"],
  unitMeasure: ["a measuring model", "un modelo de medición"],
  vertical: ["the written method", "el método escrito"],
  pairs: ["number pairs", "pares de números"],
  coins: ["coins", "monedas"],
  dataTable: ["a data table", "una tabla de datos"],
  roundLine: ["a rounding number line", "una recta numérica para redondear"],
  fractions: ["a fraction model", "un modelo de fracciones"],
  longDivision: ["long division", "la división larga"],
  layers: ["layers of cubes", "capas de cubos"],
  coordinate: ["a coordinate plane", "un plano de coordenadas"],
  lists: ["lists of multiples", "listas de múltiplos"],
  primeTrees: ["a factor tree", "un árbol de factores"],
  ratioTable: ["a ratio table", "una tabla de razones"],
  percentBar: ["a percent bar", "una barra de porcentaje"],
  triangleArea: ["a triangle and its rectangle", "un triángulo y su rectángulo"],
  power: ["repeated multiplication", "la multiplicación repetida"],
  functionMachine: ["a function machine", "una máquina de funciones"],
  anglePair: ["an angle pair", "un par de ángulos"],
};
/** Displays a learner reads as data: the "Interpret the graph" move applies only to these. */
export const GRAPH_KINDS = new Set([
  "bar",
  "lineplot",
  "boxplot",
  "coord",
  "scatter",
  "coordinate",
  "dataTable",
]);
/** The writing moves that honestly apply to these facts, in a stable order. */
export function movesFor(facts) {
  if (!facts) return [];
  return MOVES.filter((m) =>
    m === "explain"
      ? true
      : m === "justify"
        ? Boolean(facts.answer)
        : m === "compare"
          ? Boolean(facts.representation)
          : m === "error"
            ? Boolean(facts.errorCase)
            : m === "graph"
              ? GRAPH_KINDS.has(facts.representation?.kind)
              : Boolean(facts.investigation),
  );
}

/** Links to each applicable move, as [{ move, href, label }]. The first is always "Explain your thinking in writing". */
export function moveLinks(facts, base, lang = "en") {
  return movesFor(facts)
    .map((move) => {
      const h = buildHandoff({ ...base, move });
      return h ? { move, href: writeHref(h), label: pick(lang, MOVE_LABEL[move]) } : null;
    })
    .filter((x) => x?.href);
}
/**
 * Finish-screen links for the Fluency Lab player (src/mls/fluency-player.js). `item` is the last problem of the set, which the
 * learner answered correctly to finish; its answer is carried and re-checked on the writing page. `stage` is "practice" or
 * "investigate". Returns [{ href, label }] in the player's language.
 */
export function fluencyWriteLinks({
  grade,
  sourceId,
  seed,
  index = 0,
  level = 2,
  support,
  lang,
  count,
  studio,
  item,
  stage = "practice",
}) {
  const base = {
    src: "fluency",
    skill: sourceId,
    grade,
    seed,
    item: stage === "investigate" ? 0 : index,
    level,
    support: ["more", "standard", "extension"].includes(support) ? support : "standard",
    lang: ["en", "es", "bi"].includes(lang) ? lang : "en",
    from: stage,
    studio: studio || "",
    count: [3, 5, 8].includes(Number(count)) ? count : "",
    // Carried only when the contract allows it (a comparison sign like "<" is not carried); the writer can still type it.
    answer: ANSWER_RE.test(String(item?.displayAnswer ?? "")) ? String(item.displayAnswer) : "",
  };
  const kind = item?.model?.type;
  const facts =
    stage === "investigate"
      ? { investigation: true }
      : {
          answer: base.answer ? { text: base.answer } : null,
          representation: REPRESENTATION[kind] ? { kind } : null,
        };
  const links = moveLinks(
    stage === "investigate" ? { ...facts, representation: null } : facts,
    base,
    base.lang,
  );
  return links.filter((l) =>
    stage === "investigate"
      ? ["explain", "investigate"].includes(l.move)
      : l.move !== "investigate",
  );
}
