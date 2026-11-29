// Grade 3 · 3:mul-0-5 · a row is a whole group; one more object adds only one.
import { bi } from "../engine.js";

export default {
  id: "g3-mul-array-rows",
  grade: 3,
  skill: "mul-0-5",
  scenario: "rows",
  title: bi("Rows and objects", "Filas y objetos"),
  model: "array",
  params: { rows: 3, cols: 4 },
  settings: [
    {
      id: "stickers",
      label: bi("Stickers in rows", "Calcomanías en filas"),
      hook: bi("A sticker sheet has {rows} rows with {cols} stickers in each row.", "Una hoja de calcomanías tiene {rows} filas con {cols} calcomanías en cada fila."),
      nouns: { one: bi("sticker", "calcomanía"), many: bi("stickers", "calcomanías") },
    },
    {
      id: "cupcakes",
      label: bi("Cupcakes on trays", "Pastelitos en bandejas"),
      hook: bi("A baker lines up {rows} rows of cupcakes with {cols} in each row.", "Una pastelera alinea {rows} filas de pastelitos con {cols} en cada fila."),
      nouns: { one: bi("cupcake", "pastelito"), many: bi("cupcakes", "pastelitos") },
    },
  ],
  predict: {
    prompt: bi("There are {rows} rows of {cols}. If you add one more row, how many objects will there be in all?", "Hay {rows} filas de {cols}. Si añades una fila más, ¿cuántos objetos habrá en total?"),
    after: ["row+"],
    fact: "total",
    options: [
      { id: "a", value: "13", label: bi("13", "13") },
      { id: "b", value: "15", label: bi("15", "15") },
      { id: "c", value: "16", label: bi("16", "16") },
    ],
  },
  explain: {
    prompt: bi("Compare adding a row with adding one object. What changes in the total?", "Compara añadir una fila con añadir un objeto. ¿Qué cambia en el total?"),
    options: [
      { id: "row", correct: true, text: bi("A row adds {cols} objects because every row has {cols}. One object adds only 1.", "Una fila suma {cols} objetos porque cada fila tiene {cols}. Un objeto suma solo 1.") },
      { id: "same", text: bi("Both add 1 to the total.", "Las dos cosas suman 1 al total.") },
      { id: "rows", text: bi("A row adds {rows} because there are {rows} rows.", "Una fila suma {rows} porque hay {rows} filas.") },
    ],
  },
  hint: bi("Count how many are in ONE row. Then count the rows. Rows × objects in each row gives the total.", "Cuenta cuántos hay en UNA fila. Luego cuenta las filas. Filas × objetos en cada fila da el total."),
  transfer: {
    id: "g3-mul-transfer",
    prompt: bi("Draw or build 4 rows of 5 objects. How many objects in all?", "Dibuja o arma 4 filas de 5 objetos. ¿Cuántos objetos hay en total?"),
    answers: ["20"],
    kind: "number",
    contrast: bi("4 rows, 5 in each row. Count by 5s: 5, 10, 15, 20. 4 × 5 = 20. The 4 counts the rows and the 5 counts the objects in each row.", "4 filas, 5 en cada una. Cuenta de a 5: 5, 10, 15, 20. 4 × 5 = 20. El 4 cuenta las filas y el 5 cuenta los objetos de cada fila."),
    reflect: {
      prompt: bi("Say or draw what each factor counts.", "Di o dibuja qué cuenta cada factor."),
      checks: [bi("I can say that 4 counts the rows.", "Puedo decir que el 4 cuenta las filas."), bi("I can say that 5 counts the objects in each row.", "Puedo decir que el 5 cuenta los objetos de cada fila."), bi("I can point to both in my picture.", "Puedo señalar ambos en mi dibujo.")],
      frames: [bi("The ___ tells me how many rows.", "El ___ me dice cuántas filas."), bi("The ___ tells me how many in each row.", "El ___ me dice cuántos hay en cada fila.")],
    },
  },
  misconceptions: [
    { id: "added", values: ["9"], feedback: bi("9 is 4 + 5. Each row has 5, so find 4 groups of 5, not 4 plus 5.", "9 es 4 + 5. Cada fila tiene 5, así que busca 4 grupos de 5, no 4 más 5.") },
    { id: "one-row", values: ["5"], feedback: bi("5 is only ONE row. There are 4 rows of 5.", "5 es solo UNA fila. Hay 4 filas de 5.") },
  ],
  family: {
    id: "g3-mul-family",
    title: bi("Windows on a building", "Ventanas de un edificio"),
    scenario: bi("A building has rows of windows. Each row has 3 windows. Today the wall has 2 rows.", "Un edificio tiene filas de ventanas. Cada fila tiene 3 ventanas. Hoy la pared tiene 2 filas."),
    params: { rows: 2, cols: 3 },
    nouns: { one: bi("window", "ventana"), many: bi("windows", "ventanas") },
    predict: {
      prompt: bi("2 rows of 3 windows. One more row is built. How many windows in all?", "2 filas de 3 ventanas. Se construye una fila más. ¿Cuántas ventanas hay en total?"),
      after: ["row+"],
      fact: "total",
      options: [
        { id: "a", value: "7", label: bi("7", "7") },
        { id: "b", value: "9", label: bi("9", "9") },
        { id: "c", value: "6", label: bi("6", "6") },
      ],
    },
    caregiver: bi("Ask: “What does the 3 count? What does the 2 count? What changes if one window falls off the wall?”", "Pregunte: «¿Qué cuenta el 3? ¿Qué cuenta el 2? ¿Qué cambia si se cae una ventana de la pared?»"),
    noMaterials: bi("No objects? Use a muffin pan, an egg carton or a sheet of paper folded into boxes. Or draw rows of dots.", "¿Sin objetos? Use un molde de panecillos, una caja de huevos o una hoja doblada en cuadros. O dibuje filas de puntos."),
    check: {
      id: "g3-mul-family-check",
      prompt: bi("A garden has 5 rows with 3 plants in each row. How many plants in all?", "Un jardín tiene 5 filas con 3 plantas en cada fila. ¿Cuántas plantas hay en total?"),
      answers: ["15"],
      kind: "number",
      hint: bi("Count how many in one row. Then count by that number once for each row.", "Cuenta cuántas hay en una fila. Luego cuenta de ese número en ese número, una vez por fila."),
      contrast: bi("5 rows of 3: 3, 6, 9, 12, 15. 5 × 3 = 15.", "5 filas de 3: 3, 6, 9, 12, 15. 5 × 3 = 15."),
    },
    strategies: [
      bi("I counted by the number in one row.", "Conté de a la cantidad que hay en una fila."),
      bi("I added the same number again and again.", "Sumé el mismo número una y otra vez."),
      bi("I drew the rows.", "Dibujé las filas."),
    ],
    offscreen: bi("Find something in rows at home: tiles, egg cartons or a window. Say how many rows and how many in each.", "Busque algo en filas en casa: baldosas, una caja de huevos o una ventana. Diga cuántas filas y cuántos hay en cada una."),
  },
};
