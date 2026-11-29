// Kindergarten · 0:hidden-parts · the whole stays the same while the cover moves.
import { bi } from "../engine.js";

export default {
  id: "k-hidden-parts-cover",
  grade: 0,
  skill: "hidden-parts",
  scenario: "cover",
  title: bi("Counters under a cover", "Fichas bajo una tapa"),
  model: "counters",
  params: { total: 5, shown: 2 },
  settings: [
    {
      id: "counters",
      label: bi("Counters under a cover", "Fichas bajo una tapa"),
      hook: bi("{total} counters are in a row. A cover hides some of them.", "Hay {total} fichas en una fila. Una tapa esconde algunas."),
      nouns: { one: bi("counter", "ficha"), many: bi("counters", "fichas") },
    },
    {
      id: "crackers",
      label: bi("Crackers under a bowl", "Galletas bajo un tazón"),
      hook: bi("{total} crackers are on the table. A bowl hides some of them.", "Hay {total} galletas en la mesa. Un tazón esconde algunas."),
      nouns: { one: bi("cracker", "galleta"), many: bi("crackers", "galletas") },
    },
  ],
  predict: {
    prompt: bi("There are {total} in all. {shown} are showing. How many do you think are hiding?", "Hay {total} en total. Se ven {shown}. ¿Cuántas crees que están escondidas?"),
    after: [],
    fact: "hidden",
    options: [
      { id: "a", value: "2", label: bi("2", "2") },
      { id: "b", value: "3", label: bi("3", "3") },
      { id: "c", value: "5", label: bi("5", "5") },
    ],
  },
  explain: {
    prompt: bi("Move the cover to show more or fewer. The total stays {total}. Why?", "Mueve la tapa para mostrar más o menos. El total sigue siendo {total}. ¿Por qué?"),
    options: [
      { id: "parts", correct: true, text: bi("The ones showing and the ones hiding are two parts of the same {total}.", "Las que se ven y las escondidas son dos partes del mismo {total}.") },
      { id: "new", text: bi("Moving the cover makes new counters.", "Mover la tapa crea fichas nuevas.") },
      { id: "nocount", text: bi("Hiding counters do not count.", "Las fichas escondidas no cuentan.") },
    ],
  },
  hint: bi("Count on from the number you can see up to the total. The numbers you say are the ones hiding.", "Cuenta desde las que ves hasta el total. Los números que dices son las escondidas."),
  transfer: {
    id: "k-hidden-parts-transfer",
    prompt: bi("A new set has 7 counters in all. 3 are showing. How many are hiding?", "Un conjunto nuevo tiene 7 fichas en total. Se ven 3. ¿Cuántas están escondidas?"),
    answers: ["4"],
    kind: "number",
    picture: { model: "counters", state: { total: 7, shown: 3, peeked: false } },
    contrast: bi("Two ways. Count on: 3, then 4, 5, 6, 7. That is 4 counts, so 4 are hiding. Check it: 3 + 4 = 7.", "Dos maneras. Cuenta hacia adelante: 3, luego 4, 5, 6, 7. Son 4 conteos, así que hay 4 escondidas. Compruébalo: 3 + 4 = 7."),
  },
  misconceptions: [
    { id: "showing", values: ["3"], feedback: bi("3 is how many are showing. Count on from 3 up to 7 to find how many are hiding.", "3 son las que se ven. Cuenta desde 3 hasta 7 para saber cuántas están escondidas.") },
    { id: "total", values: ["7"], feedback: bi("7 is how many there are in all. Some are showing, so fewer than 7 are hiding.", "7 son todas. Algunas se ven, así que hay menos de 7 escondidas.") },
    { id: "added", values: ["10"], feedback: bi("The ones showing are already part of the 7. Count on from 3 to 7 instead of adding.", "Las que se ven ya son parte de las 7. Cuenta desde 3 hasta 7 en vez de sumar.") },
  ],
  family: {
    id: "k-hidden-parts-family",
    title: bi("Toy cars under a blanket", "Carritos bajo una manta"),
    scenario: bi("Six toy cars are in a row. A blanket covers some of them.", "Hay seis carritos en una fila. Una manta cubre algunos."),
    params: { total: 6, shown: 2 },
    nouns: { one: bi("car", "carrito"), many: bi("cars", "carritos") },
    predict: {
      prompt: bi("6 cars in all. You can see 2. How many are under the blanket?", "6 carritos en total. Ves 2. ¿Cuántos están bajo la manta?"),
      after: [],
      fact: "hidden",
      options: [
        { id: "a", value: "3", label: bi("3", "3") },
        { id: "b", value: "4", label: bi("4", "4") },
        { id: "c", value: "6", label: bi("6", "6") },
      ],
    },
    caregiver: bi("Ask: “How do you know? What stays the same when we move the blanket?”", "Pregunte: «¿Cómo lo sabes? ¿Qué se queda igual cuando movemos la manta?»"),
    noMaterials: bi("No toys? Use 6 spoons, coins or socks. Or draw 6 circles and cover some with your hand.", "¿Sin juguetes? Use 6 cucharas, monedas o calcetines. O dibuje 6 círculos y tape algunos con la mano."),
    check: {
      id: "k-hidden-parts-family-check",
      prompt: bi("8 socks are in the laundry. 5 are on the line. How many are still in the basket?", "Hay 8 calcetines para lavar. 5 están en el tendedero. ¿Cuántos quedan en el cesto?"),
      answers: ["3"],
      kind: "number",
      hint: bi("Start at 5. Count up to 8.", "Empieza en 5. Cuenta hasta 8."),
      contrast: bi("5, then 6, 7, 8. That is 3 counts, so 3 are in the basket. 5 + 3 = 8.", "5, luego 6, 7, 8. Son 3 conteos, así que hay 3 en el cesto. 5 + 3 = 8."),
    },
    strategies: [
      bi("I counted on from what I could see.", "Conté hacia adelante desde lo que veía."),
      bi("I thought: showing + hiding = all.", "Pensé: lo que se ve + lo escondido = todo."),
      bi("I used my fingers.", "Usé mis dedos."),
    ],
    offscreen: bi("At snack time, hide some crackers under a napkin. Ask: “How many are hiding?”", "A la hora de la merienda, esconda algunas galletas bajo una servilleta. Pregunte: «¿Cuántas están escondidas?»"),
  },
};
