/**
 * Spanish for the Test step: the six questions, the answer units and the three writing prompts of each
 * guided mission. Pure. The numbers come from the same live design `v` as the English in mission-voice.mjs,
 * and the question asked is the same one: answers and check ids are never touched here.
 * Units 1 and 10 (discovery, synthesis) have no entry and stay as they are.
 */
const f = (n) => (Number.isInteger(n) ? String(n) : Number(n.toFixed(3)).toString());
const usd = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const factors = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((k) => n % k === 0).join(", ");

// "cuántos/cuántas" and "cada" agree with the noun, so each mission names its own words.
const division = ({ who, howMany, group, groups, howManyGroups, last, every, pack, packs, howManyPacks, stuff, piece, pieces, onlyWhole }) => ({
  groups: (v) => `Tienes ${v.a} ${who}. En ${group} caben ${v.b}. ¿${howManyGroups} ${groups} necesitas para que todos tengan lugar?`,
  remainder: () => `¿${howMany} ${who} hay en ${last}, que solo está lleno en parte? Escribe 0 si ${every} está lleno.`,
  packs: (v) => `${cap(pack)} cuesta ${usd(v.d)}. Tienes ${usd(v.c)}. ¿${howManyPacks} ${packs} completos puedes comprar?`,
  money: () => `¿Cuánto dinero queda después de comprar esos ${packs}?`,
  quotient: (v) => `${cap(stuff)} mide ${f(v.e)} m. ${cap(piece)} mide ${f(v.f)} m. ¿Cuánto es ${f(v.e)} ÷ ${f(v.f)}? Puedes redondear a centésimos.`,
  leftover: () => `Solo cortas ${pieces} ${onlyWhole}. ¿Cuántos metros de ${stuff.replace(/^(el|la) /, (m) => (m === "el " ? "ese " : "esa "))} sobran?`,
});
const statistics = (things) => ({
  mean: () => `¿Cuál es la media de ${things}?`,
  median: () => "Ordena los números. ¿Cuál es la mediana?",
  range: () => "¿Cuál es el rango? Resta el menor del mayor.",
  mad: () => "¿Cuál es la desviación media absoluta (DAM)? Es la distancia promedio desde la media.",
  q1: () => "¿Cuál es el primer cuartil (Q1)? Es la mediana de la mitad inferior.",
  iqr: () => "¿Cuál es el rango intercuartil (RIC)? Resta Q1 de Q3.",
});
const area = (room) => ({
  rectangle: (v) => `El piso principal es un rectángulo de ${f(v.a)} m por ${f(v.b)} m. ¿Cuál es su área?`,
  triangle: (v) => `El rincón es un triángulo de base ${f(v.c)} m y altura ${f(v.d)} m. ¿Cuál es su área?`,
  composite: () => `¿Cuál es el área de todo el piso ${room}: el piso principal más el rincón?`,
  "floor-cost": (v) => `El piso cuesta ${usd(v.e)} por cada metro cuadrado. ¿Cuánto cuesta todo el piso?`,
  volume: (v) => `La caja mide ${f(v.f)} m por ${f(v.g)} m por ${f(v.h)} m. ¿Cuál es su volumen?`,
  surface: () => "La caja está cerrada. ¿Cuál es el área total de sus seis caras?",
});
const solids = ({ the, your, material, theMaterial, open }) => ({
  floor: (v) => `La base de ${your} mide ${f(v.a)} por ${f(v.b)} unidades. ¿Cuál es su área?`,
  volume: (v) => `${cap(your)} mide ${f(v.c)} unidades de alto. ¿Cuál es su volumen?`,
  pair: (v) => `El frente y la parte de atrás miden ${f(v.a)} por ${f(v.c)} unidades cada uno. ¿Cuál es el área de los dos juntos?`,
  surface: () => (open ? `${cap(your)} no tiene tapa, así que tiene cinco caras. ¿Cuánto ${material} necesita en total?` : `${cap(your)} tiene seis caras. ¿Cuánto ${material} necesita en total?`),
  cost: (v) => `${cap(theMaterial)} cuesta ${usd(v.d)} por cada unidad cuadrada. ¿Cuánto cuesta en total?`,
  capacity: (v) => `En ${the} deben caber ${f(v.e)} unidades cúbicas. ¿Cuánto es tu volumen menos ${f(v.e)}? Un número negativo significa que es muy pequeño.`,
});
const percent = () => ({
  decimal: (v) => `El letrero dice ${v.b}% de descuento. Escribe ${v.b}% como decimal.`,
  discount: (v) => `El precio normal es ${usd(v.a)}. ¿Cuántos dólares quita el ${v.b}% de descuento?`,
  sale: () => "¿Cuál es el precio rebajado, antes del impuesto?",
  tax: (v) => `El impuesto es el ${f(v.c)}% del precio REBAJADO. ¿Cuánto es el impuesto? Redondea a centavos.`,
  total: () => "¿Cuál es el total final del recibo? Redondea a centavos.",
  budget: (v) => `El presupuesto es ${usd(v.d)}. ¿Cuánto es el presupuesto menos el total final? Un número negativo significa que cuesta demasiado.`,
});
const coordinates = ({ A, B, atA, higher }) => ({
  distance: (v) => `${cap(A)} está en (${v.a}, ${v.b}) y ${B} está en (${v.c}, ${v.b}). ¿Qué distancia hay entre los dos?`,
  "a-zero": (v) => `¿A qué distancia del cero está ${v.a} en el eje x?`,
  "reflect-x": (v) => `${atA} (${v.a}, ${v.b}). ¿Cuál es la coordenada x de su punto reflejado al otro lado del eje y?`,
  "reflect-y": (v) => `${atA} (${v.a}, ${v.b}). ¿Cuál es la coordenada y de su punto reflejado al otro lado del eje x?`,
  opposite: () => "¿Qué distancia hay entre el punto A y su reflejo al otro lado del eje x?",
  compare: (v) => `${higher} ¿Qué número es mayor, ${v.a} o ${v.c}?`,
});
const locks = (first, second, who) => ({
  addition: (v) => `${cap(first)} dice x + ${v.b} = ${v.a + v.b}. ¿Cuánto es x?`,
  multiplication: (v) => `${cap(second)} dice ${v.c}x = ${v.c * v.a}. ¿Cuánto es x?`,
  substitution: (v) => `Comprueba ${first}. Pon tu respuesta en lugar de x. ¿Cuánto es x + ${v.b}?`,
  boundary: (v) => `Una puerta se abre cuando n ≥ ${v.a}. ¿Cuál es el número entero más pequeño que la abre?`,
  strict: (v) => `Otra puerta se abre cuando n > ${v.a}. ¿Cuál es el número entero más pequeño que la abre?`,
  difference: (v) => `${who} prueba x = ${v.a + 1} en ${v.c}x = ${v.c * v.a}. ¿Cuánto más que ${v.c * v.a} es ${v.c} × ${v.a + 1}?`,
});

const table = { who: "invitados", howMany: "Cuántos", howManyGroups: "Cuántas", every: "cada mesa", group: "cada mesa", groups: "mesas", last: "la última mesa" };

const ASK = {
  "pre-unit-a": division({ who: "invitados", howMany: "Cuántos", group: "cada sección", groups: "secciones", howManyGroups: "Cuántas", last: "la última sección", every: "cada sección", pack: "cada paquete de materiales", packs: "paquetes", howManyPacks: "Cuántos", stuff: "el rollo de pancarta", piece: "cada tira", pieces: "tiras", onlyWhole: "completas" }),
  "unit-1-a": division({ ...table, pack: "cada paquete de fiesta", packs: "paquetes", howManyPacks: "Cuántos", stuff: "la cinta", piece: "cada pedazo", pieces: "pedazos", onlyWhole: "completos" }),
  "unit-1-b": division({ who: "piezas", howMany: "Cuántas", group: "cada caja", groups: "cajas", howManyGroups: "Cuántas", last: "la última caja", every: "cada caja", pack: "cada paquete de sensores", packs: "paquetes", howManyPacks: "Cuántos", stuff: "el cable", piece: "cada trozo", pieces: "trozos", onlyWhole: "completos" }),
  "unit-1-c": division({ who: "tripulantes", howMany: "Cuántos", group: "cada cápsula", groups: "cápsulas", howManyGroups: "Cuántas", last: "la última cápsula", every: "cada cápsula", pack: "cada paquete de combustible", packs: "paquetes", howManyPacks: "Cuántos", stuff: "el cable", piece: "cada cuerda", pieces: "cuerdas", onlyWhole: "completas" }),
  "unit-2-a": statistics("los tiempos de construcción"),
  "unit-2-b": statistics("las temperaturas"),
  "statistics-a": statistics("los tiempos de prueba"),
  "statistics-b": statistics("las visitas"),
  "statistics-life": statistics("los minutos de actividad"),
  "unit-3-a": (n) => ({
    "scale-a": (v) => `Una tanda usa ${f(v.a)} ${v.a === 1 ? "taza" : "tazas"} de ${n.a} y ${f(v.b)} ${v.b === 1 ? "taza" : "tazas"} de ${n.b}. ¿Cuántas tazas de ${n.a} necesitan ${v.c} tandas?`,
    "scale-b": (v) => `¿Cuántas tazas de ${n.b} necesitan ${v.c} tandas?`,
    "base-rate": () => `¿Cuántas tazas de ${n.a} van con UNA taza de ${n.b}?`,
    "rate-a": (v) => `La Oferta A vende ${f(v.e)} tazas de ${n.a} por ${usd(v.d)}. ¿Cuál es el precio de una taza?`,
    "rate-b": (v) => `La Oferta B vende ${f(v.g)} tazas de ${n.a} por ${usd(v.f)}. ¿Cuál es el precio de una taza?`,
    difference: () => "¿Cuál es la diferencia entre los dos precios por taza?",
  }),
  "unit-3-b": {
    "scale-a": (v) => `Tu jugador anotó ${f(v.a)} ${v.a === 1 ? "punto" : "puntos"} en ${f(v.b)} ${v.b === 1 ? "juego" : "juegos"}. Al mismo ritmo, ¿cuántos puntos anota en ${v.c} veces esa cantidad de juegos?`,
    "scale-b": (v) => `¿Cuántos juegos son ${v.c} veces ${f(v.b)}?`,
    "base-rate": () => "¿Cuántos puntos anota tu jugador en UN juego?",
    "rate-a": (v) => `El Jugador A anotó ${f(v.d)} puntos en ${f(v.e)} juegos. ¿Cuántos puntos por juego son?`,
    "rate-b": (v) => `El Jugador B anotó ${f(v.f)} puntos en ${f(v.g)} juegos. ¿Cuántos puntos por juego son?`,
    difference: () => "¿Cuál es la diferencia en puntos por juego entre el Jugador A y el Jugador B?",
  },
  "unit-4-a": percent(),
  "unit-4-b": percent(),
  "unit-5-a": area("de la sala"),
  "unit-5-b": area("del estudio"),
  "unit-6-a": {
    square: (v) => `Cada jugador recibe un premio de ${v.d}² puntos. ¿Cuánto es ${v.d}²?`,
    inside: (v) => `Un jugador hace ${v.c} acciones y recibe ${v.b} gratis. ¿Cuánto es x + ${v.b} cuando x = ${v.c}?`,
    value: (v) => `La regla del puntaje es ${v.a}(x + ${v.b}) + ${v.d}². ¿Cuál es el puntaje cuando x = ${v.c}?`,
    coefficient: (v) => `Desarrolla ${v.a}(x + ${v.b}). ¿Qué número multiplica a x?`,
    constant: (v) => `Desarrolla toda la regla: ${v.a}(x + ${v.b}) + ${v.d}². Después de sumar, ¿cuál es el número sin x?`,
    "new-input": (v) => `Usa tu regla desarrollada. ¿Cuál es el puntaje cuando x = ${v.c + 1}?`,
  },
  "unit-6-b": {
    bill: (v) => `La regla de precio de tu app es ${v.a}x + ${v.b}. ¿Cuánto es la cuenta completa para ${v.c} usuarios?`,
    "per-user": (v) => `¿Cuánto de esa cuenta viene de la parte por usuarios (${v.a}x) cuando x = ${v.c}?`,
    "more-users": (v) => `Se unen ${v.c + 1} usuarios en vez de ${v.c}. ¿Cuál es la nueva cuenta?`,
    "bundle-x": (v) => `Oferta en paquete: ${v.d}(${v.a}x + ${v.b}). Usa la propiedad distributiva. ¿Cuál es el coeficiente de x?`,
    "bundle-const": (v) => `La misma oferta ${v.d}(${v.a}x + ${v.b}). Después de distribuir, ¿cuál es el número solo (constante)?`,
    "gift-gcf": (v) => `Tus paquetes de regalo reparten ${v.e} objetos de un tipo y ${v.f} de otro. Factores de ${v.e}: ${factors(v.e)}. Factores de ${v.f}: ${factors(v.f)}. ¿Cuál es el número más grande que está en LAS DOS listas?`,
  },
  "unit-7-a": coordinates({ A: "la Atracción A", B: "la Atracción B", atA: "La Atracción A está en", higher: "En el mapa, los números crecen hacia la derecha." }),
  "unit-7-b": coordinates({ A: "tu submarino", B: "el sitio de estudio", atA: "Tu submarino, el punto A, está en", higher: "En el mapa, los números crecen hacia la derecha." }),
  "unit-8-a": locks("el primer candado", "el segundo candado", "Un equipo"),
  "unit-8-b": {
    addition: (v) => `Cada voluntario ya tiene $${v.b} y necesita $${v.a + v.b}. Resuelve x + ${v.b} = ${v.a + v.b}. ¿Cuántos dólares más es x?`,
    multiplication: (v) => `${v.c} voluntarios juntan la misma cantidad y llegan a $${v.c * v.a}. Resuelve ${v.c}x = ${v.c * v.a}. ¿Cuánto junta cada uno?`,
    substitution: (v) => `Comprueba tu trabajo. Pon tu respuesta en lugar de x. ¿Cuánto es x + ${v.b}?`,
    boundary: (v) => `Para cumplir la meta, un voluntario junta n dólares, donde n ≥ ${v.a}. ¿Cuál es el número entero más pequeño que funciona?`,
    strict: (v) => `Para SUPERAR la meta, un voluntario junta n dólares, donde n > ${v.a}. ¿Cuál es el número entero más pequeño que funciona?`,
    difference: (v) => `Alguien dice que x = ${v.a + 1} resuelve ${v.c}x = ${v.c * v.a}. ¿Cuánto más que ${v.c * v.a} es ${v.c} × ${v.a + 1}?`,
  },
  "unit-8-c": locks("el candado de suma", "el candado de multiplicación", "Un compañero"),
  "unit-9-a": {
    zero: (v) => `La regla es y = ${f(v.a)}x + ${f(v.b)}. ¿Cuántos suscriptores hay en la semana 0, al principio?`,
    one: () => "¿Cuántos suscriptores hay después de 1 semana?",
    two: () => "¿Cuántos suscriptores hay después de 2 semanas?",
    target: (v) => `¿Cuántos suscriptores hay después de ${v.c} semanas?`,
    increase: () => "¿Cuántos suscriptores gana el canal cada semana?",
    delta: (v) => `¿Cuántos suscriptores gana de la semana 2 a la semana ${v.c}?`,
  },
  "unit-9-b": {
    zero: (v) => `El pase cuesta y = ${f(v.a)}x + ${f(v.b)} dólares por x horas de laboratorio. ¿Cuánto cuesta por 0 horas?`,
    one: () => "¿Cuánto cuesta el pase por 1 hora?",
    two: () => "¿Cuánto cuesta el pase por 2 horas?",
    target: (v) => `¿Cuánto cuesta el pase por ${v.c} horas?`,
    increase: () => "¿Cuánto aumenta el costo por cada hora más?",
    delta: (v) => `¿Cuánto más cuesta ${v.c} horas que 2 horas?`,
  },
  "unit-10-a": solids({ the: "la caja", your: "tu caja", material: "cartón", theMaterial: "el cartón" }),
  "unit-10-b": solids({ the: "el tanque", your: "tu tanque modelo", material: "material", theMaterial: "el material", open: true }),
  "unit-10-c": solids({ the: "el pabellón", your: "tu pabellón modelo", material: "material", theMaterial: "el material" }),
  "world-architect": solids({ the: "el monumento", your: "tu monumento modelo", material: "material", theMaterial: "el material" }),
};

const EVIDENCE = {
  "pre-unit-a": ["Dibuja cómo se agrupan los asientos y rotula a las personas que sobran.", "Muestra la división con decimales, no solo el resultado de una calculadora.", "Representa la división de fracciones con longitudes iguales. Explica qué sobrantes se pueden usar."],
  "unit-1-a": ["Dibuja un plano de mesas donde esté cada invitado.", "Muestra el costo de los paquetes completos y el dinero que queda.", "Dibuja el modelo de cortar la cinta y rotula cada pedazo."],
  "unit-1-b": ["Dibuja las cajas de piezas y muestra por qué una caja a medio llenar también cuenta.", "Compara el presupuesto con el costo de los paquetes completos de sensores.", "Explica cuántos trozos de cable caben y cuánto sobra."],
  "unit-1-c": ["Incluye a cada tripulante en tu plan de cápsulas.", "Muestra la división del combustible y compruébala multiplicando.", "Usa un modelo de fracciones para las cuerdas. Explica lo que sobra."],
  "unit-2-a": ["Haz una pregunta estadística que espere respuestas diferentes.", "Rotula la gráfica, las unidades, el centro y la dispersión.", "Explica a quién describe tu muestra y una limitación."],
  "unit-2-b": ["Escribe una pregunta estadística sobre las temperaturas de práctica.", "Explica por qué un diagrama de puntos, un histograma o un diagrama de caja sirve para tu pregunta.", "Describe lo que esta muestra pequeña no puede predecir."],
  "statistics-a": ["Escribe una pregunta que espere variación.", "Usa la media, la mediana y la dispersión para describir la muestra.", "Apoya una recomendación con dos números y una limitación."],
  "statistics-b": ["Escribe una pregunta estadística con unidades y una población.", "Describe la forma, el centro y la dispersión sin decir que la muestra representa a todos.", "Explica cómo cambiar un eje podría confundir a quien lee."],
  "statistics-life": ["Rotula las seis observaciones como datos de práctica.", "Explica por qué los valores varían y en qué se diferencian la media y la mediana.", "Usa una gráfica para cuestionar una afirmación muy segura sobre el promedio."],
  "unit-3-a": ["Dibuja una recta numérica doble o un diagrama de cinta para tu receta.", "Distingue la razón de ingrediente a ingrediente de la razón de ingrediente al total.", "Muestra razones equivalentes y una comparación justa de precios por unidad."],
  "unit-3-b": ["Rotula lo que cuenta cada parte de tu razón de rendimiento.", "Multiplica los juegos y los puntos por el mismo factor.", "Compara los puntos por juego y explica por qué una predicción no es una garantía."],
  "unit-4-a": ["Representa el descuento con una cuadrícula de 100 o una barra.", "Muestra el precio rebajado antes de calcular el impuesto.", "Explica la oferta como fracción, decimal y porcentaje."],
  "unit-4-b": ["Dibuja una barra de porcentaje para el precio original.", "Explica por qué el impuesto usa el precio rebajado en este modelo.", "Compara con otro diseño y explica la diferencia entre precio y utilidad."],
  "unit-5-a": ["Divide el piso en un rectángulo y un triángulo sin que se encimen.", "Muestra otra manera de comprobar el área.", "Dibuja la caja y distingue las unidades cuadradas de las cúbicas."],
  "unit-5-b": ["Rotula la base y la altura perpendicular del triángulo.", "Halla el área de las caras y el volumen de tu caja.", "Explica qué incluye y qué no incluye el precio del piso."],
  "unit-6-a": ["Nombra la variable, el coeficiente, la constante y las operaciones.", "Escribe la regla con palabras y con símbolos, incluido el exponente.", "Usa la propiedad distributiva para explicar por qué son iguales para cualquier entrada."],
  "unit-6-b": ["Rotula cada coeficiente, término y constante de tu modelo.", "Muestra el orden de las operaciones para el término al cuadrado.", "Demuestra que la expresión desarrollada y la agrupada son equivalentes."],
  "unit-7-a": ["Marca y rotula los puntos en los cuatro cuadrantes de tu mapa de papel.", "Usa el valor absoluto para explicar una distancia en línea recta.", "Compara las coordenadas con signo con las distancias desde cero."],
  "unit-7-b": ["Explica lo que significan las coordenadas negativas y positivas.", "Muestra una ruta horizontal entre puntos con la misma profundidad.", "Usa puntos opuestos para explicar la reflexión y el valor absoluto."],
  "unit-8-a": ["Escribe una historia para cada ecuación.", "Muestra la operación inversa y sustituye para comprobar.", "Dibuja la desigualdad en una recta numérica y explica su límite."],
  "unit-8-b": ["Define la cantidad desconocida y sus unidades.", "Muestra cómo las operaciones inversas resuelven tus ecuaciones.", "Explica por qué una meta de “al menos” incluye el número límite."],
  "unit-8-c": ["Conecta el candado de suma y el de multiplicación con el mismo secreto.", "Muestra la solución con operación inversa y la comprobación de cada uno.", "Usa una puerta con desigualdad que acepte varios resultados; explica por qué no es una ecuación."],
  "unit-9-a": ["Nombra la variable independiente y la dependiente con sus unidades.", "Haz que la tabla, la gráfica y la ecuación describan la misma regla.", "Explica el valor inicial, la razón de cambio y una limitación del crecimiento constante."],
  "unit-9-b": ["Rotula el costo fijo y el costo por cada unidad de uso.", "Marca al menos cuatro pares ordenados, incluido el uso cero.", "Usa la misma cantidad de uso al comparar dos planes."],
  "unit-10-a": ["Dibuja y rotula las seis caras de una caja cerrada.", "Muestra cómo las medidas con fracciones cambian el volumen.", "Compara dos cajas y distingue la capacidad del área del material."],
  "unit-10-b": ["Dibuja el desarrollo de cinco caras e indica la tapa que falta.", "Distingue la capacidad del modelo del agua que se pone dentro.", "Explica por qué el área y el volumen usan unidades diferentes."],
  "unit-10-c": ["Usa medidas con fracciones y muestra dos pasos de multiplicación.", "Rotula las caras que van en pareja en el desarrollo.", "Compara el volumen y el costo de los paneles de dos diseños posibles."],
  "world-architect": ["Explica que tu prisma rectangular es un modelo simple, no un edificio exacto.", "Rotula las dimensiones y muestra el desarrollo y el cálculo del volumen.", "Describe lo que tu modelo simple no muestra."],
};

const UNITS = {
  dollars: "dólares", "dollars per cup": "dólares por taza", points: "puntos", games: "juegos", "points per game": "puntos por juego", actions: "acciones",
  meters: "metros", packs: "paquetes", "map units": "unidades del mapa", "square units": "unidades cuadradas", "cubic units": "unidades cúbicas",
  subscribers: "suscriptores", minutes: "minutos", degrees: "grados", visits: "visitas", "seating groups": "secciones", tables: "mesas", bins: "cajas",
  "escape pods": "cápsulas", "supply packs": "paquetes", "party packs": "paquetes", "sensor packs": "paquetes", "fuel packs": "paquetes",
  guests: "invitados", "hardware parts": "piezas", "crew members": "tripulantes", "banner strip lengths": "tiras", "ribbon piece lengths": "pedazos",
  "wire piece lengths": "trozos", "tether lengths": "cuerdas",
};

/** The Spanish question, or "" when there is none, so the page keeps the English. */
export function askEs(project, id, values, names = { a: "mango", b: "yogur" }) {
  const entry = ASK[project?.id];
  const ask = (typeof entry === "function" ? entry(names) : entry)?.[id];
  return ask && values ? ask(values) : "";
}
export const evidenceEs = (project, index) => EVIDENCE[project?.id]?.[index] || "";
export const unitEs = (unit, names = { a: "mango", b: "yogur" }) => {
  const cups = /^cups of (.+)$/.exec(unit || "");
  if (cups) return `tazas de ${cups[1] === names.enA ? names.a : cups[1] === names.enB ? names.b : cups[1] === "yogurt" ? "yogur" : cups[1]}`;
  return UNITS[unit] || unit || "";
};
