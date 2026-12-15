// City Extreme-Heat Budget Council: the listen-loop content for mission c68-heat-action-council (rules: loop-engine.js).
// Key Language Use: Argue. Port Linden is fictional and every figure is made-up teaching data that has to add up:
//   10 units x $200,000 = $2,000,000; 1,500 trees = 10 units x 150; street temperatures 88, 93, 94 and 101 average 94;
//   the three hottest blocks read 105, which is 11 above that average. tools/future-language-loop.test.mjs checks them.
// Spanish is a draft and needs review by a native speaker.
// biome-ignore-all format: one line per text pair keeps the English and the Spanish side by side.

const t = (en, es) => ({ en, es });

// Replies a learner can give, by the kind of question. Each set holds several defensible answers; none is marked right.
const REPLY = {
  access: [
    { id: "ride", text: t("Pay for a shuttle to Kiln Row.", "Pagar un autobús a Kiln Row."), ack: t("A ride would reach her. I will look for that money in your next plan.", "Un autobús llegaría hasta ella. Buscaré ese dinero en tu próximo plan.") },
    { id: "near", text: t("Open a cooling site closer to Kiln Row.", "Abrir un centro fresco más cerca de Kiln Row."), ack: t("A closer site costs more units, and nobody has to ride. Show me where the money comes from.", "Un centro más cercano cuesta más unidades, y nadie tiene que viajar. Muéstrame de dónde sale el dinero.") },
    { id: "neighbors", text: t("Ask neighbors with cars to share rides.", "Pedir a los vecinos con auto que compartan viajes."), ack: t("That costs the city nothing. Say who would organize it, because someone has to answer the phone.", "Eso no le cuesta nada a la ciudad. Di quién lo organizaría, porque alguien tiene que contestar el teléfono.") },
  ],
  now: [
    { id: "site", text: t("Move some money to a cooling site for this July.", "Mover parte del dinero a un centro fresco para este julio."), ack: t("That would change this summer. Tell me what you would give up for it.", "Eso cambiaría este verano. Dime a qué renunciarías.") },
    { id: "hotnight", text: t("Open the library only on the hottest nights.", "Abrir la biblioteca solo en las noches más calurosas."), ack: t("That costs less. People would need to know which nights, in every language they speak.", "Eso cuesta menos. La gente necesitaría saber qué noches, en todos los idiomas que habla.") },
    { id: "accept", text: t("Keep the long-term plan and say clearly who waits.", "Mantener el plan a largo plazo y decir con claridad quién espera."), ack: t("That is honest. Put it in your message so people can argue with it.", "Eso es honesto. Ponlo en tu mensaje para que la gente pueda debatirlo.") },
  ],
  later: [
    { id: "plant", text: t("Move some money to trees or cool roofs.", "Mover parte del dinero a árboles o techos frescos."), ack: t("Then part of the plan is still working in five years. Tell me what you would cut.", "Así una parte del plan seguirá funcionando en cinco años. Dime qué recortarías.") },
    { id: "yearly", text: t("Ask the city to pay for cooling sites every year.", "Pedir a la ciudad que pague los centros frescos cada año."), ack: t("That can work. A council can also say no next year, so plan for that answer.", "Puede funcionar. El consejo también puede decir que no el próximo año, así que prepárate para esa respuesta.") },
    { id: "first", text: t("This July comes first. Plan for later next year.", "Este julio es lo primero. Planear lo demás el próximo año."), ack: t("I can follow that order. Write down when the second part starts.", "Puedo seguir ese orden. Escribe cuándo empieza la segunda parte.") },
  ],
  tradeoff: [
    { id: "ask", text: t("Ask the people on each street what they need first.", "Preguntar a la gente de cada calle qué necesita primero."), ack: t("They know their own streets. Leave time for that before the money is spent.", "Conocen sus calles. Deja tiempo para eso antes de gastar el dinero.") },
    { id: "check", text: t("Count who uses each part, then adjust in August.", "Contar quién usa cada parte y ajustar en agosto."), ack: t("Good. Decide now what number would make you change the plan.", "Bien. Decide ahora qué número te haría cambiar el plan.") },
    { id: "protect", text: t("Protect the part that helps the hottest homes.", "Proteger la parte que ayuda a las casas más calurosas."), ack: t("Then we need to know which homes are the hottest. I will ask for that map.", "Entonces necesitamos saber cuáles son las casas más calurosas. Pediré ese mapa.") },
  ],
};

const noSite = ["centers", "==", 0];
const noRides = ["rides", "==", 0];
const nothingLasts = ["lasting", "==", 0];
const notReached = ["reached", "==", false];
const revise = ["decision", "==", "revise"];

export const HEAT_COUNCIL = Object.freeze({
  schema: 1,
  id: "heat-council",
  missionId: "c68-heat-action-council",
  revision: "2.0.0",
  minutes: 25,
  place: t("Port Linden", "Port Linden"),
  resident: {
    name: "Ada Whitfield",
    where: t("Kiln Row, Eastside", "Kiln Row, Eastside"),
    says: t(
      "The library is cool, and I am glad we have it. But the closest bus stop is a 22-minute walk from my door. I use a cane, and last July the street was 101 degrees. On Kiln Row we check on each other every evening. What we need is a way to get there.",
      "La biblioteca está fresca y me alegra que exista. Pero la parada de autobús más cercana está a 22 minutos a pie de mi puerta. Uso bastón, y en julio pasado la calle estaba a 101 grados. En Kiln Row nos cuidamos unos a otros cada noche. Lo que necesitamos es una manera de llegar.",
    ),
    brief: [
      t("Who: Ada Whitfield lives on Kiln Row. She walks with a cane.", "Quién: Ada Whitfield vive en Kiln Row. Camina con bastón."),
      t("What works: the library is cool, and neighbors check on each other.", "Lo que funciona: la biblioteca está fresca y los vecinos se cuidan."),
      t("The problem: the bus stop is a 22-minute walk, and the street reaches 101°F.", "El problema: la parada está a 22 minutos a pie y la calle llega a 101°F."),
    ],
  },
  budget: {
    units: 10,
    unitValue: 200000,
    levers: [
      { id: "centers", icon: "site", label: t("Cooling sites", "Centros frescos"), detail: t("120 seats each. Open day and night this summer. Needs new money every year.", "120 lugares por unidad. Abiertos día y noche este verano. Necesitan dinero nuevo cada año."), steps: t("A second site opens at 3 units and a third, in Eastside, at 5.", "Un segundo centro abre con 3 unidades y un tercero, en Eastside, con 5.") },
      { id: "rides", icon: "bus", label: t("Free shuttles", "Autobuses gratis"), detail: t("One shuttle each, for one summer. The loop takes 40 minutes.", "Un autobús por unidad, por un verano. La vuelta toma 40 minutos."), steps: t("2 shuttles come every 20 minutes.", "2 autobuses pasan cada 20 minutos.") },
      { id: "roofs", icon: "roof", label: t("Cool roofs", "Techos frescos"), detail: t("40 homes each. Rooms are about 4°F cooler, starting this summer.", "40 casas por unidad. Los cuartos están unos 4°F más frescos desde este verano."), steps: t("The three hottest blocks have 120 homes.", "Las tres cuadras más calurosas tienen 120 casas.") },
      { id: "trees", icon: "tree", label: t("Shade trees", "Árboles de sombra"), detail: t("150 trees each. Little shade for about 5 years, then shade for decades.", "150 árboles por unidad. Poca sombra durante unos 5 años; después, sombra por décadas."), steps: t("All 10 units plant 1,500 trees.", "Las 10 unidades plantan 1,500 árboles.") },
    ],
    // The mission's three original proposals, kept by id. Learners may start from one and then move units.
    presets: [
      { id: "centers", label: t("Cooling sites and shuttles", "Centros frescos y autobuses"), plan: { centers: 6, rides: 4 } },
      { id: "trees", label: t("All shade trees", "Solo árboles"), plan: { trees: 10 } },
      { id: "hybrid", label: t("Half now, half for later", "Mitad ahora, mitad después"), plan: { centers: 3, rides: 2, roofs: 3, trees: 2 } },
    ],
  },
  targets: [{ id: "hot", label: t("Roofs and trees go to the three hottest blocks first", "Los techos y los árboles van primero a las tres cuadras más calurosas") }],
  numbers: [
    { id: "seats", lever: "centers", times: 120 },
    { id: "wait", lever: "rides", of: 40 },
    { id: "homes", lever: "roofs", times: 40 },
    { id: "saplings", lever: "trees", times: 150 },
    { id: "cooler", lever: "trees", times: 0.8 },
    { id: "lasting", sum: ["trees", "roofs"] },
  ],
  derived: [
    { id: "reached", when: { any: [{ all: [["centers", ">=", 1], ["rides", ">=", 2]] }, ["centers", ">=", 5]] } },
  ],
  features: [
    {
      id: "sites", label: t("Cooling sites", "Centros frescos"),
      states: [
        { id: "three", when: ["centers", ">=", 5], text: t("Three sites are open day and night, with {seats} seats: the library, Ferry Hall and Eastside Gym.", "Tres centros abren día y noche, con {seats} lugares: la biblioteca, Ferry Hall y el gimnasio de Eastside.") },
        { id: "two", when: ["centers", ">=", 3], text: t("Two sites are open day and night, with {seats} seats: the library and Ferry Hall.", "Dos centros abren día y noche, con {seats} lugares: la biblioteca y Ferry Hall.") },
        { id: "one", when: ["centers", ">=", 1], text: t("The library is open day and night, with {seats} seats.", "La biblioteca abre día y noche, con {seats} lugares.") },
        { id: "none", text: t("The library closes at 6 p.m. Nothing cool is open at night.", "La biblioteca cierra a las 6 p. m. De noche no hay ningún lugar fresco abierto.") },
      ],
    },
    {
      id: "way", label: t("The way from Kiln Row", "El camino desde Kiln Row"),
      states: [
        { id: "gym", when: ["centers", ">=", 5], text: t("Eastside Gym is a 6-minute walk from Kiln Row. Ms. Whitfield can get to cool air.", "El gimnasio de Eastside está a 6 minutos a pie de Kiln Row. La Sra. Whitfield puede llegar a un lugar fresco.") },
        { id: "shuttle", when: ["reached", "==", true], text: t("A shuttle leaves Kiln Row about every {wait} minutes. Ms. Whitfield can get to cool air.", "Un autobús sale de Kiln Row más o menos cada {wait} minutos. La Sra. Whitfield puede llegar a un lugar fresco.") },
        { id: "dayonly", when: ["rides", ">=", 2], text: t("A shuttle leaves Kiln Row about every {wait} minutes, but the library still closes at 6 p.m.", "Un autobús sale de Kiln Row más o menos cada {wait} minutos, pero la biblioteca todavía cierra a las 6 p. m.") },
        { id: "slow", when: ["rides", "==", 1], text: t("One shuttle passes Kiln Row every 40 minutes. People wait in full sun.", "Un autobús pasa por Kiln Row cada 40 minutos. La gente espera a pleno sol.") },
        { id: "none", text: t("No shuttle. The closest bus stop to Kiln Row is a 22-minute walk.", "No hay autobús. La parada más cercana a Kiln Row está a 22 minutos a pie.") },
      ],
    },
    {
      id: "roofs", label: t("Homes", "Casas"),
      states: [
        { id: "hot", when: { all: [["roofs", ">=", 1], ["target", "==", "hot"]] }, text: t("{homes} cool roofs go on, starting with the three hottest blocks. Those rooms are about 4°F cooler.", "Se instalan {homes} techos frescos, empezando por las tres cuadras más calurosas. Esos cuartos están unos 4°F más frescos.") },
        { id: "spread", when: ["roofs", ">=", 1], text: t("{homes} cool roofs are spread across the city. Those rooms are about 4°F cooler.", "Hay {homes} techos frescos repartidos por la ciudad. Esos cuartos están unos 4°F más frescos.") },
        { id: "none", text: t("Roofs stay dark and hold the day's heat.", "Los techos siguen oscuros y guardan el calor del día.") },
      ],
    },
    {
      id: "trees", label: t("Streets in five years", "Las calles en cinco años"),
      states: [
        { id: "hot", when: { all: [["trees", ">=", 1], ["target", "==", "hot"]] }, text: t("{saplings} trees are planted, hottest blocks first. In 5 years, planted streets are up to {cooler}°F cooler.", "Se plantan {saplings} árboles, primero en las cuadras más calurosas. En 5 años, esas calles estarán hasta {cooler}°F más frescas.") },
        { id: "spread", when: ["trees", ">=", 1], text: t("{saplings} trees are planted across the city. In 5 years, planted streets are up to {cooler}°F cooler.", "Se plantan {saplings} árboles por la ciudad. En 5 años, esas calles estarán hasta {cooler}°F más frescas.") },
        { id: "none", text: t("No new shade. The streets are as hot in 5 years as they are now.", "No hay sombra nueva. En 5 años las calles estarán tan calurosas como ahora.") },
      ],
    },
  ],
  sources: [
    {
      id: "health", name: t("Public Health sheet", "Hoja de Salud Pública"), by: t("Dr. Patel's office", "Oficina de la Dra. Patel"),
      chart: { title: t("Homes that can reach the library in 15 minutes", "Casas que pueden llegar a la biblioteca en 15 minutos"), unit: "%", max: 100, rows: [["Midtown", 95], ["Harbor Point", 90], ["Hillcrest", 70], ["Eastside", 30]] },
    },
    {
      id: "streets", name: t("Street heat survey", "Encuesta de calor en las calles"), by: t("Youth Climate Coalition", "Coalición Juvenil por el Clima"),
      chart: { title: t("Street temperature at 4 p.m. in July", "Temperatura de la calle a las 4 p. m. en julio"), unit: "°F", max: 110, rows: [["Hillcrest", 88], ["Midtown", 93], ["Harbor Point", 94], ["Eastside", 101]] },
    },
    { id: "equity", name: t("New neighborhood map", "Nuevo mapa de los barrios"), by: t("City mapping team", "Equipo de mapas de la ciudad") },
  ],
  claims: [
    { id: "reach", text: t("People need a way to get to cool air.", "La gente necesita una manera de llegar a un lugar fresco."), echo: t("You are saying a cool place only helps the people who can get to it.", "Dices que un lugar fresco solo ayuda a quienes pueden llegar."), funded: { any: [["rides", ">=", 1], ["centers", ">=", 5]] } },
    { id: "now", text: t("People need help this summer.", "La gente necesita ayuda este verano."), echo: t("You are saying help has to arrive this July.", "Dices que la ayuda tiene que llegar este julio."), funded: { any: [["centers", ">=", 1], ["roofs", ">=", 1]] } },
    { id: "future", text: t("The city needs cooling that lasts.", "La ciudad necesita soluciones que duren."), echo: t("You are saying the city should be cooler for many summers, not one.", "Dices que la ciudad debería estar más fresca durante muchos veranos, no solo uno."), funded: ["lasting", ">=", 1] },
    { id: "first", round: 2, text: t("The hottest blocks should get help first.", "Las cuadras más calurosas deben recibir ayuda primero."), echo: t("You are saying the order matters: the hottest blocks come first.", "Dices que el orden importa: primero las cuadras más calurosas."), funded: { any: [["target", "==", "hot"], ["reached", "==", true]] } },
  ],
  facts: [
    { id: "a-reach", source: "health", supports: ["reach"], text: t("In Eastside, 30% of homes can reach the library in 15 minutes. In Midtown, it is 95%.", "En Eastside, el 30% de las casas puede llegar a la biblioteca en 15 minutos. En Midtown, es el 95%.") },
    { id: "a-calls", source: "health", supports: ["now"], text: t("Last July, 48 of 60 heat emergency calls came from homes with no air conditioner.", "En julio pasado, 48 de 60 llamadas de emergencia por calor vinieron de casas sin aire acondicionado.") },
    { id: "a-parking", source: "health", supports: [], text: t("The library opened in 1962 and has 40 parking spaces.", "La biblioteca abrió en 1962 y tiene 40 estacionamientos.") },
    { id: "b-shade", source: "streets", supports: ["future"], text: t("At 4 p.m., shaded Hillcrest streets were 88°F. Eastside streets with no shade were 101°F.", "A las 4 p. m., las calles con sombra de Hillcrest estaban a 88°F. Las de Eastside, sin sombra, a 101°F.") },
    { id: "b-grow", source: "streets", supports: ["now"], text: t("A new tree needs about 5 years to give useful shade.", "Un árbol nuevo necesita unos 5 años para dar buena sombra.") },
    { id: "b-team", source: "streets", supports: [], text: t("24 student volunteers took the measurements.", "24 estudiantes voluntarios tomaron las medidas.") },
  ],
  newFacts: [
    { id: "n-hot", source: "equity", supports: ["first", "now", "future"], text: t("Kiln Row, Depot Street and Mercer Court reach 105°F. That is 11°F hotter than the city average of 94°F.", "Kiln Row, Depot Street y Mercer Court llegan a 105°F. Son 11°F más que el promedio de la ciudad, 94°F.") },
    { id: "n-bus", source: "equity", supports: ["first", "reach"], text: t("Those three blocks share 1 bus stop, the fewest in the city.", "Esas tres cuadras comparten 1 parada de autobús, la menor cantidad de la ciudad.") },
    { id: "n-made", source: "equity", supports: [], text: t("The team used 40 sensors to make the map.", "El equipo usó 40 sensores para hacer el mapa.") },
  ],
  update: t(
    "A new map has arrived. Three Eastside blocks are 11°F hotter than the city average, and they share one bus stop. For years the city planted fewer trees and ran fewer buses here than in other neighborhoods.",
    "Llegó un mapa nuevo. Tres cuadras de Eastside están 11°F más calurosas que el promedio de la ciudad y comparten una sola parada. Durante años la ciudad plantó menos árboles y puso menos autobuses aquí que en otros barrios.",
  ),
  reasons: [
    { id: "r-walk", supports: ["reach", "first"], text: t("A long walk in this heat is dangerous, so an open door is not enough.", "Caminar mucho con este calor es peligroso, así que no basta con una puerta abierta.") },
    { id: "r-wait", supports: ["now", "first"], text: t("Heat can make people sick in hours, so some help cannot wait for years.", "El calor puede enfermar a la gente en horas, así que parte de la ayuda no puede esperar años.") },
    { id: "r-last", supports: ["future"], text: t("Every summer will be hot, so shade and cool roofs keep helping after the money is spent.", "Todos los veranos serán calurosos, así que la sombra y los techos frescos siguen ayudando después de gastar el dinero.") },
    { id: "r-like", supports: [], text: t("Most people I know like this plan.", "A la mayoría de la gente que conozco le gusta este plan.") },
  ],
  whys: [
    { id: "w-way", decision: "revise", when: { any: [["rides", ">", "@first.rides"], ["centers", ">", "@first.centers"]] }, text: t("I moved money toward getting people to cool air.", "Moví dinero para que la gente pueda llegar a un lugar fresco.") },
    { id: "w-first", decision: "revise", when: { all: [["target", "==", "hot"], ["lasting", ">=", 1]] }, text: t("I changed the order, so the hottest blocks get roofs and shade first.", "Cambié el orden, para que las cuadras más calurosas reciban techos y sombra primero.") },
    { id: "w-long", decision: "revise", when: ["lasting", ">", "@first.lasting"], text: t("I moved money toward cooling that lasts, because these blocks will be hot every summer.", "Moví dinero hacia soluciones que duran, porque estas cuadras serán calurosas cada verano.") },
    { id: "d-reach", decision: "defend", when: ["reached", "==", true], text: t("I am keeping my plan because it already gives these blocks a way to cool air.", "Mantengo mi plan porque ya les da a estas cuadras una manera de llegar a un lugar fresco.") },
    { id: "d-long", decision: "defend", when: ["lasting", ">=", 5], text: t("I am keeping my plan because most of it helps for years. I accept that some people wait longer.", "Mantengo mi plan porque la mayor parte ayuda durante años. Acepto que algunas personas esperen más.") },
    { id: "d-seats", decision: "defend", when: ["centers", ">=", 3], text: t("I am keeping my plan because it opens the most seats this July. I accept that rides come later.", "Mantengo mi plan porque abre más lugares este julio. Acepto que los viajes vengan después.") },
    { id: "d-day", decision: "defend", when: { all: [noSite, ["rides", ">=", 2]] }, text: t("I am keeping my plan because shuttles run in the hottest hours. I accept that nights are not covered.", "Mantengo mi plan porque los autobuses pasan en las horas más calurosas. Acepto que las noches no están cubiertas.") },
  ],
  listeners: [
    { id: "patel", name: "Dr. Nila Patel", role: t("Public Health", "Salud Pública"), cares: t("Who is safe this July?", "¿Quién está a salvo este julio?") },
    { id: "jordan", name: "Jordan Reyes", role: t("Youth Climate Coalition", "Coalición Juvenil por el Clima"), cares: t("What still works in five years?", "¿Qué seguirá funcionando en cinco años?") },
  ],
  holds: {
    fact: t("I read your evidence, and it is true. But it does not back up your point. Choose evidence about the same thing, or change the point.", "Leí tu dato y es verdadero. Pero no apoya tu idea. Elige un dato sobre lo mismo o cambia la idea."),
    reason: t("Your evidence fits your point. The reason does not connect them yet. Which reason explains why this evidence matters?", "Tu dato va con tu idea. La razón todavía no los conecta. ¿Qué razón explica por qué importa este dato?"),
    budget: t("Your point asks for something this plan does not pay for. Move a unit to it, or make a different point.", "Tu idea pide algo que este plan no paga. Mueve una unidad o presenta otra idea."),
    why: t("I looked at the map, and your explanation does not match this plan. Choose the one that says what your plan really does.", "Miré el mapa y tu explicación no coincide con este plan. Elige la que dice lo que tu plan hace de verdad."),
    same: t("You said you would revise, but this is the same plan. Move a unit, send help to the hottest blocks first, or defend the plan you have.", "Dijiste que ibas a revisar, pero es el mismo plan. Mueve una unidad, ayuda primero a las cuadras más calurosas o defiende el plan que tienes."),
    open: t("You said you are keeping the plan, but money has moved. Choose revise, or put the units back.", "Dijiste que mantienes el plan, pero el dinero se movió. Elige revisar o regresa las unidades."),
  },
  branches: [
    { id: "p-night", round: 1, listener: "patel", feature: "sites", when: { all: [noSite, ["rides", ">=", 1]] }, heard: t("You pay for shuttles, so people can leave Kiln Row.", "Pagas autobuses, así que la gente puede salir de Kiln Row."), ask: t("The library closes at 6 p.m. Where does the shuttle take Ms. Whitfield at nine, when her rooms are still hot?", "La biblioteca cierra a las 6 p. m. ¿Adónde lleva el autobús a la Sra. Whitfield a las nueve, cuando su casa sigue caliente?"), because: t("Your plan has shuttles ({rides}) and no cooling site (0).", "Tu plan tiene autobuses ({rides}) y ningún centro fresco (0)."), replies: REPLY.now },
    { id: "p-rooms", round: 1, listener: "patel", feature: "sites", when: { all: [noSite, ["roofs", ">=", 1]] }, heard: t("You make {homes} homes about 4 degrees cooler this summer.", "Este verano haces que {homes} casas estén unos 4 grados más frescas."), ask: t("On a 101-degree day, a room that is 4 degrees cooler can still be dangerous. Where can people go?", "En un día de 101 grados, un cuarto 4 grados más fresco todavía puede ser peligroso. ¿Adónde puede ir la gente?"), because: t("Your plan has cool roofs ({roofs}) and no cooling site (0).", "Tu plan tiene techos frescos ({roofs}) y ningún centro fresco (0)."), replies: REPLY.now },
    { id: "p-july", round: 1, listener: "patel", feature: "sites", when: noSite, heard: t("You plant {saplings} trees for the years ahead.", "Plantas {saplings} árboles para los próximos años."), ask: t("Those trees will not shade Kiln Row for about five years. What does Ms. Whitfield do this July?", "Esos árboles no darán sombra en Kiln Row hasta dentro de unos cinco años. ¿Qué hace la Sra. Whitfield este julio?"), because: t("Every unit pays for trees. Nothing opens this summer.", "Todas las unidades pagan árboles. Nada abre este verano."), replies: REPLY.now },
    { id: "p-access", round: 1, listener: "patel", feature: "way", when: notReached, heard: t("You open {seats} cool seats, day and night.", "Abres {seats} lugares frescos, día y noche."), ask: t("Ms. Whitfield lives on Kiln Row, and the closest bus stop is a 22-minute walk. How does she get to one of those seats?", "La Sra. Whitfield vive en Kiln Row y la parada más cercana está a 22 minutos a pie. ¿Cómo llega a uno de esos lugares?"), because: t("A cooling site is open, but fewer than 2 units pay for shuttles ({rides}) and no site is in Eastside.", "Hay un centro abierto, pero menos de 2 unidades pagan autobuses ({rides}) y ningún centro está en Eastside."), replies: REPLY.access },
    { id: "p-next", round: 1, listener: "patel", feature: "trees", when: nothingLasts, heard: t("People on Kiln Row can get to cool air this July.", "La gente de Kiln Row puede llegar a un lugar fresco este julio."), ask: t("Sites and shuttles need new money every year. What is different next July?", "Los centros y los autobuses necesitan dinero nuevo cada año. ¿Qué cambia el próximo julio?"), because: t("Your plan reaches Kiln Row, and 0 units pay for trees or cool roofs.", "Tu plan llega a Kiln Row y 0 unidades pagan árboles o techos frescos."), replies: REPLY.later },
    { id: "p-balance", round: 1, listener: "patel", feature: "way", when: null, heard: t("People can get to cool air this July, and {lasting} units keep helping later.", "La gente puede llegar a un lugar fresco este julio y {lasting} unidades siguen ayudando después."), ask: t("Splitting the money means each part is smaller. If the city cuts one part next year, which should it protect?", "Dividir el dinero hace cada parte más pequeña. Si la ciudad recorta una parte el próximo año, ¿cuál debería proteger?"), because: t("Your plan reaches Kiln Row and also pays for trees or cool roofs ({lasting}).", "Tu plan llega a Kiln Row y también paga árboles o techos frescos ({lasting})."), replies: REPLY.tradeoff },

    { id: "j-later", round: 1, listener: "jordan", feature: "trees", when: nothingLasts, heard: t("All of your money works this summer.", "Todo tu dinero trabaja este verano."), ask: t("When the summer ends, the streets are exactly as hot as before. Which part of your plan is still working in five years?", "Cuando termine el verano, las calles estarán igual de calurosas. ¿Qué parte de tu plan seguirá funcionando en cinco años?"), because: t("0 units pay for trees or cool roofs.", "0 unidades pagan árboles o techos frescos."), replies: REPLY.later },
    { id: "j-tonight", round: 1, listener: "jordan", feature: "sites", when: { all: [noSite, noRides] }, heard: t("You put every unit into cooling that lasts. That is what my team asked for.", "Pones todas las unidades en soluciones que duran. Es lo que pidió mi equipo."), ask: t("My grandmother lives on Depot Street with no air conditioner. Where does she go on the hottest night this July?", "Mi abuela vive en Depot Street sin aire acondicionado. ¿Adónde va en la noche más calurosa de este julio?"), because: t("0 units pay for cooling sites or shuttles.", "0 unidades pagan centros frescos o autobuses."), replies: REPLY.now },
    { id: "j-access", round: 1, listener: "jordan", feature: "way", when: notReached, heard: t("Some of your money lasts: {lasting} units for trees or roofs.", "Parte de tu dinero dura: {lasting} unidades para árboles o techos."), ask: t("We measured Kiln Row ourselves. People there still cannot get to a cool place at night. How does your plan reach them?", "Nosotros medimos Kiln Row. La gente de allí todavía no puede llegar a un lugar fresco de noche. ¿Cómo llega tu plan hasta ellos?"), because: t("No open site can be reached from Kiln Row with this plan (sites {centers}, shuttles {rides}).", "Con este plan no se puede llegar a un centro abierto desde Kiln Row (centros {centers}, autobuses {rides})."), replies: REPLY.access },
    { id: "j-balance", round: 1, listener: "jordan", feature: "trees", when: null, heard: t("You help this July, and {lasting} units last for years.", "Ayudas este julio y {lasting} unidades duran años."), ask: t("My team wanted more trees than this. What would you tell them about the units you spent on this summer?", "Mi equipo quería más árboles. ¿Qué les dirías sobre las unidades que gastaste en este verano?"), because: t("Your plan reaches Kiln Row and also pays for trees or cool roofs ({lasting}).", "Tu plan llega a Kiln Row y también paga árboles o techos frescos ({lasting})."), replies: REPLY.tradeoff },

    { id: "s-keep-way", round: 2, feature: "way", when: { all: [["decision", "==", "defend"], ["reached", "==", true]] }, heard: t("You read the new map and kept your plan. It already gets people from these blocks to cool air.", "Leíste el mapa nuevo y mantuviste tu plan. Ya permite que la gente de estas cuadras llegue a un lugar fresco."), ask: t("What will you count in August to know it is working?", "¿Qué vas a contar en agosto para saber si funciona?"), because: t("You defended the plan, and Kiln Row can reach an open site.", "Defendiste el plan y Kiln Row puede llegar a un centro abierto.") },
    { id: "s-keep", round: 2, feature: "way", when: ["decision", "==", "defend"], heard: t("You read the new map and kept your plan. You also said who waits, and that makes it an argument I can answer.", "Leíste el mapa nuevo y mantuviste tu plan. También dijiste quién espera, y eso lo hace un argumento que puedo responder."), ask: t("The three blocks still cannot get to cool air at night. What will you say to the people who live there?", "Las tres cuadras todavía no pueden llegar a un lugar fresco de noche. ¿Qué les dirás a las personas que viven allí?"), because: t("You defended the plan, and Kiln Row still has no way to an open site.", "Defendiste el plan y Kiln Row todavía no puede llegar a un centro abierto.") },
    { id: "s-way", round: 2, feature: "way", when: { all: [revise, ["reached", "==", true], ["first.reached", "==", false]] }, heard: t("Your change opened a way from Kiln Row to cool air. I can see it on the map.", "Tu cambio abrió un camino desde Kiln Row a un lugar fresco. Lo veo en el mapa."), ask: t("The units you moved came from somewhere. Who gets less now, and how will you explain it to them?", "Las unidades que moviste salieron de algún lugar. ¿Quién recibe menos ahora y cómo se lo explicarás?"), because: t("Kiln Row could not reach an open site in your first plan. Now it can.", "En tu primer plan, Kiln Row no podía llegar a un centro abierto. Ahora sí.") },
    { id: "s-still", round: 2, feature: "way", when: { all: [revise, notReached] }, heard: t("You changed the plan, and the map changed with it.", "Cambiaste el plan y el mapa cambió."), ask: t("Kiln Row still has no way to a cool place at night. If you had one more unit, where would it go?", "Kiln Row todavía no puede llegar a un lugar fresco de noche. Si tuvieras una unidad más, ¿adónde iría?"), because: t("You revised, and no open site can be reached from Kiln Row (sites {centers}, shuttles {rides}).", "Revisaste y no se puede llegar a un centro abierto desde Kiln Row (centros {centers}, autobuses {rides}).") },
    { id: "s-order", round: 2, feature: "roofs", when: { all: [revise, ["target", "==", "hot"], ["lasting", ">=", 1]] }, heard: t("Now the hottest blocks come first for roofs and shade, and people can still get to cool air.", "Ahora las cuadras más calurosas reciben primero techos y sombra, y la gente todavía puede llegar a un lugar fresco."), ask: t("How will you ask the people who live there which homes and streets to start with?", "¿Cómo les preguntarás a quienes viven allí por cuáles casas y calles empezar?"), because: t("You chose the three hottest blocks first, and {lasting} units pay for roofs or trees.", "Elegiste primero las tres cuadras más calurosas y {lasting} unidades pagan techos o árboles.") },
    { id: "s-moved", round: 2, feature: "sites", when: revise, heard: t("You moved money, and Kiln Row can still get to cool air.", "Moviste dinero y Kiln Row todavía puede llegar a un lugar fresco."), ask: t("What did the new map show you that your first plan missed?", "¿Qué te mostró el mapa nuevo que faltaba en tu primer plan?"), because: t("You revised, and the way from Kiln Row stays open.", "Revisaste y el camino desde Kiln Row sigue abierto.") },
  ],
  reflect: t("What changed in your thinking, and which piece of evidence changed it?", "¿Qué cambió en tu manera de pensar y qué dato lo cambió?"),
});
