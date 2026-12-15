// Two short listen-loop missions on the same rules (loop-engine.js): the 90-second mission on the front door and the
// optional transfer task at the end of the council. Both figures sets are fictional teaching data.
// Spanish is a draft and needs review by a native speaker.
// biome-ignore-all format: one line per text pair keeps the English and the Spanish side by side.

const t = (en, es) => ({ en, es });
const paid = (id) => [id, "==", 1];
const keep = ["decision", "==", "defend"];
const change = ["decision", "==", "revise"];
const was = (id) => [`first.${id}`, "==", 1];

const HOLD_PLAN = t("That fact is true, but it does not explain this choice. Pick a fact that does, or change the choice.", "Ese dato es verdadero, pero no explica esta decisión. Elige un dato que sí la explique o cambia la decisión.");
const HOLD_WHY = t("That reason belongs to a different choice. Pick the one that fits yours.", "Esa razón es de otra decisión. Elige la que va con la tuya.");
const HOLD_SAME = t("This is the same choice as before. Pick another one, or keep it and say why.", "Es la misma decisión de antes. Elige otra o mantenla y di por qué.");

/** Try a 90-second mission: one resident, one choice, one listener, one chance to change or keep it. */
export const QUICK_HEAT = Object.freeze({
  schema: 1,
  id: "quick-heat",
  revision: "1.0.0",
  minutes: 2,
  resident: { name: "Ada Whitfield", says: t("The library is cool. But the bus stop is a 22-minute walk, and the street is 101 degrees.", "La biblioteca está fresca. Pero la parada está a 22 minutos a pie y la calle está a 101 grados.") },
  budget: {
    units: 1,
    unitValue: 0,
    levers: [
      { id: "seats", icon: "site", label: t("More seats at the library", "Más lugares en la biblioteca"), detail: t("120 more, open all night", "120 más, abiertos toda la noche") },
      { id: "shuttle", icon: "bus", label: t("A shuttle from Kiln Row", "Un autobús desde Kiln Row"), detail: t("Every 20 minutes until 6 p.m.", "Cada 20 minutos hasta las 6 p. m.") },
      { id: "shade", icon: "tree", label: t("Shade trees on Kiln Row", "Árboles de sombra en Kiln Row"), detail: t("Good shade in about 5 years", "Buena sombra en unos 5 años") },
    ],
  },
  features: [
    { id: "ada", label: t("Ms. Whitfield", "La Sra. Whitfield"), states: [
      { id: "cool", when: paid("shuttle"), text: t("She rides to the library and sits down in cool air.", "Viaja a la biblioteca y se sienta en un lugar fresco.") },
      { id: "shade", when: paid("shade"), text: t("She is still at home. The new trees are too small to shade her walk.", "Sigue en casa. Los árboles nuevos son muy pequeños para dar sombra a su camino.") },
      { id: "home", when: paid("seats"), text: t("She is still at home. The new seats are across town.", "Sigue en casa. Los lugares nuevos están al otro lado de la ciudad.") },
      { id: "start", text: t("She is at home on Kiln Row. Her rooms are hot.", "Está en su casa en Kiln Row. Sus cuartos están calientes.") },
    ] },
    { id: "city", label: t("The city", "La ciudad"), states: [
      { id: "shuttle", when: paid("shuttle"), text: t("A shuttle links Kiln Row and the library until 6 p.m.", "Un autobús une Kiln Row y la biblioteca hasta las 6 p. m.") },
      { id: "shade", when: paid("shade"), text: t("Young trees line Kiln Row. In 5 years the street will be cooler.", "Hay árboles jóvenes en Kiln Row. En 5 años la calle estará más fresca.") },
      { id: "seats", when: paid("seats"), text: t("The library is open all night with 120 more seats.", "La biblioteca abre toda la noche con 120 lugares más.") },
      { id: "start", text: t("The library closes at 6 p.m.", "La biblioteca cierra a las 6 p. m.") },
    ] },
  ],
  facts: [
    { id: "q-walk", supports: ["shuttle", "shade"], text: t("The walk to the bus stop takes 22 minutes in full sun.", "Caminar a la parada toma 22 minutos a pleno sol.") },
    { id: "q-full", supports: ["seats"], text: t("On hot days last July, every library seat was taken by noon.", "En los días calurosos de julio pasado, todos los lugares de la biblioteca estaban ocupados al mediodía.") },
    { id: "q-shade", supports: ["shade"], text: t("Shaded streets were 13°F cooler than streets with no shade.", "Las calles con sombra estaban 13°F más frescas que las calles sin sombra.") },
  ],
  whys: [
    { id: "k-more", decision: "defend", when: paid("seats"), text: t("Seats help the most people tonight. Rides can come next.", "Los lugares ayudan a más gente esta noche. Los viajes pueden venir después.") },
    { id: "k-ride", decision: "defend", when: paid("shuttle"), text: t("Getting there comes first. Longer hours can come next.", "Primero hay que poder llegar. Un horario más largo puede venir después.") },
    { id: "k-years", decision: "defend", when: paid("shade"), text: t("Shade helps every summer after this one. I know it is slow.", "La sombra ayuda cada verano después de este. Sé que es lento.") },
  ],
  listeners: [{ id: "patel", name: "Dr. Nila Patel", role: t("Public Health", "Salud Pública") }],
  holds: { fact: HOLD_PLAN, why: HOLD_WHY, same: HOLD_SAME, open: HOLD_SAME },
  branches: [
    { id: "q-seats", round: 1, feature: "ada", when: paid("seats"), heard: t("You want more cool seats, because the library is full by noon.", "Quieres más lugares frescos, porque la biblioteca se llena al mediodía."), ask: t("Ms. Whitfield still has a 22-minute walk to the bus. How does she get to a seat?", "La Sra. Whitfield todavía tiene que caminar 22 minutos hasta la parada. ¿Cómo llega a un lugar?"), because: t("You paid for seats, and nothing in the plan moves her closer.", "Pagaste lugares y nada en el plan la acerca.") },
    { id: "q-shuttle", round: 1, feature: "ada", when: paid("shuttle"), heard: t("You want a ride from Kiln Row, because the walk is too long in full sun.", "Quieres un autobús desde Kiln Row, porque la caminata es muy larga a pleno sol."), ask: t("She got there. But the shuttle and the library both stop at 6 p.m. Where does she go on a hot night?", "Llegó. Pero el autobús y la biblioteca paran a las 6 p. m. ¿Adónde va en una noche calurosa?"), because: t("You paid for a ride, and nothing in the plan opens the library at night.", "Pagaste un autobús y nada en el plan abre la biblioteca de noche.") },
    { id: "q-shade", round: 1, feature: "ada", when: paid("shade"), heard: t("You want shade on Kiln Row, so the street itself gets cooler.", "Quieres sombra en Kiln Row, para que la calle misma esté más fresca."), ask: t("These trees need about five years. What can Ms. Whitfield do this week?", "Estos árboles necesitan unos cinco años. ¿Qué puede hacer la Sra. Whitfield esta semana?"), because: t("You paid for trees, and nothing in the plan works this summer.", "Pagaste árboles y nada en el plan funciona este verano.") },
    { id: "q-kept", round: 2, feature: "ada", when: keep, heard: t("You kept your choice and told me why. I can take that to the council.", "Mantuviste tu decisión y me dijiste por qué. Puedo llevar eso al consejo."), ask: t("Someone will ask who has to wait. Now you have an answer.", "Alguien preguntará quién tiene que esperar. Ahora tienes una respuesta."), because: t("You kept the plan, and your reason fits it.", "Mantuviste el plan y tu razón va con él.") },
    { id: "q-now-ride", round: 2, feature: "ada", when: { all: [change, paid("shuttle")] }, heard: t("You changed the plan, and now Ms. Whitfield has a way to get there.", "Cambiaste el plan y ahora la Sra. Whitfield tiene cómo llegar."), ask: t("Look at what you gave up for it. A council would ask you about that.", "Mira a qué renunciaste. Un consejo te preguntaría por eso."), because: t("You moved the money to a shuttle.", "Moviste el dinero a un autobús.") },
    { id: "q-left", round: 2, feature: "ada", when: { all: [change, was("shuttle")] }, heard: t("You answered my question, and you gave up the ride to do it.", "Respondiste a mi pregunta y para eso renunciaste al autobús."), ask: t("Ms. Whitfield is back at home. Is that a trade you would defend?", "La Sra. Whitfield está otra vez en casa. ¿Defenderías ese cambio?"), because: t("You moved the money away from the shuttle.", "Quitaste el dinero del autobús.") },
    { id: "q-other", round: 2, feature: "ada", when: change, heard: t("You changed the plan, and the city changed with it.", "Cambiaste el plan y la ciudad cambió."), ask: t("Ms. Whitfield still has no ride. What would you try next?", "La Sra. Whitfield todavía no tiene transporte. ¿Qué probarías después?"), because: t("The new plan still has no shuttle.", "El plan nuevo todavía no tiene autobús.") },
  ],
});

/** New situation, different evidence, no scaffolds: the council mission's original transfer scenario. */
export const LIBRARY_HOURS = Object.freeze({
  schema: 1,
  id: "library-hours",
  revision: "1.0.0",
  minutes: 5,
  scene: t("Your school library can pay for one thing this year.", "La biblioteca de tu escuela puede pagar una sola cosa este año."),
  budget: {
    units: 1,
    unitValue: 0,
    levers: [
      { id: "laptops", label: t("50 new laptops", "50 computadoras nuevas"), detail: t("Students can borrow them for a week", "Los estudiantes pueden llevarlas una semana") },
      { id: "hours", label: t("Evening hours", "Horario nocturno"), detail: t("Open until 8 p.m. on school nights", "Abierta hasta las 8 p. m. entre semana") },
      { id: "both", label: t("A smaller mix", "Una mezcla más pequeña"), detail: t("25 laptops and two late nights a week", "25 computadoras y dos noches por semana") },
    ],
  },
  features: [
    { id: "result", label: t("What changes", "Qué cambia"), states: [
      { id: "laptops", when: paid("laptops"), text: t("50 students take a laptop home. The library still closes at 4 p.m.", "50 estudiantes se llevan una computadora. La biblioteca todavía cierra a las 4 p. m.") },
      { id: "hours", when: paid("hours"), text: t("The library is open until 8 p.m. Students still share 12 old laptops.", "La biblioteca abre hasta las 8 p. m. Los estudiantes todavía comparten 12 computadoras viejas.") },
      { id: "both", when: paid("both"), text: t("25 laptops go home, and the library is open late on two nights.", "25 computadoras van a casa y la biblioteca abre tarde dos noches.") },
      { id: "start", text: t("The library closes at 4 p.m. and lends 12 old laptops.", "La biblioteca cierra a las 4 p. m. y presta 12 computadoras viejas.") },
    ] },
  ],
  facts: [
    { id: "t-home", supports: ["laptops", "both"], text: t("65 students have no computer at home.", "65 estudiantes no tienen computadora en casa.") },
    { id: "t-quiet", supports: ["hours", "both"], text: t("In a survey, 80 students said they have no quiet place to study after 4 p.m.", "En una encuesta, 80 estudiantes dijeron que no tienen un lugar tranquilo para estudiar después de las 4 p. m.") },
    { id: "t-paint", supports: [], text: t("The library was painted last summer.", "La biblioteca se pintó el verano pasado.") },
  ],
  whys: [
    { id: "x-lap", decision: "defend", when: paid("laptops"), text: t("A laptop works at home, at night and on weekends.", "Una computadora sirve en casa, de noche y los fines de semana.") },
    { id: "x-hours", decision: "defend", when: paid("hours"), text: t("One open room helps everyone who comes, not only the first 50.", "Una sala abierta ayuda a todos los que vienen, no solo a los primeros 50.") },
    { id: "x-both", decision: "defend", when: paid("both"), text: t("A mix reaches both groups, even if each part is smaller.", "Una mezcla llega a los dos grupos, aunque cada parte sea más pequeña.") },
  ],
  listeners: [{ id: "okafor", name: "Mr. Okafor", role: t("School librarian", "Bibliotecario de la escuela") }],
  holds: { fact: HOLD_PLAN, why: HOLD_WHY, same: HOLD_SAME, open: HOLD_SAME },
  branches: [
    { id: "t-laptops", round: 1, feature: "result", when: paid("laptops"), heard: t("You want students to have a computer at home.", "Quieres que los estudiantes tengan una computadora en casa."), ask: t("80 students also need a quiet place. A laptop does not give them that. What would you tell them?", "80 estudiantes también necesitan un lugar tranquilo. Una computadora no les da eso. ¿Qué les dirías?"), because: t("You paid for laptops, and the library still closes at 4 p.m.", "Pagaste computadoras y la biblioteca todavía cierra a las 4 p. m.") },
    { id: "t-hours", round: 1, feature: "result", when: paid("hours"), heard: t("You want a quiet place that stays open.", "Quieres un lugar tranquilo que siga abierto."), ask: t("Some students cannot stay late because the last bus leaves at 5. How does your plan help them?", "Algunos estudiantes no pueden quedarse porque el último autobús sale a las 5. ¿Cómo los ayuda tu plan?"), because: t("You paid for evening hours, and nothing helps students who have to leave.", "Pagaste el horario nocturno y nada ayuda a quienes tienen que irse.") },
    { id: "t-both", round: 1, feature: "result", when: paid("both"), heard: t("You split the money so two groups get something.", "Divides el dinero para que dos grupos reciban algo."), ask: t("65 students have no computer and you bought 25. Who gets one first?", "65 estudiantes no tienen computadora y compraste 25. ¿Quién recibe una primero?"), because: t("You chose the smaller mix, so neither need is fully met.", "Elegiste la mezcla más pequeña, así que ninguna necesidad queda cubierta del todo.") },
    { id: "t-kept", round: 2, feature: "result", when: keep, heard: t("You kept your choice and gave a reason that fits it.", "Mantuviste tu decisión y diste una razón que va con ella."), ask: t("I can explain that to families.", "Puedo explicárselo a las familias."), because: t("You defended the plan.", "Defendiste el plan.") },
    { id: "t-moved", round: 2, feature: "result", when: change, heard: t("My question changed your plan.", "Mi pregunta cambió tu plan."), ask: t("Tell me who gains and who waits, and I can take it to the principal.", "Dime quién gana y quién espera, y lo llevaré a la dirección."), because: t("You chose a different plan.", "Elegiste un plan diferente.") },
  ],
});
