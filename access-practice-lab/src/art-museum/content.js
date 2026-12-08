// Art Museum Tour content: per grade band, two gallery rooms of two artworks each, and five tasks per room
// (describe, notice, compare, opinion with evidence, tell the story). Every artwork is original art drawn for this
// tour (src/art-museum/art.js) in the manner of a real art movement; the museum cards describe the movement in our
// own words. Spanish is a draft that still needs native-speaker review.
import { art, p, tasks, UPPER_BANDS, w } from "./content-upper.js";

export const BANDS_CONTENT = {
  K: {
    welcome: p(
      "Walk into the museum with a grown-up. Look, point, and talk about the art.",
      "Entra al museo con una persona adulta. Mira, señala y habla del arte.",
    ),
    rooms: [
      {
        id: "colors-shapes",
        title: p("Colors and Shapes", "Colores y formas"),
        intro: p(
          "Artists play with bright colors and big shapes.",
          "Los artistas juegan con colores brillantes y formas grandes.",
        ),
        artworks: [
          art(
            "k-collage",
            p("Paper Garden", "Jardín de papel"),
            p("Cut-paper collage", "Collage de papel recortado"),
            p(
              "Big blocks of blue, yellow and red paper. A green leaf, a red star in a white circle, and a blue wave shape.",
              "Bloques grandes de papel azul, amarillo y rojo. Una hoja verde, una estrella roja en un círculo blanco y una forma azul de ola.",
            ),
            p(
              "Some artists cut shapes out of painted paper and glue them down. The shapes are flat and bright. This collage was made for our museum in that style.",
              "Algunos artistas recortan formas de papel pintado y las pegan. Las formas son planas y brillantes. Este collage se hizo para nuestro museo con ese estilo.",
            ),
            [
              w("blue", "azul", "🟦"),
              w("red", "rojo", "🟥"),
              w("star", "estrella", "⭐"),
              w("leaf", "hoja", "🍃"),
              w("circle", "círculo", "⚪"),
            ],
          ),
          art(
            "k-farm",
            p("Sunny Farm", "Granja soleada"),
            p("Folk art", "Arte popular"),
            p(
              "A red barn on green hills, a black and white cow, a yellow sun, and a row of flowers.",
              "Un granero rojo en colinas verdes, una vaca blanca y negra, un sol amarillo y una fila de flores.",
            ),
            p(
              "Folk artists often learn by doing, not in art school. They paint everyday life with flat colors and simple shapes. This farm was painted for our museum in that style.",
              "Muchos artistas populares aprenden practicando, no en una escuela de arte. Pintan la vida diaria con colores planos y formas simples. Esta granja se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("barn", "granero", "🏠"),
              w("cow", "vaca", "🐄"),
              w("sun", "sol", "☀️"),
              w("flower", "flor", "🌼"),
              w("hill", "colina", "⛰️"),
            ],
          ),
        ],
        tasks: tasks("colors-shapes", "k-collage", "k-farm", {
          describe: p(
            "What do you see in Paper Garden? Name a color and a shape.",
            "¿Qué ves en Jardín de papel? Nombra un color y una forma.",
          ),
          notice: p(
            "Look at Sunny Farm. What animal do you see?",
            "Mira Granja soleada. ¿Qué animal ves?",
          ),
          compare: p(
            "How are Paper Garden and Sunny Farm the same? How are they different?",
            "¿En qué se parecen Jardín de papel y Granja soleada? ¿En qué son diferentes?",
          ),
          opinion: p(
            "Which picture do you like more? Tell why.",
            "¿Qué cuadro te gusta más? Di por qué.",
          ),
          story: p(
            "Tell a story about the cow on the farm. What happens first? What happens next?",
            "Cuenta una historia de la vaca en la granja. ¿Qué pasa primero? ¿Qué pasa después?",
          ),
          storyArt: "k-farm",
        }),
      },
      {
        id: "animal-art",
        title: p("Animals in Art", "Animales en el arte"),
        intro: p(
          "People have made pictures of animals for a very long time.",
          "Las personas hacen dibujos de animales desde hace mucho tiempo.",
        ),
        artworks: [
          art(
            "k-cave",
            p("Rock Wall Animals", "Animales en la roca"),
            p("Cave painting", "Pintura rupestre"),
            p(
              "Brown animals painted on a tan rock wall: a horse, a deer with antlers, and two handprints.",
              "Animales cafés pintados en una pared de roca: un caballo, un venado con cuernos y dos huellas de manos.",
            ),
            p(
              "Thousands of years ago, people painted animals on cave walls with earth colors. Some left handprints. This rock wall was drawn for our museum in that style.",
              "Hace miles de años, las personas pintaban animales en las paredes de las cuevas con colores de tierra. Algunas dejaban huellas de sus manos. Esta pared se dibujó para nuestro museo con ese estilo.",
            ),
            [
              w("horse", "caballo", "🐎"),
              w("deer", "venado", "🦌"),
              w("hand", "mano", "✋"),
              w("rock", "roca", "🪨"),
              w("brown", "café", "🟫"),
            ],
          ),
          art(
            "k-mosaic",
            p("Tile Turtle", "Tortuga de azulejos"),
            p("Mosaic", "Mosaico"),
            p(
              "A green turtle made of many small square tiles, swimming in blue tile water.",
              "Una tortuga verde hecha de muchos azulejos cuadrados, nadando en agua de azulejos azules.",
            ),
            p(
              "A mosaic is a picture made of many small pieces of stone, glass or tile. Long ago, people put mosaics on floors and walls. This turtle was made for our museum in that style.",
              "Un mosaico es una imagen hecha con muchos pedacitos de piedra, vidrio o azulejo. Hace mucho tiempo se ponían mosaicos en pisos y paredes. Esta tortuga se hizo para nuestro museo con ese estilo.",
            ),
            [
              w("turtle", "tortuga", "🐢"),
              w("square", "cuadrado", "🟩"),
              w("water", "agua", "💧"),
              w("green", "verde", "🟢"),
              w("tile", "azulejo", "🔲"),
            ],
          ),
        ],
        tasks: tasks("animal-art", "k-cave", "k-mosaic", {
          describe: p(
            "What animals do you see on the rock wall?",
            "¿Qué animales ves en la pared de roca?",
          ),
          notice: p(
            "Look closely at Tile Turtle. What small shapes make the turtle?",
            "Mira de cerca Tortuga de azulejos. ¿Qué formas pequeñas forman la tortuga?",
          ),
          compare: p(
            "Both pictures show animals. What is different about how they were made?",
            "Los dos cuadros muestran animales. ¿Qué es diferente en cómo se hicieron?",
          ),
          opinion: p(
            "Which animal picture do you like more? Tell why.",
            "¿Qué cuadro de animales te gusta más? Di por qué.",
          ),
          story: p(
            "Tell a story about where the turtle swims. What happens first? Then what?",
            "Cuenta una historia de adónde nada la tortuga. ¿Qué pasa primero? ¿Y luego?",
          ),
          storyArt: "k-mosaic",
        }),
      },
    ],
  },
  1: {
    welcome: p(
      "Visit two galleries. Look closely, talk about the art, and share what you think.",
      "Visita dos galerías. Mira de cerca, habla del arte y comparte lo que piensas.",
    ),
    rooms: [
      {
        id: "seasons",
        title: p("Seasons in Art", "Las estaciones en el arte"),
        intro: p(
          "Artists show the weather and the seasons with color.",
          "Los artistas muestran el clima y las estaciones con colores.",
        ),
        artworks: [
          art(
            "g1-garden",
            p("Summer Pond", "Estanque de verano"),
            p("Impressionism", "Impresionismo"),
            p(
              "Soft dabs of green, pink and yellow make a garden with flowers around a blue pond.",
              "Toques suaves de verde, rosa y amarillo forman un jardín con flores alrededor de un estanque azul.",
            ),
            p(
              "Impressionist painters worked outside. They used quick, short brush marks to show light and color. This pond was painted for our museum in that style.",
              "Los pintores impresionistas trabajaban al aire libre. Usaban pinceladas cortas y rápidas para mostrar la luz y el color. Este estanque se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("pond", "estanque", "💧"),
              w("flowers", "flores", "🌸"),
              w("grass", "pasto", "🌱"),
              w("sky", "cielo", "☁️"),
              w("summer", "verano", "☀️"),
            ],
          ),
          art(
            "g1-winter",
            p("Snowy Village", "Pueblo nevado"),
            p("Folk art", "Arte popular"),
            p(
              "Four colorful houses in the snow at night. Smoke rises from chimneys. Three children skate on a frozen pond.",
              "Cuatro casas de colores en la nieve de noche. Sale humo de las chimeneas. Tres niños patinan en un estanque congelado.",
            ),
            p(
              "Folk artists paint the life of their town: houses, holidays and games. They use flat, clear colors. This village was painted for our museum in that style.",
              "Los artistas populares pintan la vida de su pueblo: casas, fiestas y juegos. Usan colores planos y claros. Este pueblo se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("snow", "nieve", "❄️"),
              w("house", "casa", "🏠"),
              w("skate", "patinar", "⛸️"),
              w("night", "noche", "🌙"),
              w("winter", "invierno", "⛄"),
            ],
          ),
        ],
        tasks: tasks("seasons", "g1-garden", "g1-winter", {
          describe: p(
            "Describe Summer Pond. What colors and things do you see?",
            "Describe Estanque de verano. ¿Qué colores y cosas ves?",
          ),
          notice: p(
            "Look closely at Snowy Village. What are the children doing?",
            "Mira de cerca Pueblo nevado. ¿Qué hacen los niños?",
          ),
          compare: p(
            "Compare the two seasons. How are the colors the same or different?",
            "Compara las dos estaciones. ¿En qué se parecen o se diferencian los colores?",
          ),
          opinion: p(
            "Which season would you like to visit in these paintings? Tell a reason from the picture.",
            "¿Qué estación te gustaría visitar en estos cuadros? Da una razón del cuadro.",
          ),
          story: p(
            "Tell what the children in Snowy Village do first, next and at the end of the day.",
            "Cuenta qué hacen los niños de Pueblo nevado primero, después y al final del día.",
          ),
          storyArt: "g1-winter",
        }),
      },
      {
        id: "patterns",
        title: p("Patterns and Dots", "Patrones y puntos"),
        intro: p(
          "Some art is made of patterns. Some is made of tiny dots.",
          "Algún arte está hecho de patrones. Otro está hecho de puntitos.",
        ),
        artworks: [
          art(
            "g1-quilt",
            p("Star Quilt", "Colcha de estrellas"),
            p("Quilt making", "Arte del acolchado"),
            p(
              "Twelve square blocks in red, blue, green and orange. Each block has triangles and a diamond in the middle, with dashed stitches.",
              "Doce bloques cuadrados rojos, azules, verdes y anaranjados. Cada bloque tiene triángulos y un rombo en el centro, con puntadas.",
            ),
            p(
              "Quilt makers sew pieces of cloth together into patterns. Families often made quilts together and passed them down. This quilt was designed for our museum.",
              "Quienes hacen colchas cosen pedazos de tela en patrones. Muchas familias hacían colchas juntas y las heredaban. Esta colcha se diseñó para nuestro museo.",
            ),
            [
              w("pattern", "patrón", "🔁"),
              w("triangle", "triángulo", "🔺"),
              w("square", "cuadrado", "🟥"),
              w("cloth", "tela", "🧵"),
              w("diamond", "rombo", "🔷"),
            ],
          ),
          art(
            "g1-dots",
            p("Dot Boat", "Barco de puntos"),
            p("Pointillism", "Puntillismo"),
            p(
              "A sailboat with a white sail on blue water, under an orange sun, all made of tiny dots.",
              "Un velero con vela blanca en agua azul, bajo un sol naranja, todo hecho de puntitos.",
            ),
            p(
              "Pointillist painters made pictures from thousands of small dots. Up close you see dots. From far away your eyes mix the colors. This boat was made for our museum in that style.",
              "Los pintores puntillistas hacían cuadros con miles de puntitos. De cerca ves puntos. De lejos tus ojos mezclan los colores. Este barco se hizo para nuestro museo con ese estilo.",
            ),
            [
              w("dots", "puntos", "🔵"),
              w("boat", "barco", "⛵"),
              w("sail", "vela", "⛵"),
              w("sun", "sol", "🌞"),
              w("water", "agua", "🌊"),
            ],
          ),
        ],
        tasks: tasks("patterns", "g1-quilt", "g1-dots", {
          describe: p(
            "Describe the pattern in Star Quilt. What shapes repeat?",
            "Describe el patrón de Colcha de estrellas. ¿Qué formas se repiten?",
          ),
          notice: p(
            "Look very closely at Dot Boat. What do you notice up close? What do you see from far away?",
            "Mira muy de cerca Barco de puntos. ¿Qué observas de cerca? ¿Qué ves de lejos?",
          ),
          compare: p(
            "Compare Star Quilt and Dot Boat. How do the artists use small pieces?",
            "Compara Colcha de estrellas y Barco de puntos. ¿Cómo usan los artistas piezas pequeñas?",
          ),
          opinion: p(
            "Which one was harder to make, do you think? Tell why.",
            "¿Cuál crees que fue más difícil de hacer? Di por qué.",
          ),
          story: p(
            "Tell a story about the boat. Where does it go first? Then what happens?",
            "Cuenta una historia del barco. ¿Adónde va primero? ¿Qué pasa luego?",
          ),
          storyArt: "g1-dots",
        }),
      },
    ],
  },
  "2-3": {
    welcome: p(
      "Tour two galleries. Describe what you see, notice details, and back up your ideas with the art.",
      "Recorre dos galerías. Describe lo que ves, observa detalles y apoya tus ideas con el arte.",
    ),
    rooms: [
      {
        id: "places",
        title: p("Places Seen New", "Lugares vistos de otra manera"),
        intro: p(
          "Two artists show the world in surprising ways.",
          "Dos artistas muestran el mundo de formas sorprendentes.",
        ),
        artworks: [
          art(
            "g23-wave",
            p("Wave and Small Boat", "Ola y bote pequeño"),
            p("Japanese woodblock print style", "Estilo de grabado japonés en madera"),
            p(
              "A huge dark blue wave curls over a small boat. White foam tips the wave. A small mountain sits far behind.",
              "Una ola enorme azul oscuro se curva sobre un bote pequeño. La espuma blanca cubre la punta de la ola. Una montaña pequeña está muy atrás.",
            ),
            p(
              "In Japan, artists carved pictures into wood blocks, rolled ink on them and pressed them onto paper. One carving could print many copies. This wave was drawn for our museum in that style.",
              "En Japón, los artistas tallaban imágenes en bloques de madera, les ponían tinta y las presionaban sobre papel. Una talla podía imprimir muchas copias. Esta ola se dibujó para nuestro museo con ese estilo.",
            ),
            [
              w("wave", "ola", "🌊"),
              w("foam", "espuma", "🫧"),
              w("mountain", "montaña", "🗻"),
              w("boat", "bote", "🚣"),
              w("curl", "curvarse", "🌀"),
            ],
          ),
          art(
            "g23-cubist",
            p("City in Pieces", "Ciudad en pedazos"),
            p("Cubism", "Cubismo"),
            p(
              "Tall brown and gray buildings broken into sharp, overlapping shapes, with small dark windows and a pale yellow sun.",
              "Edificios altos cafés y grises divididos en formas puntiagudas que se superponen, con ventanas oscuras y un sol amarillo pálido.",
            ),
            p(
              "Cubist artists showed a thing from many sides at once, so it looks broken into pieces. They used plain colors like brown and gray. This city was painted for our museum in that style.",
              "Los artistas cubistas mostraban algo desde muchos lados a la vez, por eso parece dividido en pedazos. Usaban colores sencillos como café y gris. Esta ciudad se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("building", "edificio", "🏢"),
              w("window", "ventana", "🪟"),
              w("angle", "ángulo", "📐"),
              w("overlap", "superponer", "🔳"),
              w("city", "ciudad", "🏙️"),
            ],
          ),
        ],
        tasks: tasks("places", "g23-wave", "g23-cubist", {
          describe: p(
            "Describe Wave and Small Boat. What is in the front, and what is in the back?",
            "Describe Ola y bote pequeño. ¿Qué hay adelante y qué hay atrás?",
          ),
          notice: p(
            "Look closely at City in Pieces. What details show it is a city? What do you wonder?",
            "Mira de cerca Ciudad en pedazos. ¿Qué detalles muestran que es una ciudad? ¿Qué te preguntas?",
          ),
          compare: p(
            "Compare how the two artists use lines and shapes. Which one feels calmer?",
            "Compara cómo los dos artistas usan líneas y formas. ¿Cuál se siente más tranquila?",
          ),
          opinion: p(
            "Which place would you rather visit, the sea or the city? Use a detail from the art as evidence.",
            "¿Qué lugar preferirías visitar, el mar o la ciudad? Usa un detalle del arte como evidencia.",
          ),
          story: p(
            "Tell the story of the people in the boat. What happened before the wave? What happens next?",
            "Cuenta la historia de las personas del bote. ¿Qué pasó antes de la ola? ¿Qué pasa después?",
          ),
        }),
      },
      {
        id: "work",
        title: p("People at Work", "Personas trabajando"),
        intro: p(
          "Art can honor the people who build and grow things.",
          "El arte puede honrar a quienes construyen y cultivan.",
        ),
        artworks: [
          art(
            "g23-harvest",
            p("Corn Harvest", "Cosecha de maíz"),
            p("Mural painting", "Pintura mural"),
            p(
              "Three farmworkers in red, blue and green pick yellow corn under a big orange sun. Each has a basket.",
              "Tres trabajadores del campo con ropa roja, azul y verde recogen maíz amarillo bajo un gran sol naranja. Cada uno tiene una canasta.",
            ),
            p(
              "Mural painters make giant pictures on walls so a whole community can see them. Many murals show workers and families with bold outlines. This mural was painted for our museum in that style.",
              "Los muralistas hacen cuadros gigantes en paredes para que toda la comunidad los vea. Muchos murales muestran trabajadores y familias con contornos marcados. Este mural se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("farmworker", "trabajador del campo", "🧑‍🌾"),
              w("corn", "maíz", "🌽"),
              w("basket", "canasta", "🧺"),
              w("harvest", "cosecha", "🌾"),
              w("field", "campo", "🟩"),
            ],
          ),
          art(
            "g23-castle",
            p("Building the Castle", "Construyendo el castillo"),
            p("Medieval manuscript painting", "Pintura de manuscrito medieval"),
            p(
              "A gold-framed page. A big blue letter A in the corner. Workers carry stones and climb a ladder to build a gray castle.",
              "Una página con marco dorado. Una gran letra A azul en la esquina. Trabajadores cargan piedras y suben una escalera para construir un castillo gris.",
            ),
            p(
              "Long ago, before printing machines, books were written and painted by hand. Painters added gold borders and fancy first letters. This page was made for our museum in that style.",
              "Hace mucho tiempo, antes de las imprentas, los libros se escribían y pintaban a mano. Los pintores agregaban bordes dorados y letras iniciales decoradas. Esta página se hizo para nuestro museo con ese estilo.",
            ),
            [
              w("castle", "castillo", "🏰"),
              w("ladder", "escalera", "🪜"),
              w("stone", "piedra", "🪨"),
              w("border", "borde", "🖼️"),
              w("worker", "trabajador", "👷"),
            ],
          ),
        ],
        tasks: tasks("work", "g23-harvest", "g23-castle", {
          describe: p(
            "Describe the workers in Corn Harvest. What are they wearing and doing?",
            "Describe a los trabajadores de Cosecha de maíz. ¿Qué llevan puesto y qué hacen?",
          ),
          notice: p(
            "Look closely at Building the Castle. What clues show the castle is not finished?",
            "Mira de cerca Construyendo el castillo. ¿Qué pistas muestran que el castillo no está terminado?",
          ),
          compare: p(
            "Both artworks show people working. How is the work different?",
            "Las dos obras muestran personas trabajando. ¿En qué es diferente el trabajo?",
          ),
          opinion: p(
            "Which job looks harder? Give a reason and point to evidence in the art.",
            "¿Qué trabajo parece más difícil? Da una razón y señala evidencia en el arte.",
          ),
          story: p(
            "Tell the story of one day building the castle, from morning to night.",
            "Cuenta la historia de un día construyendo el castillo, de la mañana a la noche.",
          ),
          storyArt: "g23-castle",
        }),
      },
    ],
  },
  ...UPPER_BANDS,
};
