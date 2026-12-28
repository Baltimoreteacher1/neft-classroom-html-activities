/**
 * Mission settings and design changes. Pure data plus two small functions; no DOM.
 *
 * settings: three per mission, in the order of `choices` in projects.mjs. Each is
 *   [Spanish name, [story en, es], [goal en, es], design numbers that differ from `defaults`].
 *   The first setting keeps the mission defaults, so older saved work and the fixtures still match.
 *   Each later setting changes what the math SHOWS (an exact quotient, a missed target, an outlier),
 *   not just one digit.
 * changes: three per mission. Each alters ONE input, so a before/after comparison has one cause:
 *   [field, new value, [en, es]]. Data sets use [operation, number, [en, es]] with operation
 *   "max" (replace the greatest value), "min" (replace the least value) or "add" (append a value).
 *
 * Use the same nouns as mission-voice.mjs, which words the six questions, so story and question agree.
 * Never write an answer here. tools/project-studio-settings.test.mjs recomputes every check and fails
 * if a story, goal or change states a number that is an answer and not one of the inputs.
 */
const division = (settings, changes) => ({ settings, changes });

export const MISSION_SETTINGS = {
  discovery: {
    settings: [
      ["Mural de azulejos", ["A wall mural grows by the same 4 tiles at every stage around 3 center tiles.", "Un mural crece con las mismas 4 fichas en cada etapa alrededor de 3 fichas centrales."], ["Show visitors which tiles repeat and which tiles never change.", "Muestra a los visitantes qué fichas se repiten y cuáles nunca cambian."], {}],
      ["Insignia del equipo", ["A team badge starts with 6 border tiles. Every stage adds only 2 more.", "Una insignia empieza con 6 fichas de borde. Cada etapa agrega solo 2 más."], ["Explain why the fixed tiles matter more in the early stages.", "Explica por qué las fichas fijas importan más en las primeras etapas."], { a: 2, b: 6, c: 7 }],
      ["Rompecabezas de bolsillo", ["A pocket puzzle has 2 corner tiles. Every stage adds 5 more.", "Un rompecabezas de bolsillo tiene 2 fichas de esquina. Cada etapa agrega 5 más."], ["Predict a large stage without drawing every tile.", "Predice una etapa grande sin dibujar todas las fichas."], { a: 5, b: 2, c: 9 }],
    ],
    changes: [
      ["a", 6, ["The pattern now adds 6 tiles at every stage.", "El patrón ahora agrega 6 fichas en cada etapa."]],
      ["b", 9, ["The design now has 9 extra tiles that always stay.", "El diseño ahora tiene 9 fichas extra que siempre se quedan."]],
      ["c", 11, ["A visitor asks about stage 11.", "Un visitante pregunta por la etapa 11."]],
    ],
  },
  "pre-unit-a": division(
    [
      ["Festival de bienvenida", ["146 guests sit in seating groups of 24. You have $58.50 for $2.25 supply packs and 12 m of banner roll.", "146 invitados se sientan en secciones de 24. Tienes $58.50 para paquetes de $2.25 y un rollo de cinta de 12 m."], ["Seat everyone and explain what to do with the guests who do not fill a group.", "Sienta a todos y explica qué hacer con los invitados que no llenan una sección."], {}],
      ["Día de arte", ["96 guests come to make art in seating groups of 8. You have $40 for $2.75 supply packs and 10 m of banner roll.", "96 invitados vienen a hacer arte en secciones de 8. Tienes $40 para paquetes de $2.75 y un rollo de cinta de 10 m."], ["Decide whether you need one extra group. Then use the money and banner that are left.", "Decide si necesitas una sección extra. Luego usa el dinero y la cinta que sobran."], { a: 96, b: 8, c: 40, d: 2.75, e: 10 }],
      ["Reto en equipos", ["175 guests join a team challenge in seating groups of 15. You have $72.50 for $4.50 supply packs and 8.5 m of banner roll.", "175 invitados participan en un reto en secciones de 15. Tienes $72.50 para paquetes de $4.50 y un rollo de cinta de 8.5 m."], ["Place every guest in a group, even if one group is smaller.", "Coloca a cada invitado en una sección, aunque una sea más pequeña."], { a: 175, b: 15, c: 72.5, d: 4.5, e: 8.5, f: 0.5 }],
    ],
    [
      ["a", 158, ["More people sign up. Plan for 158.", "Se inscriben más personas. Planea para 158."]],
      ["d", 3, ["Each supply pack now costs $3.", "Cada paquete ahora cuesta $3."]],
      ["f", 1.25, ["Each banner strip must now be 1.25 m long.", "Cada tira ahora debe medir 1.25 m."]],
    ],
  ),
  "unit-1-a": division(
    [
      ["Juegos del barrio", ["157 guests sit at tables of 12. You have $67.50 for $2.50 party packs and 15 m of ribbon.", "157 invitados se sientan en mesas de 12. Tienes $67.50 para paquetes de $2.50 y 15 m de cinta."], ["Give every guest a seat, even if one table is nearly empty.", "Dale un asiento a cada invitado, aunque una mesa quede casi vacía."], {}],
      ["Muestra de arte al aire libre", ["132 guests come to see the art. They sit at tables of 11. You have $80 for $3.25 party packs and 20 m of ribbon.", "132 invitados vienen a ver el arte. Se sientan en mesas de 11. Tienes $80 para paquetes de $3.25 y 20 m de cinta."], ["Decide whether you need a spare table, and find a use for the ribbon that is left.", "Decide si necesitas una mesa extra y busca un uso para la cinta que sobra."], { a: 132, b: 11, c: 80, d: 3.25, e: 20, f: 1.5 }],
      ["Picnic de bienvenida", ["94 guests share small picnic tables of 6. You have $45.50 for $1.75 party packs and 9 m of ribbon.", "94 invitados comparten mesas de picnic de 6. Tienes $45.50 para paquetes de $1.75 y 9 m de cinta."], ["Plan enough tables, then check whether the budget is used up exactly.", "Planea suficientes mesas y luego revisa si el presupuesto se usa exactamente."], { a: 94, b: 6, c: 45.5, d: 1.75, e: 9, f: 0.5 }],
    ],
    [
      ["b", 10, ["The rental shop only has tables that seat 10.", "La tienda solo tiene mesas para 10."]],
      ["c", 60, ["The budget is now $60.", "El presupuesto ahora es de $60."]],
      ["f", 1.25, ["Each ribbon piece must now be 1.25 m long.", "Cada pieza de cinta ahora debe medir 1.25 m."]],
    ],
  ),
  "unit-1-b": division(
    [
      ["Robot de rescate", ["A rescue robot uses 235 parts stored 18 to a bin. You have $84 for $3.50 sensor packs and 16.5 m of wire.", "Un robot de rescate usa 235 piezas, 18 por caja. Tienes $84 para paquetes de sensores de $3.50 y 16.5 m de cable."], ["Store every part and cut the wire with as little waste as you can.", "Guarda cada pieza y corta el cable con el menor desperdicio posible."], {}],
      ["Robot de reciclaje", ["A recycling robot uses 288 parts stored 24 to a bin. You have $100 for $4.75 sensor packs and 14 m of wire.", "Un robot de reciclaje usa 288 piezas, 24 por caja. Tienes $100 para paquetes de sensores de $4.75 y 14 m de cable."], ["Check whether the bins fill evenly, then compare the money left with the price of one more pack.", "Revisa si las cajas se llenan por igual y compara el dinero que sobra con el precio de otro paquete."], { a: 288, b: 24, c: 100, d: 4.75, e: 14, f: 1.25 }],
      ["Robot artista", ["An art robot uses 190 parts stored 16 to a bin. You have $62.50 for $2.50 sensor packs and 10 m of wire.", "Un robot artista usa 190 piezas, 16 por caja. Tienes $62.50 para paquetes de sensores de $2.50 y 10 m de cable."], ["Cut the wire into 0.625 m (5/8 m) pieces and prove that none is wasted, or name what is left.", "Corta el cable en piezas de 0.625 m (5/8 m) y demuestra que nada se desperdicia, o di cuánto sobra."], { a: 190, b: 16, c: 62.5, d: 2.5, e: 10, f: 0.625 }],
    ],
    [
      ["f", 1, ["Each wire piece must now be 1 m long.", "Cada pieza de cable ahora debe medir 1 m."]],
      ["b", 20, ["New storage bins hold 20 parts.", "Las cajas nuevas guardan 20 piezas."]],
      ["c", 75, ["The parts budget is cut to $75.", "El presupuesto de piezas baja a $75."]],
    ],
  ),
  "unit-1-c": division(
    [
      ["Estación de investigación", ["173 crew members leave in escape pods that hold 16. You have $96 for $3.20 fuel packs and 18 m of cable.", "173 tripulantes salen en cápsulas de 16 lugares. Tienes $96 para paquetes de combustible de $3.20 y 18 m de cable."], ["Bring everyone home. No one can be left behind.", "Lleva a todos a casa. Nadie puede quedarse atrás."], {}],
      ["Base lunar", ["210 crew members leave a lunar base in escape pods that hold 14. You have $120 for $4.50 fuel packs and 22 m of cable.", "210 tripulantes salen de una base lunar en cápsulas de 14 lugares. Tienes $120 para paquetes de combustible de $4.50 y 22 m de cable."], ["Tell mission control whether any pod leaves with empty places.", "Informa al control de la misión si alguna cápsula sale con lugares vacíos."], { a: 210, b: 14, c: 120, d: 4.5, e: 22, f: 1.5 }],
      ["Equipo de reparación orbital", ["64 crew members on a repair ship use escape pods that hold 6. You have $75 for $6.25 fuel packs and 12.5 m of cable.", "64 tripulantes de una nave de reparación usan cápsulas de 6 lugares. Tienes $75 para paquetes de combustible de $6.25 y 12.5 m de cable."], ["Cut the cable into 0.625 m (5/8 m) tethers and plan for the last pod.", "Corta el cable en cuerdas de 0.625 m (5/8 m) y planea la última cápsula."], { a: 64, b: 6, c: 75, d: 6.25, e: 12.5, f: 0.625 }],
    ],
    [
      ["b", 12, ["Damage leaves only 12 places in each escape pod.", "Un daño deja solo 12 lugares en cada cápsula."]],
      ["d", 4, ["Each supply pack now costs $4.", "Cada paquete ahora cuesta $4."]],
      ["e", 25, ["Mission control sends more material: 25 m in all.", "El control de la misión envía más material: 25 m en total."]],
    ],
  ),
  "unit-2-a": {
    settings: [
      ["Prueba del puente de papel", ["Teams timed how long they needed to build a paper bridge. Practice times in minutes: 4, 6, 6, 8, 10, 14.", "Los equipos midieron cuánto tardaron en construir un puente de papel. Tiempos de práctica en minutos: 4, 6, 6, 8, 10, 14."], ["Decide what a new team should expect, and say how sure you are.", "Decide qué debe esperar un equipo nuevo y di qué tan seguro estás."], {}],
      ["Prueba de rompecabezas", ["Teams timed how long they needed to build a puzzle. One team got stuck. Practice times in minutes: 5, 6, 6, 7, 8, 8, 30.", "Los equipos midieron cuánto tardaron en armar un rompecabezas. Un equipo se atascó. Tiempos de práctica en minutos: 5, 6, 6, 7, 8, 8, 30."], ["Choose the summary that describes a typical team and explain what the other one hides.", "Elige el resumen que describe a un equipo típico y explica qué oculta el otro."], { data: "5, 6, 6, 7, 8, 8, 30" }],
      ["Prueba de la pista de canicas", ["Teams timed how long they needed to build a marble run. Practice times in minutes: 10, 11, 12, 12, 13, 14.", "Los equipos midieron cuánto tardaron en construir una pista de canicas. Tiempos de práctica en minutos: 10, 11, 12, 12, 13, 14."], ["Use spread to convince a judge that the build time is easy to predict.", "Usa la dispersión para convencer a un juez de que el tiempo es fácil de predecir."], { data: "10, 11, 12, 12, 13, 14" }],
    ],
    changes: [
      ["max", 45, ["The longest result was really 45.", "El resultado más largo fue en realidad 45."]],
      ["add", 2, ["One more trial is added: 2.", "Se agrega una prueba más: 2."]],
      ["min", 7, ["The shortest result was recorded wrong. It should be 7.", "El resultado más corto se anotó mal. Debe ser 7."]],
    ],
  },
  "unit-2-b": {
    settings: [
      ["Ensayo al aire libre", ["A band wants to rehearse outside. Practice afternoon temperatures in °C: 16, 18, 18, 20, 22, 26.", "Una banda quiere ensayar afuera. Temperaturas de práctica de la tarde en °C: 16, 18, 18, 20, 22, 26."], ["Advise the band on what to wear, using center and spread.", "Aconseja a la banda qué ropa usar, con el centro y la dispersión."], {}],
      ["Club de jardinería", ["Seedlings are at risk on cold mornings. Practice morning temperatures in °C: 3, 4, 6, 7, 7, 9.", "Las plántulas corren riesgo en las mañanas frías. Temperaturas de práctica de la mañana en °C: 3, 4, 6, 7, 7, 9."], ["Decide whether the average or the coldest morning matters more to the plants.", "Decide si el promedio o la mañana más fría importa más para las plantas."], { data: "3, 4, 6, 7, 7, 9" }],
      ["Montaje del día de campo", ["Crews set up field day. One day was far hotter than the rest. Practice temperatures in °C: 21, 22, 22, 23, 23, 24, 33.", "Los equipos montan el día de campo. Un día fue mucho más caluroso que los demás. Temperaturas de práctica en °C: 21, 22, 22, 23, 23, 24, 33."], ["Plan water for the crew and explain how one hot day changes your summary.", "Planea el agua para el equipo y explica cómo un día caluroso cambia tu resumen."], { data: "21, 22, 22, 23, 23, 24, 33" }],
    ],
    changes: [
      ["max", 40, ["The warmest reading was really 40 °C.", "La lectura más cálida fue en realidad 40 °C."]],
      ["add", 11, ["One more day is recorded: 11 °C.", "Se anota un día más: 11 °C."]],
      ["min", 12, ["The coolest reading was wrong. It should be 12 °C.", "La lectura más fresca estaba mal. Debe ser 12 °C."]],
    ],
  },
  "unit-3-a": {
    settings: [
      ["Mezcla con mucha fruta", ["One batch uses 3 cups of mango and 2 cups of yogurt.", "Una tanda usa 3 tazas del primer ingrediente y 2 tazas del segundo."], ["Make a bigger batch that tastes the same, then pick the better offer.", "Haz una tanda más grande con el mismo sabor y elige la mejor oferta."], {}],
      ["Mezcla de los colores del equipo", ["One batch uses 5 cups of mango and 3 cups of yogurt to match the team color.", "Una tanda usa 5 tazas del primer ingrediente y 3 tazas del segundo para lograr el color del equipo."], ["Keep the exact color in a larger batch. The two offers look almost the same, so compare carefully.", "Mantén el color exacto en una tanda más grande. Las dos ofertas son casi iguales, así que compara con cuidado."], { a: 5, b: 3, c: 4, d: 9, e: 6, f: 14, g: 10 }],
      ["Mezcla con poco desperdicio", ["One batch uses 4 cups of extra-ripe mango and 1 cup of yogurt.", "Una tanda usa 4 tazas muy maduras del primer ingrediente y 1 taza del segundo."], ["Check whether the bigger package is really the better buy.", "Revisa si el paquete más grande es de verdad la mejor compra."], { a: 4, b: 1, c: 8, d: 10, e: 5, f: 18, g: 8 }],
    ],
    changes: [
      ["c", 12, ["A big order arrives. Make 12 batches.", "Llega un pedido grande. Haz 12 tandas."]],
      ["f", 11, ["Offer B goes on sale for $11.", "La oferta B baja a $11."]],
      ["b", 4, ["Tasters want a new flavor: use 4 cups of the second ingredient in one batch.", "Los probadores quieren otro sabor: usa 4 tazas del segundo ingrediente en una tanda."]],
    ],
  },
  "unit-3-b": {
    settings: [
      ["Anotador de baloncesto", ["Your player scored 18 points in 2 basketball games.", "Tu jugador anotó 18 puntos en 2 partidos de baloncesto."], ["Project a longer stretch, then compare two players who did not play the same number of games.", "Proyecta más partidos y compara a dos jugadores que no jugaron la misma cantidad."], {}],
      ["Pasador de fútbol", ["Your player made 5 assists in 4 games. Count each assist as 1 point.", "Tu jugador hizo 5 asistencias en 4 partidos. Cuenta cada asistencia como 1 punto."], ["Compare two close players. The one with more points may not have the better rate.", "Compara a dos jugadores muy parejos. El que tiene más puntos quizá no tenga la mejor tasa."], { a: 5, b: 4, c: 3, d: 12, e: 8, f: 14, g: 10 }],
      ["Equipo de atletismo", ["Your runner finished 14 laps in 1 practice. Count each lap as a point and each practice as a game.", "Tu corredor terminó 14 vueltas en 1 práctica. Cuenta cada vuelta como un punto y cada práctica como un partido."], ["Explain the risk of making a long prediction from a single practice.", "Explica el riesgo de hacer una predicción larga con una sola práctica."], { a: 14, b: 1, c: 10, d: 45, e: 5, f: 96, g: 12 }],
    ],
    changes: [
      ["c", 8, ["The scout asks about a longer season: 8 times as many games.", "El ojeador pregunta por una temporada más larga: 8 veces más partidos."]],
      ["g", 4, ["Player B really played only 4 games.", "El jugador B en realidad jugó solo 4 partidos."]],
      ["e", 20, ["Player A really needed 20 games.", "El jugador A en realidad necesitó 20 partidos."]],
    ],
  },
  "unit-4-a": {
    settings: [
      ["Estudio de pegatinas", ["A sticker bundle costs $60. Your sign says 25% off, and tax is 4%.", "Un paquete de pegatinas cuesta $60. Tu letrero dice 25% de descuento y el impuesto es 4%."], ["Show the customer what they pay and how much of their $65 is left.", "Muestra al cliente cuánto paga y cuánto le queda de sus $65."], {}],
      ["Útiles para intercambio de libros", ["A book-swap kit costs $48. Your sign says 20% off, and tax is 4%.", "Un kit de intercambio de libros cuesta $48. Tu letrero dice 20% de descuento y el impuesto es 4%."], ["The customer has $40. Find out whether the tax pushes the total past it.", "El cliente tiene $40. Averigua si el impuesto hace que el total se pase."], { a: 48, b: 20, d: 40 }],
      ["Puesto de artesanías", ["A craft set costs $72. Your sign says 15% off, and tax is 4%.", "Un juego de artesanías cuesta $72. Tu letrero dice 15% de descuento y el impuesto es 4%."], ["The customer has $60. Decide whether this offer is good enough or needs a bigger discount.", "El cliente tiene $60. Decide si esta oferta basta o necesita más descuento."], { a: 72, b: 15, d: 60 }],
    ],
    changes: [
      ["b", 30, ["Change the sign to 30% off.", "Cambia el letrero a 30% de descuento."]],
      ["c", 8, ["The simulated tax rate rises to 8%.", "La tasa de impuesto simulada sube a 8%."]],
      ["a", 90, ["The original price rises to $90.", "El precio original sube a $90."]],
    ],
  },
  "unit-4-b": {
    settings: [
      ["Materiales de arte", ["Art supplies cost $60. The sign says 25% off, and tax is 5%.", "Los materiales de arte cuestan $60. El letrero dice 25% de descuento y el impuesto es 5%."], ["Explain to your team how much of the $65 budget is left.", "Explica a tu equipo cuánto queda del presupuesto de $65."], {}],
      ["Equipo para el día del juego", ["Game-day gear costs $90. The sign says 40% off, and tax is 6%.", "El equipo para el juego cuesta $90. El letrero dice 40% de descuento y el impuesto es 6%."], ["A big discount looks great. Check whether it fits the $55 budget.", "Un gran descuento se ve bien. Revisa si cabe en el presupuesto de $55."], { a: 90, b: 40, c: 6, d: 55 }],
      ["Rincón de lectura", ["Reading-corner cushions cost $35. The sign says 10% off, and this order has no tax.", "Los cojines cuestan $35. El letrero dice 10% de descuento y este pedido no paga impuesto."], ["A small discount can still be a good buy. Defend the choice with the $35 budget.", "Un descuento pequeño aún puede ser una buena compra. Defiende la decisión con el presupuesto de $35."], { a: 35, b: 10, c: 0, d: 35 }],
    ],
    changes: [
      ["a", 75, ["The original price is now $75.", "El precio original ahora es de $75."]],
      ["b", 50, ["The sign changes to 50% off.", "El letrero cambia a 50% de descuento."]],
      ["d", 48, ["Your team's budget is now $48.", "El presupuesto de tu equipo ahora es de $48."]],
    ],
  },
  "unit-5-a": {
    settings: [
      ["Lectura tranquila", ["A quiet 6 m by 4 m room has a small triangular nook, 3 m wide and 2 m deep.", "Un cuarto tranquilo de 6 m por 4 m tiene un rincón triangular de 3 m de ancho y 2 m de fondo."], ["Plan soft flooring at $8 per m² and a long, low box for books.", "Planea un piso suave de $8 por m² y una caja larga y baja para libros."], {}],
      ["Creación en equipo", ["A maker room is 8 m by 5 m, with a triangular nook 4 m wide and 3 m deep.", "Un cuarto de creación mide 8 m por 5 m, con un rincón triangular de 4 m de ancho y 3 m de fondo."], ["Tough flooring costs $12.50 per m². Show the client what the bigger room costs.", "El piso resistente cuesta $12.50 por m². Muestra al cliente cuánto cuesta el cuarto más grande."], { a: 8, b: 5, c: 4, d: 3, e: 12.5, f: 3, g: 1.5, h: 1 }],
      ["Rincón de juegos y rompecabezas", ["A game room is 5.5 m by 4 m, with a tiny triangular nook 2 m wide and 1.5 m deep.", "Un cuarto de juegos mide 5.5 m por 4 m, con un rincón triangular de 2 m de ancho y 1.5 m de fondo."], ["Store the games in a cube, 1.5 m on each edge. Compare its volume with the area of its net.", "Guarda los juegos en un cubo de 1.5 m por lado. Compara su volumen con el área de su desarrollo plano."], { a: 5.5, b: 4, c: 2, d: 1.5, e: 6, f: 1.5, g: 1.5, h: 1.5 }],
    ],
    changes: [
      ["d", 4, ["The triangular nook is now 4 m deep.", "El rincón triangular ahora tiene 4 m de fondo."]],
      ["e", 15, ["Flooring now costs $15 per m².", "El piso ahora cuesta $15 por m²."]],
      ["h", 2, ["The storage box must now be 2 m tall.", "La caja de almacenaje ahora debe medir 2 m de alto."]],
    ],
  },
  "unit-5-b": {
    settings: [
      ["Salón de arte", ["The art room is 7 m by 5 m, with a triangular nook 4 m wide and 3 m deep.", "El salón de arte mide 7 m por 5 m, con una esquina triangular de 4 m de ancho y 3 m de fondo."], ["Bid on washable flooring at $6 per m² and one wide supply box.", "Haz una oferta con piso lavable de $6 por m² y una caja ancha para materiales."], {}],
      ["Sala de música", ["The music lounge is a 6 m square with a triangular nook 3 m wide and 2.5 m deep.", "La sala de música es un cuadrado de 6 m con una esquina triangular de 3 m de ancho y 2.5 m de fondo."], ["Sound-proof flooring costs $18 per m². Explain why a small room can still be expensive.", "El piso aislante cuesta $18 por m². Explica por qué un cuarto pequeño puede ser caro."], { a: 6, b: 6, c: 3, d: 2.5, e: 18, f: 1, g: 1, h: 2 }],
      ["Taller comunitario", ["The workshop is 10 m by 7 m, with a triangular nook 5 m wide and 4 m deep.", "El taller mide 10 m por 7 m, con un espacio triangular de 5 m de ancho y 4 m de fondo."], ["Flooring costs $9.50 per m². Balance the biggest floor with the biggest storage box.", "El piso cuesta $9.50 por m². Equilibra el piso más grande con la caja más grande."], { a: 10, b: 7, c: 5, d: 4, e: 9.5, f: 4, g: 2, h: 1.5 }],
    ],
    changes: [
      ["e", 8, ["Flooring now costs $8 per m².", "El piso ahora cuesta $8 por m²."]],
      ["h", 2.5, ["The storage box must now be 2.5 m tall.", "La caja de almacenaje ahora debe medir 2.5 m de alto."]],
      ["a", 9, ["The main floor is now 9 m long.", "El piso principal ahora mide 9 m de largo."]],
    ],
  },
  "unit-6-a": {
    settings: [
      ["Juego de exploración", ["Each action finds a gem worth 4 points. Every player gets 3 free actions and a bonus of 2² points.", "Cada acción encuentra una gema de 4 puntos. Cada jugador recibe 3 acciones gratis y un bono de 2² puntos."], ["Write a scoreboard rule that players can check by hand.", "Escribe una regla de puntaje que los jugadores puedan revisar a mano."], {}],
      ["Rescate cooperativo", ["Each action saves an explorer for 10 points. Every player gets 2 free actions and a bonus of 3² points.", "Cada acción salva a un explorador y da 10 puntos. Cada jugador recibe 2 acciones gratis y un bono de 3² puntos."], ["Show that a player earns points even before taking an action.", "Muestra que un jugador gana puntos aun antes de hacer una acción."], { a: 10, b: 2, c: 4, d: 3 }],
      ["Búsqueda de acertijos", ["Each action solves a puzzle for 6 points. Every player gets 1 free action and a bonus of 5² points.", "Cada acción resuelve un acertijo y da 6 puntos. Cada jugador recibe 1 acción gratis y un bono de 5² puntos."], ["Decide whether the bonus is too large next to the points for solving.", "Decide si el bono es demasiado grande comparado con los puntos por resolver."], { a: 6, b: 1, c: 8, d: 5 }],
    ],
    changes: [
      ["a", 8, ["Each action is now worth 8 points.", "Cada acción ahora vale 8 puntos."]],
      ["c", 11, ["A playtester takes more actions: x = 11.", "Un jugador hace más acciones: x = 11."]],
      ["d", 4, ["The final bonus is now 4².", "El bono final ahora es 4²."]],
    ],
  },
  "unit-6-b": {
    settings: [
      ["Agenda de estudio", ["A study planner charges $3 for each user plus $4 one time.", "Una agenda de estudio cobra $3 por cada usuario más $4 una sola vez."], ["Write a price rule a study group can check before it signs up.", "Escribe una regla de precio que un grupo de estudio pueda revisar antes de inscribirse."], {}],
      ["Registro del jardín", ["A garden tracker charges $2 for each user plus $5 one time.", "Un registro del jardín cobra $2 por cada usuario más $5 una sola vez."], ["Keep the app low-cost for a large club.", "Mantén la app económica para un club grande."], { a: 2, b: 5, c: 10, d: 4, e: 18, f: 30 }],
      ["Organizador del equipo", ["A team organizer charges $5 for each user plus $8 one time.", "Un organizador del equipo cobra $5 por cada usuario más $8 una sola vez."], ["Explain why a small team pays more for each person.", "Explica por qué un equipo pequeño paga más por persona."], { a: 5, b: 8, c: 4, d: 2, e: 16, f: 40 }],
    ],
    changes: [
      ["a", 4, ["The price for each user is now $4.", "El precio por usuario ahora es de $4."]],
      ["b", 9, ["The one-time price is now $9.", "El precio único ahora es de $9."]],
      ["c", 12, ["12 users want to join.", "12 usuarios quieren unirse."]],
    ],
  },
  "unit-7-a": {
    settings: [
      ["Parque natural", ["Attraction A is the trailhead, at (−4, 3). Attraction B is the lookout, at (6, 3).", "La atracción A es el inicio del sendero, en (−4, 3). La atracción B es el mirador, en (6, 3)."], ["Show walkers why the path crosses the y-axis and how to count its length.", "Muestra por qué el camino cruza el eje y y cómo contar su longitud."], {}],
      ["Parque de ciencias", ["Attraction A is the rocket lab, at (−9, −5). Attraction B is the planet walk, at (−2, −5).", "La atracción A es el laboratorio de cohetes, en (−9, −5). La atracción B es el paseo de planetas, en (−2, −5)."], ["Both x-coordinates are negative. Prove that the walking distance is still positive.", "Las dos coordenadas x son negativas. Demuestra que la distancia a pie sigue siendo positiva."], { a: -9, b: -5, c: -2 }],
      ["Festival de artes", ["Attraction A is the east stage, at (7, −2). Visitors walk west to Attraction B, the craft tents, at (−3, −2).", "La atracción A es el escenario del este, en (7, −2). Los visitantes caminan al oeste hasta la atracción B, las carpas de artesanía, en (−3, −2)."], ["Explain why walking west does not make the distance negative.", "Explica por qué caminar al oeste no hace negativa la distancia."], { a: 7, b: -2, c: -3 }],
    ],
    changes: [
      ["b", 8, ["Both attractions move to y = 8.", "Las dos atracciones se mueven a y = 8."]],
      ["c", 9, ["Attraction B moves to x = 9.", "La atracción B se mueve a x = 9."]],
      ["a", 1, ["Attraction A moves to x = 1.", "La atracción A se mueve a x = 1."]],
    ],
  },
  "unit-7-b": {
    settings: [
      ["Estudio del arrecife", ["Your sub is on the west side of a reef, at (−6, −4). The survey site is on the east side, at (3, −4).", "Tu submarino está al oeste de un arrecife, en (−6, −4). El sitio de estudio está al este, en (3, −4)."], ["Report the route so Mission Control never mixes up depth and distance.", "Informa la ruta para que el Control de la misión nunca confunda profundidad y distancia."], {}],
      ["Mapa del naufragio", ["Your sub is at one end of a shipwreck, at (2, −9). The survey site is at the other end, at (10, −9).", "Tu submarino está en un extremo de un naufragio, en (2, −9). El sitio de estudio está en el otro extremo, en (10, −9)."], ["Compare how deep the wreck is with how long it is.", "Compara qué tan profundo está el naufragio con qué tan largo es."], { a: 2, b: -9, c: 10 }],
      ["Muestreo de aguas profundas", ["Your sub starts in the east, at (8, −7). It travels west to the survey site, at (−5, −7).", "Tu submarino empieza en el este, en (8, −7). Viaja al oeste hasta el sitio de estudio, en (−5, −7)."], ["Show that direction changes the signed numbers but not the distance.", "Muestra que la dirección cambia los números con signo pero no la distancia."], { a: 8, b: -7, c: -5 }],
    ],
    changes: [
      ["b", -2, ["The sub must rise to a depth of y = −2.", "El submarino debe subir a una profundidad de y = −2."]],
      ["c", 6, ["The survey site moves to x = 6.", "El sitio de estudio se mueve a x = 6."]],
      ["a", -9, ["The sub now starts at x = −9.", "El submarino ahora empieza en x = −9."]],
    ],
  },
  "unit-8-a": {
    settings: [
      ["Misterio del museo", ["The secret number is how many museum coins are missing. The first lock adds 5. The second multiplies by 4.", "El número secreto es cuántas monedas del museo faltan. El primer candado suma 5. El segundo multiplica por 4."], ["Write two locks that lead to the same number of coins.", "Escribe dos candados que lleven al mismo número de monedas."], {}],
      ["Rescate en la estación espacial", ["The secret number is how many minutes of air are left. The first lock adds 9. The second multiplies by 3.", "El número secreto es cuántos minutos de aire quedan. El primer candado suma 9. El segundo multiplica por 3."], ["Decide whether the safety gate should include its boundary, and defend the symbol.", "Decide si la puerta de seguridad debe incluir su límite y defiende el símbolo."], { a: 12, b: 9, c: 3 }],
      ["Secreto de la biblioteca", ["The secret number is how many books to pull from a shelf. The first lock adds 16. The second multiplies by 11.", "El número secreto es cuántos libros sacar de un estante. El primer candado suma 16. El segundo multiplica por 11."], ["The clue numbers are large and the secret is small. Make sure players undo each step.", "Los números de las pistas son grandes y el secreto es pequeño. Asegúrate de que los jugadores deshagan cada paso."], { a: 4, b: 16, c: 11 }],
    ],
    changes: [
      ["a", 15, ["The host picks a new, larger secret number.", "El anfitrión elige un número secreto nuevo y mayor."]],
      ["b", 2, ["The first lock now adds 2 to the secret.", "El primer candado ahora suma 2 al secreto."]],
      ["c", 6, ["The second lock now multiplies the secret by 6.", "El segundo candado ahora multiplica el secreto por 6."]],
    ],
  },
  "unit-8-b": {
    settings: [
      ["Materiales para el jardín", ["5 volunteers raise money for garden supplies. Each one already has $8.", "5 voluntarios juntan dinero para materiales del jardín. Cada uno ya tiene $8."], ["Tell each volunteer exactly when the goal is met.", "Di a cada voluntario exactamente cuándo se alcanza la meta."], {}],
      ["Materiales de arte", ["4 volunteers raise money for art materials. Each one already has $15.", "4 voluntarios juntan dinero para materiales de arte. Cada uno ya tiene $15."], ["Show one amount that meets the goal and one that misses it by a little.", "Muestra una cantidad que cumple la meta y otra que casi la cumple."], { a: 25, b: 15, c: 4 }],
      ["Juegos para la biblioteca", ["10 volunteers raise money for library games. Each one already has $20, more than each still needs.", "10 voluntarios juntan dinero para juegos de la biblioteca. Cada uno ya tiene $20, más de lo que le falta."], ["Explain why a big head start does not change how you solve the equation.", "Explica por qué una gran ventaja no cambia cómo resuelves la ecuación."], { a: 18, b: 20, c: 10 }],
    ],
    changes: [
      ["a", 30, ["The goal goes up, so each volunteer needs more money.", "La meta sube, así que cada voluntario necesita más dinero."]],
      ["b", 3, ["The money was counted wrong. Each volunteer really has $3.", "El dinero se contó mal. Cada voluntario en realidad tiene $3."]],
      ["c", 2, ["Only 2 volunteers can help.", "Solo 2 voluntarios pueden ayudar."]],
    ],
  },
  "unit-8-c": {
    settings: [
      ["Laboratorio de códigos", ["A lab door hides one secret number. The addition lock adds 6. The multiplication lock multiplies by 7.", "Una puerta del laboratorio esconde un número secreto. El candado de suma suma 6. El de multiplicación multiplica por 7."], ["Prove both locks open with the same number.", "Demuestra que los dos candados se abren con el mismo número."], {}],
      ["Misterio de la cápsula del tiempo", ["The secret number is how many years a time capsule was buried. The addition lock adds 11. The multiplication lock multiplies by 5.", "El número secreto es cuántos años estuvo enterrada una cápsula del tiempo. El candado de suma suma 11. El de multiplicación multiplica por 5."], ["Write clues that a future student could solve without your help.", "Escribe pistas que un estudiante del futuro pueda resolver sin tu ayuda."], { a: 14, b: 11, c: 5 }],
      ["Protocolo de rescate", ["The secret number is how many rescue signals to send. The addition lock adds 18. The multiplication lock multiplies by 9.", "El número secreto es cuántas señales de rescate enviar. El candado de suma suma 18. El de multiplicación multiplica por 9."], ["One wrong signal fails the mission. Show how you test a near miss.", "Una señal equivocada arruina la misión. Muestra cómo pruebas una respuesta casi correcta."], { a: 6, b: 18, c: 9 }],
    ],
    changes: [
      ["a", 20, ["A rival guessed the secret. Use a new, larger number.", "Un rival adivinó el secreto. Usa un número nuevo y mayor."]],
      ["b", 4, ["The addition lock now adds 4.", "El candado de suma ahora suma 4."]],
      ["c", 12, ["The multiplication lock now multiplies by 12.", "El candado de multiplicación ahora multiplica por 12."]],
    ],
  },
  "unit-9-a": {
    settings: [
      ["Videos de ciencias", ["Your science channel starts with 20 subscribers and gains 12 each week.", "Tu canal de ciencias empieza con 20 suscriptores y gana 12 cada semana."], ["Forecast a few weeks and name what would have to stay the same.", "Haz un pronóstico de unas semanas y di qué tendría que seguir igual."], {}],
      ["Tutoriales de arte", ["Your art channel starts strong with 60 subscribers but gains only 5 each week.", "Tu canal de arte empieza fuerte con 60 suscriptores, pero gana solo 5 cada semana."], ["Show how a big start and slow growth look on a graph.", "Muestra cómo se ven en una gráfica un gran comienzo y un crecimiento lento."], { a: 5, b: 60, c: 8 }],
      ["Acertijos de matemáticas", ["Your puzzle channel starts with no subscribers and gains 25 each week.", "Tu canal de acertijos empieza sin suscriptores y gana 25 cada semana."], ["Explain what is special about a graph that starts at the origin.", "Explica qué tiene de especial una gráfica que empieza en el origen."], { a: 25, b: 0, c: 10 }],
    ],
    changes: [
      ["a", 18, ["The channel now gains 18 subscribers each week.", "El canal ahora gana 18 suscriptores cada semana."]],
      ["b", 45, ["A shout-out lifts the starting number to 45 subscribers.", "Una mención sube el número inicial a 45 suscriptores."]],
      ["c", 15, ["Your team asks about week 15.", "Tu equipo pregunta por la semana 15."]],
    ],
  },
  "unit-9-b": {
    settings: [
      ["Pase inicial", ["The Starter Maker Pass costs $4, plus $12 for each lab hour.", "El Pase inicial cuesta $4, más $12 por cada hora de laboratorio."], ["Decide who saves money with a low fee and a high hourly price.", "Decide quién ahorra con una tarifa baja y un precio alto por hora."], {}],
      ["Pase del equipo de robótica", ["The Robotics Team Pass costs $12, plus $8 for each lab hour.", "El Pase del equipo de robótica cuesta $12, más $8 por cada hora de laboratorio."], ["Advise a team that meets often. Test a short visit and a long one.", "Aconseja a un equipo que se reúne seguido. Prueba una visita corta y una larga."], { a: 8, b: 12 }],
      ["Pase de estudio abierto", ["The Open Studio Pass costs $8, plus $6 for each lab hour.", "El Pase de estudio abierto cuesta $8, más $6 por cada hora de laboratorio."], ["Find out whether the lowest hourly price also gives the lowest bill.", "Averigua si el precio por hora más bajo también da la cuenta más baja."], { a: 6, b: 8, c: 10 }],
    ],
    changes: [
      ["b", 20, ["The fixed fee rises to $20.", "La tarifa fija sube a $20."]],
      ["a", 10, ["Each lab hour now costs $10.", "Cada hora de laboratorio ahora cuesta $10."]],
      ["c", 15, ["A member plans 15 lab hours.", "Un miembro planea 15 horas de laboratorio."]],
    ],
  },
  "unit-10-a": {
    settings: [
      ["Kit de rompecabezas", ["A puzzle kit ships in a 5 by 4 by 3 box and must hold at least 50 cubic units.", "Un kit de rompecabezas se envía en una caja de 5 por 4 por 3 y debe contener al menos 50 unidades cúbicas."], ["Show that the box is big enough without being wasteful.", "Muestra que la caja es suficientemente grande sin desperdiciar material."], {}],
      ["Kit de arte", ["An art kit needs a wide, flat box: 8 by 5 by 1.5. It must hold at least 64 cubic units.", "Un kit de arte necesita una caja ancha y plana: 8 por 5 por 1.5. Debe contener al menos 64 unidades cúbicas."], ["Test the capacity first. If it misses the target, change one edge.", "Prueba primero la capacidad. Si no alcanza la meta, cambia una arista."], { a: 8, b: 5, c: 1.5, d: 3, e: 64 }],
      ["Kit de jardín", ["A garden kit fits in a cube, 4 units on each edge. It must hold at least 55 cubic units.", "Un kit de jardín cabe en un cubo de 4 unidades por lado. Debe contener al menos 55 unidades cúbicas."], ["Compare the cube with a longer box. Which one uses less material for its capacity?", "Compara el cubo con una caja más larga. ¿Cuál usa menos material para su capacidad?"], { a: 4, b: 4, c: 4, d: 2.5, e: 55 }],
    ],
    changes: [
      ["c", 2, ["Mail rules set the box height at 2 units.", "Las reglas de envío fijan la altura de la caja en 2 unidades."]],
      ["d", 5, ["Cardboard now costs $5 per square unit.", "El cartón ahora cuesta $5 por unidad cuadrada."]],
      ["e", 100, ["The kit grows. The box must now hold at least 100 cubic units.", "El kit crece. La caja ahora debe contener al menos 100 unidades cúbicas."]],
    ],
  },
  "unit-10-b": {
    settings: [
      ["Modelo de arrecife", ["A reef tank is 4 by 3 by 2 units with an open top.", "Un acuario de arrecife mide 4 por 3 por 2 unidades y está abierto arriba."], ["Check the capacity target, then count only the faces that need glass.", "Revisa la meta de capacidad y cuenta solo las caras que necesitan vidrio."], {}],
      ["Modelo de río", ["A river tank is long and narrow: 8 by 1.5 by 2 units with an open top.", "Un acuario de río es largo y angosto: 8 por 1.5 por 2 unidades y está abierto arriba."], ["Find out what a long shape does to the amount of glass.", "Averigua qué hace una forma larga con la cantidad de vidrio."], { a: 8, b: 1.5, d: 2 }],
      ["Tanque de investigación", ["A research tank has a 3 by 3 floor and is 3.5 units tall, with thicker glass.", "Un tanque de investigación tiene un piso de 3 por 3 y 3.5 unidades de alto, con vidrio más grueso."], ["Meet a target of 30 cubic units and explain what the thicker glass costs.", "Alcanza una meta de 30 unidades cúbicas y explica cuánto cuesta el vidrio más grueso."], { a: 3, b: 3, c: 3.5, d: 4, e: 30 }],
    ],
    changes: [
      ["c", 3, ["The tank must now be 3 units tall.", "El acuario ahora debe medir 3 unidades de alto."]],
      ["e", 40, ["The animals need more room: at least 40 cubic units.", "Los animales necesitan más espacio: al menos 40 unidades cúbicas."]],
      ["d", 5, ["Glass now costs $5 per square unit.", "El vidrio ahora cuesta $5 por unidad cuadrada."]],
    ],
  },
  "unit-10-c": {
    settings: [
      ["Estación de campo", ["A field station is 4.5 by 3 by 2.5 units and must hold at least 30 cubic units.", "Una estación de campo mide 4.5 por 3 por 2.5 unidades y debe contener al menos 30 unidades cúbicas."], ["Prove that the fractional edges still meet the target.", "Demuestra que las aristas fraccionarias aún alcanzan la meta."], {}],
      ["Pabellón de exhibición", ["An exhibit pavilion is 7.5 by 4 by 2.5 units and must hold at least 80 cubic units.", "Un pabellón de exhibición mide 7.5 por 4 por 2.5 unidades y debe contener al menos 80 unidades cúbicas."], ["Test the plan. If it falls short, change one edge as little as you can.", "Prueba el plan. Si no alcanza, cambia una arista lo menos posible."], { a: 7.5, b: 4, d: 8, e: 80 }],
      ["Laboratorio de jardín", ["A garden lab is 3.5 by 2 by 2.5 units and must hold at least 16 cubic units.", "Un laboratorio de jardín mide 3.5 por 2 por 2.5 unidades y debe contener al menos 16 unidades cúbicas."], ["Panels cost $12 per square unit. Defend the cost of a very small building.", "Los paneles cuestan $12 por unidad cuadrada. Defiende el costo de un edificio muy pequeño."], { a: 3.5, b: 2, d: 12, e: 16 }],
    ],
    changes: [
      ["d", 18, ["Panels now cost $18 per square unit.", "Los paneles ahora cuestan $18 por unidad cuadrada."]],
      ["c", 3.5, ["The building must now be 3.5 units tall.", "El edificio ahora debe medir 3.5 unidades de alto."]],
      ["a", 6, ["The building is now 6 units long.", "El edificio ahora mide 6 unidades de largo."]],
    ],
  },
  "statistics-a": {
    settings: [
      ["Torre de papel", ["Club members timed how long each paper tower stood. Practice times in minutes: 3, 5, 5, 7, 9, 13.", "Los miembros del club midieron cuánto tiempo quedó en pie cada torre de papel. Tiempos de práctica en minutos: 3, 5, 5, 7, 9, 13."], ["Write a headline about a typical tower that the data can back up.", "Escribe un titular sobre una torre típica que los datos respalden."], {}],
      ["Longitud del puente", ["Club members timed how long each bridge held its load. Practice times in minutes: 12, 14, 15, 15, 16, 18.", "Los miembros midieron cuánto tiempo sostuvo su carga cada puente. Tiempos de práctica en minutos: 12, 14, 15, 15, 16, 18."], ["Use spread to show that the bridge design is dependable.", "Usa la dispersión para mostrar que el diseño del puente es confiable."], { data: "12, 14, 15, 15, 16, 18" }],
      ["Prueba de prototipo", ["Testers timed how long each prototype kept working. One broke early. Practice times in minutes: 2, 8, 8, 9, 9, 10, 10.", "Los probadores midieron cuánto tiempo funcionó cada prototipo. Uno se rompió pronto. Tiempos de práctica en minutos: 2, 8, 8, 9, 9, 10, 10."], ["Decide whether one short time should change your headline.", "Decide si un tiempo corto debe cambiar tu titular."], { data: "2, 8, 8, 9, 9, 10, 10" }],
    ],
    changes: [
      ["max", 30, ["The greatest result was really 30.", "El resultado mayor fue en realidad 30."]],
      ["add", 11, ["One more result is added: 11.", "Se agrega un resultado más: 11."]],
      ["min", 6, ["The least result was recorded wrong. It should be 6.", "El resultado menor se anotó mal. Debe ser 6."]],
    ],
  },
  "statistics-b": {
    settings: [
      ["Actividad en la biblioteca", ["Volunteers counted visits to a library activity each day. Practice counts: 8, 10, 10, 12, 14, 18.", "Los voluntarios contaron las visitas a una actividad de la biblioteca cada día. Conteos de práctica: 8, 10, 10, 12, 14, 18."], ["Recommend how many chairs to set out, and explain who might be left without one.", "Recomienda cuántas sillas poner y explica quién podría quedarse sin una."], {}],
      ["Prueba de uso del parque", ["Volunteers counted park visits. Weekdays were quiet and weekends were busy. Practice counts: 5, 5, 6, 20, 21, 21.", "Los voluntarios contaron visitas al parque. Entre semana hubo pocas y el fin de semana, muchas. Conteos de práctica: 5, 5, 6, 20, 21, 21."], ["Explain why the center does not describe either kind of day.", "Explica por qué el centro no describe ninguno de los dos tipos de día."], { data: "5, 5, 6, 20, 21, 21" }],
      ["Taller de creación", ["Volunteers counted visits to each maker workshop. Practice counts: 15, 16, 16, 17, 17, 18, 20, 25.", "Los voluntarios contaron las visitas a cada taller de creación. Conteos de práctica: 15, 16, 16, 17, 17, 18, 20, 25."], ["Plan materials for a typical workshop and for the busiest one.", "Planea materiales para un taller típico y para el más lleno."], { data: "15, 16, 16, 17, 17, 18, 20, 25" }],
    ],
    changes: [
      ["max", 40, ["The busiest count was really 40.", "El conteo más alto fue en realidad 40."]],
      ["add", 2, ["One more count is added: 2.", "Se agrega un conteo más: 2."]],
      ["min", 11, ["The quietest count was wrong. It should be 11.", "El conteo más bajo estaba mal. Debe ser 11."]],
    ],
  },
  "world-architect": {
    settings: [
      ["Torre de observación", ["An observation tower is 6 by 4 units and 7.5 units tall.", "Una torre de observación mide 6 por 4 unidades y 7.5 unidades de alto."], ["Hold at least 150 cubic units and explain where most of the panels go.", "Contén al menos 150 unidades cúbicas y explica dónde va la mayoría de los paneles."], {}],
      ["Ala del museo", ["A museum wing is long and low: 12 by 5.5 units and 2.5 units tall.", "Un ala del museo es larga y baja: 12 por 5.5 unidades y 2.5 unidades de alto."], ["Hold at least 160 cubic units. Compare the roof area with the walls.", "Contén al menos 160 unidades cúbicas. Compara el área del techo con las paredes."], { a: 12, b: 5.5, c: 2.5, d: 4, e: 160 }],
      ["Monumento comunitario", ["A landmark has a 5 by 5 floor and is 5.5 units tall.", "Un monumento tiene un piso de 5 por 5 y 5.5 unidades de alto."], ["The community wants at least 140 cubic units. Test the plan before you promise it.", "La comunidad quiere al menos 140 unidades cúbicas. Prueba el plan antes de prometerlo."], { a: 5, b: 5, c: 5.5, d: 6, e: 140 }],
    ],
    changes: [
      ["c", 6, ["The plan now sets the height at 6 units.", "El plan ahora fija la altura en 6 unidades."]],
      ["d", 8, ["Panels now cost $8 per square unit.", "Los paneles ahora cuestan $8 por unidad cuadrada."]],
      ["e", 200, ["The landmark must now hold at least 200 cubic units.", "El monumento ahora debe contener al menos 200 unidades cúbicas."]],
    ],
  },
  "statistics-life": {
    settings: [
      ["Minutos de lectura", ["Made-up students told us how long they read. Practice times in minutes: 5, 10, 10, 15, 20, 30.", "Unos estudiantes inventados dijeron cuánto leyeron. Tiempos de práctica en minutos: 5, 10, 10, 15, 20, 30."], ["Test the claim “We all read about the same amount.”", "Pon a prueba la afirmación «Todos leemos casi lo mismo»."], {}],
      ["Minutos de acertijos", ["Made-up students told us how long they worked on puzzles. Practice times in minutes: 10, 12, 13, 13, 14, 16.", "Unos estudiantes inventados dijeron cuánto tiempo hicieron acertijos. Tiempos de práctica en minutos: 10, 12, 13, 13, 14, 16."], ["Decide whether one average is fair here, and use spread to prove it.", "Decide si un solo promedio es justo aquí y usa la dispersión para demostrarlo."], { data: "10, 12, 13, 13, 14, 16" }],
      ["Minutos de arte", ["Made-up students told us how long they made art. Some made none. Practice times in minutes: 0, 0, 15, 20, 25, 60.", "Unos estudiantes inventados dijeron cuánto tiempo hicieron arte. Algunos no hicieron nada. Tiempos de práctica en minutos: 0, 0, 15, 20, 25, 60."], ["Explain what the average hides about the students with zero minutes.", "Explica qué oculta el promedio sobre los estudiantes con cero minutos."], { data: "0, 0, 15, 20, 25, 60" }],
    ],
    changes: [
      ["max", 90, ["The longest time was really 90 minutes.", "El tiempo más largo fue en realidad de 90 minutos."]],
      ["add", 5, ["One more student is added: 5 minutes.", "Se agrega un estudiante más: 5 minutos."]],
      ["min", 12, ["The shortest time was recorded wrong. It should be 12 minutes.", "El tiempo más corto se anotó mal. Debe ser de 12 minutos."]],
    ],
  },
  synthesis: {
    settings: [
      ["Lectura al aire libre", ["A reading pop-up covers 6 m by 4 m. Materials cost $5 per m² with 20% off.", "Un espacio de lectura mide 6 m por 4 m. Los materiales cuestan $5 por m² con 20% de descuento."], ["Plan for 12 readers and show what each extra reader adds.", "Planea para 12 lectores y muestra cuánto suma cada lector adicional."], {}],
      ["Día de juegos comunitario", ["A game day covers 10 m by 8 m. Materials cost $4 per m² with 15% off.", "Un día de juegos ocupa 10 m por 8 m. Los materiales cuestan $4 por m² con 15% de descuento."], ["Plan for 45 players and decide which cost matters more, the floor or the visitors.", "Planea para 45 jugadores y decide qué costo importa más, el piso o los visitantes."], { a: 10, b: 8, c: 4, d: 15, e: 2, f: 45 }],
      ["Taller de jardinería", ["A garden workshop covers 7.5 m by 4 m. Materials cost $9 per m² with 25% off.", "Un taller de jardinería mide 7.5 m por 4 m. Los materiales cuestan $9 por m² con 25% de descuento."], ["Plan for 20 gardeners who each take home $6 of supplies.", "Planea para 20 jardineros que llevan a casa $6 de materiales cada uno."], { a: 7.5, c: 9, d: 25, e: 6, f: 20 }],
    ],
    changes: [
      ["d", 40, ["The material discount is now 40%.", "El descuento de materiales ahora es de 40%."]],
      ["f", 60, ["60 visitors are expected.", "Se esperan 60 visitantes."]],
      ["c", 12, ["Materials now cost $12 per m².", "Los materiales ahora cuestan $12 por m²."]],
    ],
  },
};

const DATA_OPS = new Set(["max", "min", "add"]);

/** The design numbers for one setting: the mission defaults plus what the setting changes. */
export const settingDesign = (project, index) => ({
  ...project.defaults,
  ...(MISSION_SETTINGS[project.id]?.settings[index]?.[3] || {}),
});

/** The design after one change. Only one input moves; a data set keeps its order and 6 to 12 values. */
export function applyChange(design, [key, value]) {
  if (!DATA_OPS.has(key)) return { ...design, [key]: String(value) };
  const data = String(design.data ?? "").split(",").map((n) => Number(n.trim()));
  if (key === "add" && data.length < 12) data.push(value);
  else {
    const pick = key === "min" ? Math.min(...data) : Math.max(...data);
    data[data.indexOf(pick)] = value;
  }
  return { ...design, data: data.join(", ") };
}
