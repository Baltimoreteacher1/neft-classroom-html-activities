// Meet the Artists, part 3: animal artworks picked for the youngest learners (K–2). Same shape and rules as
// masters-data-a.js: the artist speaks in the first person, every answer keeps to documented facts, and a work by
// unknown makers speaks as their workshop without inventing a person. Spanish is a draft for native-speaker review.
const p = (en, es) => ({ en, es });
const a = (en, es, facts) => [en, es, facts];

export const WORKS_C = [
  {
    id: "durer-hare",
    w: 814,
    h: 900,
    tags: ["painting"],
    artist: "Albrecht Dürer",
    short: "Dürer",
    year: p("1502", "1502"),
    place: p("Germany", "Alemania"),
    title: p("Young Hare", "Liebre joven"),
    medium: p("Watercolor and gouache on paper", "Acuarela y gouache sobre papel"),
    alt: p(
      "A young brown hare sits still on plain paper. Its two long ears stand up. You can see every soft hair, its long whiskers and its claws. Below it are the year 1502 and the letters AD.",
      "Una liebre joven y café está quieta sobre papel liso. Sus dos orejas largas están paradas. Se ve cada pelo suave, sus bigotes largos y sus garras. Abajo están el año 1502 y las letras AD.",
    ),
    regions: [
      [
        33,
        50,
        18,
        p("the hare's soft body", "el cuerpo suave de la liebre"),
        "hare|rabbit|bunny|fur|body|back|brown|fluffy",
      ],
      [55, 22, 13, p("the long ears", "las orejas largas"), "ear|ears|long"],
      [60, 54, 7, p("the eye and face", "el ojo y la cara"), "eye|eyes|face|head|nose"],
      [77, 56, 8, p("the whiskers", "los bigotes"), "whisker|whiskers|whisk|mustache"],
      [70, 84, 9, p("the paws", "las patas"), "paw|paws|claw|claws|feet|foot|leg|legs|toes"],
    ],
    voices: [
      [
        45,
        45,
        p("The hare", "La liebre"),
        p(
          "Shh, I am sitting very still. My ears listen for every sound. Can you wiggle your ears like me?",
          "Shh, estoy muy quieta. Mis orejas escuchan cada sonido. ¿Puedes mover las orejas como yo?",
        ),
        p(
          "Hee hee! That was a good try. Now hop, hop, hop!",
          "¡Ji, ji! Buen intento. ¡Ahora salta, salta, salta!",
        ),
      ],
      [
        77,
        56,
        p("The whiskers", "Los bigotes"),
        p(
          "We are the hare's whiskers. We are long and thin and we help the hare feel things. How many of us can you count?",
          "Somos los bigotes de la liebre. Somos largos y delgados y ayudamos a la liebre a sentir las cosas. ¿Cuántos puedes contar?",
        ),
        p("Wow, good counting! Thank you.", "¡Guau, cuentas muy bien! Gracias."),
      ],
    ],
    answers: {
      who: a(
        "I am Albrecht Dürer, an artist from Germany. I made paintings and many famous prints.",
        "Soy Alberto Durero, un artista de Alemania. Hice pinturas y muchos grabados famosos.",
        "durer|dürer|albrecht|germany|german|artist|prints|paintings",
      ),
      when: a(
        "I painted the hare in 1502. Look! I wrote the year 1502 under the hare. That is more than 500 years ago.",
        "Pinté la liebre en 1502. ¡Mira! Escribí el año 1502 debajo de la liebre. Eso fue hace más de 500 años.",
        "1502|500|years|ago",
      ),
      where: a(
        "I lived and worked in the city of Nuremberg, in Germany. Today the hare lives in a museum in Vienna, Austria.",
        "Viví y trabajé en la ciudad de Núremberg, en Alemania. Hoy la liebre vive en un museo en Viena, Austria.",
        "nuremberg|germany|vienna|austria|museum|city",
      ),
      how: a(
        "I used watercolor and gouache, a thicker paint, on paper. I painted with very thin brushes, one hair at a time.",
        "Usé acuarela y gouache, una pintura más espesa, sobre papel. Pinté con pinceles muy finos, un pelo a la vez.",
        "watercolor|gouache|paint|paper|brushes|brush|thin|hair",
      ),
      why: a(
        "I liked to study nature very closely. I painted animals and plants just as they really look.",
        "Me gustaba estudiar la naturaleza muy de cerca. Pinté animales y plantas tal como se ven de verdad.",
        "nature|study|animals|plants|look|closely",
      ),
      colors: a(
        "I used many browns, from light to dark, with some white and gray. The paper stays plain, so the hare stands out.",
        "Usé muchos cafés, de claro a oscuro, con algo de blanco y gris. El papel queda liso, así la liebre resalta.",
        "brown|browns|white|gray|paper|light|dark",
      ),
      feel: a(
        "The hare looks so real and so soft. Some people want to pet it! What do you feel when you look at it?",
        "La liebre se ve tan real y tan suave. ¡Algunas personas quieren acariciarla! ¿Qué sientes tú al mirarla?",
        "real|soft|pet|calm|quiet",
      ),
      hard: a(
        "A hare has so many hairs! I had to paint them one by one, in different directions, so the fur looks soft.",
        "¡Una liebre tiene muchísimos pelos! Tuve que pintarlos uno por uno, en distintas direcciones, para que el pelo se vea suave.",
        "hairs|fur|one|soft|paint",
      ),
      secret: a(
        "Look closely at the hare's eye. You can see a tiny window shining in it!",
        "Mira de cerca el ojo de la liebre. ¡Puedes ver una ventanita que brilla en él!",
        "eye|window|tiny|shining",
      ),
    },
  },
  {
    id: "cassatt-armchair",
    w: 1100,
    h: 737,
    tags: ["painting"],
    artist: "Mary Cassatt",
    short: "Cassatt",
    year: p("1878", "1878"),
    place: p(
      "France (the artist was from the United States)",
      "Francia (la artista era de Estados Unidos)",
    ),
    title: p("Little Girl in a Blue Armchair", "Niña en un sillón azul"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A little girl leans back in a big blue armchair with one arm behind her head. She wears a white dress, a plaid sash and dark socks. In the chair on the left, a small brown dog is sleeping. More blue chairs fill the room.",
      "Una niña se recuesta en un gran sillón azul con un brazo detrás de la cabeza. Lleva un vestido blanco, una banda a cuadros y calcetines oscuros. En el sillón de la izquierda duerme un perrito café. Hay más sillones azules en el cuarto.",
    ),
    regions: [
      [71, 26, 10, p("the little girl", "la niña"), "girl|child|kid|face|hair|bow"],
      [10, 44, 9, p("the sleeping dog", "el perro dormido"), "dog|dogs|puppy|pet|doggy"],
      [
        50,
        20,
        13,
        p("the blue chairs", "los sillones azules"),
        "chair|chairs|armchair|sofa|couch|seat|blue",
      ],
      [
        60,
        86,
        10,
        p("the socks and shoes", "los calcetines y zapatos"),
        "shoe|shoes|sock|socks|feet|boots|legs",
      ],
      [
        66,
        45,
        9,
        p("the white dress", "el vestido blanco"),
        "dress|white|sash|plaid|skirt|clothes",
      ],
    ],
    voices: [
      [
        10,
        44,
        p("The little dog", "El perrito"),
        p(
          "Zzz... Oh, hello! I was having a nice nap on my blue chair. Where do you like to take a nap?",
          "Zzz... ¡Ay, hola! Estaba tomando una siesta en mi sillón azul. ¿Dónde te gusta tomar la siesta?",
        ),
        p("That sounds cozy. Good night! Zzz...", "Suena muy cómodo. ¡Buenas noches! Zzz..."),
      ],
      [
        71,
        26,
        p("The girl", "La niña"),
        p(
          "This chair is so big and I am so small! I am a little bit bored. What game should we play?",
          "¡Este sillón es muy grande y yo soy muy pequeña! Estoy un poquito aburrida. ¿A qué jugamos?",
        ),
        p("Yes! That game sounds fun. Let's play!", "¡Sí! Ese juego suena divertido. ¡A jugar!"),
      ],
    ],
    answers: {
      who: a(
        "I am Mary Cassatt, a painter from the United States. I painted many pictures of children and their families.",
        "Soy Mary Cassatt, una pintora de Estados Unidos. Pinté muchos cuadros de niños y sus familias.",
        "cassatt|mary|painter|united|states|american|children|families",
      ),
      when: a(
        "I painted it in 1878, almost 150 years ago.",
        "La pinté en 1878, hace casi 150 años.",
        "1878|150|years|ago",
      ),
      where: a(
        "I was born in the United States, but I lived and painted in Paris, France. I showed my work with the Impressionists.",
        "Nací en Estados Unidos, pero viví y pinté en París, Francia. Mostré mi obra con los impresionistas.",
        "united|states|paris|france|impressionists",
      ),
      how: a(
        "I used oil paint on canvas. I painted fast, with loose brushstrokes. My friend, the painter Edgar Degas, helped with the background.",
        "Usé óleo sobre lienzo. Pinté rápido, con pinceladas sueltas. Mi amigo, el pintor Edgar Degas, ayudó con el fondo.",
        "oil|paint|canvas|brushstrokes|fast|degas|background|friend",
      ),
      why: a(
        "I wanted to show a real child, just being a child. She is not posing nicely. She is tired and comfy, like real kids are.",
        "Quería mostrar a una niña de verdad, siendo niña. No está posando bonito. Está cansada y cómoda, como los niños de verdad.",
        "real|child|kids|tired|comfy|posing",
      ),
      colors: a(
        "The room is full of bright blue chairs. I added white for the dress, dark plaid, and little spots of red and green.",
        "El cuarto está lleno de sillones de un azul brillante. Añadí blanco para el vestido, cuadros oscuros y manchitas de rojo y verde.",
        "blue|white|plaid|red|green|bright",
      ),
      feel: a(
        "The girl looks tired, or maybe a little bored. Have you ever felt like that? What do you feel?",
        "La niña se ve cansada, o quizás un poco aburrida. ¿Alguna vez te has sentido así? ¿Qué sientes tú?",
        "tired|bored|sleepy|comfy|lazy",
      ),
      hard: a(
        "I sent this painting to a big art show in Paris in 1878, and they said no. I kept painting anyway!",
        "Mandé esta pintura a una gran exposición de arte en París en 1878, y me dijeron que no. ¡Seguí pintando de todas formas!",
        "show|paris|no|1878|kept|painting",
      ),
      secret: a(
        "Look at the chair on the left. A small dog is curled up there, fast asleep!",
        "Mira el sillón de la izquierda. ¡Un perrito está acurrucado ahí, bien dormido!",
        "dog|small|asleep|chair|left",
      ),
    },
  },
  {
    id: "jakuchu-rooster",
    w: 502,
    h: 900,
    tags: ["scroll", "painting"],
    artist: "Itō Jakuchū",
    short: "Jakuchū",
    year: p("about 1757–1766", "hacia 1757–1766"),
    place: p("Kyoto, Japan", "Kioto, Japón"),
    title: p(
      "Rooster and Hen with Hydrangeas (from Colorful Realm of Living Beings)",
      "Gallo y gallina con hortensias (de El colorido reino de los seres vivos)",
    ),
    medium: p("Color on silk, hanging scroll", "Color sobre seda, rollo colgante"),
    alt: p(
      "A tall scroll. A proud rooster with a bright red comb and a long black tail bends down next to a brown hen. Big balls of blue and white hydrangea flowers fill the top. A tiny bird sits on a branch, and a dark rock stands on the right.",
      "Un rollo alto. Un gallo orgulloso con una cresta roja brillante y una cola negra larga se agacha junto a una gallina café. Grandes bolas de hortensias azules y blancas llenan la parte de arriba. Un pajarito está en una rama y una roca oscura está a la derecha.",
    ),
    regions: [
      [36, 58, 12, p("the rooster", "el gallo"), "rooster|roosters|comb|cock|crest|tail"],
      [62, 68, 10, p("the hen", "la gallina"), "hen|hens|chicken|chickens|mother"],
      [
        62,
        15,
        16,
        p("the blue flowers", "las flores azules"),
        "flower|flowers|hydrangea|hydrangeas|blossom|blossoms|blue|petals",
      ],
      [87, 62, 8, p("the dark rock", "la roca oscura"), "rock|rocks|stone|stones"],
      [17, 11, 5, p("the little bird", "el pajarito"), "bird|birds|sparrow|branch"],
    ],
    voices: [
      [
        36,
        58,
        p("The rooster", "El gallo"),
        p(
          "Cock-a-doodle-doo! Look at my red comb and my long, shiny tail. Can you crow like a rooster?",
          "¡Quiquiriquí! Mira mi cresta roja y mi cola larga y brillante. ¿Puedes cantar como un gallo?",
        ),
        p(
          "What a great crow! Now everybody is awake.",
          "¡Qué buen canto! Ya todos están despiertos.",
        ),
      ],
      [
        62,
        68,
        p("The hen", "La gallina"),
        p(
          "Cluck, cluck! I am looking for seeds to eat. What do you like to eat for breakfast?",
          "¡Clo, clo! Busco semillas para comer. ¿Qué te gusta desayunar?",
        ),
        p("Yum! That sounds tasty. Cluck!", "¡Ñam! Suena sabroso. ¡Clo!"),
      ],
      [
        17,
        11,
        p("The little bird", "El pajarito"),
        p(
          "Tweet! I am small, but I can see everything from up here. Can you find me?",
          "¡Pío! Soy pequeño, pero desde aquí arriba lo veo todo. ¿Puedes encontrarme?",
        ),
        p("You found me! Tweet, tweet!", "¡Me encontraste! ¡Pío, pío!"),
      ],
    ],
    answers: {
      who: a(
        "I am Itō Jakuchū, a painter from Japan. My family sold vegetables in a big market, but I loved to paint.",
        "Soy Itō Jakuchū, un pintor de Japón. Mi familia vendía verduras en un gran mercado, pero a mí me encantaba pintar.",
        "jakuchu|japan|japanese|painter|vegetables|market|family",
      ),
      when: a(
        "I painted it between about 1757 and 1766, more than 250 years ago.",
        "La pinté entre 1757 y 1766, más o menos, hace más de 250 años.",
        "1757|1766|250|years|ago",
      ),
      where: a(
        "I lived in Kyoto, an old city in Japan. I gave this painting to a Buddhist temple there.",
        "Vivía en Kioto, una ciudad antigua de Japón. Le regalé esta pintura a un templo budista de allí.",
        "kyoto|japan|city|temple|buddhist",
      ),
      how: a(
        "I painted with colors on silk, a smooth cloth. It is a hanging scroll, so it can roll up. It is one of 30 scrolls in a set about living things.",
        "Pinté con colores sobre seda, una tela lisa. Es un rollo colgante, así que se puede enrollar. Es uno de 30 rollos de una serie sobre los seres vivos.",
        "silk|scroll|colors|cloth|30|set|roll|hanging",
      ),
      why: a(
        "I wanted to paint all kinds of living things: birds, fish, bugs and flowers. I kept chickens in my garden so I could watch them.",
        "Quería pintar toda clase de seres vivos: pájaros, peces, insectos y flores. Tenía gallinas en mi jardín para poder observarlas.",
        "living|birds|flowers|chickens|garden|watch|fish",
      ),
      colors: a(
        "Look at the bright blue flowers, the red comb, the black tail and the gold feet. Sometimes I painted on the back of the silk too, to make colors glow.",
        "Mira las flores de azul brillante, la cresta roja, la cola negra y las patas doradas. A veces pinté también por detrás de la seda, para que los colores brillaran.",
        "blue|red|black|gold|silk|back|glow|bright",
      ),
      feel: a(
        "The rooster is proud and busy. The flowers are big and bright. What do you feel when you look at them?",
        "El gallo está orgulloso y ocupado. Las flores son grandes y brillantes. ¿Qué sientes tú al mirarlos?",
        "proud|busy|bright|happy|big",
      ),
      hard: a(
        "Every feather has tiny lines. I painted them one by one. The whole set of 30 scrolls took me about ten years!",
        "Cada pluma tiene líneas pequeñitas. Las pinté una por una. ¡La serie completa de 30 rollos me tomó unos diez años!",
        "feather|feathers|lines|30|scrolls|ten|years",
      ),
      secret: a(
        "Look at the top left. A tiny bird is sitting on a branch, looking down at the chickens!",
        "Mira arriba a la izquierda. ¡Un pajarito está sentado en una rama, mirando a las gallinas!",
        "tiny|bird|branch|chickens|top",
      ),
    },
  },
  {
    id: "hicks-kingdom",
    w: 1100,
    h: 842,
    tags: ["painting"],
    artist: "Edward Hicks",
    short: "Hicks",
    year: p(
      "about 1826 (one of many versions he painted until 1849)",
      "hacia 1826 (una de muchas versiones que pintó hasta 1849)",
    ),
    place: p("Pennsylvania, United States", "Pensilvania, Estados Unidos"),
    title: p("Peaceable Kingdom", "El reino apacible"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A little child stands with a lion, a cow, a lamb, a goat and a spotted leopard, all calm together. Far away by a river, a group of men meet under a tree, and a sailing ship floats on the water. Painted words make a frame all around.",
      "Un niño pequeño está con un león, una vaca, un cordero, una cabra y un leopardo con manchas, todos tranquilos juntos. A lo lejos, junto a un río, un grupo de hombres se reúne bajo un árbol y un barco de vela flota en el agua. Palabras pintadas hacen un marco alrededor.",
    ),
    regions: [
      [63, 62, 7, p("the little child", "el niño pequeño"), "child|boy|baby|toddler|children"],
      [70, 59, 7, p("the lion", "el león"), "lion|lions|mane"],
      [
        81,
        87,
        7,
        p("the spotted leopard", "el leopardo con manchas"),
        "leopard|spots|spotted|cheetah|jaguar",
      ],
      [
        18,
        58,
        9,
        p("the people meeting", "la gente que se reúne"),
        "people|men|treaty|penn|meeting|group|lenape|indians",
      ],
      [
        28,
        44,
        7,
        p("the ship on the river", "el barco en el río"),
        "ship|ships|sail|sails|sailboat|river|water",
      ],
    ],
    voices: [
      [
        70,
        59,
        p("The lion", "El león"),
        p(
          "Rrr... no, I will not roar today! In this place, all the animals are friends. Who is your best friend?",
          "Grr... ¡no, hoy no voy a rugir! Aquí todos los animales son amigos. ¿Quién es tu mejor amigo?",
        ),
        p(
          "How nice! Friends make every day better.",
          "¡Qué bonito! Los amigos hacen mejor cada día.",
        ),
      ],
      [
        59,
        68,
        p("The little lamb", "El corderito"),
        p(
          "Baa! I am a little lamb, and I am resting right next to a big wild animal. Would you rest here too?",
          "¡Bee! Soy un corderito y estoy descansando junto a un animal grande y salvaje. ¿Descansarías aquí tú también?",
        ),
        p(
          "Baa! Come and sit in the soft grass with me.",
          "¡Bee! Ven a sentarte conmigo en el pasto suave.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Edward Hicks. I was a Quaker preacher in Pennsylvania. I also painted signs and wagons to earn money.",
        "Soy Edward Hicks. Fui un predicador cuáquero en Pensilvania. También pintaba letreros y carretas para ganar dinero.",
        "hicks|edward|quaker|preacher|pennsylvania|signs|painter",
      ),
      when: a(
        "I painted this one around 1826. I painted the same idea again and again, more than 60 times, until 1849.",
        "Pinté esta hacia 1826. Pinté la misma idea una y otra vez, más de 60 veces, hasta 1849.",
        "1826|1849|60|times|again",
      ),
      where: a(
        "I lived in Newtown, a small town in Pennsylvania, in the United States.",
        "Vivía en Newtown, un pueblo pequeño de Pensilvania, en Estados Unidos.",
        "newtown|pennsylvania|united|states|town",
      ),
      how: a(
        "I used oil paint on canvas. I copied the child and some animals from prints by other artists. I painted the words around the edge by hand, like a sign painter.",
        "Usé óleo sobre lienzo. Copié al niño y algunos animales de grabados de otros artistas. Pinté las palabras del borde a mano, como un pintor de letreros.",
        "oil|paint|canvas|prints|copied|words|sign|hand",
      ),
      why: a(
        "A Bible verse says the wolf will live with the lamb and a little child will lead them. I wanted to show peace. Far away, William Penn makes a treaty with the Lenape people.",
        "Un versículo de la Biblia dice que el lobo vivirá con el cordero y que un niño pequeño los guiará. Quería mostrar la paz. A lo lejos, William Penn hace un tratado con el pueblo lenape.",
        "bible|peace|wolf|lamb|child|penn|treaty|lenape",
      ),
      colors: a(
        "The trees are dark green, the river is light and calm, and the words are gold and red. The lamb is bright white.",
        "Los árboles son verde oscuro, el río es claro y tranquilo, y las palabras son doradas y rojas. El cordero es blanco brillante.",
        "green|gold|red|white|dark|light",
      ),
      feel: a(
        "Wild animals and gentle animals rest side by side. It is quiet and peaceful. What do you feel?",
        "Animales salvajes y animales mansos descansan lado a lado. Todo está tranquilo y en paz. ¿Qué sientes tú?",
        "peaceful|quiet|calm|safe|gentle|peace",
      ),
      hard: a(
        "I learned how lions and leopards look from prints by other artists. Painting all the animals together, calm and close, took care.",
        "Aprendí cómo son los leones y los leopardos con grabados de otros artistas. Pintar a todos los animales juntos, tranquilos y cerca, requirió cuidado.",
        "lions|leopards|prints|artists|animals",
      ),
      secret: a(
        "Look in the four corners. Each one has a little lamb and the same three words: meekness, innocence and liberty. They are in four languages!",
        "Mira en las cuatro esquinas. Cada una tiene un corderito y las mismas tres palabras: mansedumbre, inocencia y libertad. ¡Están en cuatro idiomas!",
        "corners|lamb|words|languages|four|liberty",
      ),
    },
  },
  {
    id: "marc-bull",
    w: 843,
    h: 561,
    tags: ["print"],
    artist: "Franz Marc",
    short: "Marc",
    year: p("1912", "1912"),
    place: p("Germany", "Alemania"),
    title: p("The Bull", "El toro"),
    medium: p("Woodcut on Japanese paper", "Grabado en madera sobre papel japonés"),
    alt: p(
      "A black and white print. A big white bull is lying down and curled up, with its head turned to the side. Strong black shapes fill the space around it, and a small white leaf shines in the top right.",
      "Un grabado en blanco y negro. Un toro grande y blanco está echado y enroscado, con la cabeza de lado. Formas negras y fuertes llenan el espacio alrededor, y una hojita blanca brilla arriba a la derecha.",
    ),
    regions: [
      [48, 38, 14, p("the white bull", "el toro blanco"), "bull|cow|ox|animal|body|back"],
      [
        63,
        56,
        8,
        p("the head and nose", "la cabeza y la nariz"),
        "head|nose|face|snout|nostril|mouth|eye",
      ],
      [30, 62, 8, p("the legs", "las patas"), "leg|legs|hoof|hooves|feet|foot|knee"],
      [76, 25, 5, p("the little leaf", "la hojita"), "leaf|leaves|plant|tree"],
      [
        24,
        28,
        8,
        p("the black shapes", "las formas negras"),
        "black|dark|shapes|shape|background|shadow",
      ],
    ],
    voices: [
      [
        48,
        38,
        p("The bull", "El toro"),
        p(
          "Mooo. I am a big bull, but right now I am resting, curled up like a sleepy cat. Do you curl up when you sleep?",
          "Muuu. Soy un toro grande, pero ahora estoy descansando, enroscado como un gato dormilón. ¿Tú te enroscas cuando duermes?",
        ),
        p(
          "Me too! Now I will close my eyes. Mooo.",
          "¡Yo también! Ahora voy a cerrar los ojos. Muuu.",
        ),
      ],
      [
        76,
        25,
        p("The little leaf", "La hojita"),
        p(
          "Hi! I am a tiny leaf, up in the corner. The bull is big and I am small. Can you find something small near you?",
          "¡Hola! Soy una hojita, arriba en la esquina. El toro es grande y yo soy pequeña. ¿Puedes encontrar algo pequeño cerca de ti?",
        ),
        p(
          "Nice finding! Small things are special too.",
          "¡Bien encontrado! Las cosas pequeñas también son especiales.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Franz Marc, an artist from Germany. I painted and printed animals much more than people.",
        "Soy Franz Marc, un artista de Alemania. Pinté y grabé animales mucho más que personas.",
        "franz|marc|germany|german|artist|animals",
      ),
      when: a(
        "I made this print in 1912, more than 100 years ago.",
        "Hice este grabado en 1912, hace más de 100 años.",
        "1912|100|years|ago",
      ),
      where: a(
        "I lived in Germany. With my friend Wassily Kandinsky, I started a group of artists called the Blue Rider.",
        "Vivía en Alemania. Con mi amigo Vasili Kandinsky, empecé un grupo de artistas llamado El Jinete Azul.",
        "germany|kandinsky|blue|rider|group|friend",
      ),
      how: a(
        "It is a woodcut. I carved away parts of a wooden block. Those parts stay white. Then I put black ink on the block and pressed paper on it.",
        "Es un grabado en madera. Corté partes de un bloque de madera. Esas partes quedan blancas. Luego puse tinta negra en el bloque y apreté papel encima.",
        "woodcut|wood|block|carved|ink|paper|pressed",
      ),
      why: a(
        "I loved animals. I painted horses, cows, deer, foxes and cats. Animals were my favorite thing to show.",
        "Me encantaban los animales. Pinté caballos, vacas, venados, zorros y gatos. Los animales eran lo que más me gustaba mostrar.",
        "animals|horses|cows|deer|foxes|cats|loved",
      ),
      colors: a(
        "This print is only black and white. In my paintings I used bold colors: blue horses, yellow cows and red deer!",
        "Este grabado es solo blanco y negro. En mis pinturas usé colores fuertes: ¡caballos azules, vacas amarillas y venados rojos!",
        "black|white|blue|yellow|red|bold|colors",
      ),
      feel: a(
        "The bull is resting, but the black shapes look strong and full of energy. What do you feel?",
        "El toro descansa, pero las formas negras se ven fuertes y llenas de energía. ¿Qué sientes tú?",
        "resting|strong|energy|calm|sleepy",
      ),
      hard: a(
        "When you carve wood, you cannot erase. If I cut away too much, that part is white forever.",
        "Cuando tallas madera, no puedes borrar. Si cortaba de más, esa parte quedaba blanca para siempre.",
        "carve|wood|erase|cut|white",
      ),
      secret: a(
        "One year before, I made a big painting of a white bull resting, too. This print is like its little cousin.",
        "Un año antes, también hice una pintura grande de un toro blanco descansando. Este grabado es como su primito.",
        "painting|white|bull|resting|cousin",
      ),
    },
  },
  {
    id: "havell-duck",
    w: 1100,
    h: 742,
    tags: ["print", "book"],
    artist: "John James Audubon and Robert Havell",
    short: "Audubon",
    year: p("1836 (from a book made 1826–1839)", "1836 (de un libro hecho entre 1826 y 1839)"),
    place: p(
      "Painted in North America, printed in London, England",
      "Pintado en Norteamérica, impreso en Londres, Inglaterra",
    ),
    title: p(
      "Harlequin Duck (from The Birds of America)",
      "Pato arlequín (de Las aves de América)",
    ),
    medium: p(
      "Hand-colored engraving with aquatint, after a painting by Audubon",
      "Grabado coloreado a mano con aguatinta, según una pintura de Audubon",
    ),
    alt: p(
      "Three ducks by the sea. A blue duck with white stripes and orange sides stands on the left. A brown duck sits on the sand. A gray duck on a mossy rock stretches its neck up high. A shell and a crab lie on the sand.",
      "Tres patos junto al mar. Un pato azul con rayas blancas y costados anaranjados está de pie a la izquierda. Un pato café está sentado en la arena. Un pato gris sobre una roca con musgo estira el cuello hacia arriba. Una concha y un cangrejo están en la arena.",
    ),
    regions: [
      [35, 55, 12, p("the blue duck", "el pato azul"), "duck|ducks|drake|bird|birds|stripes"],
      [
        64,
        64,
        10,
        p("the brown duck sitting", "el pato café sentado"),
        "brown|sitting|female|mom|mother",
      ],
      [80, 50, 9, p("the mossy rock", "la roca con musgo"), "rock|rocks|stone|moss|mossy|grass"],
      [
        43,
        76,
        6,
        p("the shell and the crab", "la concha y el cangrejo"),
        "shell|shells|crab|crabs|clam|claw",
      ],
      [
        17,
        60,
        8,
        p("the sea and cliffs", "el mar y los acantilados"),
        "sea|water|ocean|cliff|cliffs|mountain|beach",
      ],
    ],
    voices: [
      [
        35,
        55,
        p("The blue duck", "El pato azul"),
        p(
          "Quack! Look at my blue feathers and my white stripes. I look like I am wearing a fancy costume! What colors do you like to wear?",
          "¡Cuac! Mira mis plumas azules y mis rayas blancas. ¡Parece que llevo un disfraz elegante! ¿Qué colores te gusta usar?",
        ),
        p(
          "Great choice! You would look fancy too.",
          "¡Buena elección! Tú también te verías elegante.",
        ),
      ],
      [
        43,
        76,
        p("The little crab", "El cangrejito"),
        p(
          "Click, click! I am a little crab on the sand. Ducks like to eat crabs, so I am hiding. Where should I hide?",
          "¡Clic, clic! Soy un cangrejito en la arena. A los patos les gusta comer cangrejos, así que me escondo. ¿Dónde me escondo?",
        ),
        p(
          "Good idea! I will scuttle there fast. Bye!",
          "¡Buena idea! Voy para allá rapidito. ¡Adiós!",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am John James Audubon. I painted the birds of America. Robert Havell, an engraver in London, made the prints from my paintings.",
        "Soy John James Audubon. Pinté las aves de América. Robert Havell, un grabador de Londres, hizo los grabados a partir de mis pinturas.",
        "audubon|painted|birds|america|havell|engraver|london|prints",
      ),
      when: a(
        "Havell finished this print in 1836. Our whole book took from 1826 to 1839, more than 12 years!",
        "Havell terminó este grabado en 1836. ¡Todo nuestro libro tomó de 1826 a 1839, más de 12 años!",
        "1836|1826|1839|12|years",
      ),
      where: a(
        "I traveled all over North America to find birds. The prints were made in London, in England.",
        "Viajé por toda Norteamérica para encontrar aves. Los grabados se hicieron en Londres, en Inglaterra.",
        "north|america|london|england|traveled",
      ),
      how: a(
        "I painted each bird its real size. Havell cut my picture into a copper plate, printed it, and then people painted the colors on by hand.",
        "Pinté cada ave de su tamaño real. Havell grabó mi dibujo en una placa de cobre, lo imprimió y luego unas personas pintaron los colores a mano.",
        "painted|real|size|copper|plate|printed|hand|colors",
      ),
      why: a(
        "I wanted to show every kind of bird in America. Our book, The Birds of America, has 435 pictures of birds.",
        "Quería mostrar todas las clases de aves de América. Nuestro libro, Las aves de América, tiene 435 imágenes de aves.",
        "birds|america|book|435|pictures|every",
      ),
      colors: a(
        "The father duck is dark blue with white stripes and orange sides. The mother is brown. Every color was added by hand.",
        "El papá pato es azul oscuro con rayas blancas y costados anaranjados. La mamá es café. Cada color se añadió a mano.",
        "blue|white|orange|brown|stripes|hand",
      ),
      feel: a(
        "The ducks look alive, like they might swim away. What do you feel when you see them?",
        "Los patos se ven vivos, como si fueran a irse nadando. ¿Qué sientes tú al verlos?",
        "alive|real|swim|happy|calm",
      ),
      hard: a(
        "I wanted the birds real size, so the pages are huge, almost as tall as a child! Big birds had to bend to fit.",
        "Quería las aves de tamaño real, así que las páginas son enormes, ¡casi tan altas como un niño! Las aves grandes tenían que doblarse para caber.",
        "real|size|pages|huge|big|tall|fit",
      ),
      secret: a(
        "It is called a harlequin duck because its bright patterns look like the costume of a harlequin, a funny clown.",
        "Se llama pato arlequín porque sus dibujos brillantes parecen el disfraz de un arlequín, un payaso chistoso.",
        "harlequin|costume|clown|patterns|bright",
      ),
    },
  },
  {
    id: "egypt-cat",
    w: 600,
    h: 900,
    tags: ["sculpture", "ancient"],
    artist: "Woodworkers of ancient Egypt",
    short: "The Egyptian woodworkers",
    year: p("between 664 and 32 BCE", "entre 664 y 32 a. C."),
    place: p("Egypt", "Egipto"),
    title: p("Cat Coffin", "Ataúd de gato"),
    medium: p("Wood and plaster", "Madera y yeso"),
    alt: p(
      "A wooden cat sits up tall on a long wooden box. It has pointy ears, a calm face and long front legs. Bits of old white plaster cover its brown body.",
      "Un gato de madera está sentado muy derecho sobre una caja larga de madera. Tiene orejas puntiagudas, una cara tranquila y patas delanteras largas. Restos de yeso blanco antiguo cubren su cuerpo café.",
    ),
    regions: [
      [56, 18, 8, p("the cat's face", "la cara del gato"), "cat|cats|kitty|face|head|nose|eyes"],
      [50, 9, 7, p("the pointy ears", "las orejas puntiagudas"), "ear|ears|pointy"],
      [32, 50, 12, p("the body", "el cuerpo"), "body|back|chest|plaster|tummy"],
      [
        47,
        66,
        8,
        p("the front legs and paws", "las patas delanteras"),
        "paw|paws|leg|legs|feet|foot",
      ],
      [51, 83, 13, p("the wooden base", "la base de madera"), "box|base|block|stand|board|bottom"],
    ],
    voices: [
      [
        56,
        18,
        p("The wooden cat", "El gato de madera"),
        p(
          "Meow! I have been sitting up straight for more than 2,000 years. Can you sit up tall like me?",
          "¡Miau! Llevo más de 2.000 años sentado muy derecho. ¿Puedes sentarte derecho como yo?",
        ),
        p("Purr... You sit very nicely! Good job.", "Purr... ¡Te sientas muy bien! Buen trabajo."),
      ],
      [
        50,
        9,
        p("The pointy ears", "Las orejas puntiagudas"),
        p(
          "We are two pointy ears. We listen to every little sound. What can you hear right now?",
          "Somos dos orejas puntiagudas. Escuchamos cada sonidito. ¿Qué oyes tú ahora mismo?",
        ),
        p(
          "We heard it too! Thank you for listening.",
          "¡Nosotras también lo oímos! Gracias por escuchar.",
        ),
      ],
    ],
    answers: {
      who: a(
        "Nobody knows our names. We were woodworkers in ancient Egypt. We carved animal coffins like this one.",
        "Nadie sabe nuestros nombres. Fuimos carpinteros en el antiguo Egipto. Tallamos ataúdes de animales como este.",
        "egypt|egyptian|woodworkers|carved|nobody|names|ancient",
      ),
      when: a(
        "Between 664 and 32 BCE. That is more than 2,000 years ago!",
        "Entre 664 y 32 a. C. ¡Eso fue hace más de 2.000 años!",
        "664|2000|2,000|years|ago|ancient",
      ),
      where: a(
        "In Egypt, a land in Africa along the Nile River. People gave coffins like this at temples.",
        "En Egipto, una tierra de África a lo largo del río Nilo. La gente llevaba ataúdes como este a los templos.",
        "egypt|nile|africa|temples|river",
      ),
      how: a(
        "We carved the cat from wood. Then we covered it with plaster to make it smooth. Now much of the plaster is gone.",
        "Tallamos el gato en madera. Luego lo cubrimos con yeso para que quedara liso. Ahora mucho del yeso ya no está.",
        "carved|wood|plaster|smooth",
      ),
      why: a(
        "It is a coffin for a cat. People gave it to Bastet, a goddess who could look like a cat. They hoped she would help them.",
        "Es un ataúd para un gato. La gente se lo daba a Bastet, una diosa que podía parecer un gato. Esperaban que ella los ayudara.",
        "coffin|cat|bastet|goddess|help",
      ),
      colors: a(
        "Today you see brown wood and bits of white plaster. Time has worn much of it away.",
        "Hoy ves madera café y pedacitos de yeso blanco. El tiempo ha gastado mucho.",
        "brown|wood|white|plaster|time",
      ),
      feel: a(
        "The cat sits very still and calm, like it is waiting. What do you feel when you look at it?",
        "El gato está muy quieto y tranquilo, como si esperara. ¿Qué sientes tú al mirarlo?",
        "calm|still|waiting|quiet|proud",
      ),
      hard: a(
        "The coffin had to hold a cat mummy, a cat wrapped in cloth. So we made a box in the shape of a real cat.",
        "El ataúd tenía que guardar una momia de gato, un gato envuelto en tela. Así que hicimos una caja con la forma de un gato de verdad.",
        "mummy|cloth|wrapped|box|shape|real",
      ),
      secret: a(
        "People in Egypt loved cats. They linked cats with Bastet, a kind, motherly goddess.",
        "La gente de Egipto quería mucho a los gatos. Relacionaban a los gatos con Bastet, una diosa buena y maternal.",
        "cats|loved|bastet|motherly|goddess|kind",
      ),
    },
  },
];
