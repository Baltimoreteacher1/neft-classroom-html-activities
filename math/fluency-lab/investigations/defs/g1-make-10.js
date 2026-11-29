// Grade 1 · 1:make-10 · the frame holds ten, so the open spaces are what is missing from ten.
import { bi } from "../engine.js";

export default {
  id: "g1-make-10-frame",
  grade: 1,
  skill: "make-10",
  scenario: "frame",
  title: bi("Fill the ten-frame", "Llena el marco de diez"),
  model: "tenframe",
  params: { start: 7 },
  settings: [
    {
      id: "counters",
      label: bi("Counters in a ten-frame", "Fichas en un marco de diez"),
      hook: bi("A ten-frame has 10 spaces. {start} have a counter.", "Un marco de diez tiene 10 espacios. En {start} hay una ficha."),
      nouns: { one: bi("counter", "ficha"), many: bi("counters", "fichas") },
    },
    {
      id: "eggs",
      label: bi("Eggs in an egg tray", "Huevos en una caja de huevos"),
      hook: bi("An egg tray has room for 10 eggs. {start} spaces have an egg.", "Una caja de huevos tiene lugar para 10. En {start} espacios hay un huevo."),
      nouns: { one: bi("egg", "huevo"), many: bi("eggs", "huevos") },
    },
  ],
  predict: {
    prompt: bi("{start} are in the frame. How many more fill it up?", "Hay {start} en el marco. ¿Cuántas más lo llenan?"),
    after: [],
    fact: "needed",
    options: [
      { id: "a", value: "2", label: bi("2", "2") },
      { id: "b", value: "3", label: bi("3", "3") },
      { id: "c", value: "4", label: bi("4", "4") },
    ],
  },
  explain: {
    prompt: bi("Add counters until the frame is full. How did you see the open spaces?", "Añade fichas hasta llenar el marco. ¿Cómo viste los espacios vacíos?"),
    options: [
      { id: "empty", correct: true, text: bi("I looked at the empty spaces. The frame holds 10, so {start} and the empty spaces make 10.", "Miré los espacios vacíos. El marco tiene 10, así que {start} y los espacios vacíos hacen 10.") },
      { id: "recount", text: bi("I counted the counters again. That number is how many more I need.", "Volví a contar las fichas. Ese número es cuántas más necesito.") },
      { id: "guess", text: bi("I guessed because the frame looks almost full.", "Adiviné porque el marco casi está lleno.") },
    ],
  },
  hint: bi("Look at the empty spaces in the frame. Count them, or count up from the counters you see to 10.", "Mira los espacios vacíos del marco. Cuéntalos, o cuenta desde las fichas que ves hasta 10."),
  transfer: {
    id: "g1-make-10-transfer",
    prompt: bi("This ten-frame has 6 counters in a new arrangement. How many more make 10?", "Este marco de diez tiene 6 fichas en otro arreglo. ¿Cuántas más hacen 10?"),
    answers: ["4"],
    kind: "number",
    picture: { model: "tenframe", state: { start: 6, filled: 6, cells: [5, 6, 7, 8, 9, 0] } },
    contrast: bi("The bottom row is full: that is 5. One more counter makes 6. The empty spaces are 4, so 6 + 4 = 10.", "La fila de abajo está llena: son 5. Una ficha más hace 6. Los espacios vacíos son 4, así que 6 + 4 = 10."),
  },
  misconceptions: [
    { id: "counters", values: ["6"], feedback: bi("6 is how many counters are there now. Count the EMPTY spaces to see how many more make 10.", "6 son las fichas que hay ahora. Cuenta los espacios VACÍOS para ver cuántas más hacen 10.") },
    { id: "whole", values: ["10"], feedback: bi("10 is the whole frame. Some spaces are already full, so you need fewer than 10 more.", "10 es el marco completo. Algunos espacios ya están llenos, así que necesitas menos de 10.") },
  ],
  family: {
    id: "g1-make-10-family",
    title: bi("The sticker chart", "La tabla de calcomanías"),
    scenario: bi("A sticker chart has room for 10 stickers. Eight spaces already have one.", "Una tabla de calcomanías tiene lugar para 10. En ocho espacios ya hay una."),
    params: { start: 8 },
    nouns: { one: bi("sticker", "calcomanía"), many: bi("stickers", "calcomanías") },
    predict: {
      prompt: bi("8 stickers are on the chart. How many more fill it?", "Hay 8 calcomanías en la tabla. ¿Cuántas más la llenan?"),
      after: [],
      fact: "needed",
      options: [
        { id: "a", value: "1", label: bi("1", "1") },
        { id: "b", value: "2", label: bi("2", "2") },
        { id: "c", value: "3", label: bi("3", "3") },
      ],
    },
    caregiver: bi("Ask: “Where do you see the empty spaces? How do you know the chart holds 10?”", "Pregunte: «¿Dónde ves los espacios vacíos? ¿Cómo sabes que la tabla tiene lugar para 10?»"),
    noMaterials: bi("No chart? Draw 2 rows of 5 boxes. Put 8 dots in them. Count the empty boxes.", "¿Sin tabla? Dibuje 2 filas de 5 cuadros. Ponga 8 puntos. Cuente los cuadros vacíos."),
    check: {
      id: "g1-make-10-family-check",
      prompt: bi("A sticker chart has 5 stickers. How many more make 10?", "Una tabla tiene 5 calcomanías. ¿Cuántas más hacen 10?"),
      answers: ["5"],
      kind: "number",
      hint: bi("Count the empty boxes, or count up from 5 to 10.", "Cuenta los cuadros vacíos, o cuenta desde 5 hasta 10."),
      contrast: bi("Half the chart is full. The other half is 5 empty boxes. 5 + 5 = 10.", "La mitad de la tabla está llena. La otra mitad son 5 cuadros vacíos. 5 + 5 = 10."),
    },
    strategies: [
      bi("I counted the empty spaces.", "Conté los espacios vacíos."),
      bi("I counted up to 10.", "Conté hasta 10."),
      bi("I knew 8 and 2 make 10.", "Sabía que 8 y 2 hacen 10."),
    ],
    offscreen: bi("Pick any number up to 10 at dinner. Take turns saying how many more make 10.", "Elijan un número hasta 10 durante la cena. Túrnense para decir cuántos más hacen 10."),
  },
};
