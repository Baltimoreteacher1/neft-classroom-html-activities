// Grade 7 · 7:unit-rate · scaling both quantities keeps the rate; units say which quantity is "per" which.
import { bi } from "../engine.js";

const MILES = { top: bi("miles", "millas"), bottom: bi("hours", "horas"), topOne: bi("mile", "milla"), bottomOne: bi("hour", "hora") };
const LITERS = { top: bi("liters", "litros"), bottom: bi("minutes", "minutos"), topOne: bi("liter", "litro"), bottomOne: bi("minute", "minuto") };

export default {
  id: "g7-unit-rate-table",
  grade: 7,
  skill: "unit-rate",
  scenario: "table",
  title: bi("Find the rate for one", "Encuentra la tasa por uno"),
  model: "ratetable",
  params: { a: [3, 4], b: [1, 2] },
  settings: [
    {
      id: "walk",
      label: bi("A walk (miles and hours)", "Una caminata (millas y horas)"),
      hook: bi("A hiker walks 3/4 mile in 1/2 hour at a steady pace.", "Una excursionista camina 3/4 de milla en 1/2 hora a ritmo constante."),
      units: MILES,
    },
    {
      id: "hose",
      label: bi("A garden hose (liters and minutes)", "Una manguera (litros y minutos)"),
      hook: bi("A hose fills 3/4 liter in 1/2 minute at a steady flow.", "Una manguera llena 3/4 de litro en 1/2 minuto con flujo constante."),
      units: LITERS,
    },
  ],
  predict: {
    prompt: bi("The amounts are 3/4 and 1/2. When the second amount reaches 1, how much is the first amount?", "Las cantidades son 3/4 y 1/2. Cuando la segunda cantidad llega a 1, ¿cuánto es la primera?"),
    after: ["double"],
    fact: "A",
    options: [
      { id: "a", value: "3/8", label: bi("3/8", "3/8") },
      { id: "b", value: "1 1/2", label: bi("1 1/2", "1 1/2") },
      { id: "c", value: "2", label: bi("2", "2") },
    ],
  },
  explain: {
    prompt: bi("Flip the rate. Which sentence names the amount per ONE of the second quantity (miles per hour)?", "Voltea la tasa. ¿Qué oración nombra la cantidad por UNO de la segunda cantidad (millas por hora)?"),
    options: [
      { id: "per-second", correct: true, text: bi("1 1/2 of the first quantity for each 1 of the second: the first amount goes on top.", "1 1/2 de la primera cantidad por cada 1 de la segunda: la primera cantidad va arriba.") },
      { id: "flipped", text: bi("2/3 of the second quantity for each 1 of the first. That is the same rate.", "2/3 de la segunda cantidad por cada 1 de la primera. Es la misma tasa.") },
      { id: "half", text: bi("3/8 of the first quantity in 1 of the second.", "3/8 de la primera cantidad en 1 de la segunda.") },
    ],
  },
  hint: bi("Write a ratio table with the first amount on one row and the second on the other. Multiply both by the same number until the second amount is 1.", "Escribe una tabla de razones con la primera cantidad en una fila y la segunda en la otra. Multiplica ambas por el mismo número hasta que la segunda sea 1."),
  transfer: {
    id: "g7-unit-rate-transfer",
    prompt: bi("A runner jogs 5/6 mile in 2/3 hour. What is the speed in miles per hour?", "Una corredora trota 5/6 de milla en 2/3 de hora. ¿Cuál es la rapidez en millas por hora?"),
    answers: ["5/4"],
    kind: "fraction",
    unit: bi("miles per hour", "millas por hora"),
    contrast: bi("Miles per hour means miles ÷ hours: 5/6 ÷ 2/3 = 5/6 × 3/2 = 15/12 = 5/4. The speed is 1 1/4 miles per hour.", "Millas por hora significa millas ÷ horas: 5/6 ÷ 2/3 = 5/6 × 3/2 = 15/12 = 5/4. La rapidez es 1 1/4 millas por hora."),
  },
  misconceptions: [
    { id: "flipped", values: ["4/5", "0.8"], feedback: bi("4/5 is hours per mile (2/3 ÷ 5/6). The question asks miles per hour: miles go on top.", "4/5 es horas por milla (2/3 ÷ 5/6). La pregunta pide millas por hora: las millas van arriba.") },
    { id: "miles-only", values: ["5/6"], feedback: bi("5/6 is the miles, but they took only 2/3 of an hour. Scale both up to find the miles in a whole hour.", "5/6 son las millas, pero tomaron solo 2/3 de hora. Escala ambas para hallar las millas en una hora completa.") },
  ],
  family: {
    id: "g7-unit-rate-family",
    title: bi("The garden sprinkler", "El rociador del jardín"),
    scenario: bi("A sprinkler uses 1/2 gallon of water in 1/4 minute.", "Un rociador usa 1/2 galón de agua en 1/4 de minuto."),
    params: { a: [1, 2], b: [1, 4] },
    units: { top: bi("gallons", "galones"), bottom: bi("minutes", "minutos"), topOne: bi("gallon", "galón"), bottomOne: bi("minute", "minuto") },
    predict: {
      prompt: bi("1/2 gallon in 1/4 minute. How many gallons does it use in 1 whole minute?", "1/2 galón en 1/4 de minuto. ¿Cuántos galones usa en 1 minuto completo?"),
      after: ["double", "double"],
      fact: "A",
      options: [
        { id: "a", value: "1/8", label: bi("1/8", "1/8") },
        { id: "b", value: "2", label: bi("2", "2") },
        { id: "c", value: "3/4", label: bi("3/4", "3/4") },
      ],
    },
    caregiver: bi("Ask: “What do we multiply both numbers by? Is it gallons per minute or minutes per gallon?”", "Pregunte: «¿Por cuánto multiplicamos ambos números? ¿Son galones por minuto o minutos por galón?»"),
    noMaterials: bi("No sprinkler? Use any steady rate you know, like steps per minute. Write the table on paper.", "¿Sin rociador? Use cualquier tasa constante que conozca, como pasos por minuto. Escriba la tabla en papel."),
    check: {
      id: "g7-unit-rate-family-check",
      prompt: bi("A faucet fills 5/8 gallon in 1/4 minute. How many gallons per minute is that?", "Un grifo llena 5/8 de galón en 1/4 de minuto. ¿Cuántos galones por minuto son?"),
      answers: ["5/2"],
      kind: "fraction",
      unit: bi("gallons per minute", "galones por minuto"),
      hint: bi("Gallons per minute means gallons ÷ minutes. Dividing by 1/4 is the same as multiplying by 4.", "Galones por minuto significa galones ÷ minutos. Dividir entre 1/4 es lo mismo que multiplicar por 4."),
      contrast: bi("5/8 ÷ 1/4 = 5/8 × 4 = 20/8 = 5/2, or 2 1/2 gallons per minute.", "5/8 ÷ 1/4 = 5/8 × 4 = 20/8 = 5/2, o 2 1/2 galones por minuto."),
    },
    strategies: [
      bi("I scaled both numbers up with a table.", "Escalé ambos números con una tabla."),
      bi("I divided the first by the second.", "Dividí la primera entre la segunda."),
      bi("I checked which unit goes on top.", "Revisé qué unidad va arriba."),
    ],
    offscreen: bi("Pick a rate you meet today, like price per pound or speed. Ask: “What is it per ONE?”", "Elija una tasa que encuentre hoy, como precio por libra o rapidez. Pregunte: «¿Cuánto es por UNO?»"),
  },
};
