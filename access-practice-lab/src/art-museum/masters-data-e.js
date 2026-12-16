// Meet the Artists, part 5: works picked mainly for grades 6-8. Same shape and rules as masters-data-a.js: every answer
// keeps to documented facts about the artist, the work, the culture or the technique; unknown makers speak only as
// members of their tradition. Spanish is a draft for native-speaker review.
const p = (en, es) => ({ en, es });
const a = (en, es, facts) => [en, es, facts];

export const WORKS_E = [
  {
    id: "fan-travelers",
    w: 449,
    h: 900,
    tags: ["scroll", "painting"],
    artist: "Fan Kuan",
    short: "Fan Kuan",
    year: p("about 1000 CE", "hacia el año 1000"),
    place: p("China", "China"),
    title: p("Travelers among Mountains and Streams", "Viajeros entre montañas y arroyos"),
    medium: p(
      "Ink and light color on silk, hanging scroll",
      "Tinta y color suave sobre seda, rollo colgante",
    ),
    alt: p(
      "A giant rocky mountain fills the top of a tall scroll. A thin white waterfall falls down its right side. White mist floats below it. At the bottom, trees cover big rocks, and a tiny line of travelers with mules walks along a path.",
      "Una montaña rocosa gigante llena la parte de arriba de un rollo alto. Una cascada blanca y delgada cae por su lado derecho. Abajo flota una niebla blanca. Al fondo, los árboles cubren rocas grandes y una fila pequeñita de viajeros con mulas camina por un sendero.",
    ),
    regions: [
      [
        50,
        30,
        20,
        p("the giant mountain", "la montaña gigante"),
        "mountain|mountains|cliff|cliffs|peak|rock|rocks|hill|stone",
      ],
      [82, 42, 7, p("the waterfall", "la cascada"), "waterfall|waterfalls|falls|stream"],
      [
        86,
        80,
        7,
        p("the travelers and mules", "los viajeros y las mulas"),
        "travelers|traveler|travellers|mule|mules|donkey|donkeys|horse|horses|people",
      ],
      [70, 66, 12, p("the trees", "los árboles"), "trees|tree|forest|woods|pine|pines|leaves"],
      [30, 60, 10, p("the mist", "la niebla"), "mist|misty|fog|foggy|cloud|clouds|haze"],
    ],
    voices: [
      [
        86,
        80,
        p("A small mule", "Una mula pequeña"),
        p(
          "Clip, clop! I carry heavy bags on this long mountain road. Can you even find me? I am very small in this big picture!",
          "¡Clip, clop! Llevo bolsas pesadas por este largo camino de montaña. ¿Puedes encontrarme? ¡Soy muy pequeña en este cuadro tan grande!",
        ),
        p(
          "You found me! Now help me count my friends on the path.",
          "¡Me encontraste! Ahora ayúdame a contar a mis amigos en el camino.",
        ),
      ],
      [
        82,
        42,
        p("The waterfall", "La cascada"),
        p(
          "I fall from very high, like a thin white ribbon. Can you hear me splash on the rocks? What sound do I make?",
          "Caigo desde muy alto, como una cinta blanca y delgada. ¿Me oyes salpicar en las rocas? ¿Qué sonido hago?",
        ),
        p(
          "Yes! Splish, splash, all day and all night.",
          "¡Sí! Chip, chap, todo el día y toda la noche.",
        ),
      ],
    ],
    answers: {
      who: a(
        "I am Fan Kuan, a landscape painter in China. Old writings say I liked to live among the mountains and study nature, not only copy other painters.",
        "Soy Fan Kuan, un pintor de paisajes de China. Escritos antiguos dicen que me gustaba vivir entre las montañas y estudiar la naturaleza, no solo copiar a otros pintores.",
        "fan|kuan|china|painter|landscape|nature|mountains",
      ),
      when: a(
        "I painted it around the year 1000, during the Northern Song dynasty. That is more than 1,000 years ago.",
        "La pinté hacia el año 1000, durante la dinastía Song del Norte. Eso fue hace más de 1.000 años.",
        "1000|song|dynasty|northern|years|ago",
      ),
      where: a(
        "I lived in northern China. Today this scroll is kept in the National Palace Museum in Taipei.",
        "Viví en el norte de China. Hoy este rollo se guarda en el Museo del Palacio Nacional en Taipéi.",
        "china|northern|taipei|museum|palace",
      ),
      how: a(
        "I painted with ink and a little color on silk, using a brush. It is a hanging scroll, almost two meters tall. You can roll it up and hang it on a wall.",
        "Pinté con tinta y un poco de color sobre seda, con un pincel. Es un rollo colgante de casi dos metros de alto. Se puede enrollar y colgar en una pared.",
        "ink|silk|brush|scroll|hanging|roll|tall",
      ),
      why: a(
        "I wanted to show how huge and strong nature is. The mountain is giant and the people are tiny. Many painters later learned from this picture.",
        "Quería mostrar lo enorme y fuerte que es la naturaleza. La montaña es gigante y las personas son pequeñitas. Muchos pintores después aprendieron de esta pintura.",
        "nature|huge|strong|mountain|giant|tiny|people",
      ),
      colors: a(
        "Mostly black ink, dark and light, with soft brown colors. The old silk has turned a warm brown over the years.",
        "Sobre todo tinta negra, oscura y clara, con colores cafés suaves. La seda vieja se volvió de un café cálido con los años.",
        "black|ink|brown|dark|light|silk",
      ),
      feel: a(
        "The mountain is so big that the travelers look like ants. Some people feel small and quiet when they look at it. What do you feel?",
        "La montaña es tan grande que los viajeros parecen hormigas. Algunas personas se sienten pequeñas y tranquilas al verla. ¿Qué sientes tú?",
        "small|quiet|big|travelers|ants",
      ),
      hard: a(
        "I made the rock look rough with thousands of tiny brush dots and short lines. People call them raindrop strokes. That takes a lot of patience!",
        "Hice que la roca se viera áspera con miles de puntitos y líneas cortas de pincel. La gente los llama trazos de gota de lluvia. ¡Eso requiere mucha paciencia!",
        "dots|strokes|raindrop|rock|brush|thousands|patience",
      ),
      secret: a(
        "My name is hidden in the painting! In 1958 an expert found my signature among the leaves of the trees, near the travelers.",
        "¡Mi nombre está escondido en la pintura! En 1958 un experto encontró mi firma entre las hojas de los árboles, cerca de los viajeros.",
        "signature|name|hidden|leaves|trees|1958",
      ),
    },
  },
  {
    id: "caillebotte-rain",
    w: 1100,
    h: 854,
    tags: ["painting"],
    artist: "Gustave Caillebotte",
    short: "Caillebotte",
    year: p("1877", "1877"),
    place: p("France", "Francia"),
    title: p("Paris Street; Rainy Day", "Calle de París, día lluvioso"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "On a rainy day in Paris, a man in a top hat and a woman walk toward us under one umbrella. A tall green lamppost stands in the middle. Behind them, wet gray cobblestones shine, people cross the wide street, and tall pale buildings meet at a corner.",
      "En un día de lluvia en París, un hombre de sombrero de copa y una mujer caminan hacia nosotros bajo un paraguas. Un farol verde y alto está en el centro. Detrás, los adoquines grises y mojados brillan, la gente cruza la calle ancha y unos edificios altos y claros se juntan en una esquina.",
    ),
    regions: [
      [
        63,
        33,
        14,
        p("the umbrellas", "los paraguas"),
        "umbrella|umbrellas|rain|raining|rainy",
      ],
      [
        49,
        45,
        7,
        p("the green lamppost", "el farol verde"),
        "lamppost|lamp|post|pole|streetlight|green",
      ],
      [
        25,
        80,
        16,
        p("the wet cobblestones", "los adoquines mojados"),
        "cobblestones|cobblestone|stones|street|road|ground|wet|puddles",
      ],
      [
        28,
        28,
        15,
        p("the tall buildings", "los edificios altos"),
        "building|buildings|apartment|apartments|houses|windows|roof|city",
      ],
      [
        70,
        65,
        13,
        p("the couple", "la pareja"),
        "couple|man|woman|lady|gentleman|hat|people|walking",
      ],
    ],
    voices: [
      [
        63,
        33,
        p("The big umbrella", "El paraguas grande"),
        p(
          "Drip, drop! I keep these two people dry. Do you have an umbrella at home? What color is it?",
          "¡Plic, ploc! Mantengo secas a estas dos personas. ¿Tienes un paraguas en casa? ¿De qué color es?",
        ),
        p("Nice! Umbrellas are good friends on rainy days.", "¡Qué bien! Los paraguas son buenos amigos en los días de lluvia."),
      ],
      [
        49,
        45,
        p("The lamppost", "El farol"),
        p(
          "I stand right in the middle and cut the picture in two. Which side do you like better, left or right?",
          "Estoy justo en el medio y parto el cuadro en dos. ¿Qué lado te gusta más, el izquierdo o el derecho?",
        ),
        p("Good choice! I will keep standing tall.", "¡Buena elección! Seguiré de pie, bien alto."),
      ],
    ],
    answers: {
      who: a(
        "I am Gustave Caillebotte, a French painter. My family was rich. I helped pay for the Impressionist shows, and I bought my friends' paintings.",
        "Soy Gustave Caillebotte, un pintor francés. Mi familia era rica. Ayudé a pagar las exposiciones impresionistas y compré pinturas de mis amigos.",
        "caillebotte|french|painter|rich|impressionist",
      ),
      when: a(
        "I painted it in 1877, when I was 28 or 29 years old.",
        "La pinté en 1877, cuando tenía 28 o 29 años.",
        "1877|28|29|years",
      ),
      where: a(
        "In Paris, France. It shows a busy street crossing, a short walk from my home.",
        "En París, Francia. Muestra un cruce de calles con mucha gente, a poca distancia de mi casa.",
        "paris|france|street|home|crossing",
      ),
      how: a(
        "I used oil paint on a very big canvas, more than 2 meters tall and almost 3 meters wide. It is my biggest painting.",
        "Usé óleo sobre un lienzo muy grande, de más de 2 metros de alto y casi 3 metros de ancho. Es mi pintura más grande.",
        "oil|paint|canvas|big|biggest|meters",
      ),
      why: a(
        "I wanted to paint modern city life. Paris had just been rebuilt with new wide streets and tall buildings, and people walked there every day.",
        "Quería pintar la vida moderna de la ciudad. París acababa de reconstruirse con calles nuevas y anchas y edificios altos, y la gente caminaba allí todos los días.",
        "modern|city|life|paris|streets|buildings|wide|new",
      ),
      colors: a(
        "Many soft grays and blues for a rainy day. Then a dark green lamppost and a warm orange wall on the right.",
        "Muchos grises y azules suaves para un día de lluvia. Luego un farol verde oscuro y una pared naranja cálida a la derecha.",
        "gray|blue|green|orange|rainy",
      ),
      feel: a(
        "The street is busy, but nobody talks to anyone. Some people feel calm, and some feel a little lonely. What do you feel?",
        "La calle tiene mucha gente, pero nadie habla con nadie. Algunas personas sienten calma y otras se sienten un poco solas. ¿Qué sientes tú?",
        "calm|lonely|busy",
      ),
      hard: a(
        "Painters then rarely showed people in motion. I had to place every person in the background carefully so the street feels busy.",
        "En esa época los pintores casi no mostraban gente en movimiento. Tuve que colocar con cuidado a cada persona del fondo para que la calle se viera llena.",
        "motion|people|background|place|busy",
      ),
      secret: a(
        "I did not paint any raindrops! You know it is raining from the umbrellas and the shiny wet stones.",
        "¡No pinté ninguna gota de lluvia! Sabes que llueve por los paraguas y las piedras mojadas y brillantes.",
        "raindrops|umbrellas|wet|stones|shiny|rain",
      ),
    },
  },
  {
    id: "ilkhanid-mihrab",
    w: 622,
    h: 900,
    tags: ["sculpture"],
    artist: "Unknown tile maker of Kashan, Iran",
    short: "The Kashan tile maker",
    year: p("1200s CE", "siglo XIII"),
    place: p("Iran", "Irán"),
    title: p(
      "Tile with a Double-Arched Prayer Niche (Mihrab)",
      "Azulejo con nicho de oración de doble arco (mihrab)",
    ),
    medium: p(
      "Molded ceramic tile with blue and turquoise glaze and shiny luster",
      "Azulejo de cerámica moldeada con esmalte azul y turquesa y brillo metálico",
    ),
    alt: p(
      "A tall ceramic tile with two pointed arches side by side. Turquoise columns frame the arches. Big dark blue letters in Arabic run across the top and fill the inside of each arch. The background shines gold-brown, with small white plant patterns.",
      "Un azulejo alto de cerámica con dos arcos en punta, uno al lado del otro. Columnas turquesa enmarcan los arcos. Grandes letras árabes de color azul oscuro cruzan la parte de arriba y llenan cada arco. El fondo brilla café dorado, con pequeños dibujos blancos de plantas.",
    ),
    regions: [
      [
        50,
        45,
        18,
        p("the two arches", "los dos arcos"),
        "arch|arches|niche|niches|doorway|doorways|door|mihrab",
      ],
      [
        50,
        17,
        14,
        p("the writing", "la escritura"),
        "writing|letters|calligraphy|words|script|arabic|lettering",
      ],
      [
        50,
        72,
        6,
        p("the turquoise columns", "las columnas turquesa"),
        "columns|column|pillars|pillar|turquoise|aqua",
      ],
      [
        33,
        37,
        7,
        p("the flower shapes", "las formas de flor"),
        "flowers|flower|leaves|leaf|plants|plant|vines",
      ],
      [
        70,
        85,
        8,
        p("the golden shine", "el brillo dorado"),
        "shine|shiny|gold|golden|luster|lustre|metal|sparkle",
      ],
    ],
    voices: [
      [
        50,
        72,
        p("A turquoise column", "Una columna turquesa"),
        p(
          "I am a column made of shiny glaze. I hold up the arches, at least in the picture! Can you find my twin columns?",
          "Soy una columna de esmalte brillante. Sostengo los arcos, ¡por lo menos en el dibujo! ¿Puedes encontrar a mis columnas gemelas?",
        ),
        p("Yes, there we are! We stand side by side.", "¡Sí, ahí estamos! Estamos lado a lado."),
      ],
      [
        33,
        37,
        p("A little flower shape", "Una pequeña forma de flor"),
        p(
          "I am a flower made of clay and glaze. I will never wilt! How many flowers like me can you count?",
          "Soy una flor hecha de barro y esmalte. ¡Nunca me voy a marchitar! ¿Cuántas flores como yo puedes contar?",
        ),
        p("Great counting! We grow all over this tile.", "¡Muy bien contado! Crecemos por todo el azulejo."),
      ],
    ],
    answers: {
      who: a(
        "Nobody knows my name. I worked in the tile workshops of Kashan, a city in Iran. Kashan was famous for shiny luster tiles.",
        "Nadie sabe mi nombre. Trabajé en los talleres de azulejos de Kashán, una ciudad de Irán. Kashán era famosa por sus azulejos con brillo metálico.",
        "kashan|iran|tile|tiles|workshop|nobody|name",
      ),
      when: a(
        "In the 1200s, more than 700 years ago, when the Ilkhanid dynasty ruled Iran.",
        "En el siglo XIII, hace más de 700 años, cuando la dinastía ilján gobernaba Irán.",
        "1200s|700|years|ago|ilkhanid|dynasty",
      ),
      where: a(
        "Probably in Kashan, Iran. A tile like this was made for a mosque, a place where Muslims pray.",
        "Probablemente en Kashán, Irán. Un azulejo así se hacía para una mezquita, un lugar donde los musulmanes rezan.",
        "kashan|iran|mosque|muslims|pray",
      ),
      how: a(
        "We pressed clay paste into a mold to make the raised shapes. We painted blue and turquoise glaze, fired it, then painted luster and fired it again.",
        "Presionamos una pasta de barro en un molde para hacer las formas en relieve. Pintamos esmalte azul y turquesa, lo horneamos, luego pintamos el brillo y lo horneamos otra vez.",
        "mold|clay|glaze|fired|fire|luster|painted|blue|turquoise",
      ),
      why: a(
        "This tile is a mihrab. In a mosque, a mihrab shows people which way to face when they pray: toward Mecca. The words come from the Qur'an, the holy book of Islam.",
        "Este azulejo es un mihrab. En una mezquita, el mihrab muestra hacia dónde mirar al rezar: hacia La Meca. Las palabras vienen del Corán, el libro sagrado del islam.",
        "mihrab|mosque|pray|mecca|quran|qur'an|islam|holy",
      ),
      colors: a(
        "Dark cobalt blue for the letters, bright turquoise for the columns, and a gold-brown luster that shines like metal.",
        "Azul cobalto oscuro para las letras, turquesa brillante para las columnas y un brillo café dorado que reluce como metal.",
        "blue|cobalt|turquoise|luster|metal",
      ),
      feel: a(
        "The tile was made for a quiet place of prayer. Many visitors feel peaceful and want to look closely at every line. What do you feel?",
        "El azulejo se hizo para un lugar tranquilo de oración. Muchas personas se sienten en paz y quieren mirar de cerca cada línea. ¿Qué sientes tú?",
        "peaceful|quiet|prayer|closely",
      ),
      hard: a(
        "Luster was difficult. The second firing needed a kiln with very little air, and the heat had to be just right, or the shine did not appear.",
        "El brillo metálico era difícil. La segunda horneada necesitaba un horno con muy poco aire, y el calor tenía que ser justo, o el brillo no aparecía.",
        "luster|kiln|firing|heat|air|shine",
      ),
      secret: a(
        "Look closely at the gold-brown background. It is covered with tiny white swirls and plant shapes, painted by hand around the big letters.",
        "Mira de cerca el fondo café dorado. Está cubierto de remolinos blancos pequeñitos y formas de plantas, pintados a mano alrededor de las letras grandes.",
        "swirls|plant|tiny|white|background|hand",
      ),
    },
  },
  {
    id: "moche-portrait",
    w: 585,
    h: 900,
    tags: ["sculpture", "ancient"],
    artist: "Unknown Moche potter",
    short: "The Moche potter",
    year: p("600–700 CE", "600–700 d. C."),
    place: p("Peru", "Perú"),
    title: p("Portrait Vessel", "Vasija retrato"),
    medium: p("Earthenware and mineral slips", "Barro cocido y engobes minerales"),
    alt: p(
      "A clay bottle shaped like a man's head. He has a serious face, a strong nose and a full upper lip. He wears a cloth headdress painted with circles and triangles, with long flaps at the sides. A curved handle with a spout rises from the top of his head.",
      "Una botella de barro con forma de cabeza de hombre. Tiene la cara seria, una nariz fuerte y el labio de arriba grueso. Lleva un tocado de tela pintado con círculos y triángulos, con bandas largas a los lados. Un asa curva con un pico sale de lo alto de su cabeza.",
    ),
    regions: [
      [46, 68, 13, p("the face", "la cara"), "face|nose|eyes|mouth|lips|man|chin"],
      [
        52,
        46,
        13,
        p("the headdress", "el tocado"),
        "headdress|hat|cap|turban|headband|circles|triangles|pattern",
      ],
      [57, 22, 10, p("the handle and spout", "el asa y el pico"), "handle|spout|stirrup|loop|tube"],
      [
        25,
        66,
        6,
        p("the ear ornaments", "los adornos de las orejas"),
        "ears|ear|earrings|earring|ornaments",
      ],
      [57, 74, 4, p("the face paint", "la pintura de la cara"), "paint|cheek|cheeks|marks"],
    ],
    voices: [
      [
        46,
        68,
        p("The man's face", "La cara del hombre"),
        p(
          "I was an important leader long ago. Look at my eyes and my mouth. Do I look happy, serious or tired to you?",
          "Fui un líder importante hace mucho tiempo. Mira mis ojos y mi boca. ¿Te parezco feliz, serio o cansado?",
        ),
        p("Interesting! A face can say a lot without words.", "¡Interesante! Una cara puede decir mucho sin palabras."),
      ],
      [
        57,
        22,
        p("The spout", "El pico"),
        p(
          "I am a spout! Water or another drink came out of me. Where would you pour a drink from this bottle?",
          "¡Soy un pico! Por mí salía agua u otra bebida. ¿Dónde servirías una bebida de esta botella?",
        ),
        p("Pour carefully! I am very old.", "¡Sirve con cuidado! Soy muy viejo."),
      ],
    ],
    answers: {
      who: a(
        "Nobody knows my name. I was a potter of the Moche people, who lived on the north coast of Peru. We made clay art about everything in our world.",
        "Nadie sabe mi nombre. Fui alfarero del pueblo moche, que vivía en la costa norte de Perú. Hacíamos arte de barro sobre todo lo que había en nuestro mundo.",
        "moche|potter|peru|clay|nobody|name|coast",
      ),
      when: a(
        "Between the years 600 and 700. That is about 1,300 years ago.",
        "Entre los años 600 y 700. Eso fue hace unos 1.300 años.",
        "600|700|years|ago",
      ),
      where: a(
        "On the north coast of Peru, in South America, in the southern part of the Moche lands.",
        "En la costa norte de Perú, en América del Sur, en la parte sur de las tierras moche.",
        "peru|coast|north|america|moche",
      ),
      how: a(
        "We did not use a potter's wheel. We shaped the clay in molds, then painted it with slips, which are liquid clays in earth colors, and fired it.",
        "No usábamos torno de alfarero. Dábamos forma al barro en moldes, luego lo pintábamos con engobes, que son barros líquidos de colores de tierra, y lo horneábamos.",
        "molds|mold|clay|slips|painted|fired|wheel",
      ),
      why: a(
        "This shows a real ruler, with his own face. Vessels like this went into graves as gifts. They may also have been sent to show a leader's power.",
        "Esta vasija muestra a un gobernante real, con su propia cara. Vasijas así se ponían en las tumbas como regalos. Tal vez también se enviaban para mostrar el poder de un líder.",
        "ruler|leader|power|real|face|graves|gifts",
      ),
      colors: a(
        "Earth colors: cream, red-brown and gray. There are still traces of paint on his forehead and cheeks.",
        "Colores de tierra: crema, café rojizo y gris. Todavía quedan rastros de pintura en su frente y sus mejillas.",
        "cream|gray|earth|paint|cheeks",
      ),
      feel: a(
        "His face looks proud and strong. Many visitors feel he is a real person looking back at them. What do you feel?",
        "Su cara se ve orgullosa y fuerte. Muchas personas sienten que es una persona real que las mira. ¿Qué sientes tú?",
        "proud|strong|real|person",
      ),
      hard: a(
        "A portrait must look like one person. We showed his own lines on the forehead and the shape of his lip, not just any face.",
        "Un retrato debe parecerse a una sola persona. Mostramos sus propias líneas en la frente y la forma de su labio, no cualquier cara.",
        "portrait|forehead|lines|lip|person|face",
      ),
      secret: a(
        "Look at his headdress. The circles and triangles copy the patterns of fine Moche cloth. Only important people wore such fine things.",
        "Mira su tocado. Los círculos y triángulos copian los dibujos de la tela fina moche. Solo las personas importantes usaban cosas tan finas.",
        "headdress|circles|triangles|cloth|patterns|important",
      ),
    },
  },
  {
    id: "tlingit-blanket",
    w: 1100,
    h: 772,
    tags: ["textile"],
    artist: "Unknown Chilkat Tlingit weaver",
    short: "The Chilkat weaver",
    year: p("late 1800s", "finales del siglo XIX"),
    place: p("Alaska, United States", "Alaska, Estados Unidos"),
    title: p(
      "Dance Blanket with Diving Whale and Raven Motifs",
      "Manta de baile con diseños de ballena que se sumerge y cuervo",
    ),
    medium: p("Wool and bark, woven by hand", "Lana y corteza, tejidas a mano"),
    alt: p(
      "A five-sided blanket with a black and cream border and long cream fringe hanging from the bottom. In the center is a face with teeth, surrounded by black, cream and blue shapes, with many oval eyes, all balanced left and right.",
      "Una manta de cinco lados con un borde negro y crema y un fleco largo color crema que cuelga abajo. En el centro hay una cara con dientes, rodeada de formas negras, crema y azules, con muchos ojos ovalados, todo igual a la izquierda y a la derecha.",
    ),
    regions: [
      [49, 32, 8, p("the face in the center", "la cara del centro"), "face|head|eyes|mouth|teeth|nose"],
      [50, 80, 18, p("the fringe", "el fleco"), "fringe|strings|threads|yarn|tassels|hair"],
      [50, 7, 6, p("the black border", "el borde negro"), "border|edge|frame|black|stripe|stripes"],
      [36, 22, 6, p("the oval shapes", "las formas ovaladas"), "ovals|oval|ovoid|ovoids|shapes"],
      [24, 30, 6, p("the blue shapes", "las formas azules"), "blue|turquoise|teal"],
    ],
    voices: [
      [
        50,
        80,
        p("The long fringe", "El fleco largo"),
        p(
          "When a dancer moves, I swing and sway! Can you move your arms like me, side to side?",
          "¡Cuando alguien baila, yo me balanceo! ¿Puedes mover los brazos como yo, de un lado a otro?",
        ),
        p("Swish, swish! You dance well.", "¡Fiu, fiu! Bailas muy bien."),
      ],
      [
        49,
        32,
        p("The face in the center", "La cara del centro"),
        p(
          "I am in the very middle, and many eyes look out around me. How many eyes can you count?",
          "Estoy justo en el medio y muchos ojos miran a mi alrededor. ¿Cuántos ojos puedes contar?",
        ),
        p("Good looking! The design is the same on both sides.", "¡Buena vista! El diseño es igual en los dos lados."),
      ],
    ],
    answers: {
      who: a(
        "Nobody knows my name. I was a Chilkat weaver, from the Tlingit people of southeastern Alaska. Women like me wove these blankets.",
        "Nadie sabe mi nombre. Fui tejedora chilkat, del pueblo tlingit del sureste de Alaska. Mujeres como yo tejían estas mantas.",
        "chilkat|tlingit|weaver|women|alaska|nobody|name",
      ),
      when: a(
        "In the late 1800s, more than 100 years ago. Chilkat weavers still make these blankets today.",
        "A finales del siglo XIX, hace más de 100 años. Las tejedoras chilkat todavía hacen estas mantas hoy.",
        "1800s|100|years|today|still",
      ),
      where: a(
        "In southeastern Alaska, near the Chilkat River. It is in the United States today.",
        "En el sureste de Alaska, cerca del río Chilkat. Hoy está en Estados Unidos.",
        "alaska|chilkat|river|united states",
      ),
      how: a(
        "We spun mountain goat wool around strips of cedar bark. The threads hung down from a bar, and I twined the yarn with my fingers. One blanket can take about a year.",
        "Hilábamos lana de cabra de montaña alrededor de tiras de corteza de cedro. Los hilos colgaban de una barra y yo los entrelazaba con los dedos. Una manta puede tardar casi un año.",
        "goat|wool|cedar|bark|fingers|twined|year|threads",
      ),
      why: a(
        "It is a dance blanket, worn in ceremonies. Its design shows a diving whale and a raven. Designs like these are crests that belong to families.",
        "Es una manta de baile que se usa en ceremonias. Su diseño muestra una ballena que se sumerge y un cuervo. Diseños así son emblemas que pertenecen a las familias.",
        "dance|ceremonies|ceremony|whale|raven|crests|families",
      ),
      colors: a(
        "Black, cream, yellow and blue. The yellow came from a plant called wolf moss.",
        "Negro, crema, amarillo y azul. El amarillo venía de una planta llamada musgo de lobo.",
        "black|cream|yellow|blue|wolf moss|plant",
      ),
      feel: a(
        "The design is balanced and strong, and the fringe moves in the dance. Some people feel proud and full of energy. What do you feel?",
        "El diseño es equilibrado y fuerte, y el fleco se mueve en el baile. Algunas personas se sienten orgullosas y llenas de energía. ¿Qué sientes tú?",
        "balanced|strong|proud|energy|dance",
      ),
      hard: a(
        "Weaving curves and perfect circles by hand is very hard. A man painted the design on a pattern board, and I wove it exactly, piece by piece.",
        "Tejer curvas y círculos perfectos a mano es muy difícil. Un hombre pintaba el diseño en una tabla de patrones, y yo lo tejía exacto, parte por parte.",
        "curves|circles|board|painted|piece",
      ),
      secret: a(
        "The two halves match like a mirror. If you fold the blanket down the middle, the left side and the right side are the same.",
        "Las dos mitades son iguales, como en un espejo. Si doblas la manta por la mitad, el lado izquierdo y el derecho son iguales.",
        "mirror|halves|match|same|middle|fold",
      ),
    },
  },
  {
    id: "aztec-stone",
    w: 697,
    h: 900,
    tags: ["sculpture", "ancient"],
    artist: "Unknown Mexica (Aztec) stone carvers",
    short: "The Mexica carvers",
    year: p("about 1503", "hacia 1503"),
    place: p("Mexico", "México"),
    title: p(
      "Coronation Stone of Moctezuma Xocoyotzin",
      "Piedra de la coronación de Moctezuma Xocoyotzin",
    ),
    medium: p("Carved basalt stone", "Piedra de basalto tallada"),
    alt: p(
      "A gray stone block carved with signs in low relief. A round sign with an eye sits in the center. Three signs and an animal are at the corners and the top, a square frame holds a plant at the bottom, and small round dots are carved all around.",
      "Un bloque de piedra gris tallado con signos en relieve bajo. En el centro hay un signo redondo con un ojo. Hay tres signos y un animal en las esquinas y arriba, un marco cuadrado con una planta abajo, y pequeños puntos redondos tallados por todas partes.",
    ),
    regions: [
      [
        47,
        47,
        12,
        p("the 4 Movement sign", "el signo 4 Movimiento"),
        "movement|center|middle|sun|eye",
      ],
      [47, 77, 10, p("the 11 Reed frame", "el marco de 11 Caña"), "square|reed|frame|box|leaves"],
      [
        44,
        27,
        8,
        p("the 1 Crocodile sign", "el signo 1 Cocodrilo"),
        "crocodile|alligator|lizard|creature|dragon",
      ],
      [71, 77, 8, p("the jaguar head", "la cabeza de jaguar"), "jaguar|cat|tiger|leopard|whiskers"],
      [86, 55, 8, p("the stone block", "el bloque de piedra"), "stone|rock|block|basalt|gray|grey"],
    ],
    voices: [
      [
        44,
        27,
        p("The crocodile sign", "El signo del cocodrilo"),
        p(
          "I am a crocodile, but I am also part of a date! People read me like a calendar. Do you know today's date?",
          "Soy un cocodrilo, ¡pero también soy parte de una fecha! La gente me lee como un calendario. ¿Sabes la fecha de hoy?",
        ),
        p("Thank you! Now you can read dates in two ways.", "¡Gracias! Ahora puedes leer fechas de dos maneras."),
      ],
      [
        71,
        77,
        p("The jaguar", "El jaguar"),
        p(
          "Rrr! I am a jaguar carved in stone. I have been sitting in this corner for 500 years. What animal would you carve?",
          "¡Grrr! Soy un jaguar tallado en piedra. Llevo 500 años sentado en esta esquina. ¿Qué animal tallarías tú?",
        ),
        p("Great choice! I would like a friend in the next corner.", "¡Buena elección! Me gustaría un amigo en la otra esquina."),
      ],
    ],
    answers: {
      who: a(
        "Nobody knows our names. We were stone carvers of the Mexica, also called the Aztecs. Our empire ruled central Mexico from 1428 to 1521.",
        "Nadie sabe nuestros nombres. Éramos talladores de piedra mexicas, también llamados aztecas. Nuestro imperio gobernó el centro de México de 1428 a 1521.",
        "mexica|aztec|aztecs|carvers|stone|nobody|names|empire",
      ),
      when: a(
        "About 1503. The signs give the date when Moctezuma Xocoyotzin became the ninth emperor: July 15, 1503.",
        "Hacia 1503. Los signos dan la fecha en que Moctezuma Xocoyotzin se convirtió en el noveno emperador: el 15 de julio de 1503.",
        "1503|july|emperor|ninth|moctezuma|date",
      ),
      where: a(
        "Probably in Tenochtitlan, our capital city on a lake. Today that place is Mexico City.",
        "Probablemente en Tenochtitlan, nuestra capital en un lago. Hoy ese lugar es la Ciudad de México.",
        "tenochtitlan|mexico city|mexico|capital|lake",
      ),
      how: a(
        "We carved a block of basalt, a hard volcanic stone. We cut away the stone around each sign, so the signs stand out from the surface.",
        "Tallamos un bloque de basalto, una piedra volcánica dura. Quitamos la piedra alrededor de cada signo para que los signos sobresalieran.",
        "basalt|carved|stone|volcanic|cut|signs",
      ),
      why: a(
        "It records history with glyphs. The center sign, 4 Movement, is our present era. The four earlier eras are in the corners. The stone marks Moctezuma's coronation.",
        "Registra la historia con glifos. El signo del centro, 4 Movimiento, es nuestra era actual. Las cuatro eras anteriores están en las esquinas. La piedra marca la coronación de Moctezuma.",
        "history|glyphs|eras|era|movement|coronation|moctezuma",
      ),
      colors: a(
        "Today you see the gray color of the basalt stone. The light and shadow on the carved shapes make the signs easy to see.",
        "Hoy ves el color gris de la piedra de basalto. La luz y la sombra sobre las formas talladas hacen que los signos se vean fácilmente.",
        "gray|basalt|stone|shadow|light",
      ),
      feel: a(
        "The stone is heavy, and it holds the story of the whole universe up to 1503. Some people feel it is powerful and important. What do you feel?",
        "La piedra es pesada y guarda la historia de todo el universo hasta 1503. Algunas personas sienten que es poderosa e importante. ¿Qué sientes tú?",
        "powerful|important|heavy|story|universe",
      ),
      hard: a(
        "Basalt is very hard. Every sign had to be carved exactly right, because each one is part of a date that people needed to read.",
        "El basalto es muy duro. Cada signo tenía que tallarse exactamente bien, porque cada uno es parte de una fecha que la gente necesitaba leer.",
        "basalt|hard|carved|exactly|date|read",
      ),
      secret: a(
        "The back of the stone has a sign too: 1 Rabbit, for the beginning of time. And the 4 Movement sign still appears today in a Chicago mural and on street covers.",
        "La parte de atrás de la piedra también tiene un signo: 1 Conejo, para el comienzo del tiempo. Y el signo 4 Movimiento todavía aparece hoy en un mural de Chicago y en tapas de la calle.",
        "rabbit|back|beginning|time|chicago|mural|movement",
      ),
    },
  },
  {
    id: "varma-musicians",
    w: 800,
    h: 628,
    tags: ["painting"],
    artist: "Raja Ravi Varma",
    short: "Ravi Varma",
    year: p("about 1889", "hacia 1889"),
    place: p("India", "India"),
    title: p("Galaxy of Musicians", "Galaxia de músicas"),
    medium: p("Oil paint on canvas", "Óleo sobre lienzo"),
    alt: p(
      "Eleven women sit and stand together on a patterned carpet in front of a dark red wall. They wear many different kinds of clothes and jewelry. Some play instruments: a woman in white plays a long-necked veena, another plays a violin, and one holds a black fan.",
      "Once mujeres están sentadas y de pie sobre una alfombra con dibujos, frente a una pared rojo oscuro. Llevan muchos tipos de ropa y joyas. Algunas tocan instrumentos: una mujer de blanco toca una vina de mástil largo, otra toca un violín y una tiene un abanico negro.",
    ),
    regions: [
      [30, 55, 7, p("the violin", "el violín"), "violin|fiddle|bow"],
      [18, 75, 9, p("the veena", "la vina"), "veena|vina|sitar|guitar|lute|instrument"],
      [27, 21, 5, p("the black fan", "el abanico negro"), "fan"],
      [38, 13, 6, p("the hat", "el sombrero"), "hat|bonnet|cap"],
      [50, 92, 10, p("the carpet", "la alfombra"), "carpet|rug|floor|mat"],
    ],
    voices: [
      [
        30,
        55,
        p("The violin", "El violín"),
        p(
          "I came from Europe, but here I play Indian music! Can you hum a song for me to play?",
          "Vine de Europa, ¡pero aquí toco música de la India! ¿Me tarareas una canción para tocarla?",
        ),
        p("Lovely! I will play it with my bow.", "¡Qué bonito! La voy a tocar con mi arco."),
      ],
      [
        18,
        75,
        p("The veena", "La vina"),
        p(
          "I am a veena, with a long neck and many strings. Which instrument would you like to play?",
          "Soy una vina, con un mástil largo y muchas cuerdas. ¿Qué instrumento te gustaría tocar?",
        ),
        p("Good choice! Music sounds best when we play together.", "¡Buena elección! La música suena mejor cuando tocamos juntos."),
      ],
    ],
    answers: {
      who: a(
        "I am Raja Ravi Varma, a painter from Kerala, in the south of India. I lived from 1848 to 1906.",
        "Soy Raja Ravi Varma, un pintor de Kerala, en el sur de la India. Viví de 1848 a 1906.",
        "ravi|varma|painter|india|kerala|south",
      ),
      when: a(
        "I painted it around 1889, when I was about 41 years old.",
        "La pinté hacia 1889, cuando tenía unos 41 años.",
        "1889|41|years",
      ),
      where: a(
        "In India. Today the painting hangs in the Jaganmohan Palace art gallery in Mysore, India.",
        "En la India. Hoy la pintura cuelga en la galería de arte del Palacio Jaganmohan en Mysore, India.",
        "india|mysore|palace|gallery|jaganmohan",
      ),
      how: a(
        "I used oil paint on canvas, a European way of painting. I joined it with Indian subjects, like these musicians.",
        "Usé óleo sobre lienzo, una forma europea de pintar. La uní con temas de la India, como estas músicas.",
        "oil|paint|canvas|european|indian|musicians",
      ),
      why: a(
        "I painted eleven women from different parts of India, each with her own clothes and style. Together they make music, like stars in one galaxy.",
        "Pinté a once mujeres de distintas partes de la India, cada una con su ropa y su estilo. Juntas hacen música, como estrellas en una galaxia.",
        "eleven|women|different|india|music|galaxy|clothes",
      ),
      colors: a(
        "Deep red for the wall, and bright saris in red, yellow, orange and white, with shining gold jewelry.",
        "Rojo oscuro para la pared y saris brillantes en rojo, amarillo, naranja y blanco, con joyas de oro relucientes.",
        "red|yellow|orange|white|gold|saris|jewelry",
      ),
      feel: a(
        "The women are calm, and they seem ready to play together. Some people feel warm and peaceful. What do you feel?",
        "Las mujeres están tranquilas y parecen listas para tocar juntas. Algunas personas se sienten cálidas y en paz. ¿Qué sientes tú?",
        "calm|warm|peaceful|together",
      ),
      hard: a(
        "There are eleven people close together. I had to paint each face, dress and piece of jewelry carefully, so every woman looks different.",
        "Hay once personas muy juntas. Tuve que pintar con cuidado cada cara, cada vestido y cada joya, para que cada mujer se viera distinta.",
        "eleven|face|dress|jewelry|different|carefully",
      ),
      secret: a(
        "In 1894 I started a printing press. It made cheap prints of my pictures, so ordinary families could hang art in their homes.",
        "En 1894 abrí una imprenta. Hacía copias baratas de mis cuadros, para que las familias comunes pudieran colgar arte en sus casas.",
        "1894|printing|press|prints|families|homes|cheap",
      ),
    },
  },
  {
    id: "kuniyoshi-skeleton",
    w: 1100,
    h: 547,
    tags: ["print"],
    artist: "Utagawa Kuniyoshi",
    short: "Kuniyoshi",
    year: p("about 1844", "hacia 1844"),
    place: p("Japan", "Japón"),
    title: p(
      "Takiyasha the Witch and the Skeleton Spectre",
      "La bruja Takiyasha y el espectro esqueleto",
    ),
    medium: p(
      "Color woodblock print on three sheets (triptych)",
      "Grabado en madera a color en tres hojas (tríptico)",
    ),
    alt: p(
      "Three prints side by side make one picture. On the left, a princess reads from a scroll. A giant white skeleton leans out of the dark and fills the middle and right side. Below its huge skull, two warriors get ready to fight it.",
      "Tres grabados uno al lado del otro forman una sola imagen. A la izquierda, una princesa lee un rollo. Un esqueleto blanco gigante se asoma desde la oscuridad y llena el centro y el lado derecho. Debajo de su enorme calavera, dos guerreros se preparan para luchar.",
    ),
    regions: [
      [47, 28, 12, p("the giant skull", "la calavera gigante"), "skull|skeleton|head|teeth|jaw|giant"],
      [80, 35, 15, p("the ribs", "las costillas"), "ribs|rib|bones|bone|chest|spine"],
      [
        14,
        45,
        10,
        p("the princess", "la princesa"),
        "princess|witch|woman|lady|takiyasha|kimono",
      ],
      [
        45,
        70,
        10,
        p("the warriors", "los guerreros"),
        "warriors|warrior|samurai|men|sword|fighters",
      ],
      [12, 12, 8, p("the bamboo blind", "la cortina de bambú"), "blind|curtain|bamboo|grid|net|window"],
    ],
    voices: [
      [
        47,
        28,
        p("The giant skeleton", "El esqueleto gigante"),
        p(
          "Boo! I am so tall that I don't fit in the picture! How many of my bones can you count?",
          "¡Bu! ¡Soy tan alto que no quepo en el cuadro! ¿Cuántos de mis huesos puedes contar?",
        ),
        p("Wow, good counting! I have a lot of bones.", "¡Guau, qué bien cuentas! Tengo muchísimos huesos."),
      ],
      [
        45,
        70,
        p("The brave warrior", "El guerrero valiente"),
        p(
          "A giant skeleton is looking at me! Should I be brave and stay, or run away? What would you do?",
          "¡Un esqueleto gigante me está mirando! ¿Debo ser valiente y quedarme, o salir corriendo? ¿Qué harías tú?",
        ),
        p("Thank you for the advice! I will stay calm.", "¡Gracias por el consejo! Voy a mantener la calma."),
      ],
    ],
    answers: {
      who: a(
        "I am Utagawa Kuniyoshi, a print artist from Japan. I was famous for pictures of warriors, heroes and strange creatures from old stories.",
        "Soy Utagawa Kuniyoshi, un artista de grabados de Japón. Era famoso por mis imágenes de guerreros, héroes y criaturas extrañas de historias antiguas.",
        "kuniyoshi|japan|artist|print|warriors|heroes",
      ),
      when: a(
        "I made this print around 1844. I lived from 1797 to 1861.",
        "Hice este grabado hacia 1844. Viví de 1797 a 1861.",
        "1844|1797|1861",
      ),
      where: a(
        "I lived and worked in Edo, the city that is now Tokyo, in Japan.",
        "Viví y trabajé en Edo, la ciudad que hoy es Tokio, en Japón.",
        "edo|tokyo|japan",
      ),
      how: a(
        "It is a woodblock print on three sheets of paper, called a triptych. I drew the design, carvers cut the wood blocks, and printers pressed each color.",
        "Es un grabado en madera en tres hojas de papel, llamado tríptico. Yo dibujé el diseño, los tallistas cortaron los bloques y los impresores pusieron cada color.",
        "woodblock|wood|print|three|sheets|triptych|paper|carvers|blocks",
      ),
      why: a(
        "It shows a story from an old novel. Princess Takiyasha, daughter of a rebel, calls up a skeleton to scare the warrior Mitsukuni. He was sent to stop her.",
        "Muestra una historia de una novela antigua. La princesa Takiyasha, hija de un rebelde, hace aparecer un esqueleto para asustar al guerrero Mitsukuni. Él fue enviado a detenerla.",
        "story|novel|princess|takiyasha|rebel|skeleton|warrior|mitsukuni",
      ),
      colors: a(
        "A pale white skeleton against a black, dark background, with blue and bright red-orange clothes on the people.",
        "Un esqueleto blanco pálido sobre un fondo negro y oscuro, con ropa azul y rojo anaranjado brillante en las personas.",
        "white|black|dark|blue",
      ),
      feel: a(
        "It is a spooky story, but also exciting, like a good ghost tale. Some people feel a shiver, and some smile. What do you feel?",
        "Es una historia de miedo, pero también emocionante, como un buen cuento de fantasmas. Algunas personas sienten un escalofrío y otras sonríen. ¿Qué sientes tú?",
        "spooky|exciting|ghost|shiver|smile",
      ),
      hard: a(
        "The skeleton crosses two of the three sheets. Every part had to line up so the giant looks like one body.",
        "El esqueleto cruza dos de las tres hojas. Cada parte tenía que coincidir para que el gigante se viera como un solo cuerpo.",
        "sheets|line|body|giant|skeleton",
      ),
      secret: a(
        "In the story, the princess calls up many skeletons. I drew just one giant skeleton instead. I studied Western pictures of bones, so it looks quite real.",
        "En la historia, la princesa hace aparecer muchos esqueletos. Yo dibujé solo un esqueleto gigante. Estudié dibujos occidentales de huesos, por eso se ve bastante real.",
        "skeletons|giant|one|western|bones|real",
      ),
    },
  },
  {
    id: "lewis-arrowmaker",
    w: 596,
    h: 900,
    tags: ["sculpture"],
    artist: "Edmonia Lewis",
    short: "Edmonia Lewis",
    year: p("modeled 1866, carved 1872", "modelada en 1866, tallada en 1872"),
    place: p(
      "Italy (the artist was from the United States)",
      "Italia (la artista era de Estados Unidos)",
    ),
    title: p("The Old Arrow Maker", "El viejo fabricante de flechas"),
    medium: p("Marble", "Mármol"),
    alt: p(
      "A white marble sculpture of an old man and a young woman. He sits and holds a small stone arrowhead in his hands. She kneels in front of him, holding a woven mat. A deer lies at their feet on the round base.",
      "Una escultura de mármol blanco de un anciano y una joven. Él está sentado y tiene en las manos una pequeña punta de flecha de piedra. Ella está arrodillada delante de él y sostiene una estera tejida. Un venado está echado a sus pies sobre la base redonda.",
    ),
    regions: [
      [
        38,
        45,
        9,
        p("the daughter", "la hija"),
        "daughter|girl|minnehaha|woman|young|necklace",
      ],
      [60, 30, 9, p("the father", "el padre"), "father|man|old|grandpa|elder|dad"],
      [67, 50, 5, p("the arrowhead", "la punta de flecha"), "arrowhead|arrow|arrows|point|flint"],
      [55, 85, 8, p("the deer", "el venado"), "deer|animal|fawn"],
      [47, 66, 8, p("the woven mat", "la estera tejida"), "mat|weaving|reeds|rushes|basket"],
    ],
    voices: [
      [
        67,
        50,
        p("The arrowhead", "La punta de flecha"),
        p(
          "I am a small stone arrowhead. The old man is shaping me with care. What would you like to make with your hands?",
          "Soy una pequeña punta de flecha de piedra. El anciano me da forma con cuidado. ¿Qué te gustaría hacer con tus manos?",
        ),
        p("Great idea! Making things takes patience.", "¡Gran idea! Hacer cosas requiere paciencia."),
      ],
      [
        38,
        45,
        p("Minnehaha", "Minnehaha"),
        p(
          "I am weaving a mat while my father works. What do you like to do with your family?",
          "Estoy tejiendo una estera mientras mi padre trabaja. ¿Qué te gusta hacer con tu familia?",
        ),
        p("That sounds lovely. Family time is special.", "Eso suena muy bonito. El tiempo en familia es especial."),
      ],
    ],
    answers: {
      who: a(
        "I am Edmonia Lewis, an American sculptor. My father was African American and my mother was Ojibwe. I studied at Oberlin College.",
        "Soy Edmonia Lewis, una escultora estadounidense. Mi padre era afroamericano y mi madre era ojibwe. Estudié en Oberlin College.",
        "edmonia|lewis|sculptor|american|ojibwe|oberlin",
      ),
      when: a(
        "I made the model in 1866 and carved this marble in 1872. I lived from about 1844 to 1907.",
        "Hice el modelo en 1866 y tallé este mármol en 1872. Viví más o menos de 1844 a 1907.",
        "1866|1872|1844|1907",
      ),
      where: a(
        "I made it in Rome, Italy, where I had my studio. Today it is in the Smithsonian American Art Museum.",
        "La hice en Roma, Italia, donde tenía mi taller. Hoy está en el Museo Smithsonian de Arte Americano.",
        "rome|italy|studio|smithsonian|museum",
      ),
      how: a(
        "First I made a model. Then the sculpture was carved in white marble. I often carved the marble myself, with chisels.",
        "Primero hice un modelo. Luego la escultura se talló en mármol blanco. Muchas veces yo misma tallaba el mármol, con cinceles.",
        "model|marble|carved|chisels|white|myself",
      ),
      why: a(
        "It comes from a famous poem, The Song of Hiawatha, by Longfellow. It shows Minnehaha and her father, an arrow maker.",
        "Viene de un poema famoso, La canción de Hiawatha, de Longfellow. Muestra a Minnehaha y a su padre, un fabricante de flechas.",
        "poem|hiawatha|longfellow|minnehaha|father|arrow maker",
      ),
      colors: a(
        "Only white! Marble is white stone, so the shapes and the light and shadow tell the story.",
        "¡Solo blanco! El mármol es piedra blanca, así que las formas y la luz y la sombra cuentan la historia.",
        "white|marble|stone|light|shadow",
      ),
      feel: a(
        "The father and daughter are working quietly side by side. Many visitors feel calm and see a close family. What do you feel?",
        "El padre y la hija trabajan tranquilos, lado a lado. Muchas personas sienten calma y ven una familia unida. ¿Qué sientes tú?",
        "calm|family|close",
      ),
      hard: a(
        "Marble is hard and breaks easily. You cannot add stone back, so every cut must be right, even in the small arrowhead and the deer.",
        "El mármol es duro y se rompe fácilmente. No puedes volver a poner la piedra, así que cada corte debe ser correcto, hasta en la pequeña punta de flecha y el venado.",
        "marble|hard|breaks|cut|stone|arrowhead",
      ),
      secret: a(
        "The deer at their feet is from the poem too. Hiawatha brings a deer when he visits the arrow maker's home.",
        "El venado a sus pies también viene del poema. Hiawatha lleva un venado cuando visita la casa del fabricante de flechas.",
        "deer|feet|hiawatha|poem|home",
      ),
    },
  },
];
