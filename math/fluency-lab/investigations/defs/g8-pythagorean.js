// Grade 8 · 8:pythagorean · the squares on the legs of a RIGHT triangle add up to the square on the long side.
import { bi } from "../engine.js";

export default {
  id: "g8-pythagorean-squares",
  grade: 8,
  skill: "pythagorean",
  scenario: "squares",
  title: bi("Squares on the sides", "Cuadrados sobre los lados"),
  model: "pythagoras",
  params: { a: 6, b: 8 },
  settings: [
    {
      id: "garden",
      label: bi("A garden bed", "Un cantero de jardín"),
      hook: bi("A rectangular garden bed is 6 feet by 8 feet. A path runs along its diagonal.", "Un cantero rectangular mide 6 pies por 8 pies. Un sendero recorre su diagonal."),
    },
    {
      id: "ladder",
      label: bi("A ladder on a wall", "Una escalera en una pared"),
      hook: bi("A ladder’s foot is 6 feet from a wall and it reaches 8 feet up the wall.", "El pie de una escalera está a 6 pies de una pared y llega a 8 pies de altura."),
    },
  ],
  predict: {
    prompt: bi("A right triangle has legs 6 and 8. How long is the long side (the hypotenuse)?", "Un triángulo rectángulo tiene catetos 6 y 8. ¿Cuánto mide el lado largo (la hipotenusa)?"),
    after: [],
    fact: "c",
    options: [
      { id: "a", value: "14", label: bi("14", "14") },
      { id: "b", value: "10", label: bi("10", "10") },
      { id: "c", value: "100", label: bi("100", "100") },
    ],
  },
  explain: {
    prompt: bi("The squares on the legs have areas 36 and 64. They add to 100. What does 100 tell you?", "Los cuadrados sobre los catetos tienen áreas 36 y 64. Suman 100. ¿Qué te dice el 100?"),
    options: [
      { id: "area", correct: true, text: bi("100 is the AREA of the square on the long side. Its side length is √100 = 10.", "100 es el ÁREA del cuadrado sobre el lado largo. Su lado mide √100 = 10.") },
      { id: "length", text: bi("100 is the length of the long side.", "100 es la longitud del lado largo.") },
      { id: "legs", text: bi("The long side is 6 + 8 = 14.", "El lado largo es 6 + 8 = 14.") },
    ],
  },
  hint: bi("Square each leg and add the squares. That total is the area of the square on the long side. Take its square root to get the length. Check that the corner is a right angle first.", "Eleva al cuadrado cada cateto y suma. Ese total es el área del cuadrado sobre el lado largo. Saca su raíz cuadrada para hallar la longitud. Primero comprueba que la esquina es un ángulo recto."),
  transfer: {
    id: "g8-pythagorean-transfer",
    prompt: bi("A new right triangle has legs 5 and 12. How long is the hypotenuse?", "Un triángulo rectángulo nuevo tiene catetos 5 y 12. ¿Cuánto mide la hipotenusa?"),
    answers: ["13"],
    kind: "number",
    contrast: bi("5² + 12² = 25 + 144 = 169. That is the area of the square on the long side. Its side is √169 = 13.", "5² + 12² = 25 + 144 = 169. Esa es el área del cuadrado sobre el lado largo. Su lado es √169 = 13."),
  },
  misconceptions: [
    { id: "sum-legs", values: ["17"], feedback: bi("17 is 5 + 12. The long side is shorter than the two legs together. Add the SQUARES of the legs, then take the square root.", "17 es 5 + 12. El lado largo es más corto que los dos catetos juntos. Suma los CUADRADOS de los catetos y luego saca la raíz cuadrada.") },
    { id: "area", values: ["169"], feedback: bi("169 is the area of the square on the long side. Take the square root to get the length of that side.", "169 es el área del cuadrado sobre el lado largo. Saca la raíz cuadrada para hallar la longitud de ese lado.") },
  ],
  family: {
    id: "g8-pythagorean-family",
    title: bi("The leaning ladder", "La escalera apoyada"),
    scenario: bi("A ladder stands 3 feet from a wall and reaches 4 feet up. The wall meets the ground at a right angle.", "Una escalera está a 3 pies de una pared y llega a 4 pies de altura. La pared forma un ángulo recto con el suelo."),
    params: { a: 3, b: 4 },
    predict: {
      prompt: bi("The ladder’s foot is 3 feet from the wall and it reaches 4 feet up. How long is the ladder?", "El pie de la escalera está a 3 pies de la pared y llega a 4 pies de altura. ¿Cuánto mide la escalera?"),
      after: [],
      fact: "c",
      options: [
        { id: "a", value: "7", label: bi("7 feet", "7 pies") },
        { id: "b", value: "5", label: bi("5 feet", "5 pies") },
        { id: "c", value: "25", label: bi("25 feet", "25 pies") },
      ],
    },
    caregiver: bi("Ask: “How do you know the corner is a right angle? Find a right angle in the room, like a book corner.”", "Pregunte: «¿Cómo sabes que la esquina es un ángulo recto? Busca un ángulo recto en la habitación, como la esquina de un libro.»"),
    noMaterials: bi("No device? Draw a right triangle with a square on each side. Write each area inside the square.", "¿Sin dispositivo? Dibuje un triángulo rectángulo con un cuadrado en cada lado. Escriba cada área dentro del cuadrado."),
    check: {
      id: "g8-pythagorean-family-check",
      prompt: bi("A right triangle has legs 8 and 15. How long is the hypotenuse?", "Un triángulo rectángulo tiene catetos 8 y 15. ¿Cuánto mide la hipotenusa?"),
      answers: ["17"],
      kind: "number",
      hint: bi("Square both legs and add. Then take the square root.", "Eleva al cuadrado ambos catetos y suma. Luego saca la raíz cuadrada."),
      contrast: bi("8² + 15² = 64 + 225 = 289, and √289 = 17.", "8² + 15² = 64 + 225 = 289, y √289 = 17."),
    },
    strategies: [
      bi("I squared the legs and added.", "Elevé los catetos al cuadrado y sumé."),
      bi("I drew the squares.", "Dibujé los cuadrados."),
      bi("I checked for a right angle first.", "Primero comprobé que había un ángulo recto."),
    ],
    offscreen: bi("Measure a doorway or a TV: two sides and the diagonal. Does the rule fit?", "Mida una puerta o un televisor: dos lados y la diagonal. ¿Se cumple la regla?"),
  },
};
