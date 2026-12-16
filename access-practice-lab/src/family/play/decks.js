// Card decks for the family games (/family-start, "Play together"). Everyday words and situations, English first with
// Spanish beside it. A card is [picture, English, Spanish]. Nothing here is scored or linked to a test.
// "young" decks serve K to grade 3, "older" decks serve grades 4 to 8.
import { DRAW_WORDS } from "./draw-words.js";

const card = ([pic, en, es, ...more]) => ({ pic, en, es, more });

/** Guess my picture: nine pictures on a board, and questions that help rule some out. */
export const BOARDS = [
  {
    id: "food",
    name: ["Food", "Comida"],
    cards: [
      ["🍎", "apple", "manzana"],
      ["🥕", "carrot", "zanahoria"],
      ["🍞", "bread", "pan"],
      ["🥛", "milk", "leche"],
      ["🍌", "banana", "plátano"],
      ["🧀", "cheese", "queso"],
      ["🍲", "soup", "sopa"],
      ["🌽", "corn", "maíz"],
      ["🍓", "strawberry", "fresa"],
    ],
    ask: [
      ["Is it sweet?", "¿Es dulce?"],
      ["Is it yellow?", "¿Es de color amarillo?"],
      ["Can you drink it?", "¿Se puede beber?"],
      ["Does it grow on a farm?", "¿Crece en una granja?"],
    ],
  },
  {
    id: "animals",
    name: ["Animals", "Animales"],
    cards: [
      ["🐶", "dog", "perro"],
      ["🐱", "cat", "gato"],
      ["🐟", "fish", "pez"],
      ["🐦", "bird", "pájaro"],
      ["🐘", "elephant", "elefante"],
      ["🐝", "bee", "abeja"],
      ["🐢", "turtle", "tortuga"],
      ["🐴", "horse", "caballo"],
      ["🐸", "frog", "rana"],
    ],
    ask: [
      ["Can it fly?", "¿Puede volar?"],
      ["Does it have four legs?", "¿Tiene cuatro patas?"],
      ["Is it bigger than a person?", "¿Es más grande que una persona?"],
      ["Can it live in water?", "¿Puede vivir en el agua?"],
    ],
  },
  {
    id: "clothes",
    name: ["Things we wear", "Cosas que nos ponemos"],
    cards: [
      ["🧢", "cap", "gorra"],
      ["🧦", "socks", "calcetines"],
      ["🧤", "gloves", "guantes"],
      ["🧥", "coat", "abrigo"],
      ["👟", "sneakers", "tenis"],
      ["👗", "dress", "vestido"],
      ["👖", "jeans", "pantalones de mezclilla"],
      ["🧣", "scarf", "bufanda"],
      ["🥾", "boots", "botas"],
    ],
    ask: [
      ["Do you wear it on your feet?", "¿Se pone en los pies?"],
      ["Do you wear it when it is cold?", "¿Se usa cuando hace frío?"],
      ["Are there two of them?", "¿Vienen en pareja?"],
      ["Do you wear it on your head?", "¿Se pone en la cabeza?"],
    ],
  },
  {
    id: "places",
    name: ["Places in town", "Lugares de la ciudad"],
    cards: [
      ["🏫", "school", "escuela"],
      ["🏥", "hospital", "hospital"],
      ["🛒", "grocery store", "supermercado"],
      ["🏦", "bank", "banco"],
      ["🛝", "playground", "parque infantil"],
      ["🏠", "house", "casa"],
      ["🚉", "train station", "estación de tren"],
      ["🎬", "movie theater", "cine"],
      ["🏖️", "beach", "playa"],
    ],
    ask: [
      ["Do you go there to have fun?", "¿Vas allí para divertirte?"],
      ["Is it outside?", "¿Está al aire libre?"],
      ["Do people work there?", "¿Trabaja gente allí?"],
      ["Have we been there this week?", "¿Fuimos allí esta semana?"],
    ],
  },
].map((b) => ({ ...b, cards: b.cards.map(card) }));

/** Act it out. Extra text is the full sentence to say once the family has guessed. */
export const ACTIONS = {
  young: [
    ["🪥", "brushing your teeth", "cepillarte los dientes", "You are brushing your teeth.", "Te estás cepillando los dientes."],
    ["🚲", "riding a bike", "montar en bicicleta", "You are riding a bike.", "Estás montando en bicicleta."],
    ["🍕", "eating hot pizza", "comer pizza caliente", "You are eating hot pizza.", "Estás comiendo pizza caliente."],
    ["☔", "walking in the rain", "caminar bajo la lluvia", "You are walking in the rain.", "Estás caminando bajo la lluvia."],
    ["🎂", "blowing out candles", "soplar las velas", "You are blowing out candles.", "Estás soplando las velas."],
    ["🐘", "walking like an elephant", "caminar como un elefante", "You are walking like an elephant.", "Estás caminando como un elefante."],
    ["⚽", "kicking a ball", "patear una pelota", "You are kicking a ball.", "Estás pateando una pelota."],
    ["😴", "falling asleep", "dormirte", "You are falling asleep.", "Te estás durmiendo."],
    ["🎸", "playing the guitar", "tocar la guitarra", "You are playing the guitar.", "Estás tocando la guitarra."],
    ["🧹", "sweeping the floor", "barrer el piso", "You are sweeping the floor.", "Estás barriendo el piso."],
  ],
  older: [
    ["🚌", "running for the bus", "correr para alcanzar el autobús", "You were late, so you ran for the bus.", "Ibas tarde, así que corriste para alcanzar el autobús."],
    ["🔑", "looking for lost keys", "buscar unas llaves perdidas", "You looked everywhere because you lost your keys.", "Buscaste por todas partes porque perdiste las llaves."],
    ["🎁", "opening a gift you do not like", "abrir un regalo que no te gusta", "You smiled, but you did not like the gift.", "Sonreíste, pero no te gustó el regalo."],
    ["🤫", "sneaking past a sleeping dog", "pasar sin despertar a un perro", "You moved slowly so the dog would not wake up.", "Te moviste despacio para que el perro no se despertara."],
    ["🍜", "cooking something that burns", "cocinar algo que se quema", "You forgot the food, and it started to burn.", "Olvidaste la comida y empezó a quemarse."],
    ["🎤", "singing to a big crowd", "cantar ante mucha gente", "You were nervous, but you sang to a big crowd.", "Tenías nervios, pero cantaste ante mucha gente."],
    ["🧊", "walking on ice", "caminar sobre hielo", "You walked carefully because the ice was slippery.", "Caminaste con cuidado porque el hielo estaba resbaloso."],
    ["🕷️", "finding a spider in your shoe", "encontrar una araña en tu zapato", "You jumped when you saw a spider in your shoe.", "Saltaste cuando viste una araña en tu zapato."],
    ["🛋️", "carrying a heavy couch upstairs", "subir un sofá pesado por la escalera", "The couch was so heavy that you had to stop.", "El sofá pesaba tanto que tuviste que parar."],
    ["📸", "taking a photo of a lion", "tomarle una foto a un león", "You took the photo before the lion saw you.", "Tomaste la foto antes de que el león te viera."],
  ],
};
for (const k of Object.keys(ACTIONS)) ACTIONS[k] = ACTIONS[k].map(card);

/** Which would you pick? Two choices each. */
export const CHOICES = {
  young: [
    [["🦸", "fly like a bird", "volar como un pájaro"], ["🐠", "swim like a fish", "nadar como un pez"]],
    [["🍦", "ice cream for breakfast", "helado para el desayuno"], ["🥞", "pancakes for dinner", "panqueques para la cena"]],
    [["🏕️", "sleep in a tent", "dormir en una carpa"], ["🏰", "sleep in a castle", "dormir en un castillo"]],
    [["🦖", "a pet dinosaur", "un dinosaurio de mascota"], ["🤖", "a robot friend", "un amigo robot"]],
    [["❄️", "a snowy day", "un día de nieve"], ["☀️", "a sunny day", "un día de sol"]],
    [["🎨", "paint a wall", "pintar una pared"], ["🧱", "build a tower", "construir una torre"]],
    [["🐒", "jump like a monkey", "saltar como un mono"], ["🦁", "roar like a lion", "rugir como un león"]],
    [["🛝", "go to the playground", "ir al parque infantil"], ["🎬", "watch a movie", "ver una película"]],
  ],
  older: [
    [["⏪", "visit the past", "visitar el pasado"], ["⏩", "visit the future", "visitar el futuro"]],
    [["🧠", "read minds for a day", "leer la mente por un día"], ["🫥", "be invisible for a day", "ser invisible por un día"]],
    [["🏙️", "live in a big city", "vivir en una ciudad grande"], ["🌾", "live on a quiet farm", "vivir en una granja tranquila"]],
    [["🎮", "design a video game", "diseñar un videojuego"], ["🎥", "direct a movie", "dirigir una película"]],
    [["🗣️", "speak every language", "hablar todos los idiomas"], ["🎻", "play every instrument", "tocar todos los instrumentos"]],
    [["🚀", "spend a week in space", "pasar una semana en el espacio"], ["🌊", "spend a week under the sea", "pasar una semana bajo el mar"]],
    [["📵", "a week with no phone", "una semana sin teléfono"], ["🍭", "a month with no sweets", "un mes sin dulces"]],
    [["👩‍🍳", "cook dinner for everyone", "cocinar la cena para todos"], ["🧽", "wash all the dishes", "lavar todos los platos"]],
  ],
};
for (const k of Object.keys(CHOICES)) CHOICES[k] = CHOICES[k].map((two) => two.map(card));

/** Silly story: one character, one place, one surprise. */
export const STORY = {
  who: [
    ["👵", "a fast grandmother", "una abuela veloz"],
    ["🐱", "a hungry cat", "un gato con hambre"],
    ["🤖", "a shy robot", "un robot tímido"],
    ["🧑‍🚀", "a lost astronaut", "un astronauta perdido"],
    ["🐉", "a tiny dragon", "un dragón chiquito"],
    ["🧑‍🍳", "a sleepy cook", "un cocinero con sueño"],
  ],
  where: [
    ["🏫", "at our school", "en nuestra escuela"],
    ["🚌", "on the bus", "en el autobús"],
    ["🌋", "near a volcano", "cerca de un volcán"],
    ["🛒", "in the grocery store", "en el supermercado"],
    ["🏝️", "on an island", "en una isla"],
    ["🌙", "on the moon", "en la luna"],
  ],
  what: [
    ["🎈", "found a giant balloon", "encontró un globo gigante"],
    ["🔑", "lost a magic key", "perdió una llave mágica"],
    ["🍲", "spilled all the soup", "derramó toda la sopa"],
    ["🎺", "heard a strange sound", "oyó un sonido extraño"],
    ["📦", "opened a moving box", "abrió una caja que se movía"],
    ["🐧", "met a talking penguin", "conoció a un pingüino que hablaba"],
  ],
};
for (const k of Object.keys(STORY)) STORY[k] = STORY[k].map(card);

/** The story is told in four turns; the family takes them one at a time. */
export const STORY_LINES = {
  young: [
    ["One day, ___.", "Un día, ___."],
    ["Then ___.", "Luego ___."],
    ["Oh no! ___.", "¡Ay, no! ___."],
    ["In the end, ___.", "Al final, ___."],
  ],
  older: [
    ["It all started when ___.", "Todo empezó cuando ___."],
    ["At first ___, but then ___.", "Al principio ___, pero luego ___."],
    ["Nobody expected that ___ because ___.", "Nadie esperaba que ___ porque ___."],
    ["In the end, ___, so ___.", "Al final, ___, así que ___."],
  ],
};

/** Every picture a family can collect, so a saved shelf never shows anything else. */
export const PICTURES = new Set([
  ...BOARDS.flatMap((b) => b.cards),
  ...Object.values(ACTIONS).flat(),
  ...Object.values(CHOICES).flat(2),
  ...Object.values(STORY).flat(),
  ...Object.values(DRAW_WORDS).flat(),
].map((c) => c.pic));

export const deckFor = (grade) => (["3-5", "4-5", "6-8"].includes(grade) ? "older" : "young");
