// Grade 8 · 8:slope · the intercept says where a line starts; the slope says how fast it grows.
import { bi } from "../engine.js";

export default {
  id: "g8-slope-plans",
  grade: 8,
  skill: "slope",
  scenario: "plans",
  title: bi("Start and rate of change", "Inicio y tasa de cambio"),
  model: "lines",
  params: { planA: { b: 3, m: 2 }, planB: { b: 1, m: 3 }, xmax: 6 },
  settings: [
    {
      id: "gym",
      label: bi("Two gym plans (dollars)", "Dos planes de gimnasio (dólares)"),
      hook: bi("Plan A: y = 3 + 2x. Plan B: y = 1 + 3x. y is the total cost in dollars after x classes.", "Plan A: y = 3 + 2x. Plan B: y = 1 + 3x. y es el costo total en dólares después de x clases."),
      units: { y: bi("dollars", "dólares"), per: bi("class", "clase") },
    },
    {
      id: "seedlings",
      label: bi("Two seedlings (centimeters)", "Dos plántulas (centímetros)"),
      hook: bi("Seedling A: y = 3 + 2x. Seedling B: y = 1 + 3x. y is the height in centimeters after x days.", "Plántula A: y = 3 + 2x. Plántula B: y = 1 + 3x. y es la altura en centímetros después de x días."),
      units: { y: bi("centimeters", "centímetros"), per: bi("day", "día") },
    },
  ],
  predict: {
    prompt: bi("Plan A is y = 3 + 2x and plan B is y = 1 + 3x. Which one starts higher, at x = 0?", "El plan A es y = 3 + 2x y el plan B es y = 1 + 3x. ¿Cuál empieza más alto, en x = 0?"),
    after: [],
    fact: "startsHigher",
    options: [
      { id: "a", value: "A", label: bi("Plan A", "Plan A") },
      { id: "b", value: "B", label: bi("Plan B", "Plan B") },
    ],
  },
  explain: {
    prompt: bi("Step along the table and graph. Which plan grows faster, and how can you tell?", "Avanza por la tabla y la gráfica. ¿Cuál plan crece más rápido y cómo lo sabes?"),
    options: [
      { id: "slope", correct: true, text: bi("Plan B. Its slope is 3, so y rises 3 for each 1 in x. Plan A rises only 2.", "El plan B. Su pendiente es 3, así que y sube 3 por cada 1 en x. El plan A sube solo 2.") },
      { id: "start", text: bi("Plan A, because it starts higher.", "El plan A, porque empieza más alto.") },
      { id: "bigger", text: bi("Plan A, because 3 is bigger than 1.", "El plan A, porque 3 es mayor que 1.") },
    ],
  },
  hint: bi("Slope is the change in y divided by the change in x (rise over run). Subtract the y-values, subtract the x-values in the same order, then divide.", "La pendiente es el cambio en y dividido entre el cambio en x (subida sobre avance). Resta los valores de y, resta los de x en el mismo orden y luego divide."),
  transfer: {
    id: "g8-slope-transfer",
    prompt: bi("A line passes through (1, 7) and (4, 16). What is its slope?", "Una recta pasa por (1, 7) y (4, 16). ¿Cuál es su pendiente?"),
    answers: ["3"],
    kind: "number",
    contrast: bi("Rise: 16 − 7 = 9. Run: 4 − 1 = 3. Slope = 9 ÷ 3 = 3.", "Subida: 16 − 7 = 9. Avance: 4 − 1 = 3. Pendiente = 9 ÷ 3 = 3."),
  },
  misconceptions: [
    { id: "rise-only", values: ["9"], feedback: bi("9 is the change in y. Slope also divides by the change in x, which is 3.", "9 es el cambio en y. La pendiente también divide entre el cambio en x, que es 3.") },
    { id: "run-over-rise", values: ["1/3"], feedback: bi("That is run over rise. Slope is rise over run: the change in y goes on top.", "Eso es avance sobre subida. La pendiente es subida sobre avance: el cambio en y va arriba.") },
  ],
  family: {
    id: "g8-slope-family",
    title: bi("Two savings plans", "Dos planes de ahorro"),
    scenario: bi("Maya starts with $6 and saves $2 each week. Sam starts with $1 and saves $3 each week.", "Maya empieza con $6 y ahorra $2 cada semana. Sam empieza con $1 y ahorra $3 cada semana."),
    params: { planA: { b: 6, m: 2 }, planB: { b: 1, m: 3 }, xmax: 6 },
    units: { y: bi("dollars", "dólares"), per: bi("week", "semana") },
    predict: {
      prompt: bi("Plan A is Maya (starts at 6, adds 2). Plan B is Sam (starts at 1, adds 3). Who has more after 6 weeks?", "El plan A es Maya (empieza en 6, suma 2). El plan B es Sam (empieza en 1, suma 3). ¿Quién tiene más después de 6 semanas?"),
      after: ["x+", "x+", "x+", "x+", "x+", "x+"],
      fact: "higher",
      options: [
        { id: "a", value: "A", label: bi("Maya (A)", "Maya (A)") },
        { id: "b", value: "B", label: bi("Sam (B)", "Sam (B)") },
        { id: "c", value: "tie", label: bi("They tie", "Empatan") },
      ],
    },
    caregiver: bi("Ask: “Who starts ahead? Who is catching up faster? When do they have the same amount?”", "Pregunte: «¿Quién empieza adelante? ¿Quién alcanza más rápido? ¿Cuándo tienen la misma cantidad?»"),
    noMaterials: bi("No device? Make a two-column table on paper for weeks 0 to 6 and fill in each plan.", "¿Sin dispositivo? Haga una tabla de dos columnas en papel para las semanas 0 a 6 y complete cada plan."),
    check: {
      id: "g8-slope-family-check",
      prompt: bi("A line passes through (1, 2) and (5, 4). What is its slope?", "Una recta pasa por (1, 2) y (5, 4). ¿Cuál es su pendiente?"),
      answers: ["1/2"],
      kind: "fraction",
      hint: bi("Rise over run. Subtract the y-values, subtract the x-values in the same order, then divide.", "Subida sobre avance. Resta los valores de y, resta los de x en el mismo orden y divide."),
      contrast: bi("Rise: 4 − 2 = 2. Run: 5 − 1 = 4. Slope = 2/4 = 1/2.", "Subida: 4 − 2 = 2. Avance: 5 − 1 = 4. Pendiente = 2/4 = 1/2."),
    },
    strategies: [
      bi("I compared the starting amounts and the weekly change.", "Comparé las cantidades iniciales y el cambio semanal."),
      bi("I made a table.", "Hice una tabla."),
      bi("I used rise over run.", "Usé subida sobre avance."),
    ],
    offscreen: bi("Find a pair of things that change at different rates, like two phone batteries. Which one changes faster?", "Busque dos cosas que cambien a distinto ritmo, como dos baterías de teléfono. ¿Cuál cambia más rápido?"),
  },
};
