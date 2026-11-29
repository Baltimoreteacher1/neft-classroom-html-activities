// Grade 4 · 4:fraction-equiv · the same whole in more, smaller equal parts names the same amount.
import { bi } from "../engine.js";

export default {
  id: "g4-fraction-equiv-split",
  grade: 4,
  skill: "fraction-equiv",
  scenario: "split",
  title: bi("Cut the parts, keep the amount", "Corta las partes, conserva la cantidad"),
  model: "fracbar",
  params: { num: 2, den: 3, maxSplit: 3 },
  settings: [
    {
      id: "ribbon",
      label: bi("A ribbon", "Una cinta"),
      hook: bi("A ribbon is cut into {den} equal parts. {num} parts are colored.", "Una cinta está cortada en {den} partes iguales. {num} partes están coloreadas."),
    },
    {
      id: "bar",
      label: bi("A chocolate bar", "Una barra de chocolate"),
      hook: bi("A chocolate bar has {den} equal pieces. You ate {num} of them.", "Una barra de chocolate tiene {den} trozos iguales. Te comiste {num}."),
    },
  ],
  predict: {
    prompt: bi("2/3 of a whole is shaded. Keep the same whole. Cut each third into 2 equal parts. How many of the new parts are shaded?", "2/3 de un entero está sombreado. Conserva el mismo entero. Corta cada tercio en 2 partes iguales. ¿Cuántas de las partes nuevas están sombreadas?"),
    after: ["split"],
    fact: "shaded",
    options: [
      { id: "a", value: "3", label: bi("3", "3") },
      { id: "b", value: "4", label: bi("4", "4") },
      { id: "c", value: "6", label: bi("6", "6") },
    ],
  },
  explain: {
    prompt: bi("Cut the parts again. Why do 2/3 and 4/6 name the same amount?", "Vuelve a cortar las partes. ¿Por qué 2/3 y 4/6 nombran la misma cantidad?"),
    options: [
      { id: "same", correct: true, text: bi("The whole did not change. Every part was cut in 2, so the number of shaded parts and the number of parts in all both double.", "El entero no cambió. Cada parte se cortó en 2, así que se duplican las partes sombreadas y las partes en total.") },
      { id: "more", text: bi("Cutting adds more shading, so 4/6 is bigger.", "Cortar añade más sombreado, así que 4/6 es mayor.") },
      { id: "bigger", text: bi("6 is bigger than 3, so 4/6 is a bigger fraction.", "6 es mayor que 3, así que 4/6 es una fracción mayor.") },
    ],
  },
  hint: bi("Cut every fourth into 2 equal parts. Count how many of the new parts fill the same space. Both numbers get multiplied by 2.", "Corta cada cuarto en 2 partes iguales. Cuenta cuántas partes nuevas ocupan el mismo espacio. Los dos números se multiplican por 2."),
  transfer: {
    id: "g4-fraction-equiv-transfer",
    prompt: bi("3/4 of a whole is shaded. Cut each fourth into 2 equal parts to make eighths. 3/4 = ?/8. What is the missing number?", "3/4 de un entero está sombreado. Corta cada cuarto en 2 partes iguales para hacer octavos. 3/4 = ?/8. ¿Cuál es el número que falta?"),
    answers: ["6"],
    kind: "number",
    contrast: bi("Each fourth becomes 2 eighths. 4 fourths become 8 eighths, and 3 shaded fourths become 6 shaded eighths. 3/4 = 6/8.", "Cada cuarto se vuelve 2 octavos. 4 cuartos se vuelven 8 octavos, y 3 cuartos sombreados se vuelven 6 octavos sombreados. 3/4 = 6/8."),
  },
  misconceptions: [
    { id: "added", values: ["7"], feedback: bi("It looks like 4 was added to the top as well as the bottom. Cutting multiplies both parts by 2, so 3 × 2 = 6.", "Parece que se sumó 4 arriba y abajo. Cortar multiplica ambos números por 2, así que 3 × 2 = 6.") },
    { id: "kept", values: ["3"], feedback: bi("The number of shaded parts grows when each fourth is cut in 2. Multiply the top by 2 as well.", "El número de partes sombreadas crece cuando cada cuarto se corta en 2. Multiplica también el de arriba por 2.") },
  ],
  family: {
    id: "g4-fraction-equiv-family",
    title: bi("Half a pizza", "Media pizza"),
    scenario: bi("Half of a pizza is left. The pizza was cut into 2 big slices and 1 is left.", "Queda media pizza. La pizza se cortó en 2 porciones grandes y queda 1."),
    params: { num: 1, den: 2, maxSplit: 4 },
    predict: {
      prompt: bi("Cut each half into 2 equal slices. How many of the small slices are left?", "Corta cada mitad en 2 porciones iguales. ¿Cuántas porciones pequeñas quedan?"),
      after: ["split"],
      fact: "shaded",
      options: [
        { id: "a", value: "1", label: bi("1", "1") },
        { id: "b", value: "2", label: bi("2", "2") },
        { id: "c", value: "4", label: bi("4", "4") },
      ],
    },
    caregiver: bi("Ask: “Is there more pizza now, or the same? How do you know?”", "Pregunte: «¿Hay más pizza ahora o la misma? ¿Cómo lo sabes?»"),
    noMaterials: bi("No pizza? Fold a paper in half, color 1 half, then fold again and count the colored boxes.", "¿Sin pizza? Doble un papel por la mitad, coloree 1 mitad, doble otra vez y cuente los cuadros coloreados."),
    check: {
      id: "g4-fraction-equiv-family-check",
      prompt: bi("2/5 of a garden has flowers. Cut each fifth into 2 equal parts to make tenths. 2/5 = ?/10. What is the missing number?", "2/5 de un jardín tiene flores. Corta cada quinto en 2 partes iguales para hacer décimos. 2/5 = ?/10. ¿Cuál es el número que falta?"),
      answers: ["4"],
      kind: "number",
      hint: bi("Each fifth becomes 2 tenths. Multiply the top number by 2 too.", "Cada quinto se vuelve 2 décimos. Multiplica también el número de arriba por 2."),
      contrast: bi("5 fifths become 10 tenths. 2 shaded fifths become 4 shaded tenths. 2/5 = 4/10.", "5 quintos se vuelven 10 décimos. 2 quintos sombreados se vuelven 4 décimos. 2/5 = 4/10."),
    },
    strategies: [
      bi("I cut each part in 2.", "Corté cada parte en 2."),
      bi("I doubled both numbers.", "Dupliqué los dos números."),
      bi("I drew a picture.", "Hice un dibujo."),
    ],
    offscreen: bi("Next time you share food, ask: “Can we cut each piece in half? Do we have the same amount?”", "La próxima vez que compartan comida, pregunte: «¿Podemos cortar cada pedazo por la mitad? ¿Tenemos la misma cantidad?»"),
  },
};
