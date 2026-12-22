// Story beats for the mission moments (mission-moments.mjs). Each entry: [who sends the new request],
// three unlock lines (earned at 2, 4 and 6 passed checks), and the poster stamp. Every pair is [English, Español].
// No line states a number or an answer, so a reveal can never give away a check.
// Course Units 1 and 10 (the missions "discovery" and "synthesis") have no entry on purpose: a mission with no entry
// renders exactly as before. The ids unit-1-* and unit-10-* are old folder names; those missions belong to Units 6 and 5.
const S = (crew, unlocks, stamp) => ({ crew, unlocks, stamp });

export const MISSION_STORY = {
  "pre-unit-a": S(
    ["Festival manager", "Gerente del festival"],
    [
      ["Seats are sorted. Every guest has a place.", "Los asientos están listos. Cada invitado tiene un lugar."],
      ["The supply order is checked. Nothing runs out.", "El pedido está revisado. No falta nada."],
      ["Doors open! Your plan is ready for the crowd.", "¡Se abren las puertas! Tu plan está listo para la multitud."],
    ],
    ["Doors open", "Puertas abiertas"],
  ),
  "unit-1-a": S(
    ["Block party host", "Anfitrión de la fiesta"],
    [
      ["Every guest has a seat.", "Cada invitado tiene un asiento."],
      ["The supply order fits the budget.", "El pedido de materiales cabe en el presupuesto."],
      ["The decorations are cut. Let the party begin!", "Las decoraciones están cortadas. ¡Que empiece la fiesta!"],
    ],
    ["Party approved", "Fiesta aprobada"],
  ),
  "unit-1-b": S(
    ["Robotics crew chief", "Jefe del equipo de robótica"],
    [
      ["Every part has a bin.", "Cada pieza tiene su caja."],
      ["The parts order fits the budget.", "El pedido de piezas cabe en el presupuesto."],
      ["The material is cut. Your crew can start building.", "El material está cortado. Tu equipo puede empezar a construir."],
    ],
    ["Build approved", "Construcción aprobada"],
  ),
  "unit-1-c": S(
    ["Mission control", "Control de la misión"],
    [
      ["Every crew member has a seat.", "Cada tripulante tiene un asiento."],
      ["The supply packs are paid for.", "Los paquetes de suministros están pagados."],
      ["The lines are cut. You are cleared for launch.", "Las líneas están cortadas. Tienes permiso para despegar."],
    ],
    ["Cleared for launch", "Listos para despegar"],
  ),
  "unit-10-a": S(
    ["Kit maker", "Creador del kit"],
    [
      ["The box has been measured.", "La caja ya está medida."],
      ["You know how the faces make the box.", "Sabes cómo las caras forman la caja."],
      ["Your box is ready to defend.", "Tu caja está lista para defenderla."],
    ],
    ["Package approved", "Empaque aprobado"],
  ),
  "unit-10-b": S(
    ["Aquarium keeper", "Cuidador del acuario"],
    [
      ["The tank has been measured.", "El acuario ya está medido."],
      ["You counted only the faces that need glass.", "Contaste solo las caras que necesitan vidrio."],
      ["The tank plan is ready to build.", "El plan del acuario está listo para construir."],
    ],
    ["Tank approved", "Acuario aprobado"],
  ),
  "unit-10-c": S(
    ["Research team", "Equipo de investigación"],
    [
      ["The building has been measured.", "El edificio ya está medido."],
      ["The panels are planned face by face.", "Los paneles están planeados cara por cara."],
      ["Your design review is ready.", "Tu revisión del diseño está lista."],
    ],
    ["Design approved", "Diseño aprobado"],
  ),
  "unit-2-a": S(
    ["Lab captain", "Capitana del laboratorio"],
    [
      ["The times are sorted. Now the data can talk.", "Los tiempos están ordenados. Ahora los datos pueden hablar."],
      ["You found the center and the spread of the times.", "Encontraste el centro y la dispersión de los tiempos."],
      ["The data tells a story you can back up.", "Los datos cuentan una historia que puedes respaldar."],
    ],
    ["Data detective", "Detective de datos"],
  ),
  "unit-2-b": S(
    ["Outdoor team lead", "Líder del equipo al aire libre"],
    [
      ["Your sample shows the coolest and warmest days.", "Tu muestra muestra los días más frescos y más cálidos."],
      ["You know which summary to trust for the plan.", "Sabes en qué resumen confiar para el plan."],
      ["The team has a plan backed by data.", "El equipo tiene un plan respaldado por datos."],
    ],
    ["Weather ready", "Listos para el clima"],
  ),
  "unit-3-a": S(
    ["Tasting-table crew", "Equipo de la mesa de degustación"],
    [
      ["The recipe is checked. Same taste in every cup.", "La receta está revisada. El mismo sabor en cada vaso."],
      ["The bigger batch keeps the same ratio.", "La tanda más grande mantiene la misma razón."],
      ["Line up the cups! The big batch tastes just right.", "¡Alinea los vasos! La tanda grande sabe justo como debe."],
    ],
    ["Taste-test champion", "Campeón de la prueba de sabor"],
  ),
  "unit-3-b": S(
    ["Team scout", "Ojeador del equipo"],
    [
      ["You know what each part of the ratio counts.", "Sabes qué cuenta cada parte de la razón."],
      ["The fair comparison is on the table.", "La comparación justa está sobre la mesa."],
      ["Your scout report is ready to defend.", "Tu informe de ojeador está listo para defenderlo."],
    ],
    ["Scout report ready", "Informe listo"],
  ),
  "unit-4-a": S(
    ["Shop owner", "Dueña de la tienda"],
    [
      ["The sale price is checked.", "El precio de oferta está revisado."],
      ["Tax is on the bill. No surprises at the register.", "El impuesto está en la cuenta. Sin sorpresas en la caja."],
      ["Your window sign is clear and honest.", "Tu letrero de la vitrina es claro y honesto."],
    ],
    ["Sale approved", "Oferta aprobada"],
  ),
  "unit-4-b": S(
    ["Budget team", "Equipo del presupuesto"],
    [
      ["You marked the original price as the whole amount.", "Marcaste el precio original como la cantidad completa."],
      ["Both tags are compared fairly.", "Las dos etiquetas se comparan con justicia."],
      ["The team knows which deal fits the budget.", "El equipo sabe qué oferta cabe en el presupuesto."],
    ],
    ["Best deal found", "Mejor oferta encontrada"],
  ),
  "unit-5-a": S(
    ["Design client", "Cliente del diseño"],
    [
      ["The floor zones are measured.", "Las zonas del piso están medidas."],
      ["The storage space is measured too.", "El espacio de almacenaje también está medido."],
      ["Your room plan is ready to build.", "El plano de tu cuarto está listo para construirse."],
    ],
    ["Blueprint approved", "Plano aprobado"],
  ),
  "unit-5-b": S(
    ["Makeover team", "Equipo de renovación"],
    [
      ["The base and height are labeled.", "La base y la altura están rotuladas."],
      ["Area and capacity are checked.", "El área y la capacidad están revisadas."],
      ["The team can trust your bid.", "El equipo puede confiar en tu oferta."],
    ],
    ["Bid accepted", "Oferta aceptada"],
  ),
  "unit-6-a": S(
    ["Playtest team", "Equipo de prueba"],
    [
      ["Your variable counts the right thing.", "Tu variable cuenta lo correcto."],
      ["The rule gives the right score.", "La regla da el puntaje correcto."],
      ["Playtesters can trust the scoreboard.", "Los jugadores de prueba pueden confiar en el marcador."],
    ],
    ["Rules approved", "Reglas aprobadas"],
  ),
  "unit-6-b": S(
    ["Launch team", "Equipo de lanzamiento"],
    [
      ["Your app idea has a price rule.", "Tu idea de app tiene una regla de precio."],
      ["Your bill checks out.", "Tu cuenta es correcta."],
      ["Ready to launch your app!", "¡Tu app está lista para lanzarse!"],
    ],
    ["App ready", "App lista"],
  ),
  "unit-7-a": S(
    ["Park guests", "Visitantes del parque"],
    [
      ["The origin and the first attraction are on the map.", "El origen y la primera atracción están en el mapa."],
      ["Routes and distances are checked.", "Las rutas y las distancias están revisadas."],
      ["Visitors can trust your map.", "Los visitantes pueden confiar en tu mapa."],
    ],
    ["Map approved", "Mapa aprobado"],
  ),
  "unit-7-b": S(
    ["Mission Control", "Control de la misión"],
    [
      ["Your negative coordinates make sense.", "Tus coordenadas negativas tienen sentido."],
      ["Distances at depth are checked.", "Las distancias en profundidad están revisadas."],
      ["Mission Control can find you.", "El Control de la misión puede encontrarte."],
    ],
    ["Signal received", "Señal recibida"],
  ),
  "unit-8-a": S(
    ["Escape-room host", "Anfitrión del cuarto de escape"],
    [
      ["Your unknown has a meaning.", "Tu incógnita tiene un significado."],
      ["The lock accepts the right solutions.", "El candado acepta las soluciones correctas."],
      ["No faulty clue gets through.", "Ninguna pista defectuosa pasa."],
    ],
    ["Lock tested", "Candado probado"],
  ),
  "unit-8-b": S(
    ["Volunteer team", "Equipo de voluntarios"],
    [
      ["You named the unknown and its units.", "Nombraste la incógnita y sus unidades."],
      ["The goal and the head start work together.", "La meta y la ventaja inicial funcionan juntas."],
      ["Volunteers know when they can stop collecting.", "Los voluntarios saben cuándo pueden dejar de recolectar."],
    ],
    ["Goal plan ready", "Plan de meta listo"],
  ),
  "unit-8-c": S(
    ["Puzzle team", "Equipo de acertijos"],
    [
      ["You know what the secret number stands for.", "Sabes qué representa el número secreto."],
      ["Both clues lead to the same number.", "Las dos pistas llevan al mismo número."],
      ["A teammate can recover the secret.", "Un compañero puede recuperar el secreto."],
    ],
    ["Secret cracked", "Secreto descifrado"],
  ),
  "unit-9-a": S(
    ["Your channel team", "Tu equipo del canal"],
    [
      ["You found the starting amount.", "Encontraste la cantidad inicial."],
      ["The steady growth pattern is checked.", "El patrón de crecimiento constante está revisado."],
      ["Your prediction holds under your assumptions.", "Tu predicción se cumple con tus suposiciones."],
    ],
    ["Forecast filed", "Pronóstico archivado"],
  ),
  "unit-9-b": S(
    ["Makers' club", "Club de creadores"],
    [
      ["The fixed fee and the charge per visit are separate.", "La tarifa fija y el cobro por visita están separados."],
      ["Both plans are compared at the same use.", "Los dos planes se comparan con el mismo uso."],
      ["Both makers get fair advice.", "Los dos creadores reciben un consejo justo."],
    ],
    ["Fair pass found", "Pase justo encontrado"],
  ),
  "statistics-a": S(
    ["Maker club", "Club de creadores"],
    [
      ["The values are lined up.", "Los valores están alineados."],
      ["Center and spread are checked.", "El centro y la dispersión están revisados."],
      ["Your headline is backed by data.", "Tu titular está respaldado por datos."],
    ],
    ["Headline backed", "Titular respaldado"],
  ),
  "statistics-b": S(
    ["Community group", "Grupo comunitario"],
    [
      ["You know who or what the data describes.", "Sabes a quién o qué describen los datos."],
      ["Your display tells an honest story.", "Tu gráfica cuenta una historia honesta."],
      ["The group has evidence it can use.", "El grupo tiene evidencia que puede usar."],
    ],
    ["Evidence shared", "Evidencia compartida"],
  ),
  "world-architect": S(
    ["Landmark crew", "Equipo del monumento"],
    [
      ["The prism model is sketched and labeled.", "El modelo del prisma está dibujado y rotulado."],
      ["Capacity and panel area are checked.", "La capacidad y el área de los paneles están revisadas."],
      ["The crew can estimate materials.", "El equipo puede estimar los materiales."],
    ],
    ["Landmark approved", "Monumento aprobado"],
  ),
  "statistics-life": S(
    ["Class jury", "Jurado de la clase"],
    [
      ["The middle of the data is marked.", "El centro de los datos está marcado."],
      ["Mean and median are compared.", "La media y la mediana están comparadas."],
      ["The claim gets a fair trial.", "La afirmación recibe un juicio justo."],
    ],
    ["Verdict reached", "Veredicto emitido"],
  ),
};

/** How many unlock lines a student has earned from the number of checks that currently match. */
export const unlockedCount = (passed) => (passed >= 6 ? 3 : passed >= 4 ? 2 : passed >= 2 ? 1 : 0);
