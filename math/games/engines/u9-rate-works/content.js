// Rate Works — authored content (Unit 9 · 6.AT.11 / CCSS 6.EE.C.9).
// Pure data. No DOM, no randomness. Vocabulary definitions are copied from the
// Unit 9 lesson configs (lessons/9-1 … 9-4/config.json) so the game's words
// mean exactly what the lessons say they mean.

/** Every machine is a proportional relationship y = k · x. */
export const MACHINES = [
  {
    id: "lantern",
    name: "Lantern Press",
    x: { noun: "turns of the crank", one: "turn", short: "turns", letter: "t", unit: "turns" },
    y: { noun: "lanterns made", short: "lanterns", letter: "L", unit: "lanterns" },
    ks: [3, 4, 5, 6],
    item: "lantern",
  },
  {
    id: "rope",
    name: "Rope Winder",
    x: { noun: "minutes of winding", one: "minute", short: "minutes", letter: "m", unit: "minutes" },
    y: { noun: "meters of rope", short: "meters", letter: "r", unit: "meters" },
    ks: [6, 8, 12],
    item: "rope",
  },
  {
    id: "pump",
    name: "Water Pump",
    x: { noun: "pushes of the handle", one: "push", short: "pushes", letter: "p", unit: "pushes" },
    y: { noun: "liters of water", short: "liters", letter: "w", unit: "liters" },
    ks: [2, 5, 7],
    item: "water",
  },
  {
    id: "oven",
    name: "Bread Oven",
    x: { noun: "trays baked", one: "tray", short: "trays", letter: "t", unit: "trays" },
    y: { noun: "loaves of bread", short: "loaves", letter: "b", unit: "loaves" },
    ks: [8, 10, 12],
    item: "bread",
  },
  {
    id: "ticket",
    name: "Ferry Ticket Booth",
    x: { noun: "tickets sold", one: "ticket", short: "tickets", letter: "n", unit: "tickets" },
    y: { noun: "total cost in dollars", short: "dollars", letter: "c", unit: "dollars" },
    ks: [9, 12, 15],
    item: "coin",
  },
];

export const MACHINE_BY_ID = Object.fromEntries(MACHINES.map((m) => [m.id, m]));

/** Level 0 — the Word Bench. Each word is learned by finding it on a machine. */
export const VOCAB = [
  {
    id: "independent",
    term: "independent variable",
    termEs: "variable independiente",
    definition: "The input quantity in a model, chosen or observed.",
    definitionEs: "La cantidad de entrada de un modelo, elegida u observada.",
    part: "lever",
    find: "Find the part of the Lantern Press that YOU choose: how many turns.",
    island: "On the Lantern Press, the number of turns is the independent variable. You choose it.",
  },
  {
    id: "dependent",
    term: "dependent variable",
    termEs: "variable dependiente",
    definition: "The quantity that changes in response to the independent variable.",
    definitionEs: "La cantidad que cambia en respuesta a la variable independiente.",
    part: "hopper",
    find: "Find the part that responds: the lanterns that come out.",
    island: "The number of lanterns is the dependent variable. It depends on the turns.",
  },
  {
    id: "rate",
    term: "rate",
    termEs: "tasa",
    definition: "A fixed amount of one quantity for every one unit of the other quantity.",
    definitionEs: "Una cantidad fija de una cantidad por cada unidad de la otra cantidad.",
    part: "gear",
    find: "Find the gear that sets how many lanterns come out for every one turn.",
    island: "The gear sets the rate: the same number of lanterns for every one turn.",
  },
  {
    id: "table",
    term: "table of values",
    termEs: "tabla de valores",
    definition: "A list of matched pairs of values that shows a relationship using numbers.",
    definitionEs: "Una lista de pares de valores que muestra una relación usando números.",
    part: "table",
    find: "Find the logbook that lists turns and lanterns in matched pairs.",
    island: "The logbook is a table of values: turns in the first column, lanterns in the second.",
  },
  {
    id: "graph",
    term: "graph",
    termEs: "gráfica",
    definition: "A picture on a coordinate plane that shows how two quantities are related.",
    definitionEs: "Un dibujo en un plano de coordenadas que muestra cómo se relacionan dos cantidades.",
    part: "plotter",
    find: "Find the screen that plots each (turns, lanterns) pair as a point.",
    island: "The plotter screen is a graph. Each point is an ordered pair: (turns, lanterns).",
  },
  {
    id: "equation",
    term: "equation",
    termEs: "ecuación",
    definition: "A mathematical sentence with an equals sign that shows two amounts are the same.",
    definitionEs: "Una oración matemática con un signo igual que muestra que dos cantidades son iguales.",
    part: "console",
    find: "Find the console where the machine's rule is typed with an equals sign.",
    island: "The console holds the equation, like L = 4t. It works for any number of turns.",
  },
];

/** Machine parts the Word Bench asks about, in the order the 3D model and the 2D diagram draw them. */
export const PARTS = [
  { id: "lever", label: "Crank lever" },
  { id: "gear", label: "Gear" },
  { id: "hopper", label: "Output hopper" },
  { id: "table", label: "Logbook" },
  { id: "plotter", label: "Plotter screen" },
  { id: "console", label: "Console" },
];

export const LEVELS = [
  {
    n: 0,
    id: "words",
    title: "The Word Bench",
    lesson: "Vocabulary",
    goal: "Learn the six words of the island by finding each one on the Lantern Press.",
    ines: "Before we touch a single machine, learn its parts. Every word here is a part you can point to.",
    count: 6,
  },
  {
    n: 1,
    id: "wire",
    title: "Wire It",
    lesson: "Lesson 9-1",
    goal: "Connect each machine's cables: the quantity you choose goes to the INPUT, the quantity that responds goes to the OUTPUT.",
    ines: "The storm knocked every cable loose. A machine only runs when the input is the thing you choose and the output is the thing that responds.",
    count: 3,
  },
  {
    n: 2,
    id: "order",
    title: "Fill the Order",
    lesson: "Lesson 9-2",
    goal: "Use the logbook and the graph to set the input that fills each order exactly.",
    ines: "The supply boat needs exact crates. Too many wastes stock and too few gets the crate sent back. Read the table and the graph before you run.",
    count: 3,
  },
  {
    n: 3,
    id: "crane",
    title: "Program the Crane",
    lesson: "Lesson 9-3",
    goal: "Write each machine's equation so the crane can run a whole shift on its own.",
    ines: "I can't stand at every machine all day. Give the crane the rule, as an equation, and it will do the rest.",
    count: 3,
  },
  {
    n: 4,
    id: "contract",
    title: "Take the Contract",
    lesson: "Lesson 9-4",
    goal: "Use equations to decide which big contracts Rate Works can promise.",
    ines: "Big orders are coming from the mainland. Promise only what the island can really make, and say how you know.",
    count: 3,
  },
];

export const STORY = {
  intro:
    "A storm has shut down Rate Works, the floating workshop island. Every machine turns one quantity into another at a steady rate. Inés, the island's engineer, needs an apprentice to bring the island back to life.",
  finale:
    "Every machine is humming and every crate is on the boat. You restarted Rate Works by reading relationships: what you choose, what responds, and the rule that connects them.",
};

export const CELLS_PER_CHALLENGE = 4;
