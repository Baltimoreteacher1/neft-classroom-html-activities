// Grade 7 · 7:probability · theoretical probability counts equal sectors; a few spins need not match it.
import { bi } from "../engine.js";

export default {
  id: "g7-probability-spinner",
  grade: 7,
  skill: "probability",
  scenario: "spinner",
  title: bi("Theory and trials", "Teoría y ensayos"),
  model: "spinner",
  params: { sectors: 8, blue: 3 },
  settings: [
    {
      id: "spinner",
      label: bi("A spinner", "Una ruleta"),
      hook: bi("A spinner has 8 equal sectors. 3 are blue.", "Una ruleta tiene 8 sectores iguales. 3 son azules."),
    },
    {
      id: "prize",
      label: bi("A prize wheel", "Una rueda de premios"),
      hook: bi("A prize wheel at a school fair has 8 equal sectors. 3 are blue prize sectors.", "Una rueda de premios en una feria escolar tiene 8 sectores iguales. 3 son sectores azules de premio."),
    },
  ],
  predict: {
    prompt: bi("A spinner has 8 equal sectors. 3 are blue. What is the probability of landing on blue?", "Una ruleta tiene 8 sectores iguales. 3 son azules. ¿Cuál es la probabilidad de caer en azul?"),
    after: [],
    fact: "theory",
    options: [
      { id: "a", value: "3/5", label: bi("3/5", "3/5") },
      { id: "b", value: "3/8", label: bi("3/8", "3/8") },
      { id: "c", value: "1/3", label: bi("1/3", "1/3") },
    ],
  },
  explain: {
    prompt: bi("Show the fixed set of 10 spins. 4 of the 10 landed on blue. Why is the theoretical probability still 3/8?", "Muestra el conjunto fijo de 10 giros. 4 de los 10 cayeron en azul. ¿Por qué la probabilidad teórica sigue siendo 3/8?"),
    options: [
      { id: "theory", correct: true, text: bi("Theoretical probability counts equal sectors: 3 blue out of 8. A small set of spins can differ from it.", "La probabilidad teórica cuenta sectores iguales: 3 azules de 8. Un conjunto pequeño de giros puede diferir.") },
      { id: "trials", text: bi("The spins prove the probability is 4/10.", "Los giros prueban que la probabilidad es 4/10.") },
      { id: "change", text: bi("The spins changed the sectors.", "Los giros cambiaron los sectores.") },
    ],
  },
  hint: bi("Count the sectors that are blue. Count ALL the equal sectors. The probability is the first count over the second.", "Cuenta los sectores azules. Cuenta TODOS los sectores iguales. La probabilidad es el primer conteo sobre el segundo."),
  transfer: {
    id: "g7-probability-transfer",
    prompt: bi("A new spinner has 10 equal sectors. 4 are blue. What is the probability of landing on blue?", "Una ruleta nueva tiene 10 sectores iguales. 4 son azules. ¿Cuál es la probabilidad de caer en azul?"),
    answers: ["2/5"],
    kind: "fraction",
    contrast: bi("4 blue out of 10 equal sectors gives 4/10. Divide the top and bottom by 2: 4/10 = 2/5.", "4 azules de 10 sectores iguales da 4/10. Divide arriba y abajo entre 2: 4/10 = 2/5."),
  },
  misconceptions: [
    { id: "part-to-part", values: ["4/6", "2/3"], feedback: bi("4 to 6 compares blue with NOT blue. Probability compares blue with ALL the sectors: 4 out of 10.", "4 a 6 compara azul con NO azul. La probabilidad compara azul con TODOS los sectores: 4 de 10.") },
    { id: "count", values: ["4"], feedback: bi("4 is the number of blue sectors. A probability is a fraction of all 10 sectors.", "4 es el número de sectores azules. Una probabilidad es una fracción de los 10 sectores.") },
  ],
  family: {
    id: "g7-probability-family",
    title: bi("A paper spinner", "Una ruleta de papel"),
    scenario: bi("Your family makes a paper spinner with 6 equal parts. 2 parts are colored blue.", "Su familia hace una ruleta de papel con 6 partes iguales. 2 partes están pintadas de azul."),
    params: { sectors: 6, blue: 2 },
    predict: {
      prompt: bi("6 equal parts, 2 blue. What is the probability of landing on blue?", "6 partes iguales, 2 azules. ¿Cuál es la probabilidad de caer en azul?"),
      after: [],
      fact: "theory",
      options: [
        { id: "a", value: "1/3", label: bi("1/3", "1/3") },
        { id: "b", value: "1/2", label: bi("2/4", "2/4") },
        { id: "c", value: "1/4", label: bi("1/4", "1/4") },
      ],
    },
    caregiver: bi("Ask: “If we spin 10 times, must we get exactly the probability? Why not?”", "Pregunte: «Si giramos 10 veces, ¿tenemos que obtener exactamente la probabilidad? ¿Por qué no?»"),
    noMaterials: bi("No spinner? Draw a circle with 6 equal parts. Or use a six-sided die and call two faces “blue.”", "¿Sin ruleta? Dibuje un círculo con 6 partes iguales. O use un dado y llame «azules» a dos caras."),
    check: {
      id: "g7-probability-family-check",
      prompt: bi("A spinner has 12 equal sectors. 9 are blue. What is the probability of landing on blue?", "Una ruleta tiene 12 sectores iguales. 9 son azules. ¿Cuál es la probabilidad de caer en azul?"),
      answers: ["3/4"],
      kind: "fraction",
      hint: bi("Blue sectors over all equal sectors. Then simplify.", "Sectores azules sobre todos los sectores iguales. Luego simplifica."),
      contrast: bi("9 blue out of 12 is 9/12. Divide the top and bottom by 3: 3/4.", "9 azules de 12 es 9/12. Divide arriba y abajo entre 3: 3/4."),
    },
    strategies: [
      bi("I counted colored parts over all parts.", "Conté las partes pintadas sobre todas las partes."),
      bi("I simplified the fraction.", "Simplifiqué la fracción."),
      bi("I spun and compared with the theory.", "Giré y comparé con la teoría."),
    ],
    offscreen: bi("Flip a coin 10 times. Is it exactly 5 heads? Talk about why the fraction 1/2 is still true.", "Lance una moneda 10 veces. ¿Salen exactamente 5 caras? Hablen de por qué la fracción 1/2 sigue siendo verdadera."),
  },
};
