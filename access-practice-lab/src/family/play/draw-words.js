// Words for "Draw and guess". Each: picture, English and Spanish with the article, the kind of thing it is (the first
// clue), and three simple drawing steps for a person who says "I cannot draw". Steps never go to the guesser.
const w = ([pic, en, es, kind, steps]) => ({ pic, en, es, kind, steps });
const NATURE = ["something in nature", "algo de la naturaleza"];
const ANIMAL = ["an animal", "un animal"];
const FOOD = ["something to eat", "algo de comer"];
const PLACE = ["a place", "un lugar"];
const GO = ["a way to travel", "una forma de viajar"];
const THING = ["something people use", "algo que usa la gente"];
const STORY = ["something from stories", "algo de los cuentos"];

export const DRAW_WORDS = {
  easy: [
    ["☀️", "the sun", "el sol", NATURE, [["Draw a circle.", "Dibuja un círculo."], ["Add lines all around it.", "Agrega líneas alrededor."], ["Draw a smile.", "Dibuja una sonrisa."]]],
    ["🏠", "a house", "una casa", PLACE, [["Draw a square.", "Dibuja un cuadrado."], ["Put a triangle on top.", "Pon un triángulo arriba."], ["Add a door and a window.", "Agrega una puerta y una ventana."]]],
    ["🐟", "a fish", "un pez", ANIMAL, [["Draw an oval.", "Dibuja un óvalo."], ["Add a triangle for the tail.", "Agrega un triángulo para la cola."], ["Draw an eye and bubbles.", "Dibuja un ojo y burbujas."]]],
    ["🌳", "a tree", "un árbol", NATURE, [["Draw two lines for the trunk.", "Dibuja dos líneas para el tronco."], ["Draw a cloud shape on top.", "Dibuja una forma de nube arriba."], ["Add some apples.", "Agrega unas manzanas."]]],
    ["🐱", "a cat", "un gato", ANIMAL, [["Draw a circle for the head.", "Dibuja un círculo para la cabeza."], ["Add two triangle ears.", "Agrega dos orejas en triángulo."], ["Draw eyes and whiskers.", "Dibuja los ojos y los bigotes."]]],
    ["🚗", "a car", "un carro", GO, [["Draw a long rectangle.", "Dibuja un rectángulo largo."], ["Add a smaller box on top.", "Agrega una caja más pequeña arriba."], ["Draw two wheels.", "Dibuja dos ruedas."]]],
    ["🌸", "a flower", "una flor", NATURE, [["Draw a small circle.", "Dibuja un círculo pequeño."], ["Add petals around it.", "Agrega pétalos alrededor."], ["Draw a stem and a leaf.", "Dibuja un tallo y una hoja."]]],
    ["☂️", "an umbrella", "un paraguas", THING, [["Draw half a circle.", "Dibuja medio círculo."], ["Add a long line down.", "Agrega una línea larga hacia abajo."], ["Curve the end like a J.", "Curva la punta como una J."]]],
    ["🍕", "a pizza", "una pizza", FOOD, [["Draw a big triangle.", "Dibuja un triángulo grande."], ["Draw a thick crust at the top.", "Dibuja un borde grueso arriba."], ["Add small circles.", "Agrega círculos pequeños."]]],
    ["⛄", "a snowman", "un muñeco de nieve", NATURE, [["Draw a big circle.", "Dibuja un círculo grande."], ["Put a smaller circle on top.", "Pon un círculo más pequeño arriba."], ["Add a hat and a nose.", "Agrega un sombrero y una nariz."]]],
    ["⛵", "a boat", "un barco", GO, [["Draw half a circle, flat side up.", "Dibuja medio círculo con el lado plano arriba."], ["Add a tall line.", "Agrega una línea alta."], ["Draw a triangle sail and waves.", "Dibuja una vela en triángulo y olas."]]],
    ["🍦", "an ice cream cone", "un cono de helado", FOOD, [["Draw a triangle, point down.", "Dibuja un triángulo con la punta hacia abajo."], ["Put a round scoop on top.", "Pon una bola redonda arriba."], ["Add sprinkles.", "Agrega chispas de colores."]]],
  ],
  hard: [
    ["🌋", "a volcano", "un volcán", NATURE, [["Draw a mountain with a flat top.", "Dibuja una montaña con la cima plana."], ["Add lava running down.", "Agrega lava que baja."], ["Draw smoke above it.", "Dibuja humo encima."]]],
    ["🤖", "a robot", "un robot", THING, [["Draw a square head.", "Dibuja una cabeza cuadrada."], ["Add a bigger square body.", "Agrega un cuerpo cuadrado más grande."], ["Add buttons and an antenna.", "Agrega botones y una antena."]]],
    ["🚦", "a traffic light", "un semáforo", THING, [["Draw a tall rectangle.", "Dibuja un rectángulo alto."], ["Draw three circles inside.", "Dibuja tres círculos adentro."], ["Color them red, yellow and green.", "Píntalos de rojo, amarillo y verde."]]],
    ["🎈", "a birthday party", "una fiesta de cumpleaños", ["an event", "un evento"], [["Draw a cake.", "Dibuja un pastel."], ["Add candles on top.", "Agrega velas arriba."], ["Draw balloons and people.", "Dibuja globos y personas."]]],
    ["🕸️", "a spider web", "una telaraña", NATURE, [["Draw a big X and a plus sign together.", "Dibuja una X grande y un signo de más juntos."], ["Connect the lines in rings.", "Une las líneas en anillos."], ["Add a small spider.", "Agrega una araña pequeña."]]],
    ["🗺️", "a treasure map", "un mapa del tesoro", STORY, [["Draw a piece of old paper.", "Dibuja un papel viejo."], ["Add a dotted path.", "Agrega un camino de puntos."], ["Put a big X at the end.", "Pon una X grande al final."]]],
    ["🎸", "a guitar", "una guitarra", THING, [["Draw a shape like the number 8.", "Dibuja una forma como el número 8."], ["Add a long neck.", "Agrega un mástil largo."], ["Draw a hole and strings.", "Dibuja un agujero y las cuerdas."]]],
    ["🏕️", "a campsite", "un campamento", PLACE, [["Draw a triangle tent.", "Dibuja una carpa en triángulo."], ["Add a small fire.", "Agrega una fogata pequeña."], ["Draw the moon and trees.", "Dibuja la luna y árboles."]]],
    ["🐉", "a dragon", "un dragón", STORY, [["Draw a long curvy body.", "Dibuja un cuerpo largo y curvo."], ["Add wings.", "Agrega alas."], ["Draw fire from its mouth.", "Dibuja fuego que sale de la boca."]]],
    ["🌉", "a bridge", "un puente", PLACE, [["Draw a long flat line.", "Dibuja una línea larga y plana."], ["Add two towers.", "Agrega dos torres."], ["Draw water under it.", "Dibuja agua debajo."]]],
    ["🚀", "a rocket", "un cohete", GO, [["Draw a tall oval with a point.", "Dibuja un óvalo alto con punta."], ["Add fins and a window.", "Agrega aletas y una ventana."], ["Draw flames at the bottom.", "Dibuja llamas abajo."]]],
    ["🏰", "a castle", "un castillo", STORY, [["Draw a wide wall.", "Dibuja un muro ancho."], ["Add a tower on each side.", "Agrega una torre a cada lado."], ["Draw a gate and flags.", "Dibuja un portón y banderas."]]],
  ],
};
for (const k of Object.keys(DRAW_WORDS)) DRAW_WORDS[k] = DRAW_WORDS[k].map(w);

/** "a snowman" → "s _ _ _ _ _ _": the first letter and one blank per letter, words kept apart. */
export function letterHint(en) {
  const [first, ...rest] = en.replace(/^(an?|the) /, "").split(" ");
  const blanks = (s, from) => [...s].map((ch, i) => (i < from ? ch : "_")).join(" ");
  return [blanks(first, 1), ...rest.map((r) => blanks(r, 0))].join("   ");
}
