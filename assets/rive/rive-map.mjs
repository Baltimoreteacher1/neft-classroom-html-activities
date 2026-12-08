// Which Rive companion belongs to which lab model, and what it may say. Pure data and functions: no DOM, no imports,
// so the browser engine (rive-math-engine.js), the inventory builder and validate:rive-alignment read ONE mapping.
//
// Rule (docs/rive/README.md, validate:interactive-alignment): a companion must show THE LESSON'S mathematics. Where no
// asset draws that mathematics, the answer is null and the lab's own SVG model stands alone. A wrong asset is never
// better than none.
//
// Keys are "kind:mode" first, then "kind". A key present with null is a decision ("no asset"), not a gap, and stops the
// fallback to the kind.

/** @type {Readonly<Record<string, string | null>>} */
export const RIVE_MAP = Object.freeze({
  // Equations: the balance draws two sides that must stay equal.
  balance: "math-balance",
  // Inequalities ask which values make a statement true; a tipped beam reads as "wrong" for a qualifying value. None.
  inequality: null,
  // Expressions: equal groups expanding into terms, a(x + b) = ax + ab.
  expression: "algebra-tiles",
  // Ratios, rates, conversions and percents: two quantities that scale together.
  ratio: "ratio-percent",
  rate: "ratio-percent",
  conversion: "ratio-percent",
  percent: "ratio-percent",
  "growth:ratio-graph": "ratio-percent",
  "growth:rider": "ratio-percent",
  // Two-variable relationships (Unit 9) plot input against output; signed numbers and the coordinate plane.
  growth: "number-coord",
  line: "number-coord",
  coordinates: "number-coord",
  // Area: the asset morphs a parallelogram and halves a triangle. It draws no trapezoid and no regular polygon.
  "area:parallelogram": "geometry-morph",
  "area:triangle": "geometry-morph",
  area: null,
  // Solids: a rectangular-prism net. It draws no pyramid and no triangular prism.
  "solid:net": "geometry-morph",
  "solid:faces": "geometry-morph",
  "solid:surface": "geometry-morph",
  solid: null,
  // Statistics: a mean fulcrum and a median bar under an extreme value. Right for the median, the mean, MAD and choosing
  // a measure; histograms, box plots and the IQR get data-shape (below).
  "data:median": "stats-balance",
  "data:mean-mad": "stats-balance",
  "data:outlier": "stats-balance",
  data: null,
  // Lesson-specific companions (rive/<id>/, built for these lessons' own mathematics):
  // measurement division (2-6, 2-7): how many groups of the divisor fit in the dividend, and what is left over.
  division: "long-division",
  // place value of a decimal product (2-11, 2-12).
  "decimal:columns": "decimal-place",
  "decimal:receipt": "decimal-place",
  decimal: null,
  // dividing by a fraction (6-1, 6-2, 6-9, 6-10, 6-11): how many servings of size b/c fit in the supply.
  fraction: "fraction-groups",
  // factors and multiples (6-7, 6-8, 6-12, 6-13): common blocks (GCF) and meeting jumps (LCM).
  factors: "factor-multiple",
  // exponents (6-3, 6-4): repeated multiplication against base times exponent, the power before the addition.
  power: "exponent-grow",
  // statistical questions, histograms, box plots, range and IQR (2-1, 2-2, 2-4, 2-5).
  "data:histogram": "data-shape",
  "data:box": "data-shape",
  "data:spread": "data-shape",
  array: null,
  // UNITS 1 AND 10: unchanged. Joel, 2026-12-08: "do not do units 1 and 10". These labs keep exactly the asset and words
  // they had before this mapping existed; whether they belong is his call (docs/rive/LEDGER.md, open questions).
  // validate:rive-alignment does not judge Unit 1 or 10 labs.
  "array:estimate": "algebra-tiles",
  "array:design": "algebra-tiles",
  "decimal:budget": "stats-balance",
  "growth:tiles": "number-coord",
  "growth:future": "number-coord",
  "coordinates:symmetry": "number-coord",
});

const has = (o, k) => Object.hasOwn(o, k);

/** "kind:mode" of a lab model. */
export const modelKey = (model) => `${model?.kind ?? ""}:${model?.mode ?? ""}`;

/** The asset id for a lab model, or null when no asset shows its mathematics. */
export function riveAssetForModel(model) {
  if (!model || typeof model !== "object" || !model.kind) return null;
  const key = modelKey(model);
  if (has(RIVE_MAP, key)) return RIVE_MAP[key];
  return has(RIVE_MAP, model.kind) ? RIVE_MAP[model.kind] : null;
}

// ---- what the companion says ------------------------------------------------------------------------------------
// Each entry: the prompt set for one (asset, kind[:mode]). `miss` names the misconception the lesson is about (a key of
// data/misconception-taxonomy.json). No prompt states an answer; every prompt is English and Spanish (tú, student).

const FAMILY_EN = ["What changed?", "What stayed the same?", "How do you know?"];
const FAMILY_ES = ["¿Qué cambió?", "¿Qué se mantuvo igual?", "¿Cómo lo sabes?"];
const set = (wida, miss, en, es) => ({
  wida,
  miss,
  esReview: "needs_review",
  en: { family: FAMILY_EN, ...en },
  es: { family: FAMILY_ES, ...es },
});

/** @type {Readonly<Record<string, Record<string, any>>>} asset -> "kind:mode" | "kind" -> prompts */
export const RIVE_PROMPTS = {
  "math-balance": {
    balance: set(
      "Explain",
      "equation-not-inverse-operation",
      {
        exploring: "What changed on each side? The beam stays level only while both sides are equal.",
        miss: "The two sides are not equal yet. Which operation undoes what was done to x? Do it to both sides.",
        solved: "Balanced! Explain it: Both sides are equal because ___.",
      },
      {
        exploring: "¿Qué cambió en cada lado? La balanza solo queda nivelada mientras ambos lados son iguales.",
        miss: "Los dos lados todavía no son iguales. ¿Qué operación deshace lo que se le hizo a x? Hazla en ambos lados.",
        solved: "¡Equilibrada! Explícalo: Ambos lados son iguales porque ___.",
      },
    ),
  },
  "algebra-tiles": {
    "expression:distribute": set(
      "Argue",
      "algebra-distributive-partial",
      {
        exploring: "Compare the equal groups with the expanded tiles. What stays the same?",
        miss: "Look at every group. The factor multiplies each term inside the parentheses, not only the first one.",
        solved: "Equivalent expressions! Complete: These forms are equivalent because ___, so ___.",
      },
      {
        exploring: "Compara los grupos iguales con las fichas expandidas. ¿Qué se mantiene igual?",
        miss: "Mira cada grupo. El factor multiplica cada término dentro de los paréntesis, no solo el primero.",
        solved: "¡Expresiones equivalentes! Completa: Son equivalentes porque ___, así que ___.",
      },
    ),
    expression: set(
      "Argue",
      "algebra-distributive-partial",
      {
        exploring: "Each group holds x and the same number of unit tiles. What happens to the total when x changes?",
        miss: "Count the tiles in one group, then count the groups. Do both forms give the same total for this x?",
        solved: "Same value! Complete: The two expressions match because ___.",
      },
      {
        exploring: "Cada grupo tiene x y la misma cantidad de fichas de unidad. ¿Qué pasa con el total cuando x cambia?",
        miss: "Cuenta las fichas de un grupo y luego cuenta los grupos. ¿Las dos formas dan el mismo total para esta x?",
        solved: "¡Mismo valor! Completa: Las dos expresiones coinciden porque ___.",
      },
    ),
  },
  "ratio-percent": {
    ratio: set(
      "Explain",
      "ratio-scaled-additively",
      {
        exploring: "Watch how both bars scale together. Is the relationship multiplying or adding?",
        miss: "Check the scale factor: equivalent ratios multiply both parts by the same number. Adding changes the relationship.",
        solved: "Equivalent ratio! Explain: When I multiply one quantity by ___, the other changes by ___.",
      },
      {
        exploring: "Observa cómo cambian ambas barras juntas. ¿La relación multiplica o suma?",
        miss: "Revisa el factor de escala: las razones equivalentes multiplican ambas partes por el mismo número. Sumar cambia la relación.",
        solved: "¡Razón equivalente! Explica: Cuando multiplico una cantidad por ___, la otra cambia por ___.",
      },
    ),
    "growth:ratio-graph": null, // filled below: same words as ratio
    "growth:rider": null,
    rate: set(
      "Explain",
      "rate-not-per-one",
      {
        exploring: "Compare the price bar with the item bar. How much does one item cost?",
        miss: "Find the cost of ONE item for each offer. Compare per-item prices, not the pack totals.",
        solved: "Better buy found! Explain: The price for one item is ___, so ___.",
      },
      {
        exploring: "Compara la barra del precio con la barra de artículos. ¿Cuánto cuesta un artículo?",
        miss: "Halla el costo de UN artículo en cada oferta. Compara los precios por artículo, no los totales del paquete.",
        solved: "¡Mejor compra! Explica: El precio de un artículo es ___, así que ___.",
      },
    ),
    conversion: set(
      "Explain",
      "op-added-instead-of-multiplied",
      {
        exploring: "One unit of the first measure equals a fixed number of the second. Watch both bars grow together.",
        miss: "Each unit converts to the same fixed amount. Multiply by the conversion rate; adding it only once is not enough.",
        solved: "Converted! Explain: Each ___ equals ___, so I multiply by ___.",
      },
      {
        exploring: "Una unidad de la primera medida equivale a una cantidad fija de la segunda. Observa cómo crecen juntas las barras.",
        miss: "Cada unidad se convierte en la misma cantidad fija. Multiplica por la tasa de conversión; sumarla una sola vez no alcanza.",
        solved: "¡Convertido! Explica: Cada ___ equivale a ___, así que multiplico por ___.",
      },
    ),
    percent: set(
      "Explain",
      "percent-used-as-whole-number",
      {
        exploring: "A percent is a part out of 100. Watch the shaded part change when the whole changes.",
        miss: "A percent depends on the whole. Find the part out of 100 first, then scale it to this whole.",
        solved: "Percent found! Explain: ___% of ___ is the same as ___ out of 100.",
      },
      {
        exploring: "Un porcentaje es una parte de 100. Observa cómo cambia la parte sombreada cuando cambia el total.",
        miss: "Un porcentaje depende del total. Halla primero la parte de 100 y luego llévala a este total.",
        solved: "¡Porcentaje hallado! Explica: El ___% de ___ es lo mismo que ___ de 100.",
      },
    ),
  },
  "number-coord": {
    line: set(
      "Inform",
      "compare-negative-magnitude",
      {
        exploring: "Notice the marker's direction from zero and its distance bar below.",
        miss: "Compare direction and distance: negative numbers sit left of zero, but distance from zero is never negative.",
        solved: "Exact location! Describe it: The number is at ___ because it is ___ units from zero.",
      },
      {
        exploring: "Observa la dirección del marcador desde cero y su barra de distancia abajo.",
        miss: "Compara dirección y distancia: los negativos están a la izquierda de cero, pero la distancia a cero nunca es negativa.",
        solved: "¡Ubicación exacta! Descríbela: El número está en ___ porque está a ___ unidades de cero.",
      },
    ),
    coordinates: set(
      "Inform",
      "coord-xy-swapped",
      {
        exploring: "Each point is (x, y): x moves left or right, then y moves up or down.",
        miss: "Check the order (x, y): move horizontally along x first, then vertically along y.",
        solved: "Exact location! Describe it: The point is at ___ because it moves ___ and then ___.",
      },
      {
        exploring: "Cada punto es (x, y): x se mueve a la izquierda o a la derecha, y luego y se mueve hacia arriba o hacia abajo.",
        miss: "Revisa el orden (x, y): primero muévete horizontalmente en x y luego verticalmente en y.",
        solved: "¡Ubicación exacta! Descríbela: El punto está en ___ porque se mueve ___ y luego ___.",
      },
    ),
    growth: set(
      "Inform",
      "op-multiplied-instead-of-added",
      {
        exploring: "The input goes in, the rule changes it, and the output is plotted. What happens each time the input grows by 1?",
        miss: "Separate the starting amount from the amount added each step. Which number changes the output every time the input grows by 1?",
        solved: "Rule found! Describe it: The output starts at ___ and grows by ___ each step.",
      },
      {
        exploring: "La entrada pasa por la regla y la salida se marca en la gráfica. ¿Qué pasa cada vez que la entrada aumenta en 1?",
        miss: "Separa la cantidad inicial de la cantidad que se suma en cada paso. ¿Qué número cambia la salida cada vez que la entrada aumenta en 1?",
        solved: "¡Regla hallada! Descríbela: La salida empieza en ___ y aumenta ___ en cada paso.",
      },
    ),
  },
  "geometry-morph": {
    "area:parallelogram": set(
      "Argue",
      "measure-area-perimeter-swap",
      {
        exploring: "Slide the piece across. The outline changes; does the space inside change?",
        miss: "Use the perpendicular height, the straight-up distance between the bases, not the slanted side.",
        solved: "Area confirmed! Explain: The area stays ___ because ___.",
      },
      {
        exploring: "Desliza la pieza. El contorno cambia; ¿cambia el espacio de adentro?",
        miss: "Usa la altura perpendicular, la distancia recta entre las bases, no el lado inclinado.",
        solved: "¡Área confirmada! Explica: El área se mantiene ___ porque ___.",
      },
    ),
    "area:triangle": set(
      "Argue",
      "geom-triangle-area-no-half",
      {
        exploring: "Two copies of the triangle make a parallelogram. How does the triangle's area compare?",
        miss: "Base times height gives the parallelogram made of two triangles. How much of it is one triangle?",
        solved: "Area confirmed! Explain: The triangle is ___ of the parallelogram because ___.",
      },
      {
        exploring: "Dos copias del triángulo forman un paralelogramo. ¿Cómo se compara el área del triángulo?",
        miss: "Base por altura da el paralelogramo formado por dos triángulos. ¿Qué parte de él es un triángulo?",
        solved: "¡Área confirmada! Explica: El triángulo es ___ del paralelogramo porque ___.",
      },
    ),
    "solid:net": set(
      "Argue",
      "geom-volume-added-dimensions",
      {
        exploring: "One layer of cubes covers the base. How many layers fill the box?",
        miss: "Volume counts the cubes that fill the box: the cubes in one layer times the number of layers. Adding the edges does not count cubes.",
        solved: "Volume confirmed! Explain: One layer has ___ cubes and there are ___ layers, so ___.",
      },
      {
        exploring: "Una capa de cubos cubre la base. ¿Cuántas capas llenan la caja?",
        miss: "El volumen cuenta los cubos que llenan la caja: los cubos de una capa por el número de capas. Sumar las aristas no cuenta cubos.",
        solved: "¡Volumen confirmado! Explica: Una capa tiene ___ cubos y hay ___ capas, así que ___.",
      },
    ),
    solid: set(
      "Argue",
      "geom-surface-area-as-volume",
      {
        exploring: "Unfold the box into its net. Each face is a rectangle you can measure.",
        miss: "Surface area covers the outside faces; volume fills the inside. Add the areas of all six faces of the net.",
        solved: "Surface area confirmed! Explain: The net has ___ faces, so the surface area is ___.",
      },
      {
        exploring: "Despliega la caja en su red. Cada cara es un rectángulo que puedes medir.",
        miss: "El área total cubre las caras de afuera; el volumen llena el interior. Suma las áreas de las seis caras de la red.",
        solved: "¡Área total confirmada! Explica: La red tiene ___ caras, así que el área total es ___.",
      },
    ),
  },
  "stats-balance": {
    "data:median": set(
      "Argue",
      "stat-mean-vs-median",
      {
        exploring: "Put the values in order. The blue bar marks the middle value; watch what moves it.",
        miss: "The median is the middle of the ordered values. Order them first, then find the middle one.",
        solved: "Middle found! Complete: Half the values are below ___ and half are above it.",
      },
      {
        exploring: "Ordena los valores. La barra azul marca el valor del medio; observa qué la mueve.",
        miss: "La mediana es el valor del medio de los datos ordenados. Ordénalos primero y luego busca el del medio.",
        solved: "¡Valor del medio hallado! Completa: La mitad de los valores está debajo de ___ y la otra mitad, arriba.",
      },
    ),
    "data:mean-mad": set(
      "Argue",
      "stat-summed-instead-of-averaged",
      {
        exploring: "The teal fulcrum is the balance point of the data. Watch it move as a value changes.",
        miss: "The mean shares the total equally: add the values, then divide by how many there are. The fulcrum balances there.",
        solved: "Balance point found! Complete: The mean is ___ because ___.",
      },
      {
        exploring: "El fulcro verde es el punto de equilibrio de los datos. Observa cómo se mueve cuando cambia un valor.",
        miss: "La media reparte el total en partes iguales: suma los valores y divide entre cuántos hay. Ahí se equilibra el fulcro.",
        solved: "¡Punto de equilibrio hallado! Completa: La media es ___ porque ___.",
      },
    ),
    "data:outlier": set(
      "Argue",
      "stat-mean-skewed-by-outlier",
      {
        exploring: "Compare the teal mean fulcrum and the blue median bar as one value moves far away.",
        miss: "Watch the extreme value: it pulls the mean strongly, but the median stays near the middle.",
        solved: "Measure chosen! Complete: The mean moved ___ because ___, but the median ___.",
      },
      {
        exploring: "Compara el fulcro verde de la media y la barra azul de la mediana cuando un valor se aleja mucho.",
        miss: "Observa el valor extremo: jala mucho la media, pero la mediana se queda cerca del centro.",
        solved: "¡Medida elegida! Completa: La media se movió ___ porque ___, pero la mediana ___.",
      },
    ),
  },
};
// Units 1 and 10 (see RIVE_MAP): the words these labs showed before, unchanged at Joel's word.
const UNCHANGED = {
  "algebra-tiles": set(
    "Argue",
    "algebra-distributive-partial",
    {
      exploring: "Compare the equal groups with the expanded tiles. What stays the same?",
      miss: "Compare the tile shapes. Variable tiles and unit tiles represent different terms, so they cannot be merged.",
      solved: "Equivalent expressions! Complete: These forms are equivalent because ___, so ___.",
    },
    {
      exploring: "Compara los grupos iguales con las fichas expandidas. ¿Qué se mantiene igual?",
      miss: "Compara las formas. Las fichas de variable y de unidad son términos distintos, así que no se combinan.",
      solved: "¡Expresiones equivalentes! Completa: Son equivalentes porque ___, así que ___.",
    },
  ),
  "stats-balance": set(
    "Argue",
    "stat-mean-skewed-by-outlier",
    {
      exploring: "Compare the teal mean fulcrum and the blue median bar as values move.",
      miss: "Watch the extreme value: an outlier pulls the mean strongly, but the median stays near the middle.",
      solved: "Data insight! Complete: The mean moved ___ because ___, but the median ___.",
    },
    {
      exploring: "Compara el fulcro verde de la media con la barra azul de la mediana al mover los datos.",
      miss: "Observa el valor extremo: un valor atípico jala mucho la media, pero la mediana se queda cerca del centro.",
      solved: "¡Hallazgo de datos! Completa: La media se movió ___ porque ___, pero la mediana ___.",
    },
  ),
  "number-coord:growth": set(
    "Inform",
    "sign-dropped",
    {
      exploring: "Notice the marker's direction from zero and its unsigned distance bar below.",
      miss: "Compare direction and distance: negative numbers sit left/below zero, but distance from zero is always positive.",
      solved: "Exact location! Describe it: The point is at ___ because it moves ___ from zero.",
    },
    {
      exploring: "Observa la dirección desde cero y la barra de distancia sin signo abajo.",
      miss: "Compara dirección y distancia: los negativos están a la izquierda o abajo de cero, pero la distancia siempre es positiva.",
      solved: "¡Ubicación exacta! Descríbela: El punto está en ___ porque se mueve ___ desde cero.",
    },
  ),
  "number-coord:coordinates": set(
    "Inform",
    "coord-xy-swapped",
    {
      exploring: "Notice the marker's direction from zero and its unsigned distance bar below.",
      miss: "Check the order (x, y): move horizontally along x first, then vertically along y.",
      solved: "Exact location! Describe it: The point is at ___ because it moves ___ from zero.",
    },
    {
      exploring: "Observa la dirección desde cero y la barra de distancia sin signo abajo.",
      miss: "Revisa el orden (x, y): primero muévete horizontalmente en x y luego verticalmente en y.",
      solved: "¡Ubicación exacta! Descríbela: El punto está en ___ porque se mueve ___ desde cero.",
    },
  ),
};
RIVE_PROMPTS["algebra-tiles"]["array:estimate"] = UNCHANGED["algebra-tiles"];
RIVE_PROMPTS["algebra-tiles"]["array:design"] = UNCHANGED["algebra-tiles"];
RIVE_PROMPTS["stats-balance"]["decimal:budget"] = UNCHANGED["stats-balance"];
RIVE_PROMPTS["number-coord"]["growth:tiles"] = UNCHANGED["number-coord:growth"];
RIVE_PROMPTS["number-coord"]["growth:future"] = UNCHANGED["number-coord:growth"];
RIVE_PROMPTS["number-coord"]["coordinates:symmetry"] = UNCHANGED["number-coord:coordinates"];

// The ratio graph is a ratio relationship: same words.
RIVE_PROMPTS["ratio-percent"]["growth:ratio-graph"] = RIVE_PROMPTS["ratio-percent"].ratio;
RIVE_PROMPTS["ratio-percent"]["growth:rider"] = RIVE_PROMPTS["ratio-percent"].ratio;


// ---- the lesson-specific companions' words -------------------------------------------------------------------------
Object.assign(RIVE_PROMPTS, {
  "long-division": {
    division: set(
      "Explain",
      "division-quotient-missing-zero",
      {
        exploring: "Each amber piece is one shipment. How many fit along the whole supply, and what is left over?",
        miss: "Count how many whole shipments fit, then look at what is left. Check every place of the quotient: each step brings down a digit.",
        solved: "Shipments found! Explain: ___ groups of ___ fit in ___ because ___.",
      },
      {
        exploring: "Cada pieza ámbar es un envío. ¿Cuántos caben a lo largo de todo el suministro y qué sobra?",
        miss: "Cuenta cuántos envíos completos caben y luego mira lo que sobra. Revisa cada lugar del cociente: en cada paso se baja una cifra.",
        solved: "¡Envíos hallados! Explica: ___ grupos de ___ caben en ___ porque ___.",
      },
    ),
  },
  "fraction-groups": {
    fraction: set(
      "Explain",
      "fraction-no-reciprocal",
      {
        exploring: "Each amber piece is one serving. How many servings of this size fit in the supply?",
        miss: "Look at the size of one serving first. Dividing by a fraction asks how many of those pieces fit, so count servings, not wholes.",
        solved: "Groups found! Explain: ___ servings of ___ fit in ___ because ___.",
      },
      {
        exploring: "Cada pieza ámbar es una porción. ¿Cuántas porciones de este tamaño caben en el suministro?",
        miss: "Mira primero el tamaño de una porción. Dividir entre una fracción pregunta cuántas de esas piezas caben; cuenta porciones, no enteros.",
        solved: "¡Grupos hallados! Explica: ___ porciones de ___ caben en ___ porque ___.",
      },
    ),
  },
  "decimal-place": {
    "decimal:columns": set(
      "Inform",
      "decimal-place-value",
      {
        exploring: "Each column is one place value. Line up the decimal points so tenths sit under tenths before you add or subtract.",
        miss: "Check the columns. Line up the decimal points, write a zero in an empty place if it helps, then work from the right.",
        solved: "Answer found! Explain: I lined up the ___ so each digit was in the right place, then ___.",
      },
      {
        exploring: "Cada columna es un valor posicional. Alinea los puntos decimales para que los décimos queden bajo los décimos antes de sumar o restar.",
        miss: "Revisa las columnas. Alinea los puntos decimales, escribe un cero en un lugar vacío si te ayuda y trabaja desde la derecha.",
        solved: "¡Respuesta hallada! Explica: Alineé los ___ para que cada cifra quedara en su lugar y luego ___.",
      },
    ),
    decimal: set(
      "Inform",
      "decimal-place-value",
      {
        exploring: "Each column is one place value. Watch which places change when the price or the number of items changes.",
        miss: "The digits may be right but the size is not. Estimate first: about how many dollars? Then check where the decimal point goes.",
        solved: "Total found! Explain: My estimate was about ___, so the decimal point goes after ___.",
      },
      {
        exploring: "Cada columna es un valor posicional. Observa qué lugares cambian cuando cambia el precio o la cantidad de artículos.",
        miss: "Las cifras pueden estar bien, pero el tamaño no. Estima primero: ¿más o menos cuántos dólares? Luego revisa dónde va el punto decimal.",
        solved: "¡Total hallado! Explica: Mi estimación era más o menos ___, así que el punto decimal va después de ___.",
      },
    ),
  },
  "exponent-grow": {
    power: set(
      "Explain",
      "exponent-as-multiplication",
      {
        exploring: "Each bar is the base times the bar before it. Repeated multiplication grows much faster than repeated addition.",
        miss: "An exponent counts how many times the base is a factor; it is not a number to multiply the base by. Evaluate the power before you add.",
        solved: "Power found! Explain: The base ___ is a factor ___ times, so ___.",
      },
      {
        exploring: "Cada barra es la base por la barra anterior. La multiplicación repetida crece mucho más rápido que la suma repetida.",
        miss: "El exponente cuenta cuántas veces la base es factor; no es un número por el que se multiplica la base. Calcula la potencia antes de sumar.",
        solved: "¡Potencia hallada! Explica: La base ___ es factor ___ veces, así que ___.",
      },
    ),
  },
  "factor-multiple": {
    "factors:lcm": set(
      "Explain",
      "factors-multiples-confused",
      {
        exploring: "Each track jumps by its own number. Where do the jumps land together for the first time?",
        miss: "A multiple is where a number's jumps land; a factor divides the number evenly. Look for the first place where both tracks land.",
        solved: "Common multiple found! Explain: Both numbers land on ___ first because ___.",
      },
      {
        exploring: "Cada pista salta según su propio número. ¿Dónde caen juntos los saltos por primera vez?",
        miss: "Un múltiplo es donde caen los saltos de un número; un factor divide al número sin residuo. Busca el primer lugar donde caen las dos pistas.",
        solved: "¡Múltiplo común hallado! Explica: Los dos números caen primero en ___ porque ___.",
      },
    ),
    factors: set(
      "Explain",
      "factors-multiples-confused",
      {
        exploring: "Cut both bars into equal blocks. What is the biggest block size that fits both bars exactly?",
        miss: "A factor divides a number evenly. Find the biggest block that fits both bars with nothing left over; a multiple is never smaller than the number.",
        solved: "Greatest common factor found! Explain: ___ divides both ___ and ___, so ___.",
      },
      {
        exploring: "Corta las dos barras en bloques iguales. ¿Cuál es el bloque más grande que cabe exacto en las dos barras?",
        miss: "Un factor divide al número sin residuo. Busca el bloque más grande que cabe en las dos barras sin que sobre nada; un múltiplo nunca es menor que el número.",
        solved: "¡Máximo común divisor hallado! Explica: ___ divide a ___ y a ___, así que ___.",
      },
    ),
  },
  "data-shape": {
    "data:histogram": set(
      "Inform",
      "stat-histogram-bin-misread",
      {
        exploring: "Each bar counts the values inside one interval. Watch which bar grows when a value changes.",
        miss: "Read each bar as a count. Its height tells how many values fall in that interval, not a data value.",
        solved: "Shape described! Complete: Most values fall between ___ and ___, so ___.",
      },
      {
        exploring: "Cada barra cuenta los valores dentro de un intervalo. Observa qué barra crece cuando cambia un valor.",
        miss: "Lee cada barra como un conteo. Su altura dice cuántos valores caen en ese intervalo, no un valor de los datos.",
        solved: "¡Forma descrita! Completa: La mayoría de los valores está entre ___ y ___, así que ___.",
      },
    ),
    "data:box": set(
      "Inform",
      "stat-center-vs-spread",
      {
        exploring: "The box holds the middle half of the data, and the line inside it is the median. Watch which part moves.",
        miss: "Find the median line first, then the quartile at each end of the box. The whiskers reach the smallest and largest values.",
        solved: "Box plot read! Complete: Half of the values are between ___ and ___.",
      },
      {
        exploring: "La caja contiene la mitad central de los datos y la línea de adentro es la mediana. Observa qué parte se mueve.",
        miss: "Busca primero la línea de la mediana y luego el cuartil en cada extremo de la caja. Los bigotes llegan al valor menor y al mayor.",
        solved: "¡Diagrama de caja leído! Completa: La mitad de los valores está entre ___ y ___.",
      },
    ),
    "data:spread": set(
      "Argue",
      "stat-range-for-iqr",
      {
        exploring: "The thin line spans every value: the range. The amber box spans the middle half: the interquartile range.",
        miss: "Check which spread you need. The range uses the smallest and largest values; the interquartile range is the upper quartile minus the lower quartile.",
        solved: "Spread found! Complete: The interquartile range is ___, so the middle half of the data ___.",
      },
      {
        exploring: "La línea delgada abarca todos los valores: el rango. La caja ámbar abarca la mitad central: el rango intercuartílico.",
        miss: "Revisa qué dispersión necesitas. El rango usa el valor menor y el mayor; el rango intercuartílico es el cuartil superior menos el cuartil inferior.",
        solved: "¡Dispersión hallada! Completa: El rango intercuartílico es ___, así que la mitad central de los datos ___.",
      },
    ),
  },
});

Object.freeze(RIVE_PROMPTS);

/** The prompt set for (asset, model): "kind:mode" first, then "kind". Null when the pair has none (never a default). */
export function promptSetFor(assetId, model) {
  const byAsset = RIVE_PROMPTS[assetId];
  if (!byAsset || !model) return null;
  const key = modelKey(model);
  if (byAsset[key]) return byAsset[key];
  return byAsset[model.kind] || null;
}

/**
 * The coach status for an outcome: "solved", "miss" or "exploring". The misconception a miss points at is the prompt
 * set's own `miss` tag (the lesson's), never a unit-wide default.
 */
export function coachStatus(outcome) {
  if (outcome === "solved" || outcome === "correct") return "solved";
  if (outcome === "miss" || outcome === "incorrect") return "miss";
  return "exploring";
}

/** Bilingual coach text for (asset, model, outcome). */
export function coachText(assetId, model, outcome = "exploring", lang = "en") {
  const p = promptSetFor(assetId, model);
  if (!p) return null;
  const status = coachStatus(outcome);
  const loc = lang === "es" ? p.es : p.en;
  return { wida: p.wida, status, misconception: p.miss, prompt: loc[status], familyPrompts: loc.family };
}

/**
 * Words that belong to one topic, and the assets allowed to say them: mean/median/quartile talk only in the statistics
 * assets, distribute / like terms only in the algebra asset.
 */
export const TOPIC_WORDS = Object.freeze({
  statistics: {
    re: /\b(mean|median|outlier|quartiles?|media|mediana|atípico|cuartil\w*)\b/i,
    assets: ["stats-balance", "data-shape"],
  },
  algebra: {
    re: /\b(distribut\w*|unlike terms|like terms|distribu\w*|términos semejantes)\b/i,
    assets: ["algebra-tiles"],
  },
});
