// Future Language Lab: the painted scene for each mission (pictures/future-language/missions/).
//
//   <id>.webp            the opening scene, 1280×720        <id>-card.webp   the same painting for a card, 560×315
//   <id>-after.webp      the same place once the student's words have worked (missions in SOLVED only)
//   The listener's portrait is a square cut from the same painting in the page (FACE), so it needs no file of its own.
//
// The paintings are AI-generated illustrations of made-up people and places; the guides page says so. They set the scene.
// Anything a student must read or measure stays in the working drawings and in words, never only in a painting.
// ES-REVIEW: Spanish is machine-assisted and needs native review.

import { html, raw } from "../util.js";

const DIR = "/access-practice-lab/pictures/future-language/missions";
const V = "?v=1";

/** Listeners who are not in their mission's painting (they are told the story) share a portrait. */
const SHARED_FACE = {
  "d35-time-capsule-story": "hall",
  "d1-lost-kite": "theo",
  "d1-sleepy-bear": "theo",
  "d23-new-friend": "bea",
  "d35-lost-compass": "zadie",
  "d68-two-perspectives": "noor",
  "d68-documentary-script": "noor",
  "d68b-blackout-night": "noor",
  "d68b-wrong-stop": "noor",
};

/** Where the listener's face is: [left, top, side] on a 640×360 painting. */
const FACE = {
  "ek-lost-teddy": [359, 28, 112],
  "ek-rainy-boots": [384, 23, 112],
  "e1-build-tower": [350, 14, 120],
  "e23-bridge-helper": [375, 23, 150],
  "e1-melting-ice": [310, 28, 130],
  "e23-recycling-sort": [343, 11, 104],
  "e35-science-fair-repair": [363, 35, 124],
  "e35-library-helper": [380, 77, 90],
  "e68-journalist-factcheck": [354, 51, 112],
  "e68-historical-perspective": [394, 18, 112],
  "w23-reef-rescue": [393, 62, 84],
  "w35-ocean-station": [449, 164, 52],
  "w35-neighborhood-garden": [386, 49, 48],
  "w68-sustainable-city": [364, 62, 92],
  "w68-lunar-habitat": [406, 82, 62],
  "sk-water-sun-plant": [305, 112, 200],
  "vk-hello-school": [347, 49, 116],
  "dk-sunny-picnic": [402, 6, 86],
  "ck-class-pet": [388, 32, 84],
  "s1-sun-water-lab": [387, 46, 96],
  "v1-animal-fact": [365, 23, 90],
  "c1-playground-pick": [384, 12, 72],
  "s23-shade-playground": [410, 60, 54],
  "v23-school-guide": [405, 137, 60],
  "d23-garden-mystery": [357, 24, 116],
  "c23-library-corner": [349, 38, 92],
  "dk-bubble-day": [418, 87, 84],
  "ck-walk-pick": [388, 40, 64],
  "c1-read-aloud": [354, 37, 82],
  "c23-safe-way-school": [405, 92, 60],
  "s35-plant-lab": [386, 3, 118],
  "s35-cool-playground": [453, 35, 64],
  "v35-neighborhood-audio-guide": [432, 96, 66],
  "v35-weather-reporter": [433, 76, 84],
  "c35-vacant-lot-council": [491, 47, 68],
  "c35-school-cafeteria": [403, 1, 74],
  "s68-wetland-ecosystem": [340, 8, 80],
  "s68-energy-tradeoffs": [414, 51, 62],
  "v68-policy-pitch": [398, 80, 94],
  "v68-science-explainer": [402, 119, 46],
  "c68-research-supply-council": [400, 66, 56],
  "fw35-transit-hub": [256, 214, 88],
  "fs35-eco-station": [360, 37, 100],
  "fc35-market": [404, 31, 82],
  "fs35-comms-center": [504, 146, 92],
  "fw35-space-station": [398, 67, 74],
  "fc35-green-city": [351, 43, 62],
  "fc35-museum": [390, 24, 90],
  "fc35-emergency": [385, 43, 180],
  "fw68-transit-hub": [368, 131, 58],
  "fs68-robot-lab": [412, 100, 66],
  "fs68-eco-station": [408, 45, 58],
  "fc68-market": [364, 91, 52],
  "fs68-comms-center": [429, 111, 72],
  "fw68-space-station": [422, 86, 76],
  "fc68-green-city": [423, 75, 58],
  "fc68-museum": [396, 58, 72],
  "fc68-emergency": [354, 112, 52],
  "wk-sunny-garden": [312, 25, 116],
  "w1-school-garden": [399, 12, 92],
  "fs35-robot-lab": [408, 20, 104],
};
const FACE_SOLVED = {
  "e1-build-tower": [345, 25, 120],
  "e1-melting-ice": [323, 9, 130],
  "e23-bridge-helper": [387, 39, 150],
  "e23-recycling-sort": [342, 19, 104],
  "e35-library-helper": [327, 67, 84],
  "e35-science-fair-repair": [322, 32, 118],
  "e68-historical-perspective": [391, 34, 104],
  "e68-journalist-factcheck": [356, 46, 112],
  "ek-lost-teddy": [332, 23, 130],
  "ek-rainy-boots": [332, 57, 124],
  "w23-reef-rescue": [392, 55, 84],
  "w35-neighborhood-garden": [415, 48, 52],
  "w35-ocean-station": [444, 164, 52],
  "w68-lunar-habitat": [403, 86, 62],
  "w68-sustainable-city": [373, 61, 92],
};

/** What the second painting shows, for the missions that have one. */
const SOLVED = {
  "ek-lost-teddy": ["Bear wears the red hat and cheers. The bench is empty.", "Oso lleva el gorro rojo y celebra. La banca está vacía."],
  "ek-rainy-boots": ["Frog jumps in a puddle with yellow boots on.", "Rana salta en un charco con sus botas amarillas."],
  "e1-build-tower": ["The big block is at the bottom. The tower stands straight and Sam smiles.", "El bloque grande está abajo. La torre está derecha y Sam sonríe."],
  "e23-bridge-helper": ["The paper is folded in zigzags. Three toy cars sit on the bridge.", "El papel está doblado en zigzag. Hay tres carritos sobre el puente."],
  "e1-melting-ice": ["Mia smiles at the sun and points to the puddle.", "Mia sonríe al sol y señala el charco."],
  "e23-recycling-sort": ["Nia drops the bottle in the yellow bin with the other bottles.", "Nia pone la botella en el bote amarillo con las otras botellas."],
  "e35-science-fair-repair": ["A bridge of paper triangles holds a stack of weights. Sam smiles.", "Un puente de triángulos de papel sostiene varias pesas. Sam sonríe."],
  "e35-library-helper": ["The display has a new card. Maya shows a family the butterflies.", "La vitrina tiene una tarjeta nueva. Maya muestra las mariposas a una familia."],
  "e68-journalist-factcheck": ["The rain has stopped. Jordan reads the changed story and smiles.", "Dejó de llover. Jordan lee la nota corregida y sonríe."],
  "e68-historical-perspective": ["The owner's pamphlet lies beside two worn diaries and a notebook. Elena smiles.", "El folleto del dueño está junto a dos diarios gastados y un cuaderno. Elena sonríe."],
  "w23-reef-rescue": ["The reef is full of color and fish. Buoys keep the boats away.", "El arrecife está lleno de color y peces. Unas boyas alejan los barcos."],
  "w35-ocean-station": ["The coral is bright again. The sensor buoy glows and marker buoys keep boats away.", "El coral vuelve a tener color. La boya con sensor brilla y otras boyas alejan los barcos."],
  "w35-neighborhood-garden": ["A garden grows in the sunny spot. A smooth path leads everyone in.", "Un jardín crece en el lugar soleado. Un camino liso deja entrar a todos."],
  "w68-sustainable-city": ["Rows of trees and rain gardens line a cool, busy street.", "Hileras de árboles y jardines de lluvia bordean una calle fresca y llena de gente."],
  "w68-lunar-habitat": ["Three domes covered in Moon soil stand on the sunny rim, with solar panels and a pipe to the ice.", "Tres cúpulas cubiertas de suelo lunar están en el borde soleado, con paneles solares y un tubo hasta el hielo."],
};

/** What each opening painting shows, in one short sentence. It never gives the answer to the mission away. */
const SCENE = {
  "ek-lost-teddy": ["Bear stands in the park and scratches his head. A red hat is on the bench.", "Oso está en el parque y se rasca la cabeza. Hay un gorro rojo en la banca."],
  "ek-rainy-boots": ["Frog stands at the door in the rain with sandals in hand. Yellow boots are on the step.", "Rana está en la puerta bajo la lluvia con sandalias en la mano. Hay botas amarillas en el escalón."],
  "e1-build-tower": ["Sam looks at a leaning tower. The biggest block is on top.", "Sam mira una torre inclinada. El bloque más grande está arriba."],
  "e23-bridge-helper": ["A flat sheet of paper sags between two stacks of books under one toy car.", "Una hoja plana se hunde entre dos montones de libros con un carrito encima."],
  "e1-melting-ice": ["Mia looks at a small puddle on a sunny step.", "Mia mira un charquito en un escalón soleado."],
  "e23-recycling-sort": ["Nia holds a plastic bottle over a blue bin full of paper. A yellow bin holds bottles.", "Nia sostiene una botella de plástico sobre un bote azul lleno de papel. Un bote amarillo tiene botellas."],
  "e35-science-fair-repair": ["Sam lays a flat sheet of paper across two stacks of books.", "Sam pone una hoja plana sobre dos montones de libros."],
  "e35-library-helper": ["Maya points to an empty card holder under a case of orange butterflies.", "Maya señala un portatarjetas vacío bajo una vitrina de mariposas anaranjadas."],
  "e68-journalist-factcheck": ["Jordan reads a page at a desk. Outside, rain falls on shops and a bike lane.", "Jordan lee una página en su escritorio. Afuera llueve sobre las tiendas y un carril para bicis."],
  "e68-historical-perspective": ["Elena reads an old pamphlet under a lamp. Behind her is a picture of a factory.", "Elena lee un folleto antiguo bajo una lámpara. Detrás hay un cuadro de una fábrica."],
  "w23-reef-rescue": ["A diver swims by a reef. Some coral is white. A boat's anchor chain hangs down.", "Una persona bucea junto a un arrecife. Parte del coral está blanco. Cuelga la cadena de un barco."],
  "w35-ocean-station": ["A round station sits on the sea floor beside pale coral. Two boats float above.", "Una estación redonda está en el fondo del mar junto a coral pálido. Arriba flotan dos barcos."],
  "w35-neighborhood-garden": ["Neighbors meet on an empty lot. One side is sunny, one is in shade, and there are steps in front.", "Vecinos se reúnen en un terreno vacío. Un lado tiene sol, el otro sombra, y hay escalones al frente."],
  "w68-sustainable-city": ["An engineer on a roof looks down at a wide, hot street with few trees.", "Una ingeniera en una azotea mira una calle ancha y calurosa con pocos árboles."],
  "w68-lunar-habitat": ["An astronaut stands by a dark crater with ice in it. The far rim is in sunlight.", "Un astronauta está junto a un cráter oscuro con hielo. El borde lejano tiene sol."],
  "sk-water-sun-plant": ["A little sprout in a smiling pot sits by a sunny window with a watering can.", "Un brote en una maceta sonriente está junto a una ventana soleada con una regadera."],
  "d35-time-capsule-story": ["Five students find a metal box under a big autumn tree at school.", "Cinco estudiantes encuentran una caja de metal bajo un gran árbol de otoño en la escuela."],
  "vk-hello-school": ["Lulu waves hello in a bright school hallway.", "Lulu saluda en un pasillo luminoso de la escuela."],
  "dk-sunny-picnic": ["Badger and Fox look up from their picnic as rain begins. Little Owl watches.", "Tejón y Zorro miran arriba en su pícnic cuando empieza a llover. Búho los mira."],
  "ck-class-pet": ["Ms. Kim shows an empty sunny corner of the classroom.", "La maestra Kim muestra un rincón vacío y soleado del salón."],
  "s1-sun-water-lab": ["Ivy looks up at a sunflower that droops over dry soil.", "Ivy mira un girasol caído sobre tierra seca."],
  "v1-animal-fact": ["Ranger Bo points to a turtle and a frog in a pond while children watch.", "El guía Bo señala una tortuga y una rana en un estanque mientras los niños miran."],
  "d1-lost-kite": ["A child runs up a windy hill after a kite.", "Un niño corre por una colina con viento detrás de una cometa."],
  "c1-playground-pick": ["Nurse Rosa thinks about a hot, empty playground with no shade.", "La enfermera Rosa piensa en un patio caluroso y vacío, sin sombra."],
  "s23-shade-playground": ["Coach Lee squints at a shiny, hot slide. Children sit by the wall.", "El entrenador Lee mira un tobogán brillante y caliente. Los niños están sentados junto a la pared."],
  "v23-school-guide": ["Amir stands in a hall with four open doors: garden, library, art room and gym.", "Amir está en una sala con cuatro puertas: jardín, biblioteca, arte y gimnasio."],
  "d23-garden-mystery": ["Detective Fern studies paw prints beside the strawberries. A furry tail shows at a hole in the fence.", "La detective Fern estudia huellas junto a las fresas. Se ve una cola peluda en un hueco de la cerca."],
  "c23-library-corner": ["Grandpa Luis looks over an empty, sunny patch of park.", "El abuelo Luis mira un espacio vacío y soleado del parque."],
  "dk-bubble-day": ["A child blows a giant bubble. Little Owl watches from a fence.", "Un niño hace una burbuja gigante. Búho mira desde una cerca."],
  "ck-walk-pick": ["Mr. Ray and three children stand where two paths split. One goes to a pond.", "El señor Ray y tres niños están donde se separan dos caminos. Uno va a un estanque."],
  "d1-sleepy-bear": ["A bear opens one eye in its cave. Outside, snow melts by a stream.", "Un oso abre un ojo en su cueva. Afuera la nieve se derrite junto a un arroyo."],
  "c1-read-aloud": ["Ms. Chen holds up a whale book and a robot book for children on a rug.", "La maestra Chen muestra un libro de una ballena y otro de un robot a niños en una alfombra."],
  "d23-new-friend": ["A new boy stands alone with his lunch box. A child with a ball looks at him.", "Un niño nuevo está solo con su lonchera. Otro niño con una pelota lo mira."],
  "c23-safe-way-school": ["Officer Ortiz stops the cars while children walk and bike across the street.", "La oficial Ortiz detiene los carros mientras los niños cruzan a pie y en bici."],
  "s35-plant-lab": ["Rosa holds a seedling by three trays: wilted plants, strong plants and tiny plants.", "Rosa sostiene una planta junto a tres bandejas: plantas marchitas, fuertes y muy pequeñas."],
  "s35-cool-playground": ["Principal Grant looks down at a playground that shimmers with heat. Two students wait at the gate.", "El director Grant mira un patio que brilla de calor. Dos estudiantes esperan en la puerta."],
  "v35-neighborhood-audio-guide": ["Mr. Sol holds a map on a street with a bakery, a mural and a fountain.", "El señor Sol tiene un mapa en una calle con panadería, mural y fuente."],
  "v35-weather-reporter": ["Dark storm clouds move toward a school. Mrs. Diaz looks up.", "Nubes oscuras de tormenta avanzan hacia una escuela. La señora Diaz mira arriba."],
  "d35-lost-compass": ["A hand holds a compass in a misty forest. Two hikers look for the path.", "Una mano sostiene una brújula en un bosque con niebla. Dos excursionistas buscan el camino."],
  "c35-vacant-lot-council": ["Ms. Ortiz leans on her porch and looks at an empty lot full of weeds.", "La señora Ortiz se apoya en su porche y mira un terreno vacío lleno de maleza."],
  "c35-school-cafeteria": ["Chef Marcus looks at a bin piled high with uneaten lunches.", "El chef Marcus mira un bote lleno de almuerzos sin comer."],
  "s68-wetland-ecosystem": ["Captain Reyna pulls an empty net into a boat. A heron stands in the reeds and a pipe drips far away.", "La capitana Reyna sube una red vacía a un bote. Hay una garza entre los juncos y un tubo gotea a lo lejos."],
  "s68-energy-tradeoffs": ["Treasurer Bell looks over a town with solar roofs, batteries and an old power plant.", "El tesorero Bell mira un pueblo con techos solares, baterías y una planta eléctrica antigua."],
  "v68-policy-pitch": ["A microphone waits in front of the school board. Ms. Okoye listens.", "Un micrófono espera frente a la junta escolar. La señora Okoye escucha."],
  "v68-science-explainer": ["Kofi sits on his steps with headphones. A dark, starry forest meets a glowing street.", "Kofi está en los escalones con audífonos. Un bosque oscuro y estrellado se junta con una calle iluminada."],
  "d68-two-perspectives": ["Two people look at the same new mural. One smiles. One crosses his arms.", "Dos personas miran el mismo mural nuevo. Una sonríe. La otra cruza los brazos."],
  "d68-documentary-script": ["A student films a grandmother and two children as they make dumplings.", "Un estudiante graba a una abuela y dos niños mientras hacen empanadillas."],
  "c68-research-supply-council": ["Captain Mori looks over crates, tools and diving gear beside a ship under storm clouds.", "El capitán Mori revisa cajas, herramientas y equipo de buceo junto a un barco bajo nubes de tormenta."],
  "d68b-blackout-night": ["Neighbors share food and music by candlelight during a storm. Someone watches from the stairs.", "Vecinos comparten comida y música a la luz de velas durante una tormenta. Alguien mira desde la escalera."],
  "d68b-wrong-stop": ["A girl on a night bus looks out at a street she does not know.", "Una chica en un autobús de noche mira una calle que no conoce."],
  "fw35-transit-hub": ["Pip the robot greets Grandma Rosa in a big station with stairs and an elevator.", "El robot Pip saluda a la abuela Rosa en una estación grande con escaleras y elevador."],
  "fs35-eco-station": ["Ms. Tran studies a jar of pond water. Cans and bags float nearby.", "La señora Tran estudia un frasco de agua del estanque. Cerca flotan latas y bolsas."],
  "fc35-market": ["Mr. Reyes shows an empty market stall. Water bottles and cut vegetables are on the table.", "El señor Reyes muestra un puesto vacío. En la mesa hay botellas de agua y verduras cortadas."],
  "fs35-comms-center": ["Two cousins talk by phone. One is in the night, one is in the morning, and a satellite joins them.", "Dos primos hablan por teléfono. Uno está de noche, otro de mañana, y un satélite los une."],
  "fw35-space-station": ["Commander Ade floats at a round window. A ship comes near the station above Earth.", "La persona al mando, Ade, flota junto a una ventana redonda. Una nave se acerca a la estación sobre la Tierra."],
  "fc35-green-city": ["Mayor Lin stands on a hot, cracked lot. People wait in the sun and one child sits under the only tree.", "La alcaldesa Lin está en un terreno caliente y agrietado. La gente espera al sol y una niña está bajo el único árbol."],
  "fc35-museum": ["Curator Sami studies an old clay pot that floats in a beam of light.", "El curador Sami estudia una vasija antigua que flota en un rayo de luz."],
  "fc35-emergency": ["Chief Morales holds a radio in heavy rain. Water rises around a school and its buses.", "La jefa Morales sostiene un radio bajo la lluvia. El agua sube alrededor de una escuela y sus autobuses."],
  "fw68-transit-hub": ["Dev, who uses a wheelchair, looks across a tall station. One tunnel is closed.", "Dev, que usa silla de ruedas, mira una estación alta. Un túnel está cerrado."],
  "fs68-robot-lab": ["Engineer Petrov checks a big robot arm. A red light glows on its open panel.", "La persona a cargo de ingeniería, Petrov, revisa un brazo robótico grande. Brilla una luz roja en su panel abierto."],
  "fs68-eco-station": ["Dr. Haddad lowers a sensor into a bay. Brown water flows in from the fields.", "El doctor Haddad baja un sensor a una bahía. Entra agua marrón desde los campos."],
  "fc68-market": ["Councilor Abebe stands by an empty stall, between a repair shop and a food truck.", "El concejal Abebe está junto a un puesto vacío, entre un taller y un camión de comida."],
  "fs68-comms-center": ["Officer Nguyen looks from a control room at a stormy city where signals reach many homes.", "El oficial Nguyen mira desde una sala de control una ciudad con tormenta donde las señales llegan a muchas casas."],
  "fw68-space-station": ["Director Osei watches a ship come close to a station on a giant screen.", "El director Osei mira en una pantalla gigante una nave que se acerca a una estación."],
  "fc68-green-city": ["Councilmember Diaz stands in boots on a flooded parking lot between old buildings.", "La concejal Diaz está con botas en un estacionamiento inundado entre edificios viejos."],
  "fc68-museum": ["Director Amari looks at a carved wooden paddle in a glass case below a river painting.", "La directora Amari mira un remo de madera tallada en una vitrina bajo un cuadro de un río."],
  "fc68-emergency": ["Commissioner Park stands on a hot evening street between a cool center and a van with water and fans.", "El comisionado Park está en una calle calurosa entre un centro fresco y una camioneta con agua y ventiladores."],
  "wk-sunny-garden": ["Pepita holds a tiny seed where the path splits: sunny flowers on one side, shade on the other.", "Pepita tiene una semillita donde se separa el camino: flores al sol de un lado, sombra del otro."],
  "w1-school-garden": ["Mateo pushes a wooden box on wheels. Children wait by a ramp and garden beds.", "Mateo empuja una caja de madera con ruedas. Unos niños esperan junto a una rampa y jardineras."],
  "fs35-robot-lab": ["Dr. Okafor cleans mud from a robot's hand. Crushed cans lie on the floor.", "La doctora Okafor limpia el lodo de la mano de un robot. Hay latas aplastadas en el piso."],
  "c68-heat-action-council": ["Six people around a table study three models: trees, a cool center and a bright roof.", "Seis personas alrededor de una mesa estudian tres maquetas: árboles, un centro fresco y un techo claro."],
};

export const missionHasArt = (id) => Object.hasOwn(SCENE, id);
export const missionHasSolvedArt = (id) => Object.hasOwn(SOLVED, id);
export const sceneSrc = (id, solved = false) => `${DIR}/${id}${solved && missionHasSolvedArt(id) ? "-after" : ""}.webp${V}`;
export const cardSrc = (id) => `${DIR}/${id}-card.webp${V}`;

/** What the painting shows, as [en, es]. */
export const sceneAlt = (id, solved = false) => (solved && SOLVED[id]) || SCENE[id] || ["", ""];

/** Which picture the listener's portrait comes from and which square of it: { src, box }, or null (the council has none). */
export function faceOf(id, solved = false) {
  if (SHARED_FACE[id]) return { src: `${DIR}/person-${SHARED_FACE[id]}-face.webp${V}`, box: null };
  const glad = solved && FACE_SOLVED[id];
  const box = glad || FACE[id];
  return box ? { src: sceneSrc(id, Boolean(glad)), box } : null;
}

/** The portrait: the painting, enlarged and moved so only the face shows in the round window. */
export function faceHTML(id, { mood = "curious", solved = false } = {}) {
  const f = faceOf(id, solved);
  if (!f) return "";
  const pct = (n) => `${Math.round(n * 1000) / 10}%`;
  const crop = f.box
    ? `inline-size:${pct(640 / f.box[2])};inset-inline-start:${pct(-f.box[0] / f.box[2])};inset-block-start:${pct(-f.box[1] / f.box[2])}`
    : "inline-size:100%;inset:0";
  return html`<span class="fl-char fl-char--painted" data-fl-char data-painted data-mood="${mood}" aria-hidden="true"
    ><span class="fl-face"><img src="${f.src}" style="${crop}" alt="" decoding="async" /></span
  ></span>`;
}

/** The painting for a card or cover. Decorative: the title and the invitation next to it carry the meaning. */
export const cardArtHTML = (id, { eager = false } = {}) =>
  html`<img class="fl-card-art fl-card-paint" src="${eager ? sceneSrc(id) : cardSrc(id)}" width="${eager ? 1280 : 560}" height="${eager ? 720 : 315}" alt="" decoding="async" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy"')} />`;

/** The opening picture of a mission, with its words. `I.S` picks the page language. */
export function sceneHTML(id, { I, solved = false } = {}) {
  if (!missionHasArt(id)) return "";
  return html`<img class="fl-scene-img" src="${sceneSrc(id, solved)}" width="1280" height="720" alt="${I.S(...sceneAlt(id, solved))}" decoding="async" fetchpriority="high" />`;
}

/** The same painting as a wide banner, for the listen-loop missions' first page. */
export const openingArtHTML = (I, id) => html`<div class="lp-opening">${sceneHTML(id, { I })}</div>`;
