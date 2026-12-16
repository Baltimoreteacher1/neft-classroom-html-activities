// Meet the Artists, part 4: real artworks in the public domain, picked mainly for grades 3-5 (images in
// /access-practice-lab/masterworks/, sources in masters-credits.js). Same shape and rules as masters-data-a.js: the
// artist speaks in the first person, every answer keeps to well-documented facts, and makers whose names were not
// recorded speak as themselves without an invented name. Spanish is a draft for native-speaker review.
const p = (en, es) => ({ en, es });
const a = (en, es, facts) => [en, es, facts];

export const WORKS_D = [
  {
    id: "arcimboldo-vertumnus",
    w: 731,
    h: 900,
    tags: ["painting"],
    artist: "Giuseppe Arcimboldo",
    short: "Arcimboldo",
    year: p("about 1590 to 1591", "hacia 1590 a 1591"),
    place: p("Milan, Italy", "Milán, Italia"),
    title: p(
      "Vertumnus (Emperor Rudolf II as the god of the seasons)",
      "Vertumno (el emperador Rodolfo II como el dios de las estaciones)",
    ),
    medium: p("Oil paint on wood", "Óleo sobre madera"),
    alt: p(
      "A portrait of a man made of fruits, vegetables and flowers. His nose is a pear, his cheeks are apples, his hair is grapes and wheat, and his chest is a big green squash and leaves covered with flowers.",
      "Un retrato de un hombre hecho de frutas, verduras y flores. Su nariz es una pera, sus mejillas son manzanas, su pelo es uvas y trigo, y su pecho es una gran calabaza verde y hojas cubiertas de flores.",
    ),
    regions: [
      [50, 30, 7, p("the pear nose", "la nariz de pera"), "pear|pears|nose"],
      [
        52,
        10,
        14,
        p("the fruit hair", "el pelo de frutas"),
        "grapes|grape|fruit|fruits|hair|wheat|crown|head",
      ],
      [50, 47, 9, p("the beard", "la barba"), "beard|chin|mustache|moustache|whiskers"],
      [
        28,
        66,
        13,
        p("the flowers", "las flores"),
        "flowers|flower|lily|lilies|rose|roses|bouquet|petals",
      ],
      [
        56,
        72,
        14,
        p("the green chest", "el pecho verde"),
        "chest|body|cabbage|leaves|leaf|lettuce|squash|green|clothes",
      ],
    ],
    voices: [
      [
        50,
        30,
        p("The pear nose", "La nariz de pera"),
        p(
          "Hello! I am a pear, but here I am a nose! Can you find something on your plate that looks like a nose?",
          "¡Hola! Soy una pera, ¡pero aquí soy una nariz! ¿Puedes encontrar algo en tu plato que parezca una nariz?",
        ),
        p("Ha! I will sniff it out. Thank you!", "¡Ja! Lo voy a olfatear. ¡Gracias!"),
      ],
      [
        70,
        25,
        p("The ear of corn", "La mazorca de maíz"),
        p(
          "I am an ear of corn, and I am also his ear! Is that a funny joke or a silly joke?",
          "Soy una mazorca de maíz, ¡y también soy su oreja! ¿Es un chiste gracioso o un chiste tonto?",
        ),
        p(
          "I hear you! An ear is good at listening.",
          "¡Te oigo! Una oreja sabe escuchar muy bien.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Giuseppe Arcimboldo, a painter from Milan, in Italy. I was the court painter for three emperors of the Habsburg family.",
        "Soy Giuseppe Arcimboldo, un pintor de Milán, en Italia. Fui el pintor de la corte de tres emperadores de la familia Habsburgo.",
        "arcimboldo|painter|milan|italy|court|emperors|habsburg",
      ),
      when: a(
        "I painted it around 1590 or 1591, more than 400 years ago.",
        "La pinté hacia 1590 o 1591, hace más de 400 años.",
        "1590|1591|400|years|ago",
      ),
      where: a(
        "I worked for the emperors in Vienna and in Prague. Then I went home to Milan, and I sent this painting to Emperor Rudolf II in Prague. Today it hangs in Skokloster Castle, in Sweden.",
        "Trabajé para los emperadores en Viena y en Praga. Luego volví a mi casa en Milán y mandé esta pintura al emperador Rodolfo II en Praga. Hoy está en el castillo de Skokloster, en Suecia.",
        "milan|vienna|prague|castle|sweden|skokloster",
      ),
      how: a(
        "I painted with oil paint on a wooden panel. I painted every fruit and flower so it looks real. Then I put them together so they make a face.",
        "Pinté con óleo sobre un panel de madera. Pinté cada fruta y cada flor para que se vean reales. Luego las junté para que formaran una cara.",
        "oil|paint|painted|wooden|panel|fruit|flower|face|real",
      ),
      why: a(
        "This is Emperor Rudolf II as Vertumnus, the Roman god of the seasons and of plants. So I used fruits, vegetables and flowers from every season.",
        "Es el emperador Rodolfo II como Vertumno, el dios romano de las estaciones y de las plantas. Por eso usé frutas, verduras y flores de todas las estaciones.",
        "emperor|rudolf|vertumnus|god|seasons|season|plants|vegetables|flowers|fruits",
      ),
      colors: a(
        "Red apples and cherries, golden wheat and corn, purple and green grapes, and soft green leaves. The dark background makes the colors glow.",
        "Manzanas y cerezas rojas, trigo y maíz dorados, uvas moradas y verdes, y hojas verde claro. El fondo oscuro hace brillar los colores.",
        "red|golden|purple|green|dark|glow|colors",
      ),
      feel: a(
        "Some people laugh. Some people look again and again to find every fruit. What do you feel when you see a face made of food?",
        "Algunas personas se ríen. Otras miran una y otra vez para encontrar cada fruta. ¿Qué sientes tú al ver una cara hecha de comida?",
        "laugh|food|face|again",
      ),
      hard: a(
        "Each piece had two jobs. It had to look like a real fruit or flower, and also like a part of a face.",
        "Cada pieza tenía dos trabajos. Tenía que parecer una fruta o flor de verdad, y también una parte de una cara.",
        "piece|jobs|real|part|face",
      ),
      secret: a(
        "Look at his ear. It is an ear of corn! Corn came from the Americas, and it was still new in Europe.",
        "Mira su oreja. ¡Es una mazorca de maíz! El maíz vino de América y todavía era nuevo en Europa.",
        "ear|corn|americas|europe|new",
      ),
    },
  },
  {
    id: "acoma-parrot",
    w: 843,
    h: 632,
    tags: ["sculpture"],
    artist: "Unknown Acoma potter",
    short: "The Acoma potter",
    year: p("about the 1880s", "hacia la década de 1880"),
    place: p("Pueblo of Acoma, New Mexico", "Pueblo de Acoma, Nuevo México"),
    title: p("Parrot Olla (a water jar)", "Olla del loro (una jarra para agua)"),
    medium: p("Earthenware clay and slip", "Barro cocido y engobe"),
    alt: p(
      "A large, round clay jar with a white surface. A painted parrot with a curved beak and a long tail sits in the middle. Around it are a rainbow arch, red and brown flowers, and dark leaves. The bottom is orange clay.",
      "Una jarra de barro grande y redonda con la superficie blanca. En el centro hay un loro pintado con el pico curvo y la cola larga. Alrededor hay un arco iris, flores rojas y cafés, y hojas oscuras. La parte de abajo es de barro anaranjado.",
    ),
    regions: [
      [48, 60, 11, p("the parrot", "el loro"), "parrot|bird|birds|macaw|beak|tail|feathers"],
      [72, 52, 8, p("the flowers", "las flores"), "flowers|flower|petals|blossom|blossoms"],
      [44, 42, 9, p("the rainbow", "el arco iris"), "rainbow|arch|arc|stripe|band|curve"],
      [50, 18, 9, p("the rim", "el borde"), "rim|top|mouth|opening|neck|lip"],
      [50, 82, 10, p("the base", "la base"), "base|bottom|orange|underneath"],
    ],
    voices: [
      [
        48,
        58,
        p("The parrot", "El loro"),
        p(
          "Squawk! I have a curved beak and a fancy tail. If you could paint me, what colors would you use?",
          "¡Cruac! Tengo el pico curvo y una cola elegante. Si pudieras pintarme, ¿qué colores usarías?",
        ),
        p(
          "Ooh, beautiful! I would wear those colors proudly.",
          "¡Uy, qué bonito! Llevaría esos colores con orgullo.",
        ),
      ],
      [
        72,
        52,
        p("A painted flower", "Una flor pintada"),
        p(
          "I am a flower that never wilts, because I am painted on a jar! What flowers grow near your home?",
          "Soy una flor que nunca se marchita, ¡porque estoy pintada en una jarra! ¿Qué flores crecen cerca de tu casa?",
        ),
        p(
          "Lovely! Maybe someone will paint them one day.",
          "¡Qué lindo! Quizás alguien las pinte algún día.",
        ),
      ],
    ],
    answers: {
      who: a(
        "Nobody wrote down my name. I was a potter of Acoma Pueblo. Acoma potters are famous for jars with very thin walls and painted designs.",
        "Nadie escribió mi nombre. Fui alfarero del Pueblo de Acoma. Los alfareros de Acoma son famosos por sus jarras de paredes muy delgadas y diseños pintados.",
        "potter|acoma|pueblo|nobody|name|jars|thin|designs",
      ),
      when: a(
        "I made this olla in about the 1880s. Acoma potters still make pottery today.",
        "Hice esta olla hacia la década de 1880. Los alfareros de Acoma todavía hacen cerámica hoy.",
        "1880s|1880|olla|today|still|pottery",
      ),
      where: a(
        "In Acoma Pueblo, in New Mexico, west of the city of Albuquerque. Acoma is built on top of a high mesa.",
        "En el Pueblo de Acoma, en Nuevo México, al oeste de la ciudad de Albuquerque. Acoma está construido encima de una meseta alta.",
        "acoma|pueblo|mexico|albuquerque|mesa",
      ),
      how: a(
        "I dug clay from the land near Acoma. I built the jar with coils of clay, by hand, and scraped the walls thin. I painted it with paints made from minerals and plants, then fired it outdoors.",
        "Saqué barro de la tierra cerca de Acoma. Hice la jarra a mano con rollos de barro y raspé las paredes hasta dejarlas delgadas. La pinté con pinturas de minerales y plantas, y luego la cocí al aire libre.",
        "clay|coils|coil|hand|thin|paints|minerals|plants|fired|outdoors",
      ),
      why: a(
        "An olla is a jar for keeping water. Parrots and macaws are an old part of Pueblo life and art. They are tied to the sun, the rain and growing food.",
        "Una olla es una jarra para guardar agua. Los loros y las guacamayas son una parte antigua de la vida y el arte de los Pueblo. Están unidos al sol, la lluvia y el cultivo de comida.",
        "water|jar|olla|parrots|macaws|sun|rain|food",
      ),
      colors: a(
        "A white slip covers the jar. On top I painted red, brown, black and gold. The bottom shows the orange color of the clay.",
        "Un engobe blanco cubre la jarra. Encima pinté rojo, café, negro y dorado. La parte de abajo muestra el color anaranjado del barro.",
        "white|slip|red|brown|black|gold|orange|clay",
      ),
      feel: a(
        "The birds, flowers and rainbows look busy and full of life. What do you feel when you look at the parrot?",
        "Los pájaros, las flores y los arco iris se ven alegres y llenos de vida. ¿Qué sientes tú al mirar el loro?",
        "life|busy|birds|flowers|rainbows",
      ),
      hard: a(
        "The walls of the jar had to be very thin, but strong enough to hold water. And a fire outdoors is hard to control.",
        "Las paredes de la jarra tenían que ser muy delgadas, pero fuertes para guardar agua. Y un fuego al aire libre es difícil de controlar.",
        "walls|thin|strong|water|fire|outdoors",
      ),
      secret: a(
        "Look for the rainbow arch above the parrot. There are double rainbows on this jar, and more birds hiding among the flowers.",
        "Busca el arco iris encima del loro. En esta jarra hay arco iris dobles y más pájaros escondidos entre las flores.",
        "rainbow|double|birds|hiding|flowers|parrot",
      ),
    },
  },
  {
    id: "seurat-jatte",
    w: 1100,
    h: 737,
    tags: ["painting"],
    artist: "Georges Seurat",
    short: "Seurat",
    year: p("1884 to 1886, border added 1888 to 1889", "1884 a 1886, borde añadido 1888 a 1889"),
    place: p("Paris, France", "París, Francia"),
    title: p("A Sunday on La Grande Jatte — 1884", "Un domingo en La Grande Jatte — 1884"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "People rest in a sunny park by a river. Women hold umbrellas, a man in a top hat sits on the grass, a little girl in white walks with her mother, dogs play, and a woman on the right holds a monkey on a leash. Sailboats float on the water.",
      "Gente descansa en un parque soleado junto a un río. Unas mujeres llevan sombrillas, un hombre con sombrero de copa está sentado en el pasto, una niña de blanco camina con su mamá, unos perros juegan y una mujer a la derecha lleva un mono con correa. Hay veleros en el agua.",
    ),
    regions: [
      [74, 85, 7, p("the monkey", "el mono"), "monkey|monkeys|leash"],
      [43, 78, 7, p("the black dog", "el perro negro"), "dog|dogs|puppy|puppies"],
      [
        10,
        25,
        10,
        p("the river and boats", "el río y los barcos"),
        "river|water|seine|boat|boats|sailboat|sailboats|lake",
      ],
      [52, 17, 8, p("the umbrellas", "las sombrillas"), "umbrella|umbrellas|parasol|parasols"],
      [10, 48, 7, p("the woman fishing", "la mujer que pesca"), "fishing|fish|rod|pole"],
    ],
    voices: [
      [
        74,
        85,
        p("The monkey", "El mono"),
        p(
          "Ooh ooh! I am a monkey on a leash in the park. What would you like to do in this park on a sunny Sunday?",
          "¡Uh, uh! Soy un mono con correa en el parque. ¿Qué te gustaría hacer en este parque un domingo con sol?",
        ),
        p("Fun! Can I come too?", "¡Qué divertido! ¿Puedo ir contigo?"),
      ],
      [
        45,
        50,
        p("The girl in white", "La niña de blanco"),
        p(
          "Hi! I am walking with my mother. Everyone is so quiet today. Do you like quiet days or busy days?",
          "¡Hola! Camino con mi mamá. Todos están muy callados hoy. ¿Te gustan los días tranquilos o los días con mucho movimiento?",
        ),
        p("Me too, sometimes!", "¡A mí también, a veces!"),
      ],
      [
        10,
        46,
        p("The woman fishing", "La mujer que pesca"),
        p(
          "Shh, I am fishing. What do you think I will catch today?",
          "Shh, estoy pescando. ¿Qué crees que voy a pescar hoy?",
        ),
        p("Maybe! I will wait and see. Thank you.", "¡Quizás! Voy a esperar y ver. Gracias."),
      ],
    ],
    answers: {
      who: a(
        "I am Georges Seurat, a painter from Paris, in France. I lived only 31 years, from 1859 to 1891.",
        "Soy Georges Seurat, un pintor de París, en Francia. Viví solo 31 años, de 1859 a 1891.",
        "seurat|painter|paris|france|1859|1891",
      ),
      when: a(
        "I painted it from 1884 to 1886. It took about two years. A few years later, I painted a border of dots around it.",
        "La pinté de 1884 a 1886. Me tomó unos dos años. Unos años después, pinté un borde de puntos alrededor.",
        "1884|1886|two|years|border",
      ),
      where: a(
        "La Grande Jatte is an island in the Seine River, in Paris. People went there on Sundays to rest. Today the painting is at the Art Institute of Chicago.",
        "La Grande Jatte es una isla en el río Sena, en París. La gente iba allí los domingos a descansar. Hoy la pintura está en el Instituto de Arte de Chicago.",
        "island|seine|river|paris|sundays|chicago",
      ),
      how: a(
        "I painted with tiny dots and short dashes of color, side by side. Your eyes mix the dots when you stand back. First I made many small sketches.",
        "Pinté con puntitos y rayitas de color, uno al lado del otro. Tus ojos mezclan los puntos cuando te alejas. Primero hice muchos bocetos pequeños.",
        "dots|dot|dashes|color|eyes|mix|sketches",
      ),
      why: a(
        "I wanted to show modern life in Paris: people of every age resting by the river on a Sunday. Everyone stands still and calm.",
        "Quería mostrar la vida moderna en París: gente de todas las edades descansando junto al río un domingo. Todos están quietos y tranquilos.",
        "modern|life|people|sunday|river|still|calm",
      ),
      colors: a(
        "I put colors that are opposites side by side, like orange next to blue. Up close you see dots. From far away the colors glow.",
        "Puse colores opuestos uno al lado del otro, como naranja junto a azul. De cerca ves puntos. De lejos los colores brillan.",
        "opposites|orange|blue|dots|glow|colors",
      ),
      feel: a(
        "Many visitors say it feels quiet and still, like time stopped. Stand close, then far. What do you feel?",
        "Muchos visitantes dicen que se siente tranquilo y quieto, como si el tiempo se detuviera. Párate cerca y luego lejos. ¿Qué sientes?",
        "quiet|still|time",
      ),
      hard: a(
        "The painting is about 3 meters, or 10 feet, wide. I filled all of it with tiny dots. That took a lot of patience!",
        "La pintura mide unos 3 metros de ancho. La llené toda de puntitos. ¡Eso necesitó mucha paciencia!",
        "dots|tiny|patience|wide|meters|feet",
      ),
      secret: a(
        "When I came back to the painting, I added some new people and things. The monkey on the leash was one of them!",
        "Cuando volví a la pintura, añadí algunas personas y cosas nuevas. ¡El mono con correa fue una de ellas!",
        "monkey|leash|added|new",
      ),
    },
  },
  {
    id: "benin-plaque",
    w: 800,
    h: 900,
    tags: ["sculpture"],
    artist: "Edo brass casters of the Kingdom of Benin",
    short: "The Benin brass casters",
    year: p("1500s or 1600s", "siglo XVI o XVII"),
    place: p("Kingdom of Benin (now Nigeria)", "Reino de Benín (hoy Nigeria)"),
    title: p("Plaque with a warrior", "Placa con un guerrero"),
    medium: p("Brass", "Latón"),
    alt: p(
      "A dark metal plaque, broken on one side. A warrior stands with one arm raised, holding a leaf-shaped sword. He wears a tall cap and a high collar of beads and a patterned wrapper. A horseshoe-shaped ring is in the top left corner.",
      "Una placa de metal oscuro, rota de un lado. Un guerrero está de pie con un brazo levantado y sostiene una espada en forma de hoja. Lleva un gorro alto, un cuello alto de cuentas y una tela con diseños. En la esquina de arriba a la izquierda hay un aro en forma de herradura.",
    ),
    regions: [
      [66, 48, 9, p("the warrior", "el guerrero"), "warrior|man|soldier|person|arm|arms"],
      [44, 24, 9, p("the sword", "la espada"), "sword|blade|weapon|knife"],
      [30, 15, 8, p("the ring", "el aro"), "ring|manilla|horseshoe|money|circle"],
      [
        65,
        22,
        9,
        p("the cap and collar", "el gorro y el cuello"),
        "cap|hat|helmet|collar|beads|coral|necklace",
      ],
      [
        62,
        77,
        10,
        p("the patterned wrapper", "la tela con diseños"),
        "wrapper|skirt|cloth|clothes|kilt|pattern|patterns",
      ],
    ],
    voices: [
      [
        65,
        22,
        p("The warrior", "El guerrero"),
        p(
          "Look at my tall cap and my high collar. They are covered with coral beads, and they show I am important. What would your hat show about you?",
          "Mira mi gorro alto y mi cuello alto. Están cubiertos de cuentas de coral y muestran que soy importante. ¿Qué mostraría tu sombrero sobre ti?",
        ),
        p("A great hat! I would salute it.", "¡Un gran sombrero! Lo saludaría."),
      ],
      [
        30,
        15,
        p("The ring", "El aro"),
        p(
          "I look like a horseshoe, but I am a ring called a manilla. People used rings like me as money! What would you buy with me?",
          "Parezco una herradura, pero soy un aro llamado manilla. ¡La gente usaba aros como yo como dinero! ¿Qué comprarías conmigo?",
        ),
        p("Good choice! Spend me wisely.", "¡Buena elección! Úsame con cuidado."),
      ],
    ],
    answers: {
      who: a(
        "We were the royal guild of brass casters in Benin, called Igun Eronmwon. We worked for the Oba, the king. Our names were not written on the plaques.",
        "Éramos el gremio real de fundidores de latón de Benín, llamado Igun Eronmwon. Trabajábamos para el Oba, el rey. Nuestros nombres no se escribieron en las placas.",
        "guild|brass|casters|benin|igun|oba|king|royal",
      ),
      when: a(
        "We made this plaque in the 1500s or 1600s, more than 300 years ago. Trade along the coast brought a lot of brass to Benin then.",
        "Hicimos esta placa en el siglo XVI o XVII, hace más de 300 años. El comercio por la costa trajo mucho latón a Benín en esa época.",
        "1500s|1600s|300|years|trade|coast|brass",
      ),
      where: a(
        "In Benin City, in the Kingdom of Benin, now in Nigeria. In 1897 British soldiers attacked the city and took thousands of brass works from the palace. Many are now being returned to Nigeria.",
        "En la ciudad de Benín, en el Reino de Benín, hoy Nigeria. En 1897 soldados británicos atacaron la ciudad y se llevaron miles de obras de latón del palacio. Muchas están volviendo ahora a Nigeria.",
        "benin|city|nigeria|kingdom|palace|1897|returned",
      ),
      how: a(
        "We used the lost-wax method. We shaped the picture in wax and covered it with clay. Heat melted the wax out. Then we poured hot liquid brass in and broke the clay away.",
        "Usamos el método de la cera perdida. Dimos forma a la imagen en cera y la cubrimos con barro. El calor derritió la cera. Luego echamos latón líquido caliente y rompimos el barro.",
        "lost-wax|wax|clay|melted|poured|brass|heat|hot",
      ),
      why: a(
        "Plaques like this one decorated the pillars of the Oba's palace. They showed the people of the royal court, like this warrior.",
        "Placas como esta decoraban los pilares del palacio del Oba. Mostraban a la gente de la corte real, como este guerrero.",
        "pillars|palace|oba|decorated|court|warrior|royal",
      ),
      colors: a(
        "Brass is a metal that shines like gold when it is new. With time, this plaque turned dark brown and green.",
        "El latón es un metal que brilla como el oro cuando es nuevo. Con el tiempo, esta placa se volvió café oscuro y verde.",
        "brass|metal|gold|shines|dark|brown|green",
      ),
      feel: a(
        "The warrior stands tall and strong, ready to serve the king. What do you feel when you look at him?",
        "El guerrero está de pie, alto y fuerte, listo para servir al rey. ¿Qué sientes tú al mirarlo?",
        "strong|tall|warrior",
      ),
      hard: a(
        "Liquid brass is very hot and dangerous. And we broke each clay mold to get the plaque out, so every plaque is one of a kind.",
        "El latón líquido es muy caliente y peligroso. Y rompíamos cada molde de barro para sacar la placa, así que cada placa es única.",
        "hot|dangerous|mold|broke|clay|one|kind",
      ),
      secret: a(
        "Look at the ring in the top corner. It is a manilla. Manillas were made in Europe, and the Benin people used them as money.",
        "Mira el aro en la esquina de arriba. Es una manilla. Las manillas se hacían en Europa, y la gente de Benín las usaba como dinero.",
        "manilla|ring|money|europe|corner",
      ),
    },
  },
  {
    id: "kim-ssireum",
    w: 756,
    h: 900,
    tags: ["painting", "book"],
    artist: "Kim Hong-do",
    short: "Kim Hong-do",
    year: p("late 1700s", "finales del siglo XVIII"),
    place: p("Korea", "Corea"),
    title: p(
      "Ssireum (Korean wrestling), from the Album of Genre Paintings",
      "Ssireum (lucha coreana), del Álbum de pinturas de costumbres",
    ),
    medium: p("Ink and light color on paper", "Tinta y color suave sobre papel"),
    alt: p(
      "Two wrestlers in the middle hold each other tight. One is lifting the other off the ground. A circle of people sits around them and watches. Some men wear wide black hats. A boy with a tray of taffy stands on the left, and shoes lie on the ground on the right.",
      "Dos luchadores en el centro se agarran fuerte. Uno levanta al otro del suelo. Un círculo de personas sentadas los mira. Algunos hombres llevan sombreros negros anchos. Un niño con una bandeja de caramelos está a la izquierda y hay zapatos en el suelo a la derecha.",
    ),
    regions: [
      [
        55,
        48,
        13,
        p("the wrestlers", "los luchadores"),
        "wrestlers|wrestler|wrestling|ssireum|fight|fighting",
      ],
      [
        17,
        58,
        9,
        p("the taffy boy", "el niño de los caramelos"),
        "taffy|boy|yeot|candy|seller|tray|sweets",
      ],
      [93, 62, 5, p("the shoes", "los zapatos"), "shoes|shoe|sandals|slippers"],
      [18, 6, 9, p("the black hats", "los sombreros negros"), "hats|hat|gat|brim"],
      [
        80,
        12,
        12,
        p("the watchers", "el público"),
        "watchers|crowd|people|audience|circle|men",
      ],
    ],
    voices: [
      [
        17,
        58,
        p("The taffy boy", "El niño de los caramelos"),
        p(
          "Taffy! Sweet taffy! Everyone is watching the match, not my tray. Who do you think will win?",
          "¡Caramelos! ¡Caramelos dulces! Todos miran la lucha y no mi bandeja. ¿Quién crees que va a ganar?",
        ),
        p(
          "Good guess! Want some taffy while you watch?",
          "¡Buena idea! ¿Quieres un caramelo mientras miras?",
        ),
      ],
      [
        55,
        48,
        p("The wrestlers", "Los luchadores"),
        p(
          "Ugh! We are pushing and pulling with all our strength. What sport do you like to play?",
          "¡Uf! Empujamos y jalamos con toda nuestra fuerza. ¿Qué deporte te gusta jugar a ti?",
        ),
        p("Nice! Play fair, like us.", "¡Qué bien! Juega limpio, como nosotros."),
      ],
    ],
    answers: {
      who: a(
        "I am Kim Hong-do. My pen name was Danwon. I was a painter at the royal court of Korea, during the Joseon dynasty.",
        "Soy Kim Hong-do. Mi nombre de pintor era Danwon. Fui pintor en la corte real de Corea, durante la dinastía Joseon.",
        "kim|danwon|painter|court|korea|korean|joseon",
      ),
      when: a(
        "I painted it in the late 1700s, more than 200 years ago.",
        "La pinté a finales del siglo XVIII, hace más de 200 años.",
        "1700s|200|years|ago|late",
      ),
      where: a(
        "In Korea. This painting is one page of my Album of Genre Paintings. Today the album is at the National Museum of Korea.",
        "En Corea. Esta pintura es una página de mi Álbum de pinturas de costumbres. Hoy el álbum está en el Museo Nacional de Corea.",
        "korea|album|page|museum|national",
      ),
      how: a(
        "I painted with a brush and black ink on paper, then added light colors. I used quick, strong lines and left the background empty.",
        "Pinté con pincel y tinta negra sobre papel, y luego añadí colores suaves. Usé líneas rápidas y fuertes y dejé el fondo vacío.",
        "brush|ink|paper|lines|light|colors|background|empty",
      ),
      why: a(
        "My album shows the everyday life of ordinary people: work, play and fun. Ssireum is Korean wrestling, and everyone came to watch.",
        "Mi álbum muestra la vida diaria de la gente común: trabajo, juego y diversión. El ssireum es la lucha coreana y todos venían a mirar.",
        "everyday|life|people|ssireum|wrestling|ordinary|watch",
      ),
      colors: a(
        "Mostly black ink, with soft gray, light blue and a little peach color on the faces. The paper is a warm tan.",
        "Casi todo es tinta negra, con gris suave, azul claro y un poco de color durazno en las caras. El papel es de un tono beige cálido.",
        "black|ink|gray|blue|peach|tan|soft",
      ),
      feel: a(
        "Look at the faces in the crowd. Some smile, some lean in, some lean back. What do you feel when you look at the match?",
        "Mira las caras del público. Unos sonríen, otros se inclinan hacia adelante, otros hacia atrás. ¿Qué sientes al mirar la lucha?",
        "faces|crowd|smile|match",
      ),
      hard: a(
        "There are many people in a small picture. I had to show each one with just a few lines, and make the circle lead your eyes to the middle.",
        "Hay muchas personas en un dibujo pequeño. Tuve que mostrar a cada una con pocas líneas y hacer que el círculo lleve tus ojos al centro.",
        "many|people|small|lines|circle|middle",
      ),
      secret: a(
        "Look at the two men at the bottom right. They lean back with their mouths open. Which way do you think the wrestler will fall?",
        "Mira a los dos hombres abajo a la derecha. Se echan hacia atrás con la boca abierta. ¿Hacia dónde crees que va a caer el luchador?",
        "lean|back|mouths|open|fall|bottom",
      ),
    },
  },
  {
    id: "hiroshige-shower",
    w: 617,
    h: 900,
    tags: ["print"],
    artist: "Utagawa Hiroshige",
    short: "Hiroshige",
    year: p("1857", "1857"),
    place: p("Edo (now Tokyo), Japan", "Edo (hoy Tokio), Japón"),
    title: p(
      "Sudden Shower over Shin-Ōhashi Bridge and Atake",
      "Aguacero repentino sobre el puente Shin-Ōhashi y Atake",
    ),
    medium: p("Color woodblock print", "Grabado en madera a color"),
    alt: p(
      "Heavy rain falls in long thin lines over a wooden bridge. People hurry across with umbrellas and straw hats. A man pushes a long raft on the river. Dark clouds fill the top of the sky, and trees stand on the far shore.",
      "Una lluvia fuerte cae en líneas largas y delgadas sobre un puente de madera. La gente cruza deprisa con paraguas y sombreros de paja. Un hombre empuja una balsa larga en el río. Nubes oscuras llenan la parte de arriba del cielo y hay árboles en la orilla lejana.",
    ),
    regions: [
      [55, 66, 14, p("the bridge", "el puente"), "bridge|posts|railing|wood|wooden"],
      [50, 22, 10, p("the rain", "la lluvia"), "rain|raining|shower|storm|drops|lines"],
      [
        30,
        58,
        7,
        p("the people", "la gente"),
        "people|person|umbrella|umbrellas|hats|travelers|walkers",
      ],
      [
        33,
        52,
        7,
        p("the raft on the river", "la balsa en el río"),
        "raft|boat|boatman|logs|pole|river|water",
      ],
      [55, 7, 9, p("the dark clouds", "las nubes oscuras"), "clouds|cloud|sky|dark|black"],
    ],
    voices: [
      [
        30,
        58,
        p("The people on the bridge", "La gente en el puente"),
        p(
          "Hurry, hurry! The rain came so fast! What do you do when you get caught in the rain?",
          "¡Rápido, rápido! ¡La lluvia llegó tan de repente! ¿Qué haces tú cuando te agarra la lluvia?",
        ),
        p("Good idea! We will try that next time.", "¡Buena idea! La próxima vez lo hacemos."),
      ],
      [
        33,
        52,
        p("The raft man", "El hombre de la balsa"),
        p(
          "I keep pushing my raft down the river, rain or no rain. Would you ride on my raft with me?",
          "Sigo empujando mi balsa por el río, con lluvia o sin lluvia. ¿Te subirías a mi balsa conmigo?",
        ),
        p("Hold on tight! Here we go.", "¡Agárrate fuerte! Allá vamos."),
      ],
    ],
    answers: {
      who: a(
        "I am Utagawa Hiroshige, an artist from Japan. I made many prints of famous places and of rain, snow and moonlight.",
        "Soy Utagawa Hiroshige, un artista de Japón. Hice muchos grabados de lugares famosos y de lluvia, nieve y luz de luna.",
        "hiroshige|artist|japan|prints|places",
      ),
      when: a(
        "I made this print in 1857. It is from my series One Hundred Famous Views of Edo. I died the next year.",
        "Hice este grabado en 1857. Es de mi serie Cien famosas vistas de Edo. Morí al año siguiente.",
        "1857|series|hundred|views|edo",
      ),
      where: a(
        "In Edo, the city that is now Tokyo, in Japan. This is the Shin-Ōhashi bridge over the Sumida River. Atake is on the far shore.",
        "En Edo, la ciudad que hoy es Tokio, en Japón. Este es el puente Shin-Ōhashi sobre el río Sumida. Atake está en la orilla lejana.",
        "edo|tokyo|japan|bridge|sumida|river|atake",
      ),
      how: a(
        "It is a woodblock print. I drew the picture. Carvers cut it into wooden blocks, one for each color. Printers inked the blocks and pressed paper on them.",
        "Es un grabado en madera. Yo dibujé la imagen. Unos tallistas la cortaron en bloques de madera, uno para cada color. Los impresores pusieron tinta en los bloques y apretaron el papel encima.",
        "woodblock|print|wooden|blocks|carvers|ink|inked|paper|printers",
      ),
      why: a(
        "My series showed famous places in Edo in every season and every kind of weather. Here a sudden summer shower surprises people on the bridge.",
        "Mi serie mostraba lugares famosos de Edo en todas las estaciones y con todo tipo de clima. Aquí un aguacero de verano sorprende a la gente en el puente.",
        "famous|places|weather|sudden|shower|surprises|seasons",
      ),
      colors: a(
        "Blue and gray for the rain and the river, a warm tan for the bridge, and black for the dark clouds. The sky gets darker at the top.",
        "Azul y gris para la lluvia y el río, un beige cálido para el puente y negro para las nubes oscuras. El cielo se pone más oscuro arriba.",
        "blue|gray|tan|black|dark|clouds|darker",
      ),
      feel: a(
        "You can almost hear the rain and feel it on your face. Do you feel wet, cold, or cozy and dry?",
        "Casi puedes oír la lluvia y sentirla en la cara. ¿Te sientes mojado, con frío, o cómodo y seco?",
        "wet|cold|rain|cozy",
      ),
      hard: a(
        "Every line of rain was carved into the wood by hand. The lines are very long and very thin, so the carving had to be careful.",
        "Cada línea de lluvia se talló a mano en la madera. Las líneas son muy largas y muy delgadas, así que había que tallar con mucho cuidado.",
        "line|lines|rain|carved|carving|thin|careful|hand",
      ),
      secret: a(
        "In 1887 the Dutch painter Vincent van Gogh copied this print with oil paint. He loved Japanese prints.",
        "En 1887 el pintor holandés Vincent van Gogh copió este grabado con óleo. Le encantaban los grabados japoneses.",
        "van gogh|gogh|copied|1887|oil|dutch",
      ),
    },
  },
  {
    id: "bonheur-lion",
    w: 843,
    h: 694,
    tags: ["sculpture"],
    artist: "Rosa Bonheur",
    short: "Bonheur",
    year: p("about 1880", "hacia 1880"),
    place: p("France", "Francia"),
    title: p("Lion", "León"),
    medium: p("Bronze", "Bronce"),
    alt: p(
      "A dark metal lion stands on a rock and looks down. His back legs are up on the rock and his front paws are lower. He has a thick mane and a long tail. The rock sits on an oval base.",
      "Un león de metal oscuro está de pie sobre una roca y mira hacia abajo. Sus patas de atrás están arriba en la roca y sus patas de adelante más abajo. Tiene una melena gruesa y una cola larga. La roca está sobre una base ovalada.",
    ),
    regions: [
      [50, 32, 14, p("the lion's body", "el cuerpo del león"), "lion|lions|body|back|animal"],
      [74, 40, 9, p("the mane", "la melena"), "mane|hair|fur"],
      [9, 42, 8, p("the tail", "la cola"), "tail"],
      [27, 62, 10, p("the rock", "la roca"), "rock|rocks|stone|cliff|hill"],
      [88, 58, 7, p("the head", "la cabeza"), "head|face|mouth|teeth|nose|eyes"],
    ],
    voices: [
      [
        86,
        56,
        p("The lion", "El león"),
        p(
          "Grrr, but a friendly grrr! I am looking down from my rock. What do you think I see down there?",
          "¡Grrr, pero un grrr amistoso! Estoy mirando hacia abajo desde mi roca. ¿Qué crees que veo allá abajo?",
        ),
        p(
          "Maybe you are right! I will keep watching.",
          "¡Quizás tienes razón! Voy a seguir mirando.",
        ),
      ],
      [
        26,
        76,
        p("The rock", "La roca"),
        p(
          "Look at me closely. The artist signed her name on me! Can you find the letters?",
          "Mírame de cerca. ¡La artista firmó su nombre en mí! ¿Puedes encontrar las letras?",
        ),
        p("Yes! You have sharp eyes.", "¡Sí! Tienes muy buena vista."),
      ],
    ],
    answers: {
      who: a(
        "I am Rosa Bonheur, an artist from France. I lived from 1822 to 1899. In my time, I was one of the most famous animal artists.",
        "Soy Rosa Bonheur, una artista de Francia. Viví de 1822 a 1899. En mi época fui una de las artistas de animales más famosas.",
        "bonheur|rosa|artist|france|animal|famous",
      ),
      when: a(
        "This lion was made around 1880. I was nearly 60 years old.",
        "Este león se hizo hacia 1880. Yo tenía casi 60 años.",
        "1880|60|years",
      ),
      where: a(
        "I lived at the Château de By, a house near the forest of Fontainebleau, in France. I kept many animals there, even lions!",
        "Vivía en el Château de By, una casa cerca del bosque de Fontainebleau, en Francia. Allí tenía muchos animales, ¡hasta leones!",
        "by|chateau|fontainebleau|france|animals|lions|forest",
      ),
      how: a(
        "First a model of the lion was made. Then workers at a foundry used it to cast the lion in bronze, a hard metal.",
        "Primero se hizo un modelo del león. Luego unos trabajadores de una fundición lo usaron para fundir el león en bronce, un metal duro.",
        "model|foundry|cast|bronze|metal",
      ),
      why: a(
        "I studied animals all my life. I watched real animals closely, at farms, at horse fairs and at my home, so I could show them truly.",
        "Estudié animales toda mi vida. Miraba animales de verdad muy de cerca, en granjas, en ferias de caballos y en mi casa, para mostrarlos tal como son.",
        "animals|studied|watched|real|farms|horse|fairs",
      ),
      colors: a(
        "Bronze can be shiny gold-brown. This lion has a dark finish, almost black, so the light shines on his muscles and mane.",
        "El bronce puede ser de un café dorado brillante. Este león tiene un acabado oscuro, casi negro, y la luz brilla en sus músculos y su melena.",
        "bronze|dark|black|shiny|light",
      ),
      feel: a(
        "The lion looks strong and alert, but calm. What do you feel when you look at him?",
        "El león se ve fuerte y atento, pero tranquilo. ¿Qué sientes tú al mirarlo?",
        "strong|alert|calm",
      ),
      hard: a(
        "In my time, women in France needed police permission to wear trousers. I got that permission, so I could work at horse fairs and markets.",
        "En mi época, las mujeres en Francia necesitaban permiso de la policía para usar pantalones. Yo conseguí ese permiso para trabajar en ferias de caballos y mercados.",
        "police|permission|trousers|women|fairs|markets",
      ),
      secret: a(
        "Look at the side of the rock. You can find my name there: ROSA B.",
        "Mira el costado de la roca. Ahí puedes encontrar mi nombre: ROSA B.",
        "rock|name|rosa|side",
      ),
    },
  },
  {
    id: "powers-quilt",
    w: 1100,
    h: 738,
    tags: ["textile"],
    artist: "Harriet Powers",
    short: "Powers",
    year: p("1895 to 1898", "1895 a 1898"),
    place: p("Athens, Georgia, United States", "Athens, Georgia, Estados Unidos"),
    title: p("Pictorial Quilt", "Colcha de imágenes"),
    medium: p("Pieced and appliquéd cotton", "Algodón unido y aplicado"),
    alt: p(
      "A quilt made of fifteen squares, joined by red strips with white dots. Cloth shapes are sewn on each square: people, birds, elephants, a big fish, a pig, suns, moons and stars.",
      "Una colcha hecha de quince cuadros, unidos por tiras rojas con puntos blancos. En cada cuadro hay figuras de tela cosidas: personas, pájaros, elefantes, un pez grande, un cerdo, soles, lunas y estrellas.",
    ),
    regions: [
      [29, 14, 9, p("the stars and sun", "las estrellas y el sol"), "stars|star|sun|night|suns"],
      [63, 37, 8, p("the elephants", "los elefantes"), "elephants|elephant|animals|animal|trunk"],
      [11, 48, 8, p("the big fish", "el pez grande"), "fish|whale|fishes"],
      [52, 88, 8, p("the pig", "el cerdo"), "pig|pigs|hog|hogs|piggy"],
      [
        52,
        33,
        4,
        p("the dotted strips", "las tiras con puntos"),
        "dots|dotted|strips|strip|border|polka|lines",
      ],
    ],
    voices: [
      [
        63,
        37,
        p("The elephants", "Los elefantes"),
        p(
          "Hello! We are made of cloth, sewn on with tiny stitches. How many animals can you count in our square?",
          "¡Hola! Somos de tela, cosidos con puntadas pequeñitas. ¿Cuántos animales puedes contar en nuestro cuadro?",
        ),
        p("Great counting! You found us all.", "¡Muy bien contado! Nos encontraste a todos."),
      ],
      [
        52,
        88,
        p("The pig", "El cerdo"),
        p(
          "Oink! I am the biggest animal in my square. What story do you think I am in?",
          "¡Oinc! Soy el animal más grande de mi cuadro. ¿En qué historia crees que estoy?",
        ),
        p("What a good story! Oink oink!", "¡Qué buena historia! ¡Oinc, oinc!"),
      ],
    ],
    answers: {
      who: a(
        "I am Harriet Powers. I was born in 1837 in Georgia, and I was born enslaved. Later I was a farmer and a quiltmaker in Athens, Georgia.",
        "Soy Harriet Powers. Nací en 1837 en Georgia, y nací esclavizada. Después fui granjera y hacedora de colchas en Athens, Georgia.",
        "harriet|powers|georgia|enslaved|farmer|quiltmaker|athens|1837",
      ),
      when: a(
        "I made this quilt between 1895 and 1898, more than 120 years ago.",
        "Hice esta colcha entre 1895 y 1898, hace más de 120 años.",
        "1895|1898|120|years|quilt",
      ),
      where: a(
        "I lived and worked in Athens, Georgia, in the United States. Today this quilt is at the Museum of Fine Arts in Boston.",
        "Viví y trabajé en Athens, Georgia, en Estados Unidos. Hoy esta colcha está en el Museo de Bellas Artes de Boston.",
        "athens|georgia|united states|boston|museum",
      ),
      how: a(
        "I cut shapes from cotton cloth and sewed them onto squares. That is called appliqué. Then I joined fifteen squares together to make one quilt.",
        "Corté figuras de tela de algodón y las cosí sobre cuadros. Eso se llama aplicado. Luego uní quince cuadros para hacer una colcha.",
        "cut|shapes|cotton|cloth|sewed|squares|appliqué|applique|fifteen|quilt",
      ),
      why: a(
        "Each square tells a story. Some are Bible stories. Some are things people remembered, like the night the stars fell in 1833 and the dark day of 1780.",
        "Cada cuadro cuenta una historia. Algunas son historias de la Biblia. Otras son cosas que la gente recordaba, como la noche en que cayeron las estrellas en 1833 y el día oscuro de 1780.",
        "story|stories|bible|remembered|stars|fell|1833|dark|day|1780",
      ),
      colors: a(
        "Pink, tan, dark blue and orange squares, joined by red strips with white dots. The shapes are white, brown, gray and purple.",
        "Cuadros rosados, beige, azul oscuro y anaranjados, unidos por tiras rojas con puntos blancos. Las figuras son blancas, cafés, grises y moradas.",
        "pink|tan|blue|orange|red|white|dots|brown|gray|purple",
      ),
      feel: a(
        "Fifteen squares, fifteen stories, full of people and animals. Which square do you like best, and how does it make you feel?",
        "Quince cuadros, quince historias, llenos de personas y animales. ¿Qué cuadro te gusta más y cómo te hace sentir?",
        "stories|animals|people|squares",
      ),
      hard: a(
        "A quilt has no words. I had to tell each whole story with only cloth shapes, in one square.",
        "Una colcha no tiene palabras. Tuve que contar cada historia completa solo con figuras de tela, en un cuadro.",
        "words|story|cloth|shapes|square",
      ),
      secret: a(
        "Animals are hiding all over my quilt: elephants, a big fish and a pig. Can you find them?",
        "Hay animales escondidos por todo mi edredón: elefantes, un pez grande y un cerdo. ¿Puedes encontrarlos?",
        "animals|elephants|fish|pig|quilt",
      ),
    },
  },
];
