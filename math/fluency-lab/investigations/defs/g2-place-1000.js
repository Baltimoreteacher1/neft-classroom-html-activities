// Grade 2 · 2:place-1000 · a trade swaps ten of one unit for one of the next, so the value never changes.
import { bi } from "../engine.js";

export default {
  id: "g2-place-1000-trade",
  grade: 2,
  skill: "place-1000",
  scenario: "trade",
  title: bi("Trade blocks, keep the value", "Cambia bloques, conserva el valor"),
  model: "blocks",
  params: { h: 2, t: 10, o: 4 },
  settings: [
    {
      id: "blocks",
      label: bi("Base-ten blocks", "Bloques de base diez"),
      hook: bi("You have 2 hundreds, 10 tens and 4 ones. Ten tens can be traded for a hundred.", "Tienes 2 centenas, 10 decenas y 4 unidades. Diez decenas se pueden cambiar por una centena."),
    },
    {
      id: "straws",
      label: bi("Bundles of straws", "Paquetes de pajillas"),
      hook: bi("You have 2 big bundles of 100, 10 small bundles of 10 and 4 loose straws. Ten small bundles can be tied into a big one.", "Tienes 2 paquetes grandes de 100, 10 paquetes pequeños de 10 y 4 pajillas sueltas. Diez paquetes pequeños se pueden atar en uno grande."),
    },
  ],
  predict: {
    prompt: bi("You have 2 hundreds, 10 tens and 4 ones. You trade 10 tens for 1 hundred. What is the value now?", "Tienes 2 centenas, 10 decenas y 4 unidades. Cambias 10 decenas por 1 centena. ¿Cuál es el valor ahora?"),
    after: ["tens-to-hundred"],
    fact: "value",
    options: [
      { id: "a", value: "304", label: bi("304", "304") },
      { id: "b", value: "314", label: bi("314", "314") },
      { id: "c", value: "404", label: bi("404", "404") },
    ],
  },
  explain: {
    prompt: bi("Make trades and watch the value. Why does it stay 304?", "Haz cambios y observa el valor. ¿Por qué se queda en 304?"),
    options: [
      { id: "same", correct: true, text: bi("10 tens and 1 hundred are the same amount, 100. Only the blocks change.", "10 decenas y 1 centena son la misma cantidad, 100. Solo cambian los bloques.") },
      { id: "adds", text: bi("A trade adds a new hundred.", "Un cambio añade una centena nueva.") },
      { id: "less", text: bi("Tens in a stack are worth less.", "Las decenas apiladas valen menos.") },
    ],
  },
  hint: bi("Trade first: 10 tens make 1 hundred. Then read the hundreds, the tens and the ones.", "Cambia primero: 10 decenas hacen 1 centena. Luego lee las centenas, las decenas y las unidades."),
  transfer: {
    id: "g2-place-1000-transfer",
    prompt: bi("A mat shows 4 hundreds, 10 tens and 3 ones. Trade 10 tens for 1 hundred. What number do you read?", "Un tapete muestra 4 centenas, 10 decenas y 3 unidades. Cambia 10 decenas por 1 centena. ¿Qué número lees?"),
    answers: ["503"],
    kind: "number",
    contrast: bi("10 tens become 1 hundred, so 4 hundreds and 1 more hundred is 5 hundreds. 0 tens, 3 ones. You read 503.", "10 decenas se vuelven 1 centena, así que 4 centenas y 1 más son 5 centenas. 0 decenas y 3 unidades. Lees 503."),
  },
  misconceptions: [
    { id: "digits", values: ["4103", "413"], feedback: bi("Write the digits only after the trade. 10 tens cannot be one digit, so trade them for 1 hundred first.", "Escribe los dígitos solo después del cambio. 10 decenas no caben en un dígito, así que primero cámbialas por 1 centena.") },
    { id: "forgot", values: ["403"], feedback: bi("That leaves out the 10 tens. They are worth 100, so they add a hundred.", "Eso deja fuera las 10 decenas. Valen 100, así que suman una centena.") },
  ],
  family: {
    id: "g2-place-1000-family",
    title: bi("The coin jar", "El frasco de monedas"),
    scenario: bi("A jar holds 1 hundred-dollar bill, 12 ten-dollar bills and 3 one-dollar bills.", "Un frasco tiene 1 billete de cien dólares, 12 billetes de diez y 3 de un dólar."),
    params: { h: 1, t: 12, o: 3 },
    predict: {
      prompt: bi("1 hundred, 12 tens and 3 ones. How much money is that in all?", "1 centena, 12 decenas y 3 unidades. ¿Cuánto dinero es en total?"),
      after: ["tens-to-hundred"],
      fact: "value",
      options: [
        { id: "a", value: "223", label: bi("223", "223") },
        { id: "b", value: "133", label: bi("133", "133") },
        { id: "c", value: "1123", label: bi("1123", "1123") },
      ],
    },
    caregiver: bi("Ask: “What did you trade? Did the amount change? How can you tell?”", "Pregunte: «¿Qué cambiaste? ¿Cambió la cantidad? ¿Cómo lo sabes?»"),
    noMaterials: bi("No blocks? Draw squares for hundreds, lines for tens and dots for ones. Circle 10 lines and draw 1 square instead.", "¿Sin bloques? Dibuje cuadrados para centenas, rayas para decenas y puntos para unidades. Encierre 10 rayas y dibuje 1 cuadrado en su lugar."),
    check: {
      id: "g2-place-1000-family-check",
      prompt: bi("A jar has 2 hundreds, 14 tens and 6 ones. Trade 10 tens for 1 hundred. What number do you read?", "Un frasco tiene 2 centenas, 14 decenas y 6 unidades. Cambia 10 decenas por 1 centena. ¿Qué número lees?"),
      answers: ["346"],
      kind: "number",
      hint: bi("Trade 10 of the 14 tens for 1 hundred. Then count the hundreds, the tens left and the ones.", "Cambia 10 de las 14 decenas por 1 centena. Luego cuenta las centenas, las decenas que quedan y las unidades."),
      contrast: bi("10 tens become 1 hundred, so there are 3 hundreds. 4 tens are left and 6 ones. You read 346.", "10 decenas se vuelven 1 centena, así que hay 3 centenas. Quedan 4 decenas y 6 unidades. Lees 346."),
    },
    strategies: [
      bi("I traded 10 tens for a hundred.", "Cambié 10 decenas por una centena."),
      bi("I added 100 + 120 + 3.", "Sumé 100 + 120 + 3."),
      bi("I drew the blocks.", "Dibujé los bloques."),
    ],
    offscreen: bi("Next time you see money, say how many tens make a hundred.", "La próxima vez que vea dinero, diga cuántas decenas hacen una centena."),
  },
};
