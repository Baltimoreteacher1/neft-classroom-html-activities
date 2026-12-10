// Meet the Artists, part 2. Same shape and rules as masters-data-a.js: public-domain images, first-person answers that
// keep to well-documented facts, Spanish as a draft for native-speaker review. Where the maker's name is not known,
// the "artist" says so plainly instead of inventing a person.
const p = (en, es) => ({ en, es });
const a = (en, es, facts) => [en, es, facts];

export const WORKS_B = [
  {
    id: "friedrich-wanderer",
    w: 703,
    h: 900,
    tags: ["painting"],
    artist: "Caspar David Friedrich",
    short: "Friedrich",
    year: p("about 1818", "hacia 1818"),
    place: p("Germany", "Alemania"),
    title: p("Wanderer above the Sea of Fog", "El caminante sobre el mar de nubes"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A man in a dark green coat stands on a rocky peak with his back to us. He holds a walking stick and looks out over a sea of white fog, rocks and far-away mountains.",
      "Un hombre con abrigo verde oscuro está de pie sobre una roca alta, de espaldas a nosotros. Lleva un bastón y mira un mar de niebla blanca, rocas y montañas lejanas.",
    ),
    regions: [
      [
        52,
        48,
        11,
        p("the wanderer", "el caminante"),
        "man|wanderer|hiker|traveler|person|coat|hair|back",
      ],
      [
        22,
        60,
        16,
        p("the sea of fog", "el mar de niebla"),
        "fog|mist|clouds|cloud|sea|white|smoke",
      ],
      [50, 86, 15, p("the rocks", "las rocas"), "rock|rocks|cliff|peak|stone|top"],
      [
        82,
        38,
        12,
        p("the far mountains", "las montañas lejanas"),
        "mountain|mountains|hills|far|distance",
      ],
      [50, 14, 15, p("the sky", "el cielo"), "sky|light|blue|bright"],
    ],
    voices: [
      [
        52,
        45,
        p("The wanderer", "El caminante"),
        p(
          "I climbed all morning to stand here. Now the whole world is below me. What do you think I am thinking about?",
          "Subí toda la mañana para estar aquí. Ahora el mundo entero está debajo de mí. ¿En qué crees que estoy pensando?",
        ),
        p(
          "Maybe you are right. It is a good place to think.",
          "Tal vez tienes razón. Es un buen lugar para pensar.",
        ),
      ],
      [
        22,
        60,
        p("The fog", "La niebla"),
        p(
          "I hide the valleys like a soft white blanket. What do you think is hiding under me?",
          "Escondo los valles como una manta blanca y suave. ¿Qué crees que se esconde debajo de mí?",
        ),
        p("Ooh. I will never tell!", "Uy. ¡Nunca lo diré!"),
      ],
    ],
    answers: {
      who: a(
        "I am Caspar David Friedrich, a painter from Germany. I loved painting nature, mountains and the sea.",
        "Soy Caspar David Friedrich, un pintor de Alemania. Me encantaba pintar la naturaleza, las montañas y el mar.",
        "friedrich|caspar|germany|german|painter|nature",
      ),
      when: a("Around 1818.", "Hacia 1818.", "1818"),
      where: a(
        "I lived in Dresden, in Germany. I walked in the mountains and made drawings there.",
        "Vivía en Dresde, Alemania. Caminaba por las montañas y hacía dibujos allí.",
        "dresden|germany|mountains|walked",
      ),
      how: a(
        "I made drawings of real rocks and mountains outside. Later, in my studio, I put them together into one oil painting.",
        "Hice dibujos de rocas y montañas reales al aire libre. Después, en mi estudio, los junté en una pintura al óleo.",
        "drawings|drew|studio|oil|together|rocks",
      ),
      why: a(
        "I wanted you to feel small in front of nature, and full of wonder. We see the man from behind, so you can stand where he stands.",
        "Quería que te sintieras pequeño ante la naturaleza, y lleno de asombro. Vemos al hombre de espaldas, para que tú te pongas en su lugar.",
        "nature|wonder|small|behind|stand|feel",
      ),
      colors: a(
        "Dark greens and browns close to you, and soft blue, white and pink far away.",
        "Verdes y cafés oscuros cerca, y azul suave, blanco y rosado a lo lejos.",
        "dark|green|brown|blue|white|pink",
      ),
      feel: a(
        "Quiet, big and a little lonely. Like standing on top of the world.",
        "Callado, grande y un poco solitario. Como estar en la cima del mundo.",
        "quiet|lonely|big|wonder|calm|brave",
      ),
      hard: a(
        "Fog is hard to paint! It must look soft, but the rocks must look hard.",
        "¡La niebla es difícil de pintar! Tiene que verse suave, pero las rocas tienen que verse duras.",
        "fog|soft|hard|rocks",
      ),
      secret: a(
        "I often painted people from behind. Then the painting is not about them. It is about what they see.",
        "Muchas veces pinté a la gente de espaldas. Así la pintura no trata de ellos, sino de lo que ven.",
        "behind|back|see|people",
      ),
    },
  },
  {
    id: "qingming-street",
    w: 1100,
    h: 645,
    tags: ["scroll"],
    artist: "Zhang Zeduan",
    short: "Zhang Zeduan",
    year: p("the 1100s", "el siglo XII"),
    place: p("China", "China"),
    title: p(
      "Along the River During the Qingming Festival (part)",
      "A lo largo del río durante la fiesta de Qingming (fragmento)",
    ),
    medium: p(
      "Ink and color on silk, a long handscroll",
      "Tinta y color sobre seda, un rollo largo",
    ),
    alt: p(
      "A busy street drawn in fine ink lines. Tiled roofs, open shops and a big round sunshade line the road. Small people walk, carry loads, talk and sell things. Trees grow at the edges.",
      "Una calle con mucha gente, dibujada con líneas finas de tinta. Techos de tejas, tiendas abiertas y una gran sombrilla redonda bordean el camino. Personas pequeñas caminan, cargan cosas, conversan y venden. Hay árboles en las orillas.",
    ),
    regions: [
      [
        32,
        30,
        16,
        p("the tiled roofs", "los techos de tejas"),
        "roof|roofs|tiles|house|houses|building|buildings",
      ],
      [
        64,
        58,
        13,
        p("the people on the street", "la gente en la calle"),
        "people|person|men|crowd|walking|talking|street|market",
      ],
      [90, 70, 10, p("the trees", "los árboles"), "tree|trees|branches|willow|leaves"],
      [
        44,
        58,
        8,
        p("the big sunshade", "la gran sombrilla"),
        "umbrella|sunshade|shade|parasol|round",
      ],
      [
        22,
        54,
        10,
        p("the shops", "las tiendas"),
        "shop|shops|store|stores|stall|stalls|sell|selling|table",
      ],
    ],
    voices: [
      [
        64,
        58,
        p("A shopkeeper", "Un tendero"),
        p(
          "Welcome to the market! It is a holiday, so everybody is out. What would you like to buy?",
          "¡Bienvenido al mercado! Es día de fiesta y todos salieron. ¿Qué te gustaría comprar?",
        ),
        p(
          "Good choice! That will be two coins, please.",
          "¡Buena elección! Son dos monedas, por favor.",
        ),
      ],
      [
        44,
        58,
        p("The sunshade", "La sombrilla"),
        p(
          "I keep the sun off the sellers. If you sat under me all day, what would you hear?",
          "Protejo del sol a los vendedores. Si te sentaras debajo de mí todo el día, ¿qué oirías?",
        ),
        p("Yes! This street is never quiet.", "¡Sí! Esta calle nunca está callada."),
      ],
    ],
    answers: {
      who: a(
        "I am Zhang Zeduan, a painter in China. I worked for the Song emperors. People today know very little about my life.",
        "Soy Zhang Zeduan, un pintor de China. Trabajé para los emperadores Song. Hoy se sabe muy poco de mi vida.",
        "zhang|zeduan|china|chinese|painter|song|emperor",
      ),
      when: a(
        "In the 1100s, more than 900 years ago.",
        "En el siglo XII, hace más de 900 años.",
        "1100s|900|years|ago|old",
      ),
      where: a(
        "In the capital city of the Song dynasty, a busy city on a river. Today the city is called Kaifeng.",
        "En la capital de la dinastía Song, una ciudad con mucho movimiento junto a un río. Hoy la ciudad se llama Kaifeng.",
        "kaifeng|capital|city|river|china",
      ),
      how: a(
        "With a fine brush, ink and color on silk. It is a handscroll more than five meters long. You unroll it a little at a time, like a story.",
        "Con un pincel fino, tinta y color sobre seda. Es un rollo de más de cinco metros. Se desenrolla poco a poco, como un cuento.",
        "brush|ink|silk|scroll|handscroll|long|unroll|five|meters",
      ),
      why: a(
        "To show city life during a spring holiday: people working, shopping, traveling and talking.",
        "Para mostrar la vida de la ciudad en una fiesta de primavera: gente que trabaja, compra, viaja y conversa.",
        "city|life|holiday|spring|festival|people|working|shopping",
      ),
      colors: a(
        "Mostly black ink, with soft browns and greens. The silk is old now, so it looks golden.",
        "Sobre todo tinta negra, con cafés y verdes suaves. La seda ya es vieja y se ve dorada.",
        "black|ink|brown|green|golden",
      ),
      feel: a(
        "Busy, noisy and happy, like a festival day.",
        "Con movimiento, ruidoso y alegre, como un día de fiesta.",
        "busy|noisy|happy|festival|fun",
      ),
      hard: a(
        "Hundreds of tiny people, and every one is doing something different!",
        "¡Cientos de personas pequeñitas, y cada una hace algo distinto!",
        "hundreds|tiny|people|different",
      ),
      secret: a(
        "Later painters loved my scroll so much that they made their own versions of it.",
        "A pintores posteriores les gustó tanto mi rollo que hicieron sus propias versiones.",
        "versions|copies|later|painters",
      ),
    },
  },
  {
    id: "nebamun-tomb",
    w: 1057,
    h: 900,
    tags: ["ancient", "painting"],
    artist: "A painter of ancient Egypt",
    short: "The Egyptian painter",
    year: p("about 1350 BCE", "hacia 1350 a. C."),
    place: p("Egypt", "Egipto"),
    title: p("Nebamun Hunting in the Marshes", "Nebamun cazando en los pantanos"),
    medium: p(
      "Paint on dry plaster, from a tomb wall",
      "Pintura sobre yeso seco, de la pared de una tumba",
    ),
    alt: p(
      "A tall man stands on a small boat among tall papyrus plants, holding birds in one hand and raising a stick in the other. Birds fly up around him. A woman stands behind him, a girl sits at his feet, and fish swim in the water below.",
      "Un hombre alto está de pie en una barca pequeña entre papiros altos, con pájaros en una mano y un palo levantado en la otra. Los pájaros vuelan a su alrededor. Una mujer está detrás de él, una niña se sienta a sus pies y hay peces en el agua.",
    ),
    regions: [
      [50, 30, 12, p("Nebamun", "Nebamun"), "man|nebamun|hunter|stick|arm|wig|person"],
      [24, 22, 13, p("the birds", "los pájaros"), "bird|birds|duck|ducks|wings|flying|cat"],
      [24, 86, 12, p("the fish and water", "los peces y el agua"), "fish|water|river|blue|waves"],
      [
        10,
        42,
        9,
        p("the papyrus plants", "los papiros"),
        "papyrus|plants|plant|reeds|flowers|marsh",
      ],
      [
        76,
        34,
        10,
        p("his wife and daughter", "su esposa e hija"),
        "woman|wife|girl|daughter|family|lady|child",
      ],
    ],
    voices: [
      [
        50,
        30,
        p("Nebamun", "Nebamun"),
        p(
          "I am hunting birds in the marshes by the Nile River. My family came too! What would you do on a day trip like this?",
          "Estoy cazando pájaros en los pantanos junto al río Nilo. ¡Mi familia vino también! ¿Qué harías tú en un paseo así?",
        ),
        p("That sounds like a wonderful day.", "Suena como un día maravilloso."),
      ],
      [
        24,
        22,
        p("A flying bird", "Un pájaro que vuela"),
        p(
          "Quack! Everybody is flapping and flying. Which way should I fly to escape?",
          "¡Cuac! Todos aletean y vuelan. ¿Hacia dónde vuelo para escaparme?",
        ),
        p("Thank you! Off I go!", "¡Gracias! ¡Allá voy!"),
      ],
    ],
    answers: {
      who: a(
        "Nobody knows my name. I was a painter in ancient Egypt, and I worked with a team of artists.",
        "Nadie sabe mi nombre. Fui pintor en el antiguo Egipto y trabajé con un equipo de artistas.",
        "egypt|egyptian|painter|team|unknown|nobody|name",
      ),
      when: a(
        "About 1350 BCE. That is more than 3,000 years ago!",
        "Hacia 1350 a. C. ¡Hace más de 3.000 años!",
        "1350|3000|3,000|years|ago|ancient|old",
      ),
      where: a(
        "In Egypt, near the city of Thebes, on the wall of a tomb chapel for a man named Nebamun.",
        "En Egipto, cerca de la ciudad de Tebas, en la pared de la capilla de la tumba de un hombre llamado Nebamun.",
        "egypt|thebes|tomb|wall|nebamun|chapel",
      ),
      how: a(
        "We covered the wall with plaster. When it was dry, we drew outlines and filled them with paint made from minerals.",
        "Cubrimos la pared con yeso. Cuando se secó, dibujamos contornos y los rellenamos con pintura hecha de minerales.",
        "plaster|wall|paint|minerals|outlines|dry",
      ),
      why: a(
        "Nebamun counted the grain at a big temple. His family wanted his tomb to show the good things of life, for him to enjoy forever.",
        "Nebamun contaba el grano en un gran templo. Su familia quería que su tumba mostrara las cosas buenas de la vida, para que las disfrutara para siempre.",
        "tomb|forever|life|family|grain|temple",
      ),
      colors: a(
        "Red-brown skin for the man, blue for the water, and many colors for the birds' feathers.",
        "Piel café rojiza para el hombre, azul para el agua y muchos colores para las plumas de los pájaros.",
        "red|brown|blue|colors|feathers",
      ),
      feel: a(
        "Busy and full of life. Everything is moving: birds, fish and people.",
        "Activo y lleno de vida. Todo se mueve: pájaros, peces y personas.",
        "busy|alive|life|happy|moving",
      ),
      hard: a(
        "We followed strict rules: heads and legs from the side, eyes and shoulders from the front.",
        "Seguíamos reglas estrictas: cabezas y piernas de lado, ojos y hombros de frente.",
        "rules|side|front|strict",
      ),
      secret: a(
        "Look carefully among the birds. A cat is catching birds too!",
        "Mira bien entre los pájaros. ¡Un gato también está atrapando pájaros!",
        "cat|birds|catching|hidden",
      ),
    },
  },
  {
    id: "exekias-dice",
    w: 600,
    h: 900,
    tags: ["ancient", "sculpture"],
    artist: "Exekias",
    short: "Exekias",
    year: p("about 540 to 530 BCE", "hacia 540 a 530 a. C."),
    place: p("Athens, Greece", "Atenas, Grecia"),
    title: p(
      "Achilles and Ajax Playing a Game (a painted vase)",
      "Aquiles y Áyax jugando (un jarrón pintado)",
    ),
    medium: p(
      "Black-figure painting on a clay vase (an amphora)",
      "Pintura de figuras negras sobre un jarrón de barro (un ánfora)",
    ),
    alt: p(
      "A large clay vase with two handles. On its orange middle, two black-painted warriors in armor lean toward each other, holding spears, playing a board game on a small table.",
      "Un gran jarrón de barro con dos asas. En su parte central anaranjada, dos guerreros pintados de negro, con armadura, se inclinan uno hacia el otro, con lanzas, jugando un juego de mesa sobre una mesita.",
    ),
    regions: [
      [40, 63, 11, p("Achilles", "Aquiles"), "achilles|warrior|soldier|helmet|hero|man|left"],
      [62, 63, 11, p("Ajax", "Áyax"), "ajax|warrior|soldier|hero|man|right|armor"],
      [51, 76, 8, p("the game board", "el tablero"), "game|board|table|dice|play|playing"],
      [16, 33, 10, p("the handles", "las asas"), "handle|handles|vase|jar|amphora|pot"],
      [
        50,
        45,
        10,
        p("the patterns", "los diseños"),
        "pattern|patterns|design|border|decoration|lines",
      ],
    ],
    voices: [
      [
        40,
        63,
        p("Achilles", "Aquiles"),
        p(
          "I rolled a four! Ajax has only three. Should we keep playing, or go back to the war?",
          "¡Saqué un cuatro! Áyax solo tiene tres. ¿Seguimos jugando o volvemos a la guerra?",
        ),
        p("Ha! You sound like a good friend.", "¡Ja! Hablas como un buen amigo."),
      ],
      [
        62,
        63,
        p("Ajax", "Áyax"),
        p(
          "Hmm, I only rolled a three. What is a game you love to play with a friend?",
          "Mmm, solo saqué un tres. ¿Qué juego te encanta jugar con un amigo?",
        ),
        p("I want to learn that game!", "¡Quiero aprender ese juego!"),
      ],
    ],
    answers: {
      who: a(
        "I am Exekias, a potter and a painter in ancient Athens. I signed this vase two times: once as the potter, once as the painter.",
        "Soy Exequias, alfarero y pintor en la antigua Atenas. Firmé este jarrón dos veces: como alfarero y como pintor.",
        "exekias|potter|painter|athens|greece|greek|signed",
      ),
      when: a(
        "About 540 to 530 BCE, more than 2,500 years ago.",
        "Hacia 540 a 530 a. C., hace más de 2.500 años.",
        "540|530|2500|2,500|years|ago|ancient",
      ),
      where: a(
        "In Athens, Greece. Vases like this were traded far away, all around the sea.",
        "En Atenas, Grecia. Jarrones como este se vendían muy lejos, por todo el mar.",
        "athens|greece|traded|sea",
      ),
      how: a(
        "I shaped the vase from clay. Then I painted the people with a special black clay paint and scratched fine lines into it. The fire in the kiln turned it shiny black.",
        "Hice el jarrón con barro. Luego pinté a las personas con un barro negro especial y raspé líneas finas. El fuego del horno lo volvió negro y brillante.",
        "clay|vase|painted|black|scratched|lines|fire|kiln",
      ),
      why: a(
        "Everyone knew the story of the war at Troy. I showed two heroes in a quiet moment, playing a game, not fighting.",
        "Todos conocían la historia de la guerra de Troya. Mostré a dos héroes en un momento tranquilo, jugando, no peleando.",
        "troy|war|heroes|story|quiet|game|playing",
      ),
      colors: a(
        "Orange clay and shiny black paint, with a little white and red.",
        "Barro anaranjado y pintura negra brillante, con un poco de blanco y rojo.",
        "orange|black|white|red|shiny",
      ),
      feel: a(
        "Calm, but serious. They are friends, but the war is waiting.",
        "Tranquilo, pero serio. Son amigos, pero la guerra los espera.",
        "calm|serious|quiet|friends|focused",
      ),
      hard: a(
        "The scratched lines on their armor are very, very thin. One slip and the picture is ruined!",
        "Las líneas raspadas en su armadura son finísimas. ¡Un error y el dibujo se arruina!",
        "lines|thin|armor|careful|slip",
      ),
      secret: a(
        "I painted tiny words coming from their mouths. Achilles says 'four' and Ajax says 'three'. They are calling out their scores!",
        "Pinté palabras diminutas que salen de sus bocas. Aquiles dice 'cuatro' y Áyax dice 'tres'. ¡Están diciendo sus puntos!",
        "four|three|words|scores|score",
      ),
    },
  },
  {
    id: "rodin-thinker",
    w: 738,
    h: 900,
    tags: ["sculpture"],
    artist: "Auguste Rodin",
    short: "Rodin",
    year: p(
      "first made in 1880 (this bronze cast in 1910)",
      "creada en 1880 (esta copia en bronce, en 1910)",
    ),
    place: p("France", "Francia"),
    title: p("The Thinker", "El pensador"),
    medium: p("Bronze sculpture", "Escultura de bronce"),
    alt: p(
      "A dark bronze sculpture of a strong man sitting on a rock. He leans forward with his chin on his hand, deep in thought.",
      "Una escultura de bronce oscuro de un hombre fuerte sentado sobre una roca. Se inclina hacia adelante con la barbilla apoyada en la mano, pensando profundamente.",
    ),
    regions: [
      [
        26,
        28,
        10,
        p("his head and hand", "su cabeza y su mano"),
        "head|hand|chin|face|thinking|think|fist",
      ],
      [50, 38, 10, p("his back", "su espalda"), "back|shoulders|muscles|strong|body"],
      [40, 62, 12, p("his legs", "sus piernas"), "leg|legs|knee|knees|sitting|sit"],
      [70, 66, 11, p("the rock", "la roca"), "rock|stone|seat|block"],
      [48, 86, 9, p("his feet", "sus pies"), "foot|feet|toes|ground"],
    ],
    voices: [
      [
        26,
        28,
        p("The Thinker", "El pensador"),
        p(
          "I have been thinking for more than 140 years! Give me something new to think about. What is a big question you wonder about?",
          "¡Llevo pensando más de 140 años! Dame algo nuevo en qué pensar. ¿Qué gran pregunta te hace pensar a ti?",
        ),
        p(
          "Hmm. That will keep me busy for another hundred years.",
          "Mmm. Eso me tendrá ocupado otros cien años.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Auguste Rodin, a sculptor from France.",
        "Soy Auguste Rodin, un escultor de Francia.",
        "rodin|auguste|sculptor|france|french",
      ),
      when: a(
        "I first made The Thinker in 1880. This bronze copy was made in 1910.",
        "Hice El pensador por primera vez en 1880. Esta copia en bronce se hizo en 1910.",
        "1880|1910",
      ),
      where: a(
        "In my studio in Paris, France.",
        "En mi taller en París, Francia.",
        "paris|france|studio",
      ),
      how: a(
        "I shaped him first in clay with my hands. Then workers made a mold, and hot liquid bronze was poured in to make the metal sculpture.",
        "Primero lo moldeé en barro con mis manos. Luego unos trabajadores hicieron un molde y vertieron bronce líquido caliente para hacer la escultura de metal.",
        "clay|hands|mold|bronze|metal|poured|hot",
      ),
      why: a(
        "He was first made for a giant door called The Gates of Hell. He was thinking about a famous poem by Dante. Later I made him bigger, on his own.",
        "Primero lo hice para una puerta gigante llamada La puerta del infierno. Pensaba en un poema famoso de Dante. Después lo hice más grande, solo.",
        "door|gates|poem|dante|thinking|bigger",
      ),
      colors: a(
        "Dark bronze, almost black, with shiny spots where the light hits.",
        "Bronce oscuro, casi negro, con partes brillantes donde da la luz.",
        "dark|bronze|black|shiny|brown",
      ),
      feel: a(
        "Serious and strong. Thinking is hard work! Look at his tight muscles.",
        "Serio y fuerte. ¡Pensar es trabajo duro! Mira sus músculos tensos.",
        "serious|strong|thinking|hard|tight|muscles",
      ),
      hard: a(
        "Making a body look like it is thinking, not just sitting. Every muscle has to help.",
        "Hacer que un cuerpo parezca pensar, no solo estar sentado. Cada músculo tiene que ayudar.",
        "body|muscle|muscles|thinking",
      ),
      secret: a(
        "There are many bronze copies of The Thinker in cities around the world.",
        "Hay muchas copias en bronce de El pensador en ciudades de todo el mundo.",
        "copies|many|world|cities",
      ),
    },
  },
  {
    id: "bayeux-comet",
    w: 865,
    h: 900,
    tags: ["textile"],
    artist: "Unknown embroiderers",
    short: "The embroiderers",
    year: p("the 1070s", "la década de 1070"),
    place: p("England and France", "Inglaterra y Francia"),
    title: p("The Bayeux Tapestry: the Comet Scene", "El tapiz de Bayeux: la escena del cometa"),
    medium: p("Wool thread stitched on linen cloth", "Hilo de lana bordado sobre tela de lino"),
    alt: p(
      "Stitched pictures on pale cloth. Five men stand and point up at a comet with a fiery tail. Words in Latin run along the top. A tall tower stands on the right, and birds sit in the border below.",
      "Imágenes bordadas sobre tela clara. Cinco hombres de pie señalan hacia arriba a un cometa con cola de fuego. Arriba hay palabras en latín. A la derecha hay una torre alta, y abajo, en el borde, hay pájaros.",
    ),
    regions: [
      [84, 8, 9, p("the comet", "el cometa"), "comet|star|tail|fire|sky|halley"],
      [
        44,
        8,
        12,
        p("the Latin words", "las palabras en latín"),
        "words|letters|latin|writing|text",
      ],
      [
        26,
        42,
        14,
        p("the pointing men", "los hombres que señalan"),
        "men|man|people|point|pointing|finger|fingers|look",
      ],
      [88, 50, 10, p("the tower", "la torre"), "tower|building|castle|church|house"],
      [
        44,
        92,
        10,
        p("the birds in the border", "los pájaros del borde"),
        "bird|birds|border|bottom|animals",
      ],
    ],
    voices: [
      [
        26,
        42,
        p("A pointing man", "Un hombre que señala"),
        p(
          "Look! Look up! A star with a burning tail! Is it good news or bad news? What do you think?",
          "¡Mira! ¡Mira arriba! ¡Una estrella con la cola de fuego! ¿Es buena o mala noticia? ¿Qué piensas?",
        ),
        p(
          "I hope you are right. Everyone is talking about it.",
          "Ojalá tengas razón. Todo el mundo habla de eso.",
        ),
      ],
      [
        84,
        8,
        p("The comet", "El cometa"),
        p(
          "I fly past the Earth about every 76 years. What would you like to see from up here?",
          "Paso cerca de la Tierra más o menos cada 76 años. ¿Qué te gustaría ver desde aquí arriba?",
        ),
        p("Good choice. See you in 76 years!", "Buena elección. ¡Nos vemos en 76 años!"),
      ],
    ],
    answers: {
      who: a(
        "We do not know our names. We were a team of skilled embroiderers, probably in England.",
        "No sabemos nuestros nombres. Éramos un equipo de bordadores expertos, probablemente en Inglaterra.",
        "embroiderers|team|england|unknown|names",
      ),
      when: a(
        "In the 1070s, more than 900 years ago.",
        "En la década de 1070, hace más de 900 años.",
        "1070s|1070|900|years|ago",
      ),
      where: a(
        "Probably in England. Today it is kept in the town of Bayeux, in France.",
        "Probablemente en Inglaterra. Hoy se guarda en la ciudad de Bayeux, en Francia.",
        "england|bayeux|france|town",
      ),
      how: a(
        "It is not paint. We stitched it with colored wool thread on long strips of linen cloth, almost 70 meters long!",
        "No es pintura. Lo bordamos con hilo de lana de colores sobre tiras largas de tela de lino, ¡de casi 70 metros!",
        "stitched|stitch|thread|wool|linen|cloth|embroidery|70|meters|long",
      ),
      why: a(
        "It tells the story of a battle in 1066, when William of Normandy became king of England. It is like a long comic strip.",
        "Cuenta la historia de una batalla en 1066, cuando Guillermo de Normandía se hizo rey de Inglaterra. Es como una tira cómica larga.",
        "story|battle|1066|william|king|england|comic",
      ),
      colors: a(
        "Only a few thread colors: reds, yellows, greens and blues on pale cloth.",
        "Solo unos pocos colores de hilo: rojos, amarillos, verdes y azules sobre tela clara.",
        "red|yellow|green|blue|thread",
      ),
      feel: a(
        "Surprised and a little afraid. People thought a comet was a sign that something big would happen.",
        "Sorprendidos y un poco asustados. La gente pensaba que un cometa era una señal de que pasaría algo grande.",
        "surprised|afraid|scared|sign|worried",
      ),
      hard: a(
        "So many stitches! Each tiny line is thread.",
        "¡Cuántas puntadas! Cada línea pequeñita es hilo.",
        "stitches|thread|many|tiny",
      ),
      secret: a(
        "The Latin words say: 'These men wonder at the star.' The comet is the one we now call Halley's Comet.",
        "Las palabras en latín dicen: 'Estos hombres se asombran de la estrella'. El cometa es el que hoy llamamos cometa Halley.",
        "latin|halley|star|wonder|words",
      ),
    },
  },
  {
    id: "gayumars-court",
    w: 621,
    h: 900,
    tags: ["book"],
    artist: "Sultan Muhammad",
    short: "Sultan Muhammad",
    year: p("about 1522 to 1525", "hacia 1522 a 1525"),
    place: p("Iran", "Irán"),
    title: p("The Court of Gayumars", "La corte de Gayumars"),
    medium: p(
      "Paint, ink and gold on paper, a page from a book",
      "Pintura, tinta y oro sobre papel, una página de un libro",
    ),
    alt: p(
      "A book page full of tiny, bright detail. A king sits high on a mountain of colorful rocks. People in leopard skins gather around him. Trees, animals and a golden sky fill the page, with lines of poetry at the top.",
      "Una página de libro llena de detalles pequeñitos y brillantes. Un rey se sienta en lo alto de una montaña de rocas de colores. A su alrededor hay personas vestidas con pieles de leopardo. Árboles, animales y un cielo dorado llenan la página, con versos de poesía arriba.",
    ),
    regions: [
      [50, 36, 9, p("the king", "el rey"), "king|gayumars|ruler|throne|man"],
      [
        22,
        55,
        13,
        p("the colorful rocks", "las rocas de colores"),
        "rock|rocks|mountain|mountains|stone|colorful|faces",
      ],
      [
        72,
        70,
        12,
        p("the people and animals", "las personas y los animales"),
        "people|animals|animal|leopard|lion|deer|crowd|skins",
      ],
      [50, 12, 13, p("the poetry", "la poesía"), "poem|poetry|words|writing|letters|book|text"],
      [16, 16, 11, p("the trees", "los árboles"), "tree|trees|leaves|branches|flowers"],
    ],
    voices: [
      [
        50,
        36,
        p("King Gayumars", "El rey Gayumars"),
        p(
          "In the story, I am the very first king. My people live in the mountains and wear leopard skins. What rule would you make if you were the first king or queen?",
          "En la historia, soy el primer rey. Mi pueblo vive en las montañas y se viste con pieles de leopardo. ¿Qué regla harías si fueras el primer rey o reina?",
        ),
        p("A wise rule. I will think about it.", "Una regla sabia. Lo voy a pensar."),
      ],
      [
        22,
        55,
        p("A rock with a face", "Una roca con cara"),
        p(
          "Psst! Look closely. Some of us rocks have faces hidden inside. Can you find one? Describe it!",
          "¡Psst! Mira de cerca. Algunas rocas tenemos caras escondidas. ¿Puedes encontrar una? ¡Descríbela!",
        ),
        p("You found me! Not many people do.", "¡Me encontraste! Poca gente lo hace."),
      ],
    ],
    answers: {
      who: a(
        "I am Sultan Muhammad, a painter in Iran, which people then called Persia. I led painters who worked for the shah.",
        "Soy Sultan Muhammad, un pintor de Irán, que entonces se llamaba Persia. Dirigía a pintores que trabajaban para el sha.",
        "sultan|muhammad|iran|persia|persian|painter|shah",
      ),
      when: a("Around 1522 to 1525.", "Más o menos entre 1522 y 1525.", "1522|1525"),
      where: a(
        "In the city of Tabriz, in Iran, in the royal workshop.",
        "En la ciudad de Tabriz, en Irán, en el taller real.",
        "tabriz|iran|workshop|royal",
      ),
      how: a(
        "With tiny brushes, bright paint and real gold, on paper. Some brushes had only a few hairs!",
        "Con pinceles diminutos, pintura brillante y oro de verdad, sobre papel. ¡Algunos pinceles tenían solo unos pocos pelos!",
        "tiny|brushes|brush|gold|paper|paint",
      ),
      why: a(
        "It is a page from a huge book called the Shahnameh, the Book of Kings. It tells the stories of Iran's kings and heroes.",
        "Es una página de un libro enorme llamado el Shahnameh, el Libro de los Reyes. Cuenta las historias de los reyes y héroes de Irán.",
        "book|shahnameh|kings|stories|heroes|poem",
      ),
      colors: a(
        "Every color I had! Pink, blue, green and orange rocks, and a sky of gold.",
        "¡Todos los colores que tenía! Rocas rosadas, azules, verdes y anaranjadas, y un cielo de oro.",
        "gold|pink|blue|green|orange|colors",
      ),
      feel: a(
        "Peaceful and full of wonder, like a dream of the first days of the world.",
        "Pacífico y lleno de asombro, como un sueño de los primeros días del mundo.",
        "peaceful|wonder|dream|magic|calm",
      ),
      hard: a(
        "Some details are smaller than a grain of rice. It took a very long time.",
        "Algunos detalles son más pequeños que un grano de arroz. Tomó muchísimo tiempo.",
        "small|tiny|details|rice|time|long",
      ),
      secret: a(
        "I hid faces in the rocks. Look closely and you can find them.",
        "Escondí caras en las rocas. Si miras de cerca, puedes encontrarlas.",
        "faces|hidden|rocks|hid",
      ),
    },
  },
  {
    id: "tanner-banjo",
    w: 591,
    h: 830,
    tags: ["painting"],
    artist: "Henry Ossawa Tanner",
    short: "Tanner",
    year: p("1893", "1893"),
    place: p("United States", "Estados Unidos"),
    title: p("The Banjo Lesson", "La lección de banjo"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "In a simple kitchen, an older man sits and holds a boy on his knee. The boy carefully plays a banjo while the man watches and helps. Warm light from a fire and cool light from a window fill the room.",
      "En una cocina sencilla, un hombre mayor está sentado con un niño sobre su rodilla. El niño toca el banjo con cuidado mientras el hombre mira y ayuda. Una luz cálida del fuego y una luz fresca de la ventana llenan el cuarto.",
    ),
    regions: [
      [
        30,
        36,
        12,
        p("the grandfather", "el abuelo"),
        "man|grandfather|grandpa|old|older|teacher|elder",
      ],
      [48, 30, 9, p("the boy", "el niño"), "boy|child|kid|grandson|student|face"],
      [40, 40, 9, p("the banjo", "el banjo"), "banjo|guitar|instrument|music|strings|play|playing"],
      [
        72,
        32,
        13,
        p("the window light", "la luz de la ventana"),
        "window|light|bright|table|white|cloth",
      ],
      [
        86,
        76,
        11,
        p("the pots and dishes", "las ollas y los platos"),
        "pot|pots|dishes|kettle|kitchen|floor",
      ],
    ],
    voices: [
      [
        48,
        30,
        p("The boy", "El niño"),
        p(
          "I am learning my first song! My fingers are still slow. What is something you are learning right now?",
          "¡Estoy aprendiendo mi primera canción! Mis dedos todavía son lentos. ¿Qué estás aprendiendo tú ahora?",
        ),
        p(
          "Keep practicing. We will both get better!",
          "Sigue practicando. ¡Los dos vamos a mejorar!",
        ),
      ],
      [
        30,
        36,
        p("The grandfather", "El abuelo"),
        p(
          "Slowly, slowly. Good. What advice would you give someone who is learning something hard?",
          "Despacio, despacio. Bien. ¿Qué consejo le darías a alguien que aprende algo difícil?",
        ),
        p("Wise words. I will tell him that.", "Palabras sabias. Se lo voy a decir."),
      ],
    ],
    answers: {
      who: a(
        "I am Henry Ossawa Tanner, an African American painter. I grew up in Philadelphia and later moved to Paris.",
        "Soy Henry Ossawa Tanner, un pintor afroamericano. Crecí en Filadelfia y después me mudé a París.",
        "tanner|henry|african american|black|painter|philadelphia|paris",
      ),
      when: a("I painted it in 1893.", "La pinté en 1893.", "1893"),
      where: a(
        "I painted it during a visit home to the United States.",
        "La pinté durante una visita a Estados Unidos.",
        "united states|america|home|philadelphia",
      ),
      how: a(
        "Oil paint on canvas. I used two kinds of light: warm light from the fire and cool light from the window.",
        "Óleo sobre lienzo. Usé dos tipos de luz: la luz cálida del fuego y la luz fresca de la ventana.",
        "oil|canvas|light|warm|cool|fire|window",
      ),
      why: a(
        "Many pictures of Black people in my time were unkind cartoons. I wanted to show real Black life with respect: an elder teaching a child, with love and care.",
        "Muchas imágenes de personas negras en mi época eran caricaturas crueles. Quise mostrar la vida real de las personas negras con respeto: un mayor que enseña a un niño, con amor y cuidado.",
        "respect|real|black|teaching|love|care|family",
      ),
      colors: a(
        "Warm browns and golds, with soft blue and white light.",
        "Cafés y dorados cálidos, con luz azul y blanca suave.",
        "brown|gold|blue|white|warm|cool",
      ),
      feel: a(
        "Patient and loving. You can feel the quiet as the boy plays.",
        "Paciente y cariñoso. Se siente el silencio mientras el niño toca.",
        "patient|loving|love|quiet|calm|proud",
      ),
      hard: a(
        "Some people did not believe a Black man could be a great painter. I proved them wrong.",
        "Algunas personas no creían que un hombre negro pudiera ser un gran pintor. Les demostré que estaban equivocados.",
        "believe|proved|wrong|great",
      ),
      secret: a(
        "My teacher was the famous painter Thomas Eakins, in Philadelphia.",
        "Mi maestro fue el famoso pintor Thomas Eakins, en Filadelfia.",
        "eakins|teacher|thomas|philadelphia",
      ),
    },
  },
  {
    id: "velasco-valley",
    w: 1100,
    h: 755,
    tags: ["painting"],
    artist: "José María Velasco",
    short: "Velasco",
    year: p("1877", "1877"),
    place: p("Mexico", "México"),
    title: p("The Valley of Mexico", "El valle de México"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A huge, sunny valley seen from a hill. Dry brown hills and green bushes are close to us. Far away lie a blue lake, flat land and snowy volcanoes under white clouds.",
      "Un valle enorme y soleado visto desde una colina. Cerca hay colinas secas y cafés y arbustos verdes. A lo lejos hay un lago azul, tierras planas y volcanes nevados bajo nubes blancas.",
    ),
    regions: [
      [
        36,
        28,
        14,
        p("the far volcanoes", "los volcanes lejanos"),
        "volcano|volcanoes|mountain|mountains|snow|snowy|peaks",
      ],
      [56, 14, 14, p("the white clouds", "las nubes blancas"), "cloud|clouds|sky|white|blue"],
      [14, 33, 11, p("the lake", "el lago"), "lake|water|blue|river"],
      [
        58,
        52,
        16,
        p("the brown hills", "las colinas cafés"),
        "hill|hills|valley|land|brown|dry|ground",
      ],
      [
        34,
        86,
        13,
        p("the bushes", "los arbustos"),
        "bush|bushes|plants|plant|cactus|green|tree|trees",
      ],
    ],
    voices: [
      [
        36,
        28,
        p("A volcano", "Un volcán"),
        p(
          "I am far away, but I am taller than every hill you see. I wear snow on my head all year. What would you bring if you climbed me?",
          "Estoy lejos, pero soy más alto que todas las colinas que ves. Llevo nieve en la cabeza todo el año. ¿Qué llevarías si me subieras?",
        ),
        p("Good thinking! It is cold up here.", "¡Bien pensado! Aquí arriba hace frío."),
      ],
      [
        34,
        86,
        p("A little bush", "Un arbusto pequeño"),
        p(
          "The sun is hot today! I am thirsty. Can you describe the weather in this painting?",
          "¡Hoy el sol está fuerte! Tengo sed. ¿Puedes describir el clima en esta pintura?",
        ),
        p("Yes! Maybe the rain will come tomorrow.", "¡Sí! Quizás mañana llueva."),
      ],
    ],
    answers: {
      who: a(
        "I am José María Velasco, a landscape painter from Mexico. I also studied plants, rocks and animals, like a scientist.",
        "Soy José María Velasco, un pintor de paisajes de México. También estudié plantas, rocas y animales, como un científico.",
        "velasco|josé|jose|mexico|mexican|landscape|painter|scientist",
      ),
      when: a(
        "I painted this one in 1877. I painted the valley many times.",
        "Pinté esta en 1877. Pinté el valle muchas veces.",
        "1877|many|times",
      ),
      where: a(
        "In the Valley of Mexico, around Mexico City. You can see the volcanoes far away.",
        "En el valle de México, alrededor de la Ciudad de México. A lo lejos se ven los volcanes.",
        "valley|mexico|city|volcanoes",
      ),
      how: a(
        "I made careful studies outside, then I painted in oil on canvas. I wanted every plant and rock to be correct.",
        "Hice estudios cuidadosos al aire libre y luego pinté al óleo sobre lienzo. Quería que cada planta y cada roca fueran correctas.",
        "outside|studies|oil|canvas|careful|correct|plants|rocks",
      ),
      why: a(
        "I loved my country's land. I wanted people to see how big and beautiful the Valley of Mexico is.",
        "Amaba la tierra de mi país. Quería que la gente viera lo grande y bonito que es el valle de México.",
        "country|land|loved|beautiful|big|mexico",
      ),
      colors: a(
        "Warm browns and greens close to you, and cool blues far away. Things look bluer when they are far.",
        "Cafés y verdes cálidos cerca, y azules fríos a lo lejos. Las cosas se ven más azules cuando están lejos.",
        "brown|green|blue|warm|cool|far",
      ),
      feel: a(
        "Wide, sunny and peaceful. You can almost feel the air.",
        "Amplio, soleado y tranquilo. Casi se siente el aire.",
        "wide|sunny|peaceful|calm|big|open",
      ),
      hard: a(
        "Painting something so big on a small canvas! Every tiny line far away is a whole hill.",
        "¡Pintar algo tan grande en un lienzo pequeño! Cada línea pequeña a lo lejos es una colina entera.",
        "big|small|canvas|far|tiny",
      ),
      secret: a(
        "I was a teacher at an art academy in Mexico City. One of my students was Diego Rivera, who became a famous painter.",
        "Fui profesor en una academia de arte en la Ciudad de México. Uno de mis alumnos fue Diego Rivera, que llegó a ser un pintor famoso.",
        "teacher|student|rivera|diego|academy",
      ),
    },
  },
  {
    id: "homer-whip",
    w: 1100,
    h: 658,
    tags: ["painting"],
    artist: "Winslow Homer",
    short: "Homer",
    year: p("1872", "1872"),
    place: p("United States", "Estados Unidos"),
    title: p("Snap the Whip", "Latigazo"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "Barefoot boys hold hands in a long line and run across a sunny green field. The boys at the end have let go and fallen in the grass. A small red schoolhouse stands behind them.",
      "Niños descalzos se toman de las manos en una larga fila y corren por un campo verde y soleado. Los niños del final se soltaron y cayeron en el pasto. Detrás hay una pequeña escuela roja.",
    ),
    regions: [
      [
        62,
        46,
        17,
        p("the line of boys", "la fila de niños"),
        "boy|boys|kids|children|line|hands|running|run|holding",
      ],
      [
        16,
        48,
        9,
        p("the boys who fell", "los niños que cayeron"),
        "fell|fall|fallen|falling|ground|lying",
      ],
      [
        76,
        22,
        10,
        p("the red schoolhouse", "la escuela roja"),
        "school|schoolhouse|house|building|red|barn",
      ],
      [
        40,
        10,
        14,
        p("the sky and clouds", "el cielo y las nubes"),
        "sky|cloud|clouds|blue|sunny|sun",
      ],
      [
        50,
        86,
        15,
        p("the grass and flowers", "el pasto y las flores"),
        "grass|field|flowers|flower|green|meadow|feet|barefoot",
      ],
    ],
    voices: [
      [
        62,
        44,
        p("A running boy", "Un niño que corre"),
        p(
          "Hold on tight! When the line swings fast, the last kids fly off! What game do you play at recess?",
          "¡Agárrate fuerte! Cuando la fila gira rápido, ¡los últimos salen volando! ¿A qué juegas tú en el recreo?",
        ),
        p(
          "That sounds fun! Can we play that next?",
          "¡Suena divertido! ¿Podemos jugar eso después?",
        ),
      ],
      [
        16,
        48,
        p("A boy who fell", "Un niño que se cayó"),
        p(
          "Oops! I let go and fell in the grass. I am okay! What would you shout to me right now?",
          "¡Uy! Me solté y me caí en el pasto. ¡Estoy bien! ¿Qué me gritarías ahora?",
        ),
        p("Thanks! I am getting back in line!", "¡Gracias! ¡Vuelvo a la fila!"),
      ],
    ],
    answers: {
      who: a(
        "I am Winslow Homer, a painter from the United States. I started out drawing pictures for a magazine.",
        "Soy Winslow Homer, un pintor de Estados Unidos. Empecé haciendo dibujos para una revista.",
        "homer|winslow|american|united states|painter|magazine",
      ),
      when: a("I painted it in 1872.", "Lo pinté en 1872.", "1872"),
      where: a(
        "It shows a country school in the United States, with one small red schoolhouse.",
        "Muestra una escuela del campo en Estados Unidos, con una pequeña escuela roja.",
        "school|schoolhouse|country|united states|america",
      ),
      how: a(
        "Oil paint on canvas. I painted the bright sunlight and the shadows on the grass.",
        "Óleo sobre lienzo. Pinté la luz brillante del sol y las sombras en el pasto.",
        "oil|canvas|sunlight|light|shadows|bright",
      ),
      why: a(
        "After a hard war in my country, I wanted to paint happy, simple things: children playing outside.",
        "Después de una guerra dura en mi país, quise pintar cosas sencillas y alegres: niños jugando afuera.",
        "war|happy|simple|children|playing|outside",
      ),
      colors: a(
        "Bright green grass, a red schoolhouse and a blue sky.",
        "Pasto verde brillante, una escuela roja y un cielo azul.",
        "green|red|blue|bright",
      ),
      feel: a(
        "Fast, loud and fun! You can almost hear the boys shouting.",
        "¡Rápido, ruidoso y divertido! Casi se oye a los niños gritar.",
        "fast|fun|loud|happy|exciting|playful",
      ),
      hard: a(
        "Painting movement! The boys are running and falling, but paint stands still.",
        "¡Pintar el movimiento! Los niños corren y se caen, pero la pintura está quieta.",
        "movement|moving|running|falling",
      ),
      secret: a(
        "In the game Snap the Whip, kids hold hands and run. The leader turns fast, and the end of the line snaps off, like a whip.",
        "En el juego del latigazo, los niños se toman de la mano y corren. El primero gira rápido y el final de la fila se suelta, como un látigo.",
        "game|whip|hands|snap|line|leader",
      ),
    },
  },
  {
    id: "mccay-nemo",
    w: 659,
    h: 900,
    tags: ["comic"],
    artist: "Winsor McCay",
    short: "McCay",
    year: p("1905", "1905"),
    place: p("United States", "Estados Unidos"),
    title: p("Little Nemo in Slumberland", "Little Nemo en el país de los sueños"),
    medium: p(
      "Color comic page printed in a Sunday newspaper",
      "Página de cómic a color impresa en un periódico dominical",
    ),
    alt: p(
      "A full newspaper comic page with many panels. A boy in a white nightgown explores a dream forest of giant mushrooms, with speech balloons in each panel. In the last panel he is back in his bed.",
      "Una página completa de cómic de periódico con muchas viñetas. Un niño con camisón blanco explora un bosque soñado de hongos gigantes, con globos de diálogo en cada viñeta. En la última viñeta está otra vez en su cama.",
    ),
    regions: [
      [46, 4, 11, p("the title", "el título"), "title|name|letters|nemo|slumberland|words"],
      [
        34,
        64,
        14,
        p("the giant mushrooms", "los hongos gigantes"),
        "mushroom|mushrooms|forest|giant|big|plants",
      ],
      [
        56,
        16,
        10,
        p("the speech balloons", "los globos de diálogo"),
        "speech|balloon|balloons|bubble|bubbles|talking|words",
      ],
      [86, 88, 10, p("the bed", "la cama"), "bed|wake|waking|woke|sleep|sleeping|pillow"],
      [
        72,
        66,
        8,
        p("the boy in a nightgown", "el niño con camisón"),
        "boy|nemo|nightgown|pajamas|kid|child|white",
      ],
    ],
    voices: [
      [
        72,
        66,
        p("Nemo", "Nemo"),
        p(
          "I am in Slumberland, the land of dreams! The mushrooms here are bigger than houses. What would you dream about tonight?",
          "¡Estoy en el país de los sueños! Aquí los hongos son más grandes que las casas. ¿Qué soñarías tú esta noche?",
        ),
        p("What a dream! Maybe I will visit you there.", "¡Qué sueño! Quizás te visite allí."),
      ],
      [
        86,
        88,
        p("Nemo's bed", "La cama de Nemo"),
        p(
          "Every week, Nemo wakes up here at the end. What should Nemo say when he wakes up?",
          "Cada semana, Nemo despierta aquí al final. ¿Qué debería decir Nemo cuando despierta?",
        ),
        p("Ha! That is exactly what he would say.", "¡Ja! Eso es justo lo que diría."),
      ],
    ],
    answers: {
      who: a(
        "I am Winsor McCay, a cartoonist from the United States. I also made one of the first cartoon movies, Gertie the Dinosaur.",
        "Soy Winsor McCay, un dibujante de cómics de Estados Unidos. También hice una de las primeras películas de dibujos animados, Gertie el dinosaurio.",
        "mccay|winsor|cartoonist|comics|american|gertie|dinosaur|animation",
      ),
      when: a(
        "This page came out in October 1905.",
        "Esta página salió en octubre de 1905.",
        "1905|october",
      ),
      where: a(
        "In a New York newspaper, in the big color pages on Sundays.",
        "En un periódico de Nueva York, en las grandes páginas a color de los domingos.",
        "new york|newspaper|sunday|sundays",
      ),
      how: a(
        "I drew every panel in ink, very carefully. Then the newspaper printed it in color for thousands of readers.",
        "Dibujé cada viñeta en tinta, con mucho cuidado. Luego el periódico la imprimió a color para miles de lectores.",
        "ink|drew|panel|panels|printed|color|newspaper",
      ),
      why: a(
        "Little Nemo dreams a new adventure every week. I wanted readers to feel the strange magic of dreams.",
        "Little Nemo sueña una aventura nueva cada semana. Quería que los lectores sintieran la magia extraña de los sueños.",
        "dream|dreams|adventure|magic|week",
      ),
      colors: a(
        "Soft browns, oranges, pinks and yellows, printed on newspaper.",
        "Cafés suaves, anaranjados, rosados y amarillos, impresos en papel de periódico.",
        "brown|orange|pink|yellow",
      ),
      feel: a(
        "Strange and wonderful, like a dream that is a little bit funny and a little bit scary.",
        "Extraño y maravilloso, como un sueño un poco divertido y un poco aterrador.",
        "strange|wonderful|dream|funny|scary|weird",
      ),
      hard: a(
        "A new giant page every week, full of tiny details. No week off!",
        "Una página gigante nueva cada semana, llena de detalles. ¡Sin semana libre!",
        "week|every|details|page",
      ),
      secret: a(
        "Every Little Nemo page ends the same way: Nemo wakes up in his bed. It was all a dream!",
        "Cada página de Little Nemo termina igual: Nemo despierta en su cama. ¡Todo fue un sueño!",
        "wakes|bed|dream|end|same",
      ),
    },
  },
  {
    id: "mansur-turkey",
    w: 266,
    h: 432,
    tags: ["book", "painting"],
    artist: "Ustad Mansur",
    short: "Mansur",
    year: p("about 1612", "hacia 1612"),
    place: p("India (the Mughal Empire)", "India (el Imperio mogol)"),
    title: p("Turkey Cock", "El pavo"),
    medium: p(
      "Watercolor and gold on paper, from an album",
      "Acuarela y oro sobre papel, de un álbum",
    ),
    alt: p(
      "A big dark turkey with a red head and a wide, fanned tail stands on the ground. Its feathers are painted one by one. Golden patterns frame the picture above and below.",
      "Un pavo grande y oscuro, con la cabeza roja y la cola abierta como abanico, está parado en el suelo. Sus plumas están pintadas una por una. Diseños dorados enmarcan la imagen arriba y abajo.",
    ),
    regions: [
      [24, 44, 9, p("the red head", "la cabeza roja"), "head|red|beak|wattle|face|eye"],
      [86, 44, 12, p("the fanned tail", "la cola en abanico"), "tail|fan|feathers|spread|wide"],
      [
        52,
        50,
        13,
        p("the dark body", "el cuerpo oscuro"),
        "body|turkey|bird|dark|black|brown|chicken",
      ],
      [66, 64, 8, p("the feet", "las patas"), "feet|foot|legs|leg|claws|standing|ground"],
      [
        50,
        10,
        14,
        p("the golden frame", "el marco dorado"),
        "gold|golden|frame|border|pattern|patterns",
      ],
    ],
    voices: [
      [
        24,
        44,
        p("The turkey", "El pavo"),
        p(
          "Gobble! I traveled across the ocean to the emperor's court. Everyone stares at me! How would you describe me to a friend who never saw a turkey?",
          "¡Glu glu! Crucé el océano hasta la corte del emperador. ¡Todos me miran! ¿Cómo me describirías a un amigo que nunca vio un pavo?",
        ),
        p(
          "Gobble! That is a very good description.",
          "¡Glu glu! Esa es una muy buena descripción.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Ustad Mansur, a painter at the court of Emperor Jahangir in India. The emperor called me 'Wonder of the Age'.",
        "Soy Ustad Mansur, pintor en la corte del emperador Jahangir en la India. El emperador me llamó 'Maravilla de la Época'.",
        "mansur|ustad|india|mughal|jahangir|emperor|court|painter",
      ),
      when: a("About 1612.", "Hacia 1612.", "1612"),
      where: a(
        "In the Mughal Empire, in India, at the emperor's court.",
        "En el Imperio mogol, en la India, en la corte del emperador.",
        "india|mughal|empire|court",
      ),
      how: a(
        "With watercolor and gold on paper. I painted every feather, one by one, with a very fine brush.",
        "Con acuarela y oro sobre papel. Pinté cada pluma, una por una, con un pincel finísimo.",
        "watercolor|gold|paper|feather|feathers|brush|fine",
      ),
      why: a(
        "Traders brought this strange bird to India from far away. The emperor loved nature and asked me to paint it exactly.",
        "Unos comerciantes trajeron este pájaro extraño a la India desde muy lejos. Al emperador le encantaba la naturaleza y me pidió pintarlo con exactitud.",
        "traders|emperor|nature|asked|bird|strange|exactly",
      ),
      colors: a(
        "Dark brown and black feathers, a bright red head, and gold around the edges.",
        "Plumas café oscuro y negras, una cabeza roja brillante y oro en los bordes.",
        "brown|black|red|gold",
      ),
      feel: a(
        "Proud! The turkey stands tall and shows off its tail.",
        "¡Orgulloso! El pavo se para derecho y presume su cola.",
        "proud|tall|funny|showing",
      ),
      hard: a(
        "Getting every detail right, like a scientist, but also making it beautiful.",
        "Que cada detalle fuera correcto, como un científico, pero también hermoso.",
        "detail|details|scientist|beautiful|right",
      ),
      secret: a(
        "Turkeys come from the Americas. This one made a very long trip to reach India!",
        "Los pavos vienen de América. ¡Este hizo un viaje larguísimo para llegar a la India!",
        "americas|america|trip|journey|far",
      ),
    },
  },
];
