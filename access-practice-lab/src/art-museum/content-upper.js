// Art Museum Tour content for Grades 3–5 and 6–8 (see content.js for the rules every band follows), and the small
// builders every content file uses.
// Spanish is a draft that still needs native-speaker review.
import { ART } from "./art.js";

export const p = (en, es) => ({ en, es });
export const w = (en, es, pic) => ({ en, es, pic });
export const art = (id, title, movement, alt, card, vocab) => ({ id, draw: ART[id], title, movement, alt, card, vocab });
/** The five tasks of one room. Describe uses artwork a, notice uses b, compare and opinion use both. */
export const tasks = (room, a, b, q) => [
  { id: `${room}-describe`, kind: "describe", art: [a], question: q.describe },
  { id: `${room}-notice`, kind: "notice", art: [b], question: q.notice },
  { id: `${room}-compare`, kind: "compare", art: [a, b], question: q.compare },
  { id: `${room}-opinion`, kind: "opinion", art: [a, b], question: q.opinion },
  { id: `${room}-story`, kind: "story", art: [q.storyArt || a], question: q.story },
];

export const UPPER_BANDS = {
  "3-5": {
    welcome: p(
      "Tour two galleries. Analyze how artists use light, motion and symbols, and support every claim with evidence from the art.",
      "Recorre dos galerías. Analiza cómo los artistas usan la luz, el movimiento y los símbolos, y apoya cada afirmación con evidencia del arte.",
    ),
    rooms: [
      {
        id: "light-motion",
        title: p("Light and Motion", "Luz y movimiento"),
        intro: p(
          "How can a still picture show light changing or something speeding by?",
          "¿Cómo puede una imagen quieta mostrar la luz que cambia o algo que pasa a toda velocidad?",
        ),
        artworks: [
          art(
            "g35-harbor",
            p("Harbor at Sunset", "Puerto al atardecer"),
            p("Impressionism", "Impresionismo"),
            p(
              "An orange and pink sky over a dark blue harbor. Short brushstrokes of color float on the water, and three dark sailboats sit in the foreground. A pale sun reflects in a bright path.",
              "Un cielo naranja y rosa sobre un puerto azul oscuro. Pinceladas cortas de color flotan en el agua y tres veleros oscuros están en el primer plano. Un sol pálido se refleja en un camino brillante.",
            ),
            p(
              "Impressionist painters tried to catch one moment of light before it changed. They painted fast, outdoors, with broken strokes instead of smooth color. This harbor was painted for our museum in that style.",
              "Los pintores impresionistas intentaban captar un momento de luz antes de que cambiara. Pintaban rápido, al aire libre, con pinceladas sueltas en lugar de color liso. Este puerto se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("reflection", "reflejo", "🪞"),
              w("sunset", "atardecer", "🌅"),
              w("brushstroke", "pincelada", "🖌️"),
              w("harbor", "puerto", "⚓"),
              w("foreground", "primer plano", "🔍"),
            ],
          ),
          art(
            "g35-train",
            p("Speed", "Velocidad"),
            p("Futurism", "Futurismo"),
            p(
              "A red train repeated four times, faded to bright, rushes right across a dark night. Yellow lines streak behind it and the background is cut into diagonal stripes.",
              "Un tren rojo repetido cuatro veces, de pálido a brillante, corre hacia la derecha en una noche oscura. Líneas amarillas se estiran detrás y el fondo está cortado en franjas diagonales.",
            ),
            p(
              "Futurist artists in the early 1900s were excited by machines and speed. They repeated shapes and used slanted lines to make a picture feel like it is moving. This train was drawn for our museum in that style.",
              "Los artistas futuristas de principios del siglo XX se emocionaban con las máquinas y la velocidad. Repetían formas y usaban líneas inclinadas para que la imagen pareciera moverse. Este tren se dibujó para nuestro museo con ese estilo.",
            ),
            [
              w("diagonal", "diagonal", "↗️"),
              w("repeat", "repetir", "🔁"),
              w("motion", "movimiento", "💨"),
              w("streak", "estela", "➖"),
              w("machine", "máquina", "⚙️"),
            ],
          ),
        ],
        tasks: tasks("light-motion", "g35-harbor", "g35-train", {
          describe: p(
            "Describe how the artist shows light in Harbor at Sunset. What is in the foreground and the background?",
            "Describe cómo el artista muestra la luz en Puerto al atardecer. ¿Qué hay en el primer plano y en el fondo?",
          ),
          notice: p(
            "Look closely at Speed. Which details make the train look like it is moving, and what does each one show?",
            "Mira de cerca Velocidad. ¿Qué detalles hacen que el tren parezca moverse y qué muestra cada uno?",
          ),
          compare: p(
            "Compare how each artist shows change: changing light in one, changing position in the other.",
            "Compara cómo cada artista muestra el cambio: la luz que cambia en una y la posición que cambia en la otra.",
          ),
          opinion: p(
            "Which artwork does a better job of showing time passing? State your opinion and give two pieces of evidence.",
            "¿Qué obra muestra mejor el paso del tiempo? Da tu opinión y dos evidencias.",
          ),
          story: p(
            "Tell the story behind Speed: where is the train coming from, where is it going, and why is it in a hurry?",
            "Cuenta la historia detrás de Velocidad: ¿de dónde viene el tren, adónde va y por qué tiene prisa?",
          ),
          storyArt: "g35-train",
        }),
      },
      {
        id: "messages",
        title: p("Messages in Art", "Mensajes en el arte"),
        intro: p(
          "Art can tell people what matters: harvests, rivers, cities and dreams.",
          "El arte puede decir lo que importa: cosechas, ríos, ciudades y sueños.",
        ),
        artworks: [
          art(
            "g35-egypt",
            p("Life on the River", "La vida en el río"),
            p("Ancient Egyptian wall painting style", "Estilo de pintura mural del antiguo Egipto"),
            p(
              "A painting in two bands. On top, a wooden boat with a white sail carries three people. Below, three workers walk beside a blue river with wavy lines, and green reeds grow on the right. Figures are shown from the side.",
              "Una pintura en dos franjas. Arriba, un bote de madera con vela blanca lleva a tres personas. Abajo, tres trabajadores caminan junto a un río azul con líneas onduladas, y crecen juncos verdes a la derecha. Las figuras se ven de perfil.",
            ),
            p(
              "Ancient Egyptian painters arranged scenes in rows, called registers. People were drawn with the head and legs from the side. Their art often showed the river, farming and daily life. This scene was drawn for our museum in that style.",
              "Los pintores del antiguo Egipto organizaban las escenas en filas, llamadas registros. Las personas se dibujaban con la cabeza y las piernas de perfil. Su arte mostraba a menudo el río, el cultivo y la vida diaria. Esta escena se dibujó para nuestro museo con ese estilo.",
            ),
            [
              w("river", "río", "🏞️"),
              w("register", "registro (franja)", "📏"),
              w("profile", "perfil", "👤"),
              w("reeds", "juncos", "🌾"),
              w("sail", "vela", "⛵"),
            ],
          ),
          art(
            "g35-deco",
            p("Tower of Tomorrow", "Torre del mañana"),
            p("Art Deco poster style", "Estilo de cartel art déco"),
            p(
              "A cream-colored skyscraper rises in steps toward a pointed top. Golden rays spread behind it from the bottom of a dark blue sky. A gold zigzag border runs along the bottom.",
              "Un rascacielos color crema sube en escalones hasta una punta. Rayos dorados se extienden detrás desde la parte de abajo de un cielo azul oscuro. Un borde dorado en zigzag corre por abajo.",
            ),
            p(
              "Art Deco design of the 1920s and 1930s loved bold symmetry, steps, sunbursts and gold. Posters in this style made cities look modern and full of hope. This poster was designed for our museum in that style.",
              "El diseño art déco de los años 20 y 30 amaba la simetría marcada, los escalones, los rayos de sol y el dorado. Los carteles en este estilo hacían que las ciudades parecieran modernas y llenas de esperanza. Este cartel se diseñó para nuestro museo con ese estilo.",
            ),
            [
              w("skyscraper", "rascacielos", "🏙️"),
              w("symmetry", "simetría", "🦋"),
              w("rays", "rayos", "🌟"),
              w("steps", "escalones", "📶"),
              w("modern", "moderno", "✨"),
            ],
          ),
        ],
        tasks: tasks("messages", "g35-egypt", "g35-deco", {
          describe: p(
            "Describe how Life on the River is organized. What happens in each band?",
            "Describe cómo está organizada La vida en el río. ¿Qué pasa en cada franja?",
          ),
          notice: p(
            "Look closely at Tower of Tomorrow. What details make the tower look important or powerful?",
            "Mira de cerca Torre del mañana. ¿Qué detalles hacen que la torre parezca importante o poderosa?",
          ),
          compare: p(
            "Compare the message of each artwork. What does each one say is important to its people?",
            "Compara el mensaje de cada obra. ¿Qué dice cada una que es importante para su gente?",
          ),
          opinion: p(
            "Which artwork sends its message more clearly? Explain with evidence from both pictures.",
            "¿Qué obra envía su mensaje con más claridad? Explica con evidencia de los dos cuadros.",
          ),
          story: p(
            "Tell the story behind Life on the River: what is the boat carrying, and what happens when it arrives?",
            "Cuenta la historia detrás de La vida en el río: ¿qué lleva el bote y qué pasa cuando llega?",
          ),
        }),
      },
    ],
  },
  "6-8": {
    welcome: p(
      "Tour two galleries. Analyze composition, infer meaning, and argue a position with evidence and a counterargument.",
      "Recorre dos galerías. Analiza la composición, infiere el significado y defiende una postura con evidencia y un contraargumento.",
    ),
    rooms: [
      {
        id: "order-emotion",
        title: p("Order and Emotion", "Orden y emoción"),
        intro: p(
          "One artist builds balance with a strict grid; another lets feeling twist the whole landscape.",
          "Un artista construye equilibrio con una cuadrícula estricta; otro deja que el sentimiento retuerza todo el paisaje.",
        ),
        artworks: [
          art(
            "g68-grid",
            p("Red Corner, Blue Square", "Esquina roja, cuadrado azul"),
            p("De Stijl (Neoplasticism)", "De Stijl (neoplasticismo)"),
            p(
              "A white field divided by thick black horizontal and vertical lines. A large red rectangle fills the top left, a blue square sits bottom right, and two small yellow blocks balance the edges.",
              "Un campo blanco dividido por gruesas líneas negras horizontales y verticales. Un gran rectángulo rojo llena la esquina superior izquierda, un cuadrado azul está abajo a la derecha y dos bloques amarillos pequeños equilibran los bordes.",
            ),
            p(
              "De Stijl artists in the Netherlands, around 1917, reduced art to straight lines, right angles and primary colors. They believed simple order could express universal harmony. This composition was made for our museum in that style.",
              "Los artistas de De Stijl en los Países Bajos, hacia 1917, redujeron el arte a líneas rectas, ángulos rectos y colores primarios. Creían que el orden simple podía expresar una armonía universal. Esta composición se hizo para nuestro museo con ese estilo.",
            ),
            [
              w("balance", "equilibrio", "⚖️"),
              w("asymmetry", "asimetría", "◧"),
              w("primary colors", "colores primarios", "🎨"),
              w("grid", "cuadrícula", "#️⃣"),
              w("rectangle", "rectángulo", "▭"),
            ],
          ),
          art(
            "g68-swirl",
            p("House Under a Burning Sky", "Casa bajo un cielo ardiente"),
            p("Expressionism", "Expresionismo"),
            p(
              "A sky of swirling orange, red and yellow bands presses down on dark green hills. A small blue house with lit yellow windows sits on a hill, and a pale road curves toward it.",
              "Un cielo de franjas arremolinadas naranjas, rojas y amarillas presiona sobre colinas verde oscuro. Una pequeña casa azul con ventanas amarillas encendidas está en una colina, y un camino pálido se curva hacia ella.",
            ),
            p(
              "Expressionist artists in the early 1900s painted how the world felt, not how it looked. They exaggerated color and twisted shapes to show emotion. This landscape was painted for our museum in that style.",
              "Los artistas expresionistas de principios del siglo XX pintaban cómo se sentía el mundo, no cómo se veía. Exageraban el color y retorcían las formas para mostrar emoción. Este paisaje se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("swirling", "arremolinado", "🌀"),
              w("exaggerate", "exagerar", "📢"),
              w("mood", "estado de ánimo", "🎭"),
              w("tension", "tensión", "⚡"),
              w("isolated", "aislado", "🏠"),
            ],
          ),
        ],
        tasks: tasks("order-emotion", "g68-grid", "g68-swirl", {
          describe: p(
            "Analyze the composition of Red Corner, Blue Square. How do the lines and color blocks create balance without being symmetrical?",
            "Analiza la composición de Esquina roja, cuadrado azul. ¿Cómo crean equilibrio las líneas y los bloques de color sin ser simétricos?",
          ),
          notice: p(
            "Observe House Under a Burning Sky. Which detail is easy to miss, and what does it suggest about the mood?",
            "Observa Casa bajo un cielo ardiente. ¿Qué detalle es fácil de pasar por alto y qué sugiere sobre el estado de ánimo?",
          ),
          compare: p(
            "Contrast how each artist uses line and color to make the viewer feel something different.",
            "Contrasta cómo cada artista usa la línea y el color para que el espectador sienta algo distinto.",
          ),
          opinion: p(
            "Which approach communicates more powerfully, strict order or exaggerated emotion? Argue your position with evidence and answer one counterargument.",
            "¿Qué enfoque comunica con más fuerza, el orden estricto o la emoción exagerada? Defiende tu postura con evidencia y responde a un contraargumento.",
          ),
          story: p(
            "Narrate the story behind House Under a Burning Sky: who lives in the house, what happened before this evening, and what happens next?",
            "Narra la historia detrás de Casa bajo un cielo ardiente: ¿quién vive en la casa, qué pasó antes de esta tarde y qué pasa después?",
          ),
          storyArt: "g68-swirl",
        }),
      },
      {
        id: "society",
        title: p("Art and Society", "Arte y sociedad"),
        intro: p(
          "Art can call a community to action, or make us question what is real.",
          "El arte puede llamar a una comunidad a actuar o hacernos dudar de lo que es real.",
        ),
        artworks: [
          art(
            "g68-mural",
            p("We Build the School", "Construimos la escuela"),
            p("Mexican muralism", "Muralismo mexicano"),
            p(
              "Four strong, rounded figures in green, blue, red and orange work together in front of a new school. One carries a plank, one raises a beam, and bricks line the ground under a red-orange sky and a yellow sun.",
              "Cuatro figuras fuertes y redondeadas en verde, azul, rojo y naranja trabajan juntas frente a una escuela nueva. Una carga una tabla, otra levanta una viga, y hay ladrillos en el suelo bajo un cielo rojo anaranjado y un sol amarillo.",
            ),
            p(
              "After the Mexican Revolution, muralists painted huge public walls about history, labor and community, so that everyone, not only museum visitors, could see art. This mural was painted for our museum in that style.",
              "Después de la Revolución mexicana, los muralistas pintaron enormes muros públicos sobre la historia, el trabajo y la comunidad, para que todos, no solo quienes visitan museos, pudieran ver arte. Este mural se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("community", "comunidad", "🤝"),
              w("labor", "trabajo", "🛠️"),
              w("public", "público", "🏛️"),
              w("collective", "colectivo", "👥"),
              w("beam", "viga", "🪵"),
            ],
          ),
          art(
            "g68-surreal",
            p("The Staircase to Nowhere", "La escalera a ninguna parte"),
            p("Surrealism", "Surrealismo"),
            p(
              "In an empty desert, a white staircase climbs into the air and stops. A blue door stands alone with no wall. An orange fish swims across the sky, and long shadows stretch across the sand.",
              "En un desierto vacío, una escalera blanca sube al aire y se detiene. Una puerta azul está sola, sin pared. Un pez naranja nada por el cielo y sombras largas se estiran sobre la arena.",
            ),
            p(
              "Surrealist artists of the 1920s and 1930s painted dream-like scenes. Ordinary objects appear in impossible places to make viewers question logic and reality. This scene was painted for our museum in that style.",
              "Los artistas surrealistas de los años 20 y 30 pintaban escenas como de sueño. Objetos comunes aparecen en lugares imposibles para que el espectador cuestione la lógica y la realidad. Esta escena se pintó para nuestro museo con ese estilo.",
            ),
            [
              w("dreamlike", "onírico", "💭"),
              w("impossible", "imposible", "❓"),
              w("symbol", "símbolo", "🔣"),
              w("shadow", "sombra", "🌓"),
              w("desert", "desierto", "🏜️"),
            ],
          ),
        ],
        tasks: tasks("society", "g68-mural", "g68-surreal", {
          describe: p(
            "Analyze how We Build the School shows working together. How do the size, shape and placement of the figures support that message?",
            "Analiza cómo Construimos la escuela muestra el trabajo en equipo. ¿Cómo apoyan ese mensaje el tamaño, la forma y la posición de las figuras?",
          ),
          notice: p(
            "Observe The Staircase to Nowhere. Choose one impossible detail and infer what it might symbolize.",
            "Observa La escalera a ninguna parte. Elige un detalle imposible e infiere qué podría simbolizar.",
          ),
          compare: p(
            "Compare the purpose of each artwork: one calls a community to act, one asks viewers to question. How do their choices of subject and space differ?",
            "Compara el propósito de cada obra: una llama a una comunidad a actuar y la otra invita a cuestionar. ¿En qué se diferencian sus temas y su uso del espacio?",
          ),
          opinion: p(
            "Should a town paint a mural like We Build the School or like The Staircase to Nowhere on its new library wall? Argue with evidence and respond to a counterargument.",
            "¿Debería un pueblo pintar en la pared de su nueva biblioteca un mural como Construimos la escuela o como La escalera a ninguna parte? Argumenta con evidencia y responde a un contraargumento.",
          ),
          story: p(
            "Narrate the story behind We Build the School: why does the community need this school, what obstacles did they face, and what changed when it opened?",
            "Narra la historia detrás de Construimos la escuela: ¿por qué la comunidad necesita esta escuela, qué obstáculos enfrentó y qué cambió cuando abrió?",
          ),
        }),
      },
    ],
  },
};
