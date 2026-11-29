// Grade 5 · 5:fraction-add · pieces must be the same size before they can be counted together.
import { bi } from "../engine.js";

export default {
  id: "g5-fraction-add-units",
  grade: 5,
  skill: "fraction-add",
  scenario: "units",
  title: bi("Add with matching pieces", "Suma con piezas iguales"),
  model: "fracadd",
  params: { a: [1, 2], b: [1, 3] },
  settings: [
    {
      id: "cups",
      label: bi("Cups of milk", "Tazas de leche"),
      hook: bi("A recipe uses 1/2 cup of milk and 1/3 cup of milk. Both are parts of the same cup.", "Una receta usa 1/2 taza de leche y 1/3 taza de leche. Ambas son partes de la misma taza."),
    },
    {
      id: "ribbon",
      label: bi("Yards of ribbon", "Yardas de cinta"),
      hook: bi("You cut 1/2 yard of ribbon and 1/3 yard of ribbon. Both are parts of the same yard.", "Cortas 1/2 yarda de cinta y 1/3 yarda de cinta. Ambas son partes de la misma yarda."),
    },
  ],
  predict: {
    prompt: bi("You combine 1/2 and 1/3 of the same whole. How much do you have in all?", "Combinas 1/2 y 1/3 del mismo entero. ¿Cuánto tienes en total?"),
    after: ["common", "combine"],
    fact: "sum",
    options: [
      { id: "a", value: "2/5", label: bi("2/5", "2/5") },
      { id: "b", value: "5/6", label: bi("5/6", "5/6") },
      { id: "c", value: "1/6", label: bi("1/6", "1/6") },
    ],
  },
  explain: {
    prompt: bi("Try “add the tops and add the bottoms” in the model. Why must the pieces be the same size first?", "Prueba «sumar los de arriba y los de abajo» en el modelo. ¿Por qué las piezas deben ser del mismo tamaño primero?"),
    options: [
      { id: "same", correct: true, text: bi("You can only count pieces of the same size together, like sixths with sixths.", "Solo puedes contar juntas piezas del mismo tamaño, como sextos con sextos.") },
      { id: "tops", text: bi("You add the tops and add the bottoms.", "Se suman los de arriba y los de abajo.") },
      { id: "bigger", text: bi("A bigger bottom number makes a bigger fraction.", "Un número mayor abajo hace una fracción mayor.") },
    ],
  },
  hint: bi("Find a size of piece that both fractions can be cut into. Rename each fraction with that size, then add the number of pieces.", "Busca un tamaño de pieza en el que se puedan cortar ambas fracciones. Renombra cada fracción con ese tamaño y luego suma el número de piezas."),
  transfer: {
    id: "g5-fraction-add-transfer",
    prompt: bi("3/4 + 1/8 = ?  Use common units to model it.", "3/4 + 1/8 = ?  Usa unidades comunes para modelarlo."),
    answers: ["7/8"],
    kind: "fraction",
    contrast: bi("Fourths can be cut into eighths: 3/4 = 6/8. Now both are eighths: 6/8 + 1/8 = 7/8. The pieces keep their size.", "Los cuartos se pueden cortar en octavos: 3/4 = 6/8. Ahora ambos son octavos: 6/8 + 1/8 = 7/8. Las piezas conservan su tamaño."),
  },
  misconceptions: [
    { id: "tops-bottoms", values: ["4/12", "1/3"], feedback: bi("Adding the tops and the bottoms gives 4/12, which is less than 3/4. A sum cannot be less than one of the parts. Cut both into eighths first.", "Sumar arriba y abajo da 4/12, que es menos que 3/4. Una suma no puede ser menor que uno de los sumandos. Primero corta ambos en octavos.") },
    { id: "kept-bottom", values: ["4/4", "1"], feedback: bi("The bottom number names the piece size. 3/4 and 1/8 have different size pieces, so rename 3/4 in eighths first.", "El número de abajo nombra el tamaño de la pieza. 3/4 y 1/8 tienen piezas de distinto tamaño, así que primero renombra 3/4 en octavos.") },
  ],
  family: {
    id: "g5-fraction-add-family",
    title: bi("Trail mix", "Mezcla de frutos secos"),
    scenario: bi("You make trail mix with 1/4 cup of raisins and 1/2 cup of nuts.", "Haces una mezcla con 1/4 taza de pasas y 1/2 taza de nueces."),
    params: { a: [1, 4], b: [1, 2] },
    predict: {
      prompt: bi("1/4 cup of raisins and 1/2 cup of nuts. How much trail mix is that?", "1/4 taza de pasas y 1/2 taza de nueces. ¿Cuánta mezcla es?"),
      after: ["common", "combine"],
      fact: "sum",
      options: [
        { id: "a", value: "2/6", label: bi("2/6", "2/6") },
        { id: "b", value: "3/4", label: bi("3/4", "3/4") },
        { id: "c", value: "1/6", label: bi("1/6", "1/6") },
      ],
    },
    caregiver: bi("Ask: “Why can’t we just add the tops and the bottoms? What size pieces can we use for both?”", "Pregunte: «¿Por qué no podemos simplemente sumar los de arriba y los de abajo? ¿Qué tamaño de piezas podemos usar para ambos?»"),
    noMaterials: bi("No measuring cups? Draw two bars the same length. Cut one in halves and one in fourths, then redraw both in fourths.", "¿Sin tazas medidoras? Dibuje dos barras del mismo largo. Corte una en mitades y otra en cuartos, y vuelva a dibujar ambas en cuartos."),
    check: {
      id: "g5-fraction-add-family-check",
      prompt: bi("1/3 + 1/6 = ?  Use common units to model it.", "1/3 + 1/6 = ?  Usa unidades comunes para modelarlo."),
      answers: ["1/2"],
      kind: "fraction",
      hint: bi("Cut thirds into sixths. Then add the sixths.", "Corta los tercios en sextos. Luego suma los sextos."),
      contrast: bi("1/3 = 2/6. 2/6 + 1/6 = 3/6, and 3/6 is the same as 1/2.", "1/3 = 2/6. 2/6 + 1/6 = 3/6, y 3/6 es lo mismo que 1/2."),
    },
    strategies: [
      bi("I cut both into the same size pieces.", "Corté ambos en piezas del mismo tamaño."),
      bi("I drew bars.", "Dibujé barras."),
      bi("I found a number both bottoms go into.", "Encontré un número en el que caben ambos de abajo."),
    ],
    offscreen: bi("When you cook, notice two measures of the same ingredient and ask what they make together.", "Al cocinar, fíjese en dos medidas del mismo ingrediente y pregunte cuánto hacen juntas."),
  },
};
