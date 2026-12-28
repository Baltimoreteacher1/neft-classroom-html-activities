// The 14 regions of Math World, in the order the district teaches them, with the generators each region practices and
// one small "move it and watch" model. Pure data and pure functions; tools/math-world.test.mjs checks all of it.
const range = (unit, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${unit}-${a + i}`);
const n = (v) => String(v).replace('-', '−');
const slider = (id, label, labelEs, min, max, value, step = 1) => ({ id, label, labelEs, min, max, value, step });

export const REGIONS = [
  {
    id: 'statistics-observatory', name: 'Statistics Observatory', nameEs: 'Observatorio de Estadística',
    lessons: range(2, 1, 5),
    goal: 'Ask statistical questions and read dot plots, histograms and box plots.',
    goalEs: 'Haz preguntas estadísticas y lee diagramas de puntos, histogramas y diagramas de caja.',
    gens: ['dotplotRead', 'histogramRead', 'medianFind', 'boxplotRead', 'rangeIqr'],
    toy: {
      title: 'Add one more star count', titleEs: 'Agrega un conteo más de estrellas',
      controls: [slider('x', 'New value', 'Valor nuevo', 1, 14, 5)],
      view({ x }) {
        const data = [3, 4, 4, 6, x];
        const median = [...data].sort((a, b) => a - b)[2];
        const mean = (17 + x) / 5;
        return {
          spec: { t: 'dots', data, min: 1, max: 14, label: 'Stars seen each night' },
          say: [`Mean ${mean}. Median ${median}. Which one moved more?`, `Media ${mean}. Mediana ${median}. ¿Cuál se movió más?`],
        };
      },
    },
  },
  {
    id: 'decimal-design-shop', name: 'Decimal Design Shop', nameEs: 'Taller de Diseño Decimal',
    lessons: ['2-6', '2-7', '2-11', '2-12'],
    goal: 'Divide, add, subtract and multiply multi-digit numbers and decimals.',
    goalEs: 'Divide, suma, resta y multiplica números de varias cifras y decimales.',
    gens: ['longDivision', 'decimalDivision', 'decimalAddSub', 'decimalMultiply'],
    toy: {
      title: 'Cut 8.4 meters of ribbon', titleEs: 'Corta 8.4 metros de cinta',
      controls: [slider('k', 'Equal pieces', 'Partes iguales', 2, 8, 4)],
      view({ k }) {
        const piece = (840 / k) / 100;
        return {
          spec: { t: 'tape', parts: Array.from({ length: k }, () => ({ v: piece })), total: '8.4 m' },
          say: [`8.4 ÷ ${k} = ${piece} meters in each piece.`, `8.4 ÷ ${k} = ${piece} metros en cada parte.`],
        };
      },
    },
  },
  {
    id: 'data-investigation-center', name: 'Data Investigation Center', nameEs: 'Centro de Investigación de Datos',
    lessons: range(2, 8, 10),
    goal: 'Use mean, mean absolute deviation and box plots to describe a data set.',
    goalEs: 'Usa la media, la desviación media absoluta y los diagramas de caja para describir datos.',
    gens: ['meanFind', 'meanMissing', 'madCalc', 'chooseMeasure'],
    toy: {
      title: 'Stretch the largest value', titleEs: 'Alarga el valor más grande',
      controls: [slider('top', 'Largest value', 'Valor más grande', 12, 24, 14)],
      view({ top }) {
        return {
          spec: { t: 'box', min: 2, q1: 5, med: 8, q3: 11, max: top, scale: { min: 0, max: 24, step: 2 } },
          say: [`Range ${top} − 2 = ${top - 2}. IQR 11 − 5 = 6. The IQR stays the same.`, `Rango ${top} − 2 = ${top - 2}. RIC 11 − 5 = 6. El RIC no cambia.`],
        };
      },
    },
  },
  {
    id: 'ratio-railway', name: 'Ratio Railway', nameEs: 'Ferrocarril de las Razones',
    lessons: [...range(3, 1, 5), '3-9'],
    goal: 'Describe ratios and find equivalent ratios with diagrams, tables and graphs.',
    goalEs: 'Describe razones y halla razones equivalentes con diagramas, tablas y gráficas.',
    gens: ['ratioWrite', 'unitRate', 'eqRatioTable', 'ratioGraphRead', 'compareRatios', 'eqRatioMissing'],
    toy: {
      title: 'Build the train', titleEs: 'Arma el tren',
      controls: [slider('g', 'Groups of cars', 'Grupos de vagones', 1, 6, 2)],
      view({ g }) {
        const marks = Array.from({ length: g + 1 }, (_, i) => i);
        return {
          spec: { t: 'dnl', top: { label: 'Boxcars', vals: marks.map((i) => 3 * i) }, bottom: { label: 'Tank cars', vals: marks.map((i) => 2 * i) } },
          say: [`${g} groups: ${3 * g} boxcars and ${2 * g} tank cars. The ratio is still 3 : 2.`, `${g} grupos: ${3 * g} vagones de carga y ${2 * g} vagones cisterna. La razón sigue siendo 3 : 2.`],
        };
      },
    },
  },
  {
    id: 'rate-harbor', name: 'Rate Harbor', nameEs: 'Puerto de las Tasas',
    lessons: ['3-6', '3-7', '3-8', '3-10'],
    goal: 'Use unit rates and ratio reasoning to convert units and solve rate problems.',
    goalEs: 'Usa tasas unitarias y razones para convertir unidades y resolver problemas de tasas.',
    gens: ['convertUnits', 'convertBetween', 'unitRateWord', 'convertFactor'],
    toy: {
      title: 'Sail the ferry', titleEs: 'Navega el ferry',
      controls: [slider('h', 'Hours', 'Horas', 1, 8, 3)],
      view({ h }) {
        return {
          spec: { t: 'table', hd: ['Hours', 'Kilometers'], rows: Array.from({ length: h }, (_, i) => [i + 1, 12 * (i + 1)]) },
          say: [`After ${h} hours: ${h} × 12 = ${12 * h} kilometers. The unit rate is 12 kilometers per 1 hour.`, `Después de ${h} horas: ${h} × 12 = ${12 * h} kilómetros. La tasa unitaria es 12 kilómetros por 1 hora.`],
        };
      },
    },
  },
  {
    id: 'percent-marketplace', name: 'Percent Marketplace', nameEs: 'Mercado de Porcentajes',
    lessons: range(4, 1, 5),
    goal: 'Connect percents, fractions and decimals, and find a part, a percent or a whole.',
    goalEs: 'Relaciona porcentajes, fracciones y decimales, y halla la parte, el porcentaje o el total.',
    gens: ['percentOfWhole', 'percentForms', 'percentEstimate', 'percentOfNumber', 'percentFindWhole'],
    toy: {
      title: 'Put a $40 jacket on sale', titleEs: 'Pon en oferta una chaqueta de $40',
      controls: [slider('p', 'Percent off', 'Porcentaje de descuento', 0, 100, 25, 5)],
      view({ p }) {
        const off = (40 * p) / 100;
        return {
          spec: { t: 'bar1', n: p / 5, d: 20 },
          say: [`${p}% of $40 is $${off}. You pay $40 − $${off} = $${40 - off}.`, `El ${p}% de $40 es $${off}. Pagas $40 − $${off} = $${40 - off}.`],
        };
      },
    },
  },
  {
    id: 'geometry-pavilion', name: 'Geometry Pavilion', nameEs: 'Pabellón de Geometría',
    lessons: [...range(5, 1, 4), '5-9'],
    goal: 'Find areas by composing and decomposing shapes.',
    goalEs: 'Halla áreas componiendo y descomponiendo figuras.',
    gens: ['areaParallelogram', 'areaTriangle', 'areaTrapezoid', 'areaComposite', 'areaRegularPolygon'],
    toy: {
      title: 'Widen the floor tile', titleEs: 'Ensancha la loseta',
      controls: [slider('b', 'Base (ft)', 'Base (pies)', 3, 12, 6)],
      view({ b }) {
        return {
          spec: { t: 'shape', s: 'para', dims: { b, h: 4 }, unit: 'ft' },
          say: [`Parallelogram: ${b} × 4 = ${4 * b} square feet. A triangle with the same base and height is half: ${2 * b}.`, `Paralelogramo: ${b} × 4 = ${4 * b} pies cuadrados. Un triángulo con la misma base y altura es la mitad: ${2 * b}.`],
        };
      },
    },
  },
  {
    id: 'surface-area-factory', name: 'Surface Area Factory', nameEs: 'Fábrica de Área Total',
    lessons: [...range(5, 5, 8), '5-10'],
    goal: 'Use nets for surface area and unit cubes for volume.',
    goalEs: 'Usa plantillas para el área total y cubos unitarios para el volumen.',
    gens: ['volumePrismWhole', 'volumePrism', 'volumePrismFrac', 'surfaceAreaPrism', 'surfaceAreaPyramid', 'netViews'],
    toy: {
      title: 'Grow the box', titleEs: 'Haz crecer la caja',
      controls: [slider('h', 'Height (cm)', 'Altura (cm)', 1, 6, 2)],
      view({ h }) {
        const sa = 2 * (4 * 3 + 4 * h + 3 * h);
        return {
          spec: { t: 'prism', l: 4, w: 3, h, unit: 'cm' },
          say: [`Volume: 4 × 3 × ${h} = ${12 * h} cubic cm. Surface area: ${sa} square cm.`, `Volumen: 4 × 3 × ${h} = ${12 * h} cm cúbicos. Área total: ${sa} cm cuadrados.`],
        };
      },
    },
  },
  {
    id: 'fraction-food-truck', name: 'Fraction Food Truck', nameEs: 'Camión de Comida de Fracciones',
    lessons: ['6-1', '6-2', '6-9', '6-10', '6-11'],
    goal: 'Divide whole numbers, fractions and mixed numbers.',
    goalEs: 'Divide números enteros, fracciones y números mixtos.',
    gens: ['fracDivWhole', 'fracDivMixed', 'wholeDivFrac', 'mixedDivide', 'fracDivWord'],
    toy: {
      title: 'Scoop the salsa', titleEs: 'Sirve la salsa',
      controls: [slider('c', 'Cups of salsa', 'Tazas de salsa', 1, 5, 2)],
      view({ c }) {
        return {
          spec: { t: 'bar1', n: 4 * c, d: 4 },
          say: [`${c} ÷ 1/4 = ${4 * c}. That is ${4 * c} quarter-cup scoops.`, `${c} ÷ 1/4 = ${4 * c}. Son ${4 * c} cucharones de un cuarto de taza.`],
        };
      },
    },
  },
  {
    id: 'expression-workshop', name: 'Expression Workshop', nameEs: 'Taller de Expresiones',
    lessons: [...range(6, 3, 8), ...range(6, 12, 15)],
    goal: 'Write, read, evaluate and rewrite expressions, and use factors and multiples.',
    goalEs: 'Escribe, lee, evalúa y reescribe expresiones, y usa factores y múltiplos.',
    gens: ['exponentEval', 'orderOfOps', 'evalExpression', 'distribute', 'equivalentExpr', 'combineLikeTerms', 'factorsMultiples', 'gcfFind', 'simplifyExpr', 'lcmFind', 'primeFactorization'],
    toy: {
      title: 'Pack three equal boxes', titleEs: 'Arma tres cajas iguales',
      controls: [slider('x', 'Value of x', 'Valor de x', 1, 9, 4)],
      view({ x }) {
        const box = [{ v: x, l: `x = ${x}` }, { v: 2, l: '2' }];
        return {
          spec: { t: 'tape', parts: [...box, ...box, ...box], total: `${3 * (x + 2)}` },
          say: [`3(${x} + 2) = ${3 * (x + 2)} and 3 × ${x} + 6 = ${3 * x + 6}. Same value.`, `3(${x} + 2) = ${3 * (x + 2)} y 3 × ${x} + 6 = ${3 * x + 6}. Mismo valor.`],
        };
      },
    },
  },
  {
    id: 'integer-expedition', name: 'Integer Expedition', nameEs: 'Expedición de los Enteros',
    lessons: range(7, 1, 4),
    goal: 'Use positive and negative numbers, opposites, absolute value and order.',
    goalEs: 'Usa números positivos y negativos, opuestos, valor absoluto y orden.',
    gens: ['integerOpposites', 'rationalNumberLine', 'absoluteValue', 'compareOrder'],
    toy: {
      title: 'Climb above and below sea level', titleEs: 'Sube y baja del nivel del mar',
      controls: [slider('v', 'Elevation (m)', 'Elevación (m)', -10, 10, -4)],
      view({ v }) {
        return {
          spec: { t: 'nline', min: -10, max: 10, step: 2, marks: v === 0 ? [{ v: 0, l: '0' }] : [{ v, l: n(v) }, { v: -v, l: n(-v), open: true }] },
          say: [`Elevation ${n(v)} m. Opposite: ${n(-v || 0)}. Distance from sea level: |${n(v)}| = ${Math.abs(v)}.`, `Elevación ${n(v)} m. Opuesto: ${n(-v || 0)}. Distancia al nivel del mar: |${n(v)}| = ${Math.abs(v)}.`],
        };
      },
    },
  },
  {
    id: 'coordinate-city', name: 'Coordinate City', nameEs: 'Ciudad de las Coordenadas',
    lessons: range(7, 5, 9),
    goal: 'Plot points in four quadrants, find distances and reflect points.',
    goalEs: 'Ubica puntos en los cuatro cuadrantes, halla distancias y refleja puntos.',
    gens: ['quadrantId', 'coordDistance', 'polygonCoordinates', 'reflectPoint'],
    toy: {
      title: 'Move the delivery drone', titleEs: 'Mueve el dron de entregas',
      controls: [slider('x', 'x-coordinate', 'Coordenada x', -5, 5, 3), slider('y', 'y-coordinate', 'Coordenada y', -5, 5, -2)],
      view({ x, y }) {
        const where = x === 0 || y === 0 ? ['on an axis', 'en un eje'] : x > 0 ? (y > 0 ? ['in Quadrant I', 'en el cuadrante I'] : ['in Quadrant IV', 'en el cuadrante IV']) : y > 0 ? ['in Quadrant II', 'en el cuadrante II'] : ['in Quadrant III', 'en el cuadrante III'];
        return {
          spec: { t: 'coord', xmin: -6, xmax: 6, ymin: -6, ymax: 6, grid: true, xlabel: 'x-axis', ylabel: 'y-axis', points: x === 0 ? [{ x, y, l: 'A' }] : [{ x, y, l: 'A' }, { x: -x, y, l: 'B' }] },
          say: [`A(${n(x)}, ${n(y)}) is ${where[0]}. Its reflection across the y-axis is (${n(-x || 0)}, ${n(y)}).`, `A(${n(x)}, ${n(y)}) está ${where[1]}. Su reflexión sobre el eje y es (${n(-x || 0)}, ${n(y)}).`],
        };
      },
    },
  },
  {
    id: 'equation-bureau', name: 'Equation Bureau', nameEs: 'Oficina de Ecuaciones',
    lessons: range(8, 1, 7),
    goal: 'Test solutions, solve one-step equations and represent inequalities.',
    goalEs: 'Comprueba soluciones, resuelve ecuaciones de un paso y representa desigualdades.',
    gens: ['solutionCheck', 'solveAddSub', 'solveMulDiv', 'writeInequality', 'ineqSolutionCheck', 'solveInequality', 'writeEquationWord'],
    toy: {
      title: 'Test a value in x + 7 = 19', titleEs: 'Prueba un valor en x + 7 = 19',
      controls: [slider('x', 'Value of x', 'Valor de x', 1, 18, 9)],
      view({ x }) {
        const ok = x + 7 === 19;
        return {
          spec: { t: 'tape', parts: [{ v: x, l: `x = ${x}` }, { v: 7, l: '7' }], total: `${x + 7}` },
          say: ok ? [`${x} + 7 = 19. So ${x} is the solution.`, `${x} + 7 = 19. Entonces ${x} es la solución.`] : [`${x} + 7 = ${x + 7}, and ${x + 7} ≠ 19. ${x} is not a solution.`, `${x} + 7 = ${x + 7}, y ${x + 7} ≠ 19. ${x} no es una solución.`],
        };
      },
    },
  },
  {
    id: 'relationship-lighthouse', name: 'Relationship Lighthouse', nameEs: 'Faro de las Relaciones',
    lessons: range(9, 1, 4),
    goal: 'Connect independent and dependent variables in words, tables, graphs and equations.',
    goalEs: 'Relaciona variables independientes y dependientes con palabras, tablas, gráficas y ecuaciones.',
    gens: ['twoVarTable', 'graphRelationship', 'twoVarProblem'],
    toy: {
      title: 'Set the flashing lamp', titleEs: 'Ajusta la lámpara',
      controls: [slider('m', 'Flashes each second', 'Destellos por segundo', 1, 5, 2)],
      view({ m }) {
        return {
          spec: { t: 'table', hd: ['Seconds (x)', 'Flashes (y)'], rows: [0, 1, 2, 3, 4].map((x) => [x, m * x]) },
          say: [`y = ${m}x. Time is independent. Flashes depend on time.`, `y = ${m}x. El tiempo es independiente. Los destellos dependen del tiempo.`],
        };
      },
    },
  },
];

export const regionOf = (lesson) => REGIONS.find((r) => r.lessons.includes(lesson)) || null;
export const regionById = (id) => REGIONS.find((r) => r.id === id) || null;
/** Every mapped lesson, in teaching order. */
export const LESSON_ORDER = REGIONS.flatMap((r) => r.lessons);
