// Meet the Artists, part 1: real artworks in the public domain (images in /access-practice-lab/masterworks/, sources in
// masters-credits.js). The artist speaks in the first person, but every answer keeps to well-documented facts about
// the artist and the work; nothing is made up about a real person. Spanish is a draft for native-speaker review.
//
// Shape (see masters-model.js `normalizeWork`):
//   regions: [x%, y%, radius%, label, "accepted|words"]: the five details that "Bring it back" restores
//   voices:  [x%, y%, who, says, reply]: things in the artwork that talk when tapped
//   answers: { intent: [english, spanish, "fact|words"] }: what the artist says, and the facts a learner can reuse
const p = (en, es) => ({ en, es });
const a = (en, es, facts) => [en, es, facts];

export const WORKS_A = [
  {
    id: "hokusai-wave",
    w: 1100,
    h: 739,
    tags: ["print"],
    artist: "Katsushika Hokusai",
    short: "Hokusai",
    year: p("about 1831", "hacia 1831"),
    place: p("Japan", "Japón"),
    title: p(
      "Under the Wave off Kanagawa (The Great Wave)",
      "Bajo la ola de Kanagawa (La gran ola)",
    ),
    medium: p("Woodblock print", "Grabado en madera"),
    alt: p(
      "A huge blue wave curls over three long boats. White foam at its top looks like claws. Far away, small and calm, is snowy Mount Fuji.",
      "Una enorme ola azul se curva sobre tres barcas largas. La espuma blanca de arriba parece garras. A lo lejos, pequeño y tranquilo, está el monte Fuji con nieve.",
    ),
    regions: [
      [
        28,
        38,
        22,
        p("the giant wave", "la ola gigante"),
        "wave|waves|water|sea|ocean|tsunami|crest|curl",
      ],
      [64, 70, 12, p("Mount Fuji", "el monte Fuji"), "mountain|fuji|mount|volcano|peak|snow"],
      [22, 74, 14, p("the boats", "las barcas"), "boat|boats|ship|rowers|people|men|fishermen|row"],
      [62, 22, 18, p("the gray sky", "el cielo gris"), "sky|cloud|clouds|gray|grey|dark"],
      [
        42,
        20,
        10,
        p("the white foam", "la espuma blanca"),
        "foam|spray|white|claw|claws|finger|fingers|splash|drops",
      ],
    ],
    voices: [
      [
        30,
        30,
        p("The wave", "La ola"),
        p(
          "I am the biggest wave in the sea! I reach up with my white claws. Are you scared of me, or do you think I am beautiful?",
          "¡Soy la ola más grande del mar! Subo con mis garras blancas. ¿Me tienes miedo o crees que soy hermosa?",
        ),
        p(
          "Splash! Thank you for talking to a wave. Not many people do.",
          "¡Splash! Gracias por hablar con una ola. Poca gente lo hace.",
        ),
      ],
      [
        64,
        70,
        p("Mount Fuji", "El monte Fuji"),
        p(
          "I look small here, but I am the tallest mountain in Japan. The sea moves, but I stay still. What do you see from where you stand?",
          "Aquí me veo pequeño, pero soy la montaña más alta de Japón. El mar se mueve, pero yo me quedo quieto. ¿Qué ves desde donde estás?",
        ),
        p(
          "Good answer. Mountains are patient listeners.",
          "Buena respuesta. Las montañas escuchan con paciencia.",
        ),
      ],
      [
        22,
        74,
        p("The people in the boat", "La gente en la barca"),
        p(
          "Hold on! We row together so the wave does not tip our boat. What should we do next?",
          "¡Agárrate! Remamos juntos para que la ola no voltee la barca. ¿Qué hacemos ahora?",
        ),
        p(
          "Good idea! We will try it. Row, row, row!",
          "¡Buena idea! Lo vamos a intentar. ¡Rema, rema, rema!",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Katsushika Hokusai, an artist from Japan. I changed my artist name many times in my life, more than thirty times!",
        "Soy Katsushika Hokusai, un artista de Japón. Cambié mi nombre de artista muchas veces en mi vida, ¡más de treinta veces!",
        "hokusai|japan|japanese|artist|name",
      ),
      when: a(
        "I made this print around 1831. I was about 70 years old.",
        "Hice este grabado hacia 1831. Tenía unos 70 años.",
        "1831|70|old",
      ),
      where: a(
        "I lived in Edo, the city that is now called Tokyo, in Japan.",
        "Vivía en Edo, la ciudad que hoy se llama Tokio, en Japón.",
        "edo|tokyo|japan",
      ),
      how: a(
        "It is a woodblock print. I drew the picture. Carvers cut it into wooden blocks, one block for each color. Then printers pressed paper onto the inked blocks, so we could make many copies.",
        "Es un grabado en madera. Yo dibujé la imagen. Unos tallistas la cortaron en bloques de madera, un bloque para cada color. Luego los impresores apretaron papel sobre los bloques con tinta, y así hicimos muchas copias.",
        "woodblock|wood|block|blocks|print|carve|carved|copies|paper|ink",
      ),
      why: a(
        "I made a set of pictures called Thirty-six Views of Mount Fuji. I wanted to show the mountain from many places. Here it hides behind a giant wave.",
        "Hice una serie llamada Treinta y seis vistas del monte Fuji. Quería mostrar la montaña desde muchos lugares. Aquí se esconde detrás de una ola gigante.",
        "fuji|mountain|views|series|thirty-six|wave",
      ),
      colors: a(
        "I used a strong blue called Prussian blue. It was a new color in Japan then, and people loved it.",
        "Usé un azul fuerte llamado azul de Prusia. Era un color nuevo en Japón y a la gente le encantó.",
        "blue|prussian|color",
      ),
      feel: a(
        "The people are small and the wave is huge. Some visitors feel how strong nature is. What do you feel?",
        "La gente es pequeña y la ola es enorme. Algunas personas sienten lo fuerte que es la naturaleza. ¿Qué sientes tú?",
        "strong|nature|small|huge|scared|power",
      ),
      hard: a(
        "Every color needed its own block, and the blocks had to line up perfectly. One mistake and the colors slide!",
        "Cada color necesitaba su propio bloque, y los bloques tenían que coincidir perfectamente. ¡Un error y los colores se mueven!",
        "block|blocks|line|colors|mistake",
      ),
      secret: a(
        "Look at the foam at the top of the wave. It looks like claws, or fingers, reaching for the boats.",
        "Mira la espuma arriba de la ola. Parece garras, o dedos, que quieren atrapar las barcas.",
        "claws|fingers|foam|boats",
      ),
    },
  },
  {
    id: "vangogh-starry",
    w: 1100,
    h: 878,
    tags: ["painting"],
    artist: "Vincent van Gogh",
    short: "Van Gogh",
    year: p("1889", "1889"),
    place: p(
      "France (the artist was from the Netherlands)",
      "Francia (el artista era de los Países Bajos)",
    ),
    title: p("The Starry Night", "La noche estrellada"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A night sky full of swirling wind and glowing stars over a quiet village. A tall, dark tree like a flame rises on the left. A bright yellow moon shines in the top right corner.",
      "Un cielo nocturno lleno de viento en remolinos y estrellas brillantes sobre un pueblo tranquilo. A la izquierda se alza un árbol alto y oscuro como una llama. Una luna amarilla brilla arriba a la derecha.",
    ),
    regions: [
      [
        48,
        32,
        18,
        p("the swirling sky", "el cielo en remolinos"),
        "sky|swirl|swirls|swirling|wind|spiral|curl|wave",
      ],
      [88, 15, 10, p("the moon", "la luna"), "moon|crescent|yellow|light"],
      [20, 55, 14, p("the dark tree", "el árbol oscuro"), "tree|cypress|flame|fire|dark|tall"],
      [
        64,
        82,
        16,
        p("the village", "el pueblo"),
        "village|town|houses|house|church|homes|windows|steeple",
      ],
      [
        34,
        52,
        9,
        p("the bright stars", "las estrellas brillantes"),
        "star|stars|glow|shine|shining|bright|twinkle",
      ],
    ],
    voices: [
      [
        20,
        55,
        p("The tall tree", "El árbol alto"),
        p(
          "I am a cypress tree. I reach up and up, like a dark green flame. If you could climb me, what would you touch at the top?",
          "Soy un ciprés. Crezco hacia arriba, como una llama verde oscura. Si pudieras subirme, ¿qué tocarías arriba?",
        ),
        p("I like that! I will keep reaching.", "¡Me gusta! Voy a seguir creciendo."),
      ],
      [
        88,
        15,
        p("The moon", "La luna"),
        p(
          "I am glowing so bright tonight that I have rings of light around me. Who is still awake down there? What are they doing?",
          "Esta noche brillo tanto que tengo anillos de luz. ¿Quién está despierto allá abajo? ¿Qué hace?",
        ),
        p(
          "Thank you. I will shine a little brighter for you.",
          "Gracias. Voy a brillar un poco más para ti.",
        ),
      ],
      [
        64,
        82,
        p("A sleepy house", "Una casa con sueño"),
        p(
          "Shh. Everyone inside me is sleeping. Only one window still has a light on. Who do you think is awake?",
          "Shh. Todos adentro duermen. Solo una ventana tiene la luz encendida. ¿Quién crees que está despierto?",
        ),
        p("Maybe you are right. Good night!", "Tal vez tienes razón. ¡Buenas noches!"),
      ],
    ],
    answers: {
      who: a(
        "I am Vincent van Gogh, a painter from the Netherlands. I moved to France to paint.",
        "Soy Vincent van Gogh, un pintor de los Países Bajos. Me mudé a Francia para pintar.",
        "van gogh|vincent|netherlands|dutch|painter|france",
      ),
      when: a("I painted it in June 1889.", "La pinté en junio de 1889.", "1889|june"),
      where: a(
        "I was staying at a hospital in Saint-Rémy, in the south of France. From my window I could see the hills and the sky.",
        "Estaba en un hospital en Saint-Rémy, en el sur de Francia. Desde mi ventana veía las colinas y el cielo.",
        "france|hospital|window|saint-rémy|remy|hills",
      ),
      how: a(
        "I used oil paint, thick like butter. You can still see my brushstrokes: short lines that swirl and move.",
        "Usé óleo, espeso como mantequilla. Todavía se ven mis pinceladas: líneas cortas que giran y se mueven.",
        "oil|paint|thick|brush|brushstrokes|lines|swirl",
      ),
      why: a(
        "I loved the night sky. I once wrote to my brother Theo that the night is even more richly colored than the day.",
        "Me encantaba el cielo de noche. Una vez le escribí a mi hermano Theo que la noche tiene colores aún más ricos que el día.",
        "night|sky|stars|theo|brother|colors",
      ),
      colors: a(
        "Deep blues for the night, and bright yellow and white for the moon and the stars.",
        "Azules profundos para la noche, y amarillo y blanco brillantes para la luna y las estrellas.",
        "blue|yellow|white|color|colors",
      ),
      feel: a(
        "The sky moves like wind and water. I wanted the night to feel alive.",
        "El cielo se mueve como el viento y el agua. Quería que la noche se sintiera viva.",
        "alive|moving|wind|exciting|calm|dream",
      ),
      hard: a(
        "I painted the view from memory, in the daytime. The village is partly from my imagination.",
        "Pinté la vista de memoria, de día. El pueblo es en parte de mi imaginación.",
        "memory|daytime|imagination|imagine",
      ),
      secret: a(
        "Many people think the bright star near the hills is the morning star, the planet Venus. I saw it from my window before sunrise.",
        "Mucha gente piensa que la estrella brillante cerca de las colinas es el lucero del alba, el planeta Venus. La vi desde mi ventana antes del amanecer.",
        "venus|morning|star|planet|sunrise",
      ),
    },
  },
  {
    id: "monet-bridge",
    w: 717,
    h: 900,
    tags: ["painting"],
    artist: "Claude Monet",
    short: "Monet",
    year: p("1899", "1899"),
    place: p("France", "Francia"),
    title: p("Bridge over a Pond of Water Lilies", "Puente sobre un estanque de nenúfares"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A curved green footbridge crosses a quiet pond. The water is covered with round lily pads and small pink and white flowers. Thick green trees and grass fill the rest.",
      "Un puente verde y curvo cruza un estanque tranquilo. El agua está cubierta de hojas redondas de nenúfar y pequeñas flores rosadas y blancas. Árboles y pasto verdes llenan el resto.",
    ),
    regions: [
      [
        50,
        32,
        22,
        p("the green bridge", "el puente verde"),
        "bridge|footbridge|curve|curved|arch|railing",
      ],
      [
        50,
        74,
        22,
        p("the water lilies", "los nenúfares"),
        "lily|lilies|lilypad|pads|pad|flower|flowers|pink|leaves",
      ],
      [20, 14, 14, p("the trees", "los árboles"), "tree|trees|willow|branches|leaves"],
      [78, 58, 14, p("the pond", "el estanque"), "pond|water|lake|reflection|reflections"],
      [
        92,
        40,
        9,
        p("the tall plants", "las plantas altas"),
        "plants|plant|grass|reeds|bushes|green",
      ],
    ],
    voices: [
      [
        50,
        32,
        p("The bridge", "El puente"),
        p(
          "People walk over me every day to look at the flowers. If you stood on me, what would you look at first?",
          "La gente camina sobre mí cada día para ver las flores. Si te pararas sobre mí, ¿qué mirarías primero?",
        ),
        p(
          "Then come and stand here. I will hold you up.",
          "Entonces ven y párate aquí. Yo te sostengo.",
        ),
      ],
      [
        50,
        74,
        p("A water lily", "Un nenúfar"),
        p(
          "I float on the water all day. I open in the sun. What would you like to float on?",
          "Floto en el agua todo el día. Me abro con el sol. ¿Sobre qué te gustaría flotar?",
        ),
        p("That sounds fun. Float gently!", "Suena divertido. ¡Flota despacito!"),
      ],
    ],
    answers: {
      who: a(
        "I am Claude Monet, a painter from France. People call my style Impressionism.",
        "Soy Claude Monet, un pintor de Francia. A mi estilo lo llaman impresionismo.",
        "monet|claude|france|french|painter|impressionism|impressionist",
      ),
      when: a("I painted it in 1899.", "Lo pinté en 1899.", "1899"),
      where: a(
        "In my own garden in Giverny, a village in France. I designed it with a pond and a bridge.",
        "En mi propio jardín en Giverny, un pueblo de Francia. Lo diseñé con un estanque y un puente.",
        "garden|giverny|france|pond|home",
      ),
      how: a(
        "I painted outside, quickly, with small dabs of color, to catch the light.",
        "Pinté afuera, rápido, con toquecitos de color, para atrapar la luz.",
        "outside|quickly|fast|dabs|dots|light|brush|oil",
      ),
      why: a(
        "I loved my garden. I painted the water lilies again and again, at different times of day.",
        "Me encantaba mi jardín. Pinté los nenúfares una y otra vez, a distintas horas del día.",
        "garden|love|loved|lilies|again|times",
      ),
      colors: a(
        "Many, many greens, with dots of pink, white and yellow for the flowers.",
        "Muchísimos verdes, con puntos rosados, blancos y amarillos para las flores.",
        "green|greens|pink|white|yellow",
      ),
      feel: a(
        "Calm and quiet, like a warm summer afternoon.",
        "Tranquilo y callado, como una tarde cálida de verano.",
        "calm|quiet|peaceful|summer|relaxed",
      ),
      hard: a(
        "Light changes every minute! I had to paint fast before it changed.",
        "¡La luz cambia cada minuto! Tenía que pintar rápido antes de que cambiara.",
        "light|changes|fast|quickly|minute",
      ),
      secret: a(
        "My bridge is in the Japanese style. I collected Japanese prints, and some were by Hokusai!",
        "Mi puente es de estilo japonés. Coleccionaba grabados japoneses, ¡y algunos eran de Hokusai!",
        "japanese|japan|hokusai|prints",
      ),
    },
  },
  {
    id: "vermeer-milkmaid",
    w: 803,
    h: 900,
    tags: ["painting"],
    artist: "Johannes Vermeer",
    short: "Vermeer",
    year: p("about 1660", "hacia 1660"),
    place: p("The Netherlands", "Países Bajos"),
    title: p("The Milkmaid", "La lechera"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A woman in a yellow top and a deep blue apron slowly pours milk from a jug into a bowl. Bread sits on the table. Soft light comes in through a window on the left.",
      "Una mujer con blusa amarilla y delantal azul oscuro vierte leche despacio de una jarra a un tazón. Hay pan en la mesa. Una luz suave entra por una ventana a la izquierda.",
    ),
    regions: [
      [38, 52, 9, p("the milk", "la leche"), "milk|pour|pouring|jug|pitcher|bowl|white"],
      [5, 20, 7, p("the window", "la ventana"), "window|light|glass|sun|sunlight"],
      [28, 68, 13, p("the bread", "el pan"), "bread|basket|food|table|loaf"],
      [72, 66, 12, p("the blue apron", "el delantal azul"), "apron|blue|skirt|dress|cloth"],
      [56, 22, 10, p("the woman", "la mujer"), "woman|maid|milkmaid|lady|cap|servant|face"],
    ],
    voices: [
      [
        56,
        25,
        p("The milkmaid", "La lechera"),
        p(
          "Shh, I am pouring very slowly so I do not spill. What do you think I am making?",
          "Shh, vierto muy despacio para no derramar. ¿Qué crees que estoy preparando?",
        ),
        p("Maybe! I will share some with you.", "¡Quizás! Te voy a dar un poco."),
      ],
      [
        28,
        68,
        p("The bread", "El pan"),
        p(
          "I am crunchy, and the light makes little sparkles on me. How would you describe the smell in this kitchen?",
          "Soy crujiente, y la luz me pone brillitos. ¿Cómo describirías el olor de esta cocina?",
        ),
        p("Mmm. You made me hungry.", "Mmm. Me diste hambre."),
      ],
    ],
    answers: {
      who: a(
        "I am Johannes Vermeer, a painter from the city of Delft, in the Netherlands.",
        "Soy Johannes Vermeer, un pintor de la ciudad de Delft, en los Países Bajos.",
        "vermeer|johannes|delft|netherlands|dutch|painter",
      ),
      when: a("About 1660.", "Hacia 1660.", "1660"),
      where: a(
        "In Delft, in the Netherlands. I painted rooms full of quiet light.",
        "En Delft, en los Países Bajos. Pintaba cuartos llenos de luz tranquila.",
        "delft|netherlands|room|rooms",
      ),
      how: a(
        "Oil paint on canvas. I put tiny dots of light paint on the bread so it looks like it sparkles.",
        "Óleo sobre lienzo. Puse puntitos de pintura clara en el pan para que pareciera brillar.",
        "oil|paint|canvas|dots|tiny|light|sparkle",
      ),
      why: a(
        "I loved quiet moments of everyday life. Pouring milk is a small thing, but I made it look important.",
        "Me encantaban los momentos tranquilos de la vida diaria. Verter leche es algo pequeño, pero lo hice ver importante.",
        "everyday|quiet|life|moment|milk|important",
      ),
      colors: a(
        "Yellow and blue. My blue is called ultramarine. It was made from a stone called lapis lazuli, and it was very expensive.",
        "Amarillo y azul. Mi azul se llama ultramar. Se hacía de una piedra llamada lapislázuli y era muy caro.",
        "blue|yellow|ultramarine|lapis|stone|expensive",
      ),
      feel: a(
        "Peaceful and careful. Listen. You can almost hear the milk.",
        "Tranquilo y cuidadoso. Escucha. Casi se oye la leche.",
        "peaceful|calm|quiet|careful|slow",
      ),
      hard: a(
        "Light! I studied how the light from the window falls on the wall, the bread and her arms.",
        "¡La luz! Estudié cómo la luz de la ventana cae sobre la pared, el pan y sus brazos.",
        "light|window|study|studied",
      ),
      secret: a(
        "Only about 35 of my paintings are known today. That is not very many!",
        "Hoy se conocen solo unas 35 de mis pinturas. ¡No son muchas!",
        "35|thirty-five|few|paintings",
      ),
    },
  },
  {
    id: "bruegel-hunters",
    w: 1100,
    h: 783,
    tags: ["painting"],
    artist: "Pieter Bruegel the Elder",
    short: "Bruegel",
    year: p("1565", "1565"),
    place: p("Flanders (today Belgium)", "Flandes (hoy Bélgica)"),
    title: p("Hunters in the Snow", "Cazadores en la nieve"),
    medium: p("Oil paint on wood", "Óleo sobre madera"),
    alt: p(
      "Tired hunters and their dogs walk down a snowy hill. Below, a valley with frozen ponds is full of tiny people skating and playing. Dark trees, a flying bird and icy mountains fill the sky.",
      "Cazadores cansados y sus perros bajan una colina nevada. Abajo, un valle con estanques helados está lleno de gente pequeña que patina y juega. Árboles oscuros, un pájaro que vuela y montañas heladas llenan el cielo.",
    ),
    regions: [
      [
        26,
        66,
        14,
        p("the hunters and dogs", "los cazadores y los perros"),
        "hunter|hunters|dog|dogs|men|spear|spears|fox",
      ],
      [
        72,
        72,
        15,
        p("the skaters on the ice", "los patinadores en el hielo"),
        "skate|skaters|skating|ice|frozen|pond|people|playing",
      ],
      [72, 18, 8, p("the flying bird", "el pájaro que vuela"), "bird|birds|crow|fly|flying|magpie"],
      [
        86,
        32,
        12,
        p("the icy mountains", "las montañas heladas"),
        "mountain|mountains|peaks|rocks|cliffs",
      ],
      [12, 52, 8, p("the fire", "el fuego"), "fire|flames|smoke|inn|cook|cooking"],
    ],
    voices: [
      [
        26,
        66,
        p("A tired hunter", "Un cazador cansado"),
        p(
          "Brr! We hunted all day and caught only one small fox. What would you say to cheer us up?",
          "¡Brr! Cazamos todo el día y solo atrapamos un zorrito. ¿Qué nos dirías para animarnos?",
        ),
        p(
          "Ha! Thank you. I feel a little warmer now.",
          "¡Ja! Gracias. Ya siento un poco más de calor.",
        ),
      ],
      [
        72,
        72,
        p("A skater", "Una patinadora"),
        p(
          "Wheee! The pond is frozen, so we can play on the ice. What game would you play here?",
          "¡Yupi! El estanque está helado, así que podemos jugar en el hielo. ¿Qué juego jugarías aquí?",
        ),
        p("Let's play it! Watch out, it is slippery!", "¡Juguemos! ¡Cuidado, resbala!"),
      ],
    ],
    answers: {
      who: a(
        "I am Pieter Bruegel. I was a painter in Flanders. Today that place is Belgium.",
        "Soy Pieter Bruegel. Fui pintor en Flandes. Hoy ese lugar es Bélgica.",
        "bruegel|pieter|flanders|belgium|painter",
      ),
      when: a("I painted it in 1565.", "La pinté en 1565.", "1565"),
      where: a(
        "I lived in Antwerp and then Brussels, busy cities in Flanders.",
        "Viví en Amberes y luego en Bruselas, ciudades con mucha vida en Flandes.",
        "antwerp|brussels|flanders|belgium|city",
      ),
      how: a(
        "Oil paint on a wooden panel. I painted from a high place, so you can see far across the valley.",
        "Óleo sobre un panel de madera. Pinté desde arriba, para que se vea lejos a través del valle.",
        "oil|wood|wooden|panel|high|far|valley",
      ),
      why: a(
        "A rich man asked me for paintings about the times of the year. This one is winter.",
        "Un hombre rico me pidió pinturas sobre las épocas del año. Esta es el invierno.",
        "winter|year|seasons|asked|rich",
      ),
      colors: a(
        "White snow, dark trees, and a cold green-gray sky and ice.",
        "Nieve blanca, árboles oscuros y un cielo y hielo de un gris verdoso frío.",
        "white|dark|green|gray|grey|cold",
      ),
      feel: a(
        "Cold and tired, up close. But far away, people are having fun on the ice!",
        "De cerca, frío y cansancio. ¡Pero a lo lejos la gente se divierte en el hielo!",
        "cold|tired|fun|happy|winter",
      ),
      hard: a(
        "So many tiny people! I painted every skater, every bird and every dog.",
        "¡Tanta gente pequeñita! Pinté cada patinador, cada pájaro y cada perro.",
        "tiny|people|many|small",
      ),
      secret: a(
        "I made six paintings about the year. Five of them still exist today.",
        "Hice seis pinturas sobre el año. Cinco todavía existen hoy.",
        "six|five|year|paintings",
      ),
    },
  },
  {
    id: "leonardo-mona",
    w: 604,
    h: 900,
    tags: ["painting"],
    artist: "Leonardo da Vinci",
    short: "Leonardo",
    year: p("about 1503 to 1519", "hacia 1503 a 1519"),
    place: p("Italy", "Italia"),
    title: p("Mona Lisa", "La Gioconda (Mona Lisa)"),
    medium: p("Oil paint on wood", "Óleo sobre madera"),
    alt: p(
      "A woman with long dark hair and folded hands looks at you with a small, quiet smile. Behind her is a misty, winding landscape with paths, water and a little bridge.",
      "Una mujer de cabello largo y oscuro, con las manos juntas, te mira con una sonrisa pequeña y tranquila. Detrás hay un paisaje con neblina, caminos, agua y un puentecito.",
    ),
    regions: [
      [50, 33, 9, p("her smile", "su sonrisa"), "smile|smiling|mouth|lips|face|happy"],
      [55, 86, 14, p("her hands", "sus manos"), "hand|hands|fingers|folded|arms"],
      [
        14,
        36,
        12,
        p("the misty landscape", "el paisaje con neblina"),
        "landscape|mountain|mountains|mist|misty|fog|water|river|lake",
      ],
      [88, 50, 9, p("the little bridge", "el puentecito"), "bridge|road|path"],
      [36, 26, 10, p("her dark hair", "su cabello oscuro"), "hair|veil|dark|long|head"],
    ],
    voices: [
      [
        50,
        33,
        p("Lisa", "Lisa"),
        p(
          "Millions of people come to look at me. Am I smiling, or not? Tell me what you think.",
          "Millones de personas vienen a mirarme. ¿Estoy sonriendo o no? Dime qué piensas.",
        ),
        p(
          "Hmm. I will keep my secret a little longer.",
          "Mmm. Voy a guardar mi secreto un poco más.",
        ),
      ],
      [
        14,
        36,
        p("The misty road", "El camino con neblina"),
        p(
          "I wind far away into the mountains. Where do you think I go?",
          "Me pierdo a lo lejos entre las montañas. ¿Adónde crees que llego?",
        ),
        p(
          "Maybe one day you will walk me and find out.",
          "Quizás un día me camines y lo descubras.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Leonardo da Vinci. I was a painter, an inventor and a scientist in Italy.",
        "Soy Leonardo da Vinci. Fui pintor, inventor y científico en Italia.",
        "leonardo|vinci|italy|italian|painter|inventor|scientist",
      ),
      when: a(
        "I started it around 1503, and I kept working on it for many years.",
        "La empecé hacia 1503 y seguí trabajando en ella muchos años.",
        "1503|years|many",
      ),
      where: a(
        "In Florence, Italy. Later I took it with me to France.",
        "En Florencia, Italia. Después la llevé conmigo a Francia.",
        "florence|italy|france",
      ),
      how: a(
        "Oil paint on a wooden panel. I used soft, smoky shading, with no hard lines. In Italian it is called sfumato.",
        "Óleo sobre un panel de madera. Usé sombras suaves como humo, sin líneas duras. En italiano se llama sfumato.",
        "oil|wood|wooden|panel|soft|smoky|shading|sfumato",
      ),
      why: a(
        "A merchant in Florence asked me to paint his wife, Lisa.",
        "Un comerciante de Florencia me pidió pintar a su esposa, Lisa.",
        "lisa|wife|merchant|asked|portrait",
      ),
      colors: a(
        "Soft browns, greens and gold, with a blue, misty background.",
        "Cafés suaves, verdes y dorado, con un fondo azul y con neblina.",
        "brown|browns|green|gold|blue|soft",
      ),
      feel: a(
        "Calm, and a little mysterious. Is she smiling or not?",
        "Tranquila, y un poco misteriosa. ¿Sonríe o no?",
        "calm|mysterious|mystery|smile|quiet",
      ),
      hard: a(
        "I was never sure it was finished. I kept adding tiny changes.",
        "Nunca estuve seguro de que estuviera terminada. Seguía haciendo cambios pequeñitos.",
        "finished|changes|years",
      ),
      secret: a(
        "In 1911 someone stole her from the Louvre museum in Paris. She came back two years later.",
        "En 1911 alguien la robó del museo del Louvre en París. Regresó dos años después.",
        "stole|stolen|louvre|1911|paris|museum",
      ),
    },
  },
  {
    id: "rousseau-tiger",
    w: 1100,
    h: 880,
    tags: ["painting"],
    artist: "Henri Rousseau",
    short: "Rousseau",
    year: p("1891", "1891"),
    place: p("France", "Francia"),
    title: p(
      "Surprised! (Tiger in a Tropical Storm)",
      "¡Sorprendido! (Tigre en una tormenta tropical)",
    ),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A striped tiger crouches in thick jungle leaves, eyes wide. Wind bends the plants, thin lines of rain fall, and a flash of lightning crosses the stormy sky.",
      "Un tigre con rayas se agacha entre hojas espesas de la selva, con los ojos muy abiertos. El viento dobla las plantas, caen líneas finas de lluvia y un relámpago cruza el cielo de tormenta.",
    ),
    regions: [
      [55, 64, 13, p("the tiger", "el tigre"), "tiger|stripes|striped|cat|animal|eyes|teeth"],
      [72, 20, 12, p("the lightning", "el relámpago"), "lightning|storm|flash|thunder|sky"],
      [38, 32, 12, p("the rain", "la lluvia"), "rain|raining|lines|wet|drops"],
      [
        86,
        74,
        12,
        p("the big leaves", "las hojas grandes"),
        "leaf|leaves|plants|plant|jungle|green",
      ],
      [
        14,
        28,
        11,
        p("the bending tree", "el árbol que se dobla"),
        "tree|trees|wind|bend|bending|branches|windy",
      ],
    ],
    voices: [
      [
        55,
        62,
        p("The tiger", "El tigre"),
        p(
          "Grrr! The storm surprised me! Should I run, hide or jump? Tell me what to do.",
          "¡Grrr! ¡La tormenta me sorprendió! ¿Corro, me escondo o salto? Dime qué hacer.",
        ),
        p("Okay, I will try that. Thank you, friend!", "Bueno, voy a intentarlo. ¡Gracias, amigo!"),
      ],
      [
        72,
        20,
        p("The lightning", "El relámpago"),
        p(
          "CRACK! I flash across the sky for one second. What did you see when I lit up the jungle?",
          "¡CRAC! Cruzo el cielo en un segundo. ¿Qué viste cuando iluminé la selva?",
        ),
        p(
          "Good eyes! I am too fast for most people.",
          "¡Qué buenos ojos! Soy muy rápido para casi todos.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Henri Rousseau. I worked at a tax office in Paris, and I taught myself to paint.",
        "Soy Henri Rousseau. Trabajaba en una oficina de impuestos en París y aprendí a pintar solo.",
        "rousseau|henri|paris|taught|myself|self-taught|tax|office",
      ),
      when: a("I painted it in 1891.", "Lo pinté en 1891.", "1891"),
      where: a(
        "In Paris, France. I never traveled to a real jungle!",
        "En París, Francia. ¡Nunca viajé a una selva de verdad!",
        "paris|france|jungle|never",
      ),
      how: a(
        "Oil paint on canvas. I painted every leaf by itself, layer after layer. I painted thin silver lines on top for the rain.",
        "Óleo sobre lienzo. Pinté cada hoja por separado, capa tras capa. Encima pinté líneas finas plateadas para la lluvia.",
        "oil|paint|leaf|leaves|layer|layers|lines|silver",
      ),
      why: a(
        "I wanted to show a wild storm in the jungle. I visited the gardens and the zoo in Paris and looked at pictures in books.",
        "Quería mostrar una tormenta salvaje en la selva. Visitaba los jardines y el zoológico de París y miraba dibujos en libros.",
        "storm|jungle|wild|zoo|gardens|books",
      ),
      colors: a(
        "So many greens! I mixed many different greens for the leaves.",
        "¡Muchísimos verdes! Mezclé muchos verdes distintos para las hojas.",
        "green|greens|mixed",
      ),
      feel: a(
        "Surprise! Is the tiger hunting, or is it scared by the storm? You decide.",
        "¡Sorpresa! ¿El tigre está cazando o tiene miedo de la tormenta? Tú decides.",
        "surprise|surprised|scared|wild|exciting",
      ),
      hard: a(
        "Some people laughed at my paintings. I kept painting anyway.",
        "Algunas personas se burlaban de mis pinturas. Yo seguí pintando.",
        "laughed|kept|anyway|critics",
      ),
      secret: a(
        "The real name of the painting is Surprised!, with an exclamation mark.",
        "El nombre real de la pintura es ¡Sorprendido!, con signos de exclamación.",
        "surprised|name|exclamation",
      ),
    },
  },
  {
    id: "cassatt-bath",
    w: 590,
    h: 900,
    tags: ["painting"],
    artist: "Mary Cassatt",
    short: "Cassatt",
    year: p("1893", "1893"),
    place: p(
      "France (the artist was from the United States)",
      "Francia (la artista era de Estados Unidos)",
    ),
    title: p("The Child's Bath", "El baño de la niña"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "A woman in a striped dress holds a small child on her lap and gently washes the child's feet in a bowl of water. We look down at them from above.",
      "Una mujer con vestido de rayas sostiene a una niña pequeña en su regazo y le lava los pies con cuidado en un tazón con agua. Los vemos desde arriba.",
    ),
    regions: [
      [30, 22, 11, p("the woman", "la mujer"), "woman|mother|mom|nanny|lady|face"],
      [55, 34, 11, p("the child", "la niña"), "child|girl|baby|kid|daughter|towel"],
      [
        42,
        82,
        14,
        p("the bowl of water", "el tazón con agua"),
        "bowl|basin|water|feet|foot|wash|washing|bath",
      ],
      [
        78,
        56,
        12,
        p("the striped dress", "el vestido de rayas"),
        "stripes|striped|dress|lines|clothes",
      ],
      [84, 88, 9, p("the pitcher", "la jarra"), "pitcher|jug|vase|flowers"],
    ],
    voices: [
      [
        55,
        34,
        p("The child", "La niña"),
        p(
          "The water is a little cold on my toes! What do you say when you take a bath?",
          "¡El agua está un poco fría en mis pies! ¿Qué dices tú cuando te bañas?",
        ),
        p("Hee hee! That makes me laugh.", "¡Ji ji! Eso me da risa."),
      ],
      [
        30,
        22,
        p("The woman", "La mujer"),
        p(
          "I am being very careful and gentle. Who takes care of you when you need help?",
          "Lo hago con mucho cuidado. ¿Quién te cuida a ti cuando necesitas ayuda?",
        ),
        p(
          "That is lovely. Everyone needs someone like that.",
          "Qué bonito. Todos necesitamos a alguien así.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Mary Cassatt, a painter from the United States. I moved to Paris and showed my paintings with the Impressionists.",
        "Soy Mary Cassatt, una pintora de Estados Unidos. Me mudé a París y expuse mis pinturas con los impresionistas.",
        "cassatt|mary|american|united states|painter|paris|impressionists|woman",
      ),
      when: a("I painted it in 1893.", "Lo pinté en 1893.", "1893"),
      where: a(
        "In France. I lived most of my life in Paris.",
        "En Francia. Viví casi toda mi vida en París.",
        "france|paris",
      ),
      how: a(
        "Oil paint on canvas. I looked down from above, like in the Japanese prints I loved.",
        "Óleo sobre lienzo. Miré desde arriba, como en los grabados japoneses que me encantaban.",
        "oil|paint|canvas|above|japanese|prints",
      ),
      why: a(
        "I wanted to show the quiet, real moments between women and children, the everyday care.",
        "Quería mostrar los momentos tranquilos y reales entre mujeres y niños, el cuidado de cada día.",
        "women|children|care|everyday|real|moments",
      ),
      colors: a(
        "Soft skin colors, and strong green and purple stripes on the dress.",
        "Colores suaves de piel y rayas fuertes verdes y moradas en el vestido.",
        "stripes|green|purple|soft",
      ),
      feel: a(
        "Safe and gentle. The child is learning to trust.",
        "Seguro y tierno. La niña aprende a confiar.",
        "safe|gentle|love|calm|care|trust",
      ),
      hard: a(
        "In my time, many art schools did not treat women painters fairly. I worked hard to be taken seriously.",
        "En mi época, muchas escuelas de arte no trataban justamente a las pintoras. Trabajé mucho para que me tomaran en serio.",
        "women|fair|fairly|seriously|hard",
      ),
      secret: a(
        "Look at the pattern on the rug and the stripes. I loved strong patterns, like in Japanese prints.",
        "Mira el diseño de la alfombra y las rayas. Me encantaban los diseños fuertes, como en los grabados japoneses.",
        "pattern|patterns|rug|stripes|japanese",
      ),
    },
  },
  {
    id: "kandinsky-8",
    w: 1090,
    h: 755,
    tags: ["painting", "abstract"],
    artist: "Wassily Kandinsky",
    short: "Kandinsky",
    year: p("1923", "1923"),
    place: p("Germany (the artist was from Russia)", "Alemania (el artista era de Rusia)"),
    title: p("Composition VIII", "Composición VIII"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "No people or places, only shapes: a big dark circle with a purple center, triangles, a checkerboard, thin crossing lines and small colored circles on a light background.",
      "No hay personas ni lugares, solo formas: un gran círculo oscuro con centro morado, triángulos, un tablero de cuadros, líneas finas que se cruzan y circulitos de colores sobre un fondo claro.",
    ),
    regions: [
      [
        10,
        17,
        11,
        p("the big dark circle", "el gran círculo oscuro"),
        "circle|circles|round|black|purple|big",
      ],
      [58, 46, 13, p("the triangles", "los triángulos"), "triangle|triangles|point|points|sharp"],
      [
        26,
        50,
        9,
        p("the checkerboard", "el tablero de cuadros"),
        "checkerboard|checkers|squares|square|grid|chess",
      ],
      [
        48,
        64,
        14,
        p("the crossing lines", "las líneas que se cruzan"),
        "line|lines|crossing|straight|curved|thin",
      ],
      [10, 72, 8, p("the yellow circle", "el círculo amarillo"), "yellow|sun|orange|dot|dots"],
    ],
    voices: [
      [
        10,
        17,
        p("The big circle", "El círculo grande"),
        p(
          "I am the loudest shape here, like a drum: BOOM. If I were a sound, what sound would I be?",
          "Soy la forma más ruidosa, como un tambor: ¡BUM! Si fuera un sonido, ¿qué sonido sería?",
        ),
        p("Yes! I can hear it now.", "¡Sí! Ya lo puedo oír."),
      ],
      [
        58,
        46,
        p("A sharp triangle", "Un triángulo filoso"),
        p(
          "I am pointy and quick, like a trumpet note. How do I make you feel?",
          "Soy puntiagudo y rápido, como una nota de trompeta. ¿Cómo te hago sentir?",
        ),
        p(
          "Interesting! Shapes can make feelings.",
          "¡Interesante! Las formas pueden crear sentimientos.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Wassily Kandinsky, a painter from Russia. I was one of the first artists to paint pictures with no objects at all.",
        "Soy Vasili Kandinsky, un pintor de Rusia. Fui uno de los primeros artistas en pintar cuadros sin ningún objeto.",
        "kandinsky|wassily|russia|russian|painter|first|abstract",
      ),
      when: a("I painted it in 1923.", "La pinté en 1923.", "1923"),
      where: a(
        "In Germany. I was a teacher at a famous art and design school called the Bauhaus.",
        "En Alemania. Era profesor en una famosa escuela de arte y diseño llamada la Bauhaus.",
        "germany|bauhaus|school|teacher",
      ),
      how: a(
        "Oil paint on canvas. I used a ruler and a compass for my lines and circles.",
        "Óleo sobre lienzo. Usé regla y compás para mis líneas y círculos.",
        "oil|ruler|compass|lines|circles|shapes",
      ),
      why: a(
        "I thought colors and shapes could work like music. A painting can make you feel something, like a song.",
        "Pensaba que los colores y las formas podían funcionar como la música. Una pintura puede hacerte sentir algo, como una canción.",
        "music|song|feel|colors|shapes|sound",
      ),
      colors: a(
        "Bright colors on a light background, like purple, yellow, red and blue.",
        "Colores vivos sobre un fondo claro, como morado, amarillo, rojo y azul.",
        "purple|yellow|red|blue|bright",
      ),
      feel: a(
        "Busy and happy, like an orchestra playing together.",
        "Activo y alegre, como una orquesta tocando junta.",
        "busy|happy|music|orchestra|exciting|energy",
      ),
      hard: a(
        "Many people asked: what is it a picture of? I said: it is a picture of feelings.",
        "Mucha gente preguntaba: ¿de qué es este cuadro? Yo decía: es un cuadro de sentimientos.",
        "feelings|people|asked|abstract",
      ),
      secret: a(
        "I called my most important paintings Compositions, like a composer calls a piece of music.",
        "A mis pinturas más importantes las llamé Composiciones, como un compositor nombra una pieza de música.",
        "composition|compositions|composer|music",
      ),
    },
  },
  {
    id: "afklint-7",
    w: 678,
    h: 900,
    tags: ["painting", "abstract"],
    artist: "Hilma af Klint",
    short: "af Klint",
    year: p("1907", "1907"),
    place: p("Sweden", "Suecia"),
    title: p("The Ten Largest, No. 7, Adulthood", "Las diez más grandes, n.º 7, La adultez"),
    medium: p(
      "Tempera paint on paper, mounted on canvas",
      "Témpera sobre papel, montado en lienzo",
    ),
    alt: p(
      "On a soft lilac background, two huge yellow shapes, like an onion and a balloon, touch in the middle. Small spirals, flowers, circles and letters float all around them.",
      "Sobre un fondo lila suave, dos enormes formas amarillas, como una cebolla y un globo, se tocan en el medio. Pequeñas espirales, flores, círculos y letras flotan a su alrededor.",
    ),
    regions: [
      [
        42,
        30,
        18,
        p("the big yellow shapes", "las grandes formas amarillas"),
        "yellow|shape|shapes|onion|balloon|big|egg",
      ],
      [8, 6, 8, p("the spirals", "las espirales"), "spiral|spirals|swirl|curl|curls|snail"],
      [
        16,
        33,
        9,
        p("the red flowers", "las flores rojas"),
        "flower|flowers|red|petals|leaf|leaves",
      ],
      [82, 8, 9, p("the green circles", "los círculos verdes"), "circle|circles|green|round|ball"],
      [
        50,
        64,
        12,
        p("the lines inside", "las líneas de adentro"),
        "line|lines|stripes|curves|curved|black",
      ],
    ],
    voices: [
      [
        42,
        30,
        p("The yellow shape", "La forma amarilla"),
        p(
          "I am growing, like a person grows up. What do you think grown-ups need to be happy?",
          "Estoy creciendo, como crece una persona. ¿Qué crees que necesitan los adultos para ser felices?",
        ),
        p("That is wise. Thank you!", "Eso es muy sabio. ¡Gracias!"),
      ],
      [
        8,
        6,
        p("A little spiral", "Una espiral pequeña"),
        p(
          "I go round and round. Can you name something in nature that is shaped like me?",
          "Doy vueltas y vueltas. ¿Puedes nombrar algo de la naturaleza que tenga mi forma?",
        ),
        p("Yes! Nature is full of spirals.", "¡Sí! La naturaleza está llena de espirales."),
      ],
    ],
    answers: {
      who: a(
        "I am Hilma af Klint, a painter from Sweden. I made abstract art before many famous artists did.",
        "Soy Hilma af Klint, una pintora de Suecia. Hice arte abstracto antes que muchos artistas famosos.",
        "hilma|klint|sweden|swedish|painter|woman|abstract",
      ),
      when: a("I painted it in 1907.", "La pinté en 1907.", "1907"),
      where: a("In Stockholm, Sweden.", "En Estocolmo, Suecia.", "stockholm|sweden"),
      how: a(
        "With tempera paint on huge sheets of paper. The Ten Largest are more than three meters tall, taller than two grown-ups!",
        "Con témpera sobre hojas de papel enormes. Las diez más grandes miden más de tres metros de alto, ¡más que dos adultos!",
        "tempera|paper|huge|big|tall|three|meters",
      ),
      why: a(
        "The Ten Largest are ten paintings about the stages of human life: childhood, youth, adulthood and old age. This one is adulthood.",
        "Las diez más grandes son diez pinturas sobre las etapas de la vida: la niñez, la juventud, la adultez y la vejez. Esta es la adultez.",
        "life|stages|childhood|adulthood|grow|growing|age",
      ),
      colors: a(
        "Soft lilac and pink for the background, with yellow, orange and green shapes.",
        "Lila y rosado suaves para el fondo, con formas amarillas, anaranjadas y verdes.",
        "lilac|pink|yellow|orange|green|purple",
      ),
      feel: a(
        "Like growing and blooming, like a flower opening.",
        "Como crecer y florecer, como una flor que se abre.",
        "growing|bloom|blooming|happy|alive|flower",
      ),
      hard: a(
        "I thought people were not ready for my paintings. I asked that they not be shown until twenty years after I died.",
        "Pensaba que la gente no estaba lista para mis pinturas. Pedí que no se mostraran hasta veinte años después de mi muerte.",
        "ready|twenty|years|secret|hidden",
      ),
      secret: a(
        "For a long time almost nobody saw these paintings. Today big museums show them, and people line up to see them.",
        "Durante mucho tiempo casi nadie vio estas pinturas. Hoy los grandes museos las muestran y la gente hace fila para verlas.",
        "museums|nobody|today|famous",
      ),
    },
  },
  {
    id: "lange-mother",
    w: 692,
    h: 900,
    tags: ["photo"],
    artist: "Dorothea Lange",
    short: "Lange",
    year: p("1936", "1936"),
    place: p("California, United States", "California, Estados Unidos"),
    title: p("Migrant Mother", "Madre migrante"),
    medium: p("Black-and-white photograph", "Fotografía en blanco y negro"),
    alt: p(
      "A black-and-white photo of a worried mother with her hand near her chin. Two children lean on her shoulders with their faces turned away, and a baby sleeps on her lap.",
      "Una foto en blanco y negro de una madre preocupada con la mano cerca de la barbilla. Dos niños se apoyan en sus hombros con la cara volteada, y un bebé duerme en su regazo.",
    ),
    regions: [
      [
        46,
        30,
        11,
        p("the mother's face", "la cara de la madre"),
        "face|mother|mom|woman|eyes|worried|forehead",
      ],
      [38, 46, 8, p("her hand", "su mano"), "hand|fingers|chin|mouth"],
      [
        18,
        40,
        11,
        p("the child on the left", "el niño de la izquierda"),
        "child|children|kid|kids|boy|girl|hair",
      ],
      [
        78,
        30,
        11,
        p("the child on the right", "el niño de la derecha"),
        "shoulder|shoulders|lean|leaning|head|hiding",
      ],
      [58, 80, 13, p("the sleeping baby", "el bebé dormido"), "baby|sleeping|sleep|blanket|lap"],
    ],
    voices: [
      [
        46,
        30,
        p("The mother", "La madre"),
        p(
          "I am thinking about how to feed my children tomorrow. If you could say one kind thing to me, what would it be?",
          "Estoy pensando en cómo alimentar a mis hijos mañana. Si pudieras decirme algo amable, ¿qué me dirías?",
        ),
        p("Thank you. Kind words help.", "Gracias. Las palabras amables ayudan."),
      ],
    ],
    answers: {
      who: a(
        "I am Dorothea Lange, a photographer from the United States. I took pictures of real people to tell true stories.",
        "Soy Dorothea Lange, una fotógrafa de Estados Unidos. Tomaba fotos de personas reales para contar historias verdaderas.",
        "dorothea|lange|photographer|photo|photos|american|united states|woman",
      ),
      when: a(
        "I took it in 1936, during the Great Depression, when many families lost their jobs and homes.",
        "La tomé en 1936, durante la Gran Depresión, cuando muchas familias perdieron sus trabajos y casas.",
        "1936|depression|great|jobs|families",
      ),
      where: a(
        "At a camp for farm workers in Nipomo, California.",
        "En un campamento de trabajadores del campo en Nipomo, California.",
        "california|nipomo|camp|farm|workers",
      ),
      how: a(
        "With a camera. I took only a few photos, in about ten minutes, and I came close to the family.",
        "Con una cámara. Tomé solo unas pocas fotos, en unos diez minutos, y me acerqué a la familia.",
        "camera|photo|photos|photograph|minutes|close",
      ),
      why: a(
        "The government asked me to photograph farm workers. I wanted the country to see how hard their lives were, so people would help.",
        "El gobierno me pidió fotografiar a los trabajadores del campo. Quería que el país viera lo difícil de sus vidas, para que la gente ayudara.",
        "help|hard|workers|farm|government|country|see",
      ),
      colors: a(
        "There are no colors, only black, white and gray. That makes you look at faces and hands.",
        "No hay colores, solo negro, blanco y gris. Así miras las caras y las manos.",
        "black|white|gray|grey|no colors",
      ),
      feel: a(
        "Worried, but strong. She is thinking hard about her family.",
        "Preocupada, pero fuerte. Está pensando mucho en su familia.",
        "worried|strong|sad|thinking|tired",
      ),
      hard: a(
        "It is hard to take pictures of people in a difficult time. I tried always to show them with respect.",
        "Es difícil fotografiar a personas en un momento difícil. Siempre traté de mostrarlas con respeto.",
        "respect|difficult|hard",
      ),
      secret: a(
        "After the photo was printed in a newspaper, food was sent to the camp to help the workers.",
        "Después de que la foto salió en un periódico, se envió comida al campamento para ayudar a los trabajadores.",
        "food|newspaper|help|camp|sent",
      ),
    },
  },
  {
    id: "posada-catrina",
    w: 1100,
    h: 780,
    tags: ["print"],
    artist: "José Guadalupe Posada",
    short: "Posada",
    year: p("about 1910 to 1913", "hacia 1910 a 1913"),
    place: p("Mexico", "México"),
    title: p("La Calavera Catrina (The Fancy Skeleton)", "La Calavera Catrina"),
    medium: p(
      "Metal plate print (black ink on paper)",
      "Grabado en placa de metal (tinta negra sobre papel)",
    ),
    alt: p(
      "A black-and-white print of a smiling skull wearing a huge, fancy hat covered in flowers and feathers. Only the head and shoulders show.",
      "Un grabado en blanco y negro de una calavera sonriente con un sombrero enorme y elegante, lleno de flores y plumas. Solo se ven la cabeza y los hombros.",
    ),
    regions: [
      [50, 15, 16, p("the fancy hat", "el sombrero elegante"), "hat|fancy|big|huge|brim"],
      [
        32,
        10,
        10,
        p("the flowers and feathers", "las flores y plumas"),
        "flower|flowers|feather|feathers|plumes",
      ],
      [
        47,
        45,
        11,
        p("the skull", "la calavera"),
        "skull|skeleton|bones|head|eyes|calavera|catrina",
      ],
      [46, 58, 8, p("the big smile", "la gran sonrisa"), "smile|teeth|grin|mouth|laugh|smiling"],
      [86, 88, 6, p("the signature", "la firma"), "signature|name|posada|sign"],
    ],
    voices: [
      [
        47,
        48,
        p("La Catrina", "La Catrina"),
        p(
          "Look at my beautiful hat! I dress very fancy. But under the hat, I am bones, just like everybody. What do you think that means?",
          "¡Mira mi bello sombrero! Me visto muy elegante. Pero debajo del sombrero soy huesos, como todos. ¿Qué crees que significa eso?",
        ),
        p(
          "Exactly! Rich or poor, we are the same underneath.",
          "¡Exacto! Ricos o pobres, por dentro somos iguales.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am José Guadalupe Posada, a printmaker from Mexico. I made thousands of pictures for newspapers and song sheets.",
        "Soy José Guadalupe Posada, un grabador de México. Hice miles de imágenes para periódicos y hojas de canciones.",
        "posada|mexico|mexican|printmaker|newspapers|prints",
      ),
      when: a("Around 1910 to 1913.", "Entre 1910 y 1913, más o menos.", "1910|1913"),
      where: a(
        "In Mexico City, in a print shop.",
        "En la Ciudad de México, en un taller de grabado.",
        "mexico|city|shop",
      ),
      how: a(
        "I drew on a metal plate. Then the plate was inked and pressed onto paper, so I could print many copies for people to buy cheaply.",
        "Dibujé sobre una placa de metal. Luego se le ponía tinta y se presionaba sobre papel, así podía imprimir muchas copias baratas.",
        "metal|plate|ink|print|copies|paper|press",
      ),
      why: a(
        "My skeletons are jokes. I drew skeletons in fancy clothes to say: rich or poor, we are all the same underneath.",
        "Mis calaveras son bromas. Dibujé esqueletos con ropa elegante para decir: ricos o pobres, por dentro todos somos iguales.",
        "joke|jokes|funny|same|rich|poor|fancy",
      ),
      colors: a(
        "Only black ink on paper. Strong black lines are easy to print fast.",
        "Solo tinta negra sobre papel. Las líneas negras fuertes se imprimen rápido.",
        "black|white|ink|lines",
      ),
      feel: a(
        "Funny and a little bit cheeky! The skeleton is smiling at you.",
        "¡Divertida y un poco pícara! La calavera te sonríe.",
        "funny|cheeky|smile|happy|silly",
      ),
      hard: a(
        "Making pictures fast enough for the news every week!",
        "¡Hacer imágenes tan rápido como las noticias, cada semana!",
        "fast|news|week|quick",
      ),
      secret: a(
        "I named her La Calavera Garbancera. Later, the painter Diego Rivera called her Catrina, and the name stayed.",
        "Yo la llamé La Calavera Garbancera. Después, el pintor Diego Rivera la llamó Catrina, y el nombre se quedó.",
        "garbancera|rivera|diego|catrina|name",
      ),
    },
  },
];
