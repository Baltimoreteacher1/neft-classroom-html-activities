// The Final Reality — the six levels as the title screen and the report name them.

const lv = (id, lessons, standard, en, es, dEn, dEs, extra) => ({ id, lesson: "review", lessons, standard, title: { en, es }, discovery: { en: dEn, es: dEs }, ...(extra ? { extra: true } : {}) });

export const CATALOG = [
  lv("the-unraveling", ["2-8", "3-9", "4-4", "5-5"], "6.AT.8", "Four wheels at dawn", "Cuatro ruedas al amanecer",
    "Four wheels turn again. A mean shares equally, equal ratios multiply, a percent is part of a whole, and volume is layers of cubes.",
    "Cuatro ruedas giran otra vez. La media reparte por igual, las razones equivalentes multiplican, un porcentaje es parte de un todo y el volumen son capas de cubos."),
  lv("encore", ["6-14", "7-9", "8-3", "9-3"], "6.AT.8", "The other four wheels", "Las otras cuatro ruedas",
    "The whole year is moving. Equal expressions match for every x, a fold changes one sign, an equation balances, and a rule fits every row.",
    "Todo el año se mueve. Las expresiones equivalentes coinciden para cada x, un doblez cambia un signo, una ecuación se equilibra y una regla sirve en cada fila."),
  lv("high-sun", ["4-2"], "6.AT.3", "High sun", "Sol alto",
    "You worked backward: from the mean to a tower, from the liters to the percent, and through ratios and boxes with parts of a whole number.",
    "Trabajaste al revés: de la media a una torre, de los litros al porcentaje, y con razones y cajas que usan partes de un número.", true),
  lv("long-light", [], "6.AT.8", "Long light", "Luz larga",
    "Two steps at a time: share both parts of an expression, fold twice, undo two operations, and write a rule that multiplies and adds.",
    "Dos pasos a la vez: reparte las dos partes de una expresión, dobla dos veces, deshaz dos operaciones y escribe una regla que multiplica y suma.", true),
  lv("loose-teeth", ["5-2"], "6.AT.3", "Loose teeth", "Dientes flojos",
    "Zero counts in a mean. Ratios grow by multiplying. A triangle is half of its rectangle.",
    "El cero cuenta en la media. Las razones crecen al multiplicar. Un triángulo es la mitad de su rectángulo.", true),
  lv("whole-year", ["6-15", "7-6"], "6.AT.8", "The whole year", "El año completo",
    "Only like terms join. Distance can cross zero. A balloon must be paid back. One matching row does not make a rule.",
    "Solo se juntan los términos semejantes. La distancia puede cruzar el cero. Lo que un globo levanta se devuelve. Una sola fila no hace una regla.", true),
];
