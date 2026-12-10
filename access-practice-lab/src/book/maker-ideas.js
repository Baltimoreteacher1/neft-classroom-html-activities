// Book Maker ideas: the guided, page-by-page books a student can make in /book-studio/make. One list per grade group
// (K–2 "little", 3–5 "middle", 6–8 "upper"), each written for that group: K–2 pages ask for one short sentence with a
// pattern and picture words; 3–5 pages ask for a few sentences with starters; 6–8 pages ask for a developed paragraph
// with an author's move. Every page suggests a picture (place, character, thing) from the Book Studio art library
// (src/book/art.js keys); the student can change all of it. Pure data: Node-testable.

// Named Pair, not L: access-i18n scans source for Pair("dictionary.key") calls, and this is a bilingual literal pair.
const Pair = (en, es) => ({ en, es });

/** Grade group for a site band. */
export const groupForBand = (band) =>
  ["K", "1", "2-3", "K-2"].includes(band) ? "little" : band === "6-8" ? "upper" : "middle";

/** How each group writes: font size on the page, the sentence goal shown to the student, and the help it gets. */
export const GROUPS = Object.freeze({
  little: {
    textSize: 4.6,
    goal: Pair(
      "Write 1 or 2 sentences. You can also say it with your voice.",
      "Escribe 1 o 2 oraciones. También puedes decirlo con tu voz.",
    ),
    minWords: 3,
    goodWords: 6,
    starterOpen: true,
    sayIt: true,
    font: "rounded",
  },
  middle: {
    textSize: 3.4,
    goal: Pair("Write 2 to 4 sentences.", "Escribe de 2 a 4 oraciones."),
    minWords: 10,
    goodWords: 25,
    starterOpen: true,
    sayIt: true,
    font: "atkinson",
  },
  upper: {
    textSize: 3,
    goal: Pair("Write a paragraph: 3 to 6 sentences.", "Escribe un párrafo: de 3 a 6 oraciones."),
    minWords: 25,
    goodWords: 60,
    starterOpen: false,
    sayIt: true,
    font: "atkinson",
  },
});

// A page: what to write about (`ask`), a sentence starter or two, picture words, an optional craft tip, and the
// suggested picture: bg (background key), who (character keys), thing (object key).
const pg = (ask, starters, words, scene, tip = null) => ({ ask, starters, words, scene, tip });

const W = (list) => list.map(([en, es]) => Pair(en, es));

const LITTLE = [
  {
    id: "all-about-me",
    title: Pair("All About Me", "Todo sobre mí"),
    blurb: Pair(
      "A book about you: who you are, what you like and what you can do.",
      "Un libro sobre ti: quién eres, qué te gusta y qué puedes hacer.",
    ),
    cover: { bg: "bg-park", who: ["char-maya"], thing: "obj-star" },
    titles: [
      Pair("All About Me", "Todo sobre mí"),
      Pair("This Is Me!", "¡Este soy yo!"),
      Pair("Me, Me, Me", "Yo, yo, yo"),
    ],
    pages: [
      pg(
        Pair(
          "Who are you? Tell your name and one thing about you.",
          "¿Quién eres? Di tu nombre y una cosa sobre ti.",
        ),
        [Pair("My name is ", "Me llamo "), Pair("I am ", "Yo soy ")],
        W([
          ["happy", "feliz"],
          ["kind", "amable"],
          ["funny", "divertido"],
          ["six", "seis"],
          ["seven", "siete"],
          ["tall", "alto"],
        ]),
        { bg: "bg-home", who: ["char-maya"], thing: "" },
      ),
      pg(
        Pair("Who is in your family?", "¿Quién está en tu familia?"),
        [Pair("My family has ", "Mi familia tiene "), Pair("I live with ", "Vivo con ")],
        W([
          ["mom", "mamá"],
          ["dad", "papá"],
          ["grandma", "abuela"],
          ["sister", "hermana"],
          ["brother", "hermano"],
          ["baby", "bebé"],
        ]),
        { bg: "bg-home", who: ["char-mom", "char-dad"], thing: "obj-heart" },
      ),
      pg(
        Pair("What do you like to do?", "¿Qué te gusta hacer?"),
        [Pair("I like to ", "Me gusta "), Pair("My favorite thing is ", "Lo que más me gusta es ")],
        W([
          ["play", "jugar"],
          ["read", "leer"],
          ["draw", "dibujar"],
          ["run", "correr"],
          ["sing", "cantar"],
          ["dance", "bailar"],
        ]),
        { bg: "bg-park", who: ["char-maya"], thing: "obj-music" },
      ),
      pg(
        Pair(
          "What can you do now? Show how you are growing.",
          "¿Qué puedes hacer ahora? Muestra cómo creces.",
        ),
        [Pair("I can ", "Puedo "), Pair("Now I can ", "Ahora puedo ")],
        W([
          ["read", "leer"],
          ["count", "contar"],
          ["write", "escribir"],
          ["help", "ayudar"],
          ["jump", "saltar"],
          ["share", "compartir"],
        ]),
        { bg: "bg-classroom", who: ["char-maya"], thing: "obj-trophy" },
      ),
    ],
  },
  {
    id: "animal-friend",
    title: Pair("My Animal Friend", "Mi amigo animal"),
    blurb: Pair(
      "Pick an animal friend. Tell what it looks like and what you do together.",
      "Elige un amigo animal. Cuenta cómo es y qué hacen juntos.",
    ),
    cover: { bg: "bg-park", who: ["char-dog"], thing: "nat-sun" },
    titles: [
      Pair("My Best Friend", "Mi mejor amigo"),
      Pair("My Animal Friend", "Mi amigo animal"),
      Pair("A Pet for Me", "Una mascota para mí"),
    ],
    pages: [
      pg(
        Pair(
          "Meet your animal friend. What is its name?",
          "Conoce a tu amigo animal. ¿Cómo se llama?",
        ),
        [Pair("This is ", "Este es "), Pair("My friend is a ", "Mi amigo es un ")],
        W([
          ["dog", "perro"],
          ["cat", "gato"],
          ["owl", "búho"],
          ["puppy", "cachorro"],
          ["kitten", "gatito"],
        ]),
        { bg: "bg-home", who: ["char-dog"], thing: "" },
      ),
      pg(
        Pair("What does your friend look like?", "¿Cómo es tu amigo?"),
        [Pair("It has ", "Tiene "), Pair("It is ", "Es ")],
        W([
          ["soft", "suave"],
          ["fluffy", "peludo"],
          ["big", "grande"],
          ["little", "pequeño"],
          ["brown", "café"],
          ["spots", "manchas"],
        ]),
        { bg: "bg-home", who: ["char-dog"], thing: "obj-heart" },
      ),
      pg(
        Pair("What does your friend like to eat or do?", "¿Qué le gusta comer o hacer a tu amigo?"),
        [Pair("It likes to ", "Le gusta "), Pair("It eats ", "Come ")],
        W([
          ["eat", "comer"],
          ["sleep", "dormir"],
          ["run", "correr"],
          ["play", "jugar"],
          ["food", "comida"],
          ["bone", "hueso"],
        ]),
        { bg: "bg-kitchen", who: ["char-dog"], thing: "obj-food-bowl" },
      ),
      pg(
        Pair("What do you do together?", "¿Qué hacen juntos?"),
        [Pair("We like to ", "Nos gusta "), Pair("Together we ", "Juntos ")],
        W([
          ["walk", "caminar"],
          ["play", "jugar"],
          ["park", "parque"],
          ["ball", "pelota"],
          ["happy", "felices"],
          ["fun", "divertido"],
        ]),
        { bg: "bg-park", who: ["char-leo", "char-dog"], thing: "nat-sun" },
      ),
    ],
  },
  {
    id: "space-trip",
    title: Pair("Trip to Space", "Viaje al espacio"),
    blurb: Pair(
      "Blast off in a rocket! Tell what you see and what happens.",
      "¡Despega en un cohete! Cuenta lo que ves y lo que pasa.",
    ),
    cover: { bg: "bg-space", who: ["char-kai"], thing: "sci-rocket" },
    titles: [
      Pair("Trip to Space", "Viaje al espacio"),
      Pair("Blast Off!", "¡Despegue!"),
      Pair("My Space Adventure", "Mi aventura espacial"),
    ],
    pages: [
      pg(
        Pair("Get ready! Who is going to space?", "¡Prepárate! ¿Quién va al espacio?"),
        [Pair("I get in my ", "Me subo a mi "), Pair("3, 2, 1, ", "3, 2, 1, ")],
        W([
          ["rocket", "cohete"],
          ["blast off", "despegar"],
          ["fast", "rápido"],
          ["up", "arriba"],
          ["helmet", "casco"],
        ]),
        { bg: "bg-night", who: ["char-kai"], thing: "sci-rocket" },
      ),
      pg(
        Pair("What do you see in space?", "¿Qué ves en el espacio?"),
        [Pair("I see ", "Veo "), Pair("Look at the ", "Mira el ")],
        W([
          ["stars", "estrellas"],
          ["moon", "luna"],
          ["Earth", "Tierra"],
          ["planet", "planeta"],
          ["dark", "oscuro"],
          ["bright", "brillante"],
        ]),
        { bg: "bg-space", who: ["char-kai"], thing: "sci-earth" },
      ),
      pg(
        Pair(
          "Oh no! Something surprising happens. What is it?",
          "¡Oh no! Pasa algo sorprendente. ¿Qué es?",
        ),
        [Pair("Oh no! ", "¡Oh no! "), Pair("Then I see a ", "Luego veo un ")],
        W([
          ["robot", "robot"],
          ["alien", "extraterrestre"],
          ["help", "ayuda"],
          ["scared", "asustado"],
          ["surprise", "sorpresa"],
        ]),
        { bg: "bg-space", who: ["char-kai", "char-robot"], thing: "fx-question-burst" },
      ),
      pg(
        Pair("How do you get home? How do you feel?", "¿Cómo vuelves a casa? ¿Cómo te sientes?"),
        [Pair("I fly home and I feel ", "Vuelo a casa y me siento "), Pair("At home, I ", "En casa, ")],
        W([
          ["happy", "feliz"],
          ["tired", "cansado"],
          ["proud", "orgulloso"],
          ["home", "casa"],
          ["hug", "abrazo"],
        ]),
        { bg: "bg-home", who: ["char-kai", "char-mom"], thing: "obj-heart" },
      ),
    ],
  },
  {
    id: "my-day",
    title: Pair("My Busy Day", "Mi día ocupado"),
    blurb: Pair(
      "Tell your day in order: first, next, then, last.",
      "Cuenta tu día en orden: primero, después, luego, al final.",
    ),
    cover: { bg: "bg-city", who: ["char-sam"], thing: "obj-clock" },
    titles: [
      Pair("My Busy Day", "Mi día ocupado"),
      Pair("A Day with Me", "Un día conmigo"),
      Pair("Morning to Night", "De la mañana a la noche"),
    ],
    pages: [
      pg(
        Pair("What do you do first in the morning?", "¿Qué haces primero en la mañana?"),
        [Pair("First, I ", "Primero, ")],
        W([
          ["wake up", "me despierto"],
          ["eat", "como"],
          ["brush", "me cepillo"],
          ["dress", "me visto"],
          ["breakfast", "desayuno"],
        ]),
        { bg: "bg-kitchen", who: ["char-sam"], thing: "obj-food-bowl" },
      ),
      pg(
        Pair("What do you do next?", "¿Qué haces después?"),
        [Pair("Next, I ", "Después, ")],
        W([
          ["go to school", "voy a la escuela"],
          ["bus", "autobús"],
          ["walk", "camino"],
          ["read", "leo"],
          ["learn", "aprendo"],
        ]),
        { bg: "bg-classroom", who: ["char-sam", "char-teacher"], thing: "obj-book" },
      ),
      pg(
        Pair("What do you do after school?", "¿Qué haces después de la escuela?"),
        [Pair("Then, I ", "Luego, ")],
        W([
          ["play", "juego"],
          ["park", "parque"],
          ["friends", "amigos"],
          ["snack", "merienda"],
          ["homework", "tarea"],
        ]),
        { bg: "bg-park", who: ["char-sam", "char-amara"], thing: "nat-sun" },
      ),
      pg(
        Pair("What do you do last, at night?", "¿Qué haces al final, en la noche?"),
        [Pair("Last, I ", "Al final, ")],
        W([
          ["bath", "baño"],
          ["story", "cuento"],
          ["bed", "cama"],
          ["sleep", "duermo"],
          ["moon", "luna"],
        ]),
        { bg: "bg-night", who: ["char-sam"], thing: "obj-book" },
      ),
    ],
  },
];

const MIDDLE = [
  {
    id: "adventure",
    title: Pair("Adventure Story", "Cuento de aventura"),
    blurb: Pair(
      "Make up a hero, give them a big problem, and show how they solve it.",
      "Inventa un héroe, dale un gran problema y muestra cómo lo resuelve.",
    ),
    cover: { bg: "bg-forest", who: ["char-amara"], thing: "obj-map" },
    titles: [
      Pair("The Lost Map", "El mapa perdido"),
      Pair("Into the Forest", "Dentro del bosque"),
      Pair("The Brave Explorer", "La exploradora valiente"),
    ],
    pages: [
      pg(
        Pair(
          "Meet your hero. Who are they, and what do they love?",
          "Conoce a tu héroe. ¿Quién es y qué le encanta?",
        ),
        [Pair("Once upon a time, there was ", "Había una vez "), Pair(" loved to ", " le encantaba ")],
        W([
          ["curious", "curioso"],
          ["brave", "valiente"],
          ["explore", "explorar"],
          ["dreamed", "soñaba"],
        ]),
        { bg: "bg-home", who: ["char-amara"], thing: "obj-map" },
        Pair(
          "Tell one thing that makes your hero special.",
          "Di una cosa que hace especial a tu héroe.",
        ),
      ),
      pg(
        Pair(
          "Where does the adventure begin? Describe the place.",
          "¿Dónde empieza la aventura? Describe el lugar.",
        ),
        [Pair("One day, ", "Un día, "), Pair("The ___ was so ", "El ___ era tan ")],
        W([
          ["forest", "bosque"],
          ["island", "isla"],
          ["quiet", "silencioso"],
          ["huge", "enorme"],
          ["mysterious", "misterioso"],
        ]),
        { bg: "bg-forest", who: ["char-amara"], thing: "" },
        Pair(
          "Use your senses: what can your hero see and hear?",
          "Usa los sentidos: ¿qué puede ver y oír tu héroe?",
        ),
      ),
      pg(
        Pair("Uh-oh! What is the big problem?", "¡Ay! ¿Cuál es el gran problema?"),
        [Pair("Suddenly, ", "De repente, "), Pair("Oh no! ", "¡Oh no! ")],
        W([
          ["lost", "perdido"],
          ["storm", "tormenta"],
          ["trapped", "atrapado"],
          ["worried", "preocupado"],
          ["missing", "desaparecido"],
        ]),
        { bg: "bg-forest", who: ["char-amara"], thing: "fx-question-burst" },
        Pair(
          "Show the feeling: what does your hero's body do?",
          "Muestra el sentimiento: ¿qué hace el cuerpo de tu héroe?",
        ),
      ),
      pg(
        Pair(
          "What does your hero try? Does it work right away?",
          "¿Qué intenta tu héroe? ¿Funciona enseguida?",
        ),
        [Pair("First, ", "Primero, "), Pair(" tried to ", " intentó "), Pair("Then, ", "Luego, ")],
        W([
          ["tried", "intentó"],
          ["climbed", "subió"],
          ["found", "encontró"],
          ["helped", "ayudó"],
          ["finally", "por fin"],
        ]),
        { bg: "bg-island", who: ["char-amara", "char-owl"], thing: "obj-key" },
        Pair("Use order words: first, next, then.", "Usa palabras de orden: primero, después, luego."),
      ),
      pg(
        Pair("How does it end? What did your hero learn?", "¿Cómo termina? ¿Qué aprendió tu héroe?"),
        [Pair("In the end, ", "Al final, "), Pair(" learned that ", " aprendió que ")],
        W([
          ["proud", "orgulloso"],
          ["home", "casa"],
          ["learned", "aprendió"],
          ["friendship", "amistad"],
          ["never give up", "nunca rendirse"],
        ]),
        { bg: "bg-home", who: ["char-amara"], thing: "obj-trophy" },
        Pair("End with a feeling or a lesson.", "Termina con un sentimiento o una lección."),
      ),
    ],
  },
  {
    id: "real-moment",
    title: Pair("A Moment I Remember", "Un momento que recuerdo"),
    blurb: Pair(
      "Tell a true story from your life, from beginning to end.",
      "Cuenta una historia real de tu vida, del principio al final.",
    ),
    cover: { bg: "bg-city", who: ["char-leo"], thing: "obj-camera" },
    titles: [
      Pair("The Day I Remember", "El día que recuerdo"),
      Pair("My Big Day", "Mi gran día"),
      Pair("I Will Never Forget", "Nunca lo olvidaré"),
    ],
    pages: [
      pg(
        Pair("Where were you, and who was with you?", "¿Dónde estabas y quién estaba contigo?"),
        [
          Pair("It was a ___ day, and I was at ", "Era un día ___ y yo estaba en "),
          Pair("I was with ", "Estaba con "),
        ],
        W([
          ["sunny", "soleado"],
          ["rainy", "lluvioso"],
          ["family", "familia"],
          ["excited", "emocionado"],
        ]),
        { bg: "bg-city", who: ["char-leo", "char-dad"], thing: "" },
        Pair(
          "Hook your reader: start with a sound or someone talking.",
          "Atrapa a tu lector: empieza con un sonido o alguien que habla.",
        ),
      ),
      pg(
        Pair("What happened first?", "¿Qué pasó primero?"),
        [Pair("First, ", "Primero, "), Pair("At the beginning, ", "Al principio, ")],
        W([
          ["noticed", "noté"],
          ["started", "empecé"],
          ["walked", "caminé"],
          ["heard", "oí"],
        ]),
        { bg: "bg-market", who: ["char-leo"], thing: "obj-camera" },
      ),
      pg(
        Pair("What was the most important part?", "¿Cuál fue la parte más importante?"),
        [
          Pair("Then, the most exciting part happened: ", "Luego pasó la parte más emocionante: "),
          Pair("All of a sudden, ", "De pronto, "),
        ],
        W([
          ["heart", "corazón"],
          ["pounding", "latiendo"],
          ["surprised", "sorprendido"],
          ["shouted", "grité"],
        ]),
        { bg: "bg-park", who: ["char-leo"], thing: "fx-sparkles" },
        Pair(
          "Slow down here. Tell what you saw, heard and felt.",
          "Ve despacio aquí. Cuenta lo que viste, oíste y sentiste.",
        ),
      ),
      pg(
        Pair("What happened after that?", "¿Qué pasó después?"),
        [Pair("After that, ", "Después de eso, "), Pair("Next, ", "Luego, ")],
        W([
          ["laughed", "reímos"],
          ["hugged", "abrazamos"],
          ["calm", "tranquilo"],
          ["finally", "por fin"],
        ]),
        { bg: "bg-home", who: ["char-leo", "char-mom"], thing: "obj-heart" },
      ),
      pg(
        Pair("Why do you remember this moment?", "¿Por qué recuerdas este momento?"),
        [
          Pair("I will always remember this because ", "Siempre recordaré esto porque "),
          Pair("Now I know ", "Ahora sé "),
        ],
        W([
          ["important", "importante"],
          ["learned", "aprendí"],
          ["proud", "orgulloso"],
          ["special", "especial"],
        ]),
        { bg: "bg-night", who: ["char-leo"], thing: "obj-star" },
      ),
    ],
  },
  {
    id: "animal-expert",
    title: Pair("Animal Expert", "Experto en animales"),
    blurb: Pair(
      "Teach your reader about an animal: where it lives, what it eats and an amazing fact.",
      "Enseña a tu lector sobre un animal: dónde vive, qué come y un dato increíble.",
    ),
    cover: { bg: "bg-forest", who: ["char-owl"], thing: "obj-magnifier" },
    titles: [
      Pair("All About Owls", "Todo sobre los búhos"),
      Pair("Amazing Animals", "Animales increíbles"),
      Pair("Animal Facts", "Datos de animales"),
    ],
    pages: [
      pg(
        Pair(
          "Which animal is your book about? Why is it interesting?",
          "¿De qué animal es tu libro? ¿Por qué es interesante?",
        ),
        [
          Pair("Have you ever seen a ", "¿Alguna vez has visto un "),
          Pair("This book is about ", "Este libro trata sobre "),
        ],
        W([
          ["mammal", "mamífero"],
          ["bird", "ave"],
          ["reptile", "reptil"],
          ["interesting", "interesante"],
        ]),
        { bg: "bg-forest", who: ["char-owl"], thing: "obj-book" },
        Pair(
          "Start with a question to hook your reader.",
          "Empieza con una pregunta para atrapar a tu lector.",
        ),
      ),
      pg(
        Pair("Where does it live? Describe its habitat.", "¿Dónde vive? Describe su hábitat."),
        [Pair("lives in ", "vive en "), Pair("Its habitat is ", "Su hábitat es ")],
        W([
          ["habitat", "hábitat"],
          ["forest", "bosque"],
          ["ocean", "océano"],
          ["desert", "desierto"],
          ["nest", "nido"],
        ]),
        { bg: "bg-forest", who: ["char-owl"], thing: "nat-tree" },
      ),
      pg(
        Pair("What does it eat, and how does it get food?", "¿Qué come y cómo consigue comida?"),
        [Pair("eat ", "comen "), Pair("To find food, they ", "Para encontrar comida, ")],
        W([
          ["hunt", "cazar"],
          ["plants", "plantas"],
          ["insects", "insectos"],
          ["prey", "presa"],
          ["predator", "depredador"],
        ]),
        { bg: "bg-night", who: ["char-owl"], thing: "nat-leaf" },
      ),
      pg(
        Pair("Share an amazing fact.", "Comparte un dato increíble."),
        [
          Pair("Did you know that ", "¿Sabías que "),
          Pair("One amazing fact is ", "Un dato increíble es "),
        ],
        W([
          ["can", "pueden"],
          ["special", "especial"],
          ["adaptation", "adaptación"],
          ["fast", "rápido"],
        ]),
        { bg: "bg-forest", who: ["char-owl"], thing: "fx-idea" },
        Pair(
          "Use a number or a comparison: “as fast as a car.”",
          "Usa un número o una comparación: “tan rápido como un carro.”",
        ),
      ),
      pg(
        Pair(
          "Why does this animal matter? How can people help?",
          "¿Por qué importa este animal? ¿Cómo puede ayudar la gente?",
        ),
        [
          Pair("This animal is important because ", "Este animal es importante porque "),
          Pair("We can help by ", "Podemos ayudar "),
        ],
        W([
          ["protect", "proteger"],
          ["important", "importante"],
          ["environment", "ambiente"],
          ["help", "ayudar"],
        ]),
        { bg: "bg-park", who: ["char-scientist", "char-owl"], thing: "nat-flower" },
      ),
    ],
  },
  {
    id: "how-to",
    title: Pair("How-To Book", "Libro de instrucciones"),
    blurb: Pair(
      "Teach your reader how to make or do something, step by step.",
      "Enseña a tu lector a hacer algo, paso a paso.",
    ),
    cover: { bg: "bg-kitchen", who: ["char-abuela"], thing: "obj-food-bowl" },
    titles: [
      Pair("How to Make Pancakes", "Cómo hacer panqueques"),
      Pair("How to Plant a Seed", "Cómo sembrar una semilla"),
      Pair("How to Be a Good Friend", "Cómo ser un buen amigo"),
    ],
    pages: [
      pg(
        Pair(
          "What will your reader learn to do? Why is it fun or useful?",
          "¿Qué va a aprender a hacer tu lector? ¿Por qué es divertido o útil?",
        ),
        [
          Pair("Do you want to learn how to ", "¿Quieres aprender a "),
          Pair("In this book, you will learn how to ", "En este libro aprenderás a "),
        ],
        W([
          ["learn", "aprender"],
          ["easy", "fácil"],
          ["fun", "divertido"],
          ["useful", "útil"],
        ]),
        { bg: "bg-kitchen", who: ["char-abuela", "char-maya"], thing: "" },
      ),
      pg(
        Pair("What do you need? List the materials.", "¿Qué necesitas? Haz una lista de materiales."),
        [Pair("You will need ", "Vas a necesitar ")],
        W([
          ["materials", "materiales"],
          ["bowl", "tazón"],
          ["cup", "taza"],
          ["seeds", "semillas"],
          ["and", "y"],
        ]),
        { bg: "bg-kitchen", who: [], thing: "obj-food-bowl" },
      ),
      pg(
        Pair("Step 1: What does the reader do first?", "Paso 1: ¿Qué hace primero el lector?"),
        [Pair("First, ", "Primero, ")],
        W([
          ["put", "pon"],
          ["mix", "mezcla"],
          ["pour", "vierte"],
          ["carefully", "con cuidado"],
        ]),
        { bg: "bg-kitchen", who: ["char-maya"], thing: "sci-flask" },
        Pair(
          "Start each step with an action verb: mix, pour, fold.",
          "Empieza cada paso con un verbo de acción: mezcla, vierte, dobla.",
        ),
      ),
      pg(
        Pair("Steps 2 and 3: What comes next?", "Pasos 2 y 3: ¿Qué sigue?"),
        [Pair("Next, ", "Después, "), Pair("Then, ", "Luego, ")],
        W([
          ["wait", "espera"],
          ["stir", "revuelve"],
          ["minutes", "minutos"],
          ["until", "hasta que"],
        ]),
        { bg: "bg-kitchen", who: ["char-maya"], thing: "obj-clock" },
      ),
      pg(
        Pair(
          "Last step: How does it end? Give one tip.",
          "Último paso: ¿Cómo termina? Da un consejo.",
        ),
        [Pair("Finally, ", "Por último, "), Pair("Tip: ", "Consejo: ")],
        W([
          ["enjoy", "disfruta"],
          ["share", "comparte"],
          ["remember", "recuerda"],
          ["done", "listo"],
        ]),
        { bg: "bg-home", who: ["char-maya", "char-abuela"], thing: "obj-heart" },
      ),
    ],
  },
  {
    id: "mystery",
    title: Pair("Mystery Story", "Cuento de misterio"),
    blurb: Pair(
      "Something is missing! Follow the clues and solve the mystery.",
      "¡Algo desapareció! Sigue las pistas y resuelve el misterio.",
    ),
    cover: { bg: "bg-museum", who: ["char-detective"], thing: "obj-magnifier" },
    titles: [
      Pair("The Missing Trophy", "El trofeo perdido"),
      Pair("The Museum Mystery", "El misterio del museo"),
      Pair("Case Closed!", "¡Caso cerrado!"),
    ],
    pages: [
      pg(
        Pair("Meet the detective. What is missing?", "Conoce al detective. ¿Qué desapareció?"),
        [
          Pair("Detective ", "La detective "),
          Pair("One morning, the ___ was gone!", "Una mañana, ¡el ___ había desaparecido!"),
        ],
        W([
          ["missing", "desaparecido"],
          ["detective", "detective"],
          ["gone", "no estaba"],
          ["museum", "museo"],
        ]),
        { bg: "bg-museum", who: ["char-detective"], thing: "obj-trophy" },
      ),
      pg(
        Pair("What is the first clue?", "¿Cuál es la primera pista?"),
        [
          Pair("The first clue was ", "La primera pista fue "),
          Pair("Near the door, she found ", "Cerca de la puerta, encontró "),
        ],
        W([
          ["clue", "pista"],
          ["footprint", "huella"],
          ["strange", "extraño"],
          ["noticed", "notó"],
        ]),
        { bg: "bg-museum", who: ["char-detective"], thing: "obj-key" },
      ),
      pg(
        Pair(
          "Who could have done it? Name a suspect.",
          "¿Quién pudo hacerlo? Nombra a un sospechoso.",
        ),
        [
          Pair("Maybe it was ", "Tal vez fue "),
          Pair("The detective asked, “", "La detective preguntó: “"),
        ],
        W([
          ["suspect", "sospechoso"],
          ["asked", "preguntó"],
          ["nervous", "nervioso"],
          ["alibi", "coartada"],
        ]),
        { bg: "bg-city", who: ["char-detective", "char-reporter"], thing: "fx-question-burst" },
        Pair("Add a speech bubble feeling: have a character talk.", "Haz que un personaje hable."),
      ),
      pg(
        Pair("What is the big clue that solves it?", "¿Cuál es la gran pista que lo resuelve?"),
        [Pair("Then she noticed ", "Entonces notó "), Pair("That's when she knew ", "Ahí supo ")],
        W([
          ["realized", "se dio cuenta"],
          ["evidence", "evidencia"],
          ["solved", "resolvió"],
          ["because", "porque"],
        ]),
        { bg: "bg-museum", who: ["char-detective"], thing: "fx-idea" },
      ),
      pg(
        Pair(
          "Reveal the answer! How does the story end?",
          "¡Revela la respuesta! ¿Cómo termina el cuento?",
        ),
        [Pair("It turns out ", "Resulta que "), Pair("In the end, ", "Al final, ")],
        W([
          ["surprise", "sorpresa"],
          ["returned", "devolvió"],
          ["case closed", "caso cerrado"],
          ["happy", "feliz"],
        ]),
        { bg: "bg-museum", who: ["char-detective", "char-cat"], thing: "obj-trophy" },
      ),
    ],
  },
];

const UPPER = [
  {
    id: "twist-story",
    title: Pair("Short Story with a Twist", "Cuento con un giro"),
    blurb: Pair(
      "A character wants something. Build the tension, then surprise your reader.",
      "Un personaje quiere algo. Aumenta la tensión y luego sorprende al lector.",
    ),
    cover: { bg: "bg-night", who: ["char-kai"], thing: "obj-key" },
    titles: [
      Pair("The Last Key", "La última llave"),
      Pair("What We Didn't See", "Lo que no vimos"),
      Pair("After Midnight", "Después de medianoche"),
    ],
    pages: [
      pg(
        Pair(
          "Introduce your main character. What do they want more than anything?",
          "Presenta a tu personaje principal. ¿Qué quiere más que nada?",
        ),
        [
          Pair(" had wanted one thing for as long as ", " había querido una sola cosa desde que "),
          Pair("Nobody knew that ", "Nadie sabía que "),
        ],
        W([
          ["determined", "decidido"],
          ["secretly", "en secreto"],
          ["desperate", "desesperado"],
          ["ambitious", "ambicioso"],
        ]),
        { bg: "bg-city", who: ["char-kai"], thing: "" },
        Pair(
          "Show the want through an action, not only by naming it.",
          "Muestra el deseo con una acción, no solo nombrándolo.",
        ),
      ),
      pg(
        Pair(
          "Set the scene and the mood. Where and when does this happen?",
          "Crea la escena y el ambiente. ¿Dónde y cuándo pasa esto?",
        ),
        [
          Pair("The ___ was silent except for ", "El ___ estaba en silencio salvo por "),
          Pair("By the time the sun set, ", "Cuando se puso el sol, "),
        ],
        W([
          ["eerie", "inquietante"],
          ["flickering", "parpadeante"],
          ["deserted", "desierto"],
          ["tense", "tenso"],
        ]),
        { bg: "bg-night", who: ["char-kai"], thing: "nat-cloud" },
        Pair(
          "Pick details that build a mood: light, sound, weather.",
          "Elige detalles que creen un ambiente: luz, sonido, clima.",
        ),
      ),
      pg(
        Pair(
          "What stands in the way? Introduce the conflict.",
          "¿Qué se interpone? Presenta el conflicto.",
        ),
        [
          Pair("But there was a problem: ", "Pero había un problema: "),
          Pair("Just as ___, ", "Justo cuando ___, "),
        ],
        W([
          ["obstacle", "obstáculo"],
          ["refused", "se negó"],
          ["warning", "advertencia"],
          ["risk", "riesgo"],
        ]),
        { bg: "bg-city", who: ["char-kai", "char-reporter"], thing: "fx-pow" },
        Pair("Use dialogue to show the conflict.", "Usa diálogo para mostrar el conflicto."),
      ),
      pg(
        Pair(
          "Raise the stakes. What does your character risk?",
          "Sube el riesgo. ¿Qué arriesga tu personaje?",
        ),
        [
          Pair("Every step closer made ", "Cada paso más cerca hacía "),
          Pair("There was no turning back now.", "Ya no había vuelta atrás."),
        ],
        W([
          ["hesitated", "dudó"],
          ["pounding", "latiendo"],
          ["consequences", "consecuencias"],
          ["closer", "más cerca"],
        ]),
        { bg: "bg-forest", who: ["char-kai"], thing: "obj-key" },
        Pair(
          "Vary sentence length: short sentences speed the reader up.",
          "Varía el largo de las oraciones: las cortas aceleran la lectura.",
        ),
      ),
      pg(
        Pair("The twist! What does your character discover?", "¡El giro! ¿Qué descubre tu personaje?"),
        [
          Pair("That was when ___ realized ", "Fue entonces cuando ___ se dio cuenta de que "),
          Pair("It had never been about ", "Nunca se había tratado de "),
        ],
        W([
          ["realized", "se dio cuenta"],
          ["all along", "todo el tiempo"],
          ["revealed", "reveló"],
          ["unexpected", "inesperado"],
        ]),
        { bg: "bg-night", who: ["char-kai"], thing: "fx-sparkles" },
        Pair(
          "Plant a hint earlier so the twist feels fair.",
          "Deja una pista antes para que el giro sea justo.",
        ),
      ),
      pg(
        Pair(
          "Resolve the story. How has your character changed?",
          "Resuelve el cuento. ¿Cómo cambió tu personaje?",
        ),
        [Pair("Later, ", "Más tarde, "), Pair("Now ___ understood that ", "Ahora ___ entendía que ")],
        W([
          ["changed", "cambió"],
          ["understood", "entendió"],
          ["finally", "por fin"],
          ["lesson", "lección"],
        ]),
        { bg: "bg-home", who: ["char-kai"], thing: "obj-star" },
        Pair(
          "Leave the reader with an image or a line that shows the theme.",
          "Deja al lector con una imagen o una frase que muestre el tema.",
        ),
      ),
    ],
  },
  {
    id: "memoir",
    title: Pair("Memoir Moment", "Momento de memorias"),
    blurb: Pair(
      "Write about a moment that changed how you see something. Show it, then reflect.",
      "Escribe sobre un momento que cambió tu forma de ver algo. Muéstralo y luego reflexiona.",
    ),
    cover: { bg: "bg-city", who: ["char-amara"], thing: "obj-newspaper" },
    titles: [
      Pair("The Day Everything Changed", "El día que todo cambió"),
      Pair("Lessons from Home", "Lecciones de casa"),
      Pair("Between Two Languages", "Entre dos idiomas"),
    ],
    pages: [
      pg(
        Pair(
          "Open in the middle of the moment. Where are you, and what is happening?",
          "Empieza en medio del momento. ¿Dónde estás y qué pasa?",
        ),
        [Pair("“", "“"), Pair("I remember the exact moment ", "Recuerdo el momento exacto en que ")],
        W([
          ["vivid", "vívido"],
          ["overwhelmed", "abrumado"],
          ["unfamiliar", "desconocido"],
          ["anxious", "ansioso"],
        ]),
        { bg: "bg-city", who: ["char-amara"], thing: "" },
        Pair(
          "Start with dialogue, a sound or an action.",
          "Empieza con diálogo, un sonido o una acción.",
        ),
      ),
      pg(
        Pair("Give the background the reader needs.", "Da el contexto que el lector necesita."),
        [
          Pair("Before this, ", "Antes de esto, "),
          Pair("At the time, I believed ", "En ese momento, yo creía que "),
        ],
        W([
          ["background", "contexto"],
          ["assumed", "suponía"],
          ["used to", "solía"],
          ["expected", "esperaba"],
        ]),
        { bg: "bg-home", who: ["char-amara", "char-abuela"], thing: "obj-book" },
      ),
      pg(
        Pair(
          "Slow down the most important part. Use your senses.",
          "Ve despacio en la parte más importante. Usa los sentidos.",
        ),
        [
          Pair("Time seemed to slow down as ", "El tiempo pareció detenerse mientras "),
          Pair("I could hear ", "Podía oír "),
        ],
        W([
          ["trembling", "temblando"],
          ["echoed", "resonó"],
          ["glanced", "miré"],
          ["whispered", "susurré"],
        ]),
        { bg: "bg-classroom", who: ["char-amara"], thing: "obj-microphone" },
        Pair("Stretch one minute into a whole page.", "Estira un minuto hasta llenar la página."),
      ),
      pg(
        Pair("What happened as a result?", "¿Qué pasó como resultado?"),
        [Pair("Afterward, ", "Después, "), Pair("As a result, ", "Como resultado, ")],
        W([
          ["consequently", "en consecuencia"],
          ["relief", "alivio"],
          ["respond", "responder"],
          ["gradually", "poco a poco"],
        ]),
        { bg: "bg-park", who: ["char-amara", "char-sam"], thing: "obj-heart" },
      ),
      pg(
        Pair("Reflect. How did this moment change you?", "Reflexiona. ¿Cómo te cambió este momento?"),
        [
          Pair("Looking back, I realize ", "Mirando atrás, me doy cuenta de que "),
          Pair("This taught me that ", "Esto me enseñó que "),
        ],
        W([
          ["realize", "darse cuenta"],
          ["perspective", "perspectiva"],
          ["identity", "identidad"],
          ["grew", "crecí"],
        ]),
        { bg: "bg-night", who: ["char-amara"], thing: "obj-star" },
        Pair(
          "Reflection answers “so what?”: why it still matters.",
          "La reflexión responde “¿y qué?”: por qué todavía importa.",
        ),
      ),
      pg(
        Pair(
          "End with an image or line that stays with the reader.",
          "Termina con una imagen o frase que se quede con el lector.",
        ),
        [Pair("Even now, ", "Incluso ahora, "), Pair("Whenever I ", "Cada vez que ")],
        W([
          ["still", "todavía"],
          ["remind", "recordar"],
          ["carry", "llevar"],
          ["forward", "adelante"],
        ]),
        { bg: "bg-city", who: ["char-amara"], thing: "nat-sun" },
      ),
    ],
  },
  {
    id: "make-a-case",
    title: Pair("Make a Case", "Presenta tu argumento"),
    blurb: Pair(
      "Pick a change you want at school or in your community and convince your reader.",
      "Elige un cambio que quieres en tu escuela o comunidad y convence a tu lector.",
    ),
    cover: { bg: "bg-newsroom", who: ["char-reporter"], thing: "obj-microphone" },
    titles: [
      Pair("Why We Need Longer Recess", "Por qué necesitamos más recreo"),
      Pair("A Better Lunchroom", "Un mejor comedor"),
      Pair("Change Starts Here", "El cambio empieza aquí"),
    ],
    pages: [
      pg(
        Pair(
          "State your claim. What should change, and why does it matter?",
          "Di tu postura. ¿Qué debe cambiar y por qué importa?",
        ),
        [Pair("Our school should ", "Nuestra escuela debería "), Pair("It is time to ", "Es hora de ")],
        W([
          ["should", "debería"],
          ["claim", "postura"],
          ["essential", "esencial"],
          ["benefit", "beneficio"],
        ]),
        { bg: "bg-classroom", who: ["char-reporter"], thing: "obj-flag" },
        Pair(
          "Make the claim one clear, debatable sentence.",
          "Haz que la postura sea una oración clara y debatible.",
        ),
      ),
      pg(
        Pair("Give your first reason with evidence.", "Da tu primera razón con evidencia."),
        [Pair("First, ", "Primero, "), Pair("According to ", "Según ")],
        W([
          ["evidence", "evidencia"],
          ["research", "investigación"],
          ["for example", "por ejemplo"],
          ["shows", "muestra"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "obj-newspaper" },
        Pair(
          "Name your source, then explain what the evidence shows.",
          "Nombra tu fuente y explica lo que muestra la evidencia.",
        ),
      ),
      pg(
        Pair("Give your second reason with evidence.", "Da tu segunda razón con evidencia."),
        [Pair("In addition, ", "Además, "), Pair("Another reason is ", "Otra razón es que ")],
        W([
          ["furthermore", "además"],
          ["improve", "mejorar"],
          ["students", "estudiantes"],
          ["data", "datos"],
        ]),
        { bg: "bg-park", who: ["char-sam", "char-amara"], thing: "obj-clock" },
      ),
      pg(
        Pair("What would someone who disagrees say?", "¿Qué diría alguien que no está de acuerdo?"),
        [
          Pair("Some people argue that ", "Algunas personas dicen que "),
          Pair("Others might say ", "Otros podrían decir que "),
        ],
        W([
          ["however", "sin embargo"],
          ["argue", "argumentar"],
          ["concern", "preocupación"],
          ["although", "aunque"],
        ]),
        { bg: "bg-classroom", who: ["char-teacher"], thing: "fx-question-burst" },
        Pair(
          "Describe the other side fairly; it makes you more convincing.",
          "Describe el otro lado con justicia; te hace más convincente.",
        ),
      ),
      pg(
        Pair(
          "Answer them. Why is your claim still stronger?",
          "Respóndeles. ¿Por qué tu postura sigue siendo más fuerte?",
        ),
        [Pair("However, ", "Sin embargo, "), Pair("While that is true, ", "Aunque eso es cierto, ")],
        W([
          ["outweigh", "superar"],
          ["solution", "solución"],
          ["still", "aún así"],
          ["evidence", "evidencia"],
        ]),
        { bg: "bg-newsroom", who: ["char-reporter"], thing: "obj-lightbulb" },
      ),
      pg(
        Pair(
          "Call your reader to act. What should they do now?",
          "Llama al lector a actuar. ¿Qué debe hacer ahora?",
        ),
        [Pair("Together, we can ", "Juntos podemos "), Pair("Join me and ", "Únete a mí y ")],
        W([
          ["act", "actuar"],
          ["together", "juntos"],
          ["support", "apoyar"],
          ["future", "futuro"],
        ]),
        { bg: "bg-city", who: ["char-reporter", "char-leo"], thing: "obj-flag" },
        Pair(
          "End strong: a clear request and a reason to care.",
          "Termina fuerte: una petición clara y una razón para que importe.",
        ),
      ),
    ],
  },
  {
    id: "investigation",
    title: Pair("Investigation Report", "Informe de investigación"),
    blurb: Pair(
      "Ask a science question, explain what you did and what you found.",
      "Haz una pregunta científica y explica lo que hiciste y lo que encontraste.",
    ),
    cover: { bg: "bg-lab", who: ["char-scientist"], thing: "sci-microscope" },
    titles: [
      Pair("What Makes Plants Grow?", "¿Qué hace crecer a las plantas?"),
      Pair("The Magnet Question", "La pregunta del imán"),
      Pair("Testing Our Water", "Probando nuestra agua"),
    ],
    pages: [
      pg(
        Pair("What question did you investigate, and why?", "¿Qué pregunta investigaste y por qué?"),
        [
          Pair("Our question was: ", "Nuestra pregunta fue: "),
          Pair("We wanted to find out ", "Queríamos averiguar "),
        ],
        W([
          ["investigate", "investigar"],
          ["question", "pregunta"],
          ["predict", "predecir"],
          ["curious", "curioso"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "obj-question" },
      ),
      pg(
        Pair("What did you already know? What did you predict?", "¿Qué sabías ya? ¿Qué predijiste?"),
        [
          Pair("We predicted that ___ because ", "Predijimos que ___ porque "),
          Pair("Scientists know that ", "Los científicos saben que "),
        ],
        W([
          ["hypothesis", "hipótesis"],
          ["because", "porque"],
          ["variable", "variable"],
          ["expected", "esperábamos"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "obj-lightbulb" },
        Pair(
          "A hypothesis says what you expect AND why.",
          "Una hipótesis dice lo que esperas Y por qué.",
        ),
      ),
      pg(
        Pair("What did you do? Explain your procedure.", "¿Qué hicieron? Explica el procedimiento."),
        [Pair("First, we ", "Primero, "), Pair("We measured ", "Medimos ")],
        W([
          ["measured", "medimos"],
          ["materials", "materiales"],
          ["trial", "prueba"],
          ["controlled", "controlamos"],
        ]),
        { bg: "bg-lab", who: ["char-scientist", "char-sam"], thing: "sci-flask" },
        Pair(
          "Write it so another scientist could repeat it.",
          "Escríbelo para que otro científico pueda repetirlo.",
        ),
      ),
      pg(
        Pair("What did you find? Give the data.", "¿Qué encontraron? Da los datos."),
        [
          Pair("The results showed that ", "Los resultados mostraron que "),
          Pair("After ___ days, ", "Después de ___ días, "),
        ],
        W([
          ["results", "resultados"],
          ["increased", "aumentó"],
          ["decreased", "disminuyó"],
          ["data", "datos"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "sci-thermometer" },
        Pair("Use numbers and units.", "Usa números y unidades."),
      ),
      pg(
        Pair(
          "What does it mean? Was your prediction right?",
          "¿Qué significa? ¿Era correcta tu predicción?",
        ),
        [
          Pair("This means that ", "Esto significa que "),
          Pair("Our hypothesis was ___ because ", "Nuestra hipótesis fue ___ porque "),
        ],
        W([
          ["conclude", "concluir"],
          ["evidence", "evidencia"],
          ["supports", "apoya"],
          ["therefore", "por lo tanto"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "fx-idea" },
        Pair(
          "Connect the claim to the evidence with reasoning.",
          "Conecta la conclusión con la evidencia usando razonamiento.",
        ),
      ),
      pg(
        Pair("What would you investigate next?", "¿Qué investigarías después?"),
        [
          Pair("Next time, we would ", "La próxima vez, "),
          Pair("A new question we have is ", "Una nueva pregunta que tenemos es "),
        ],
        W([
          ["improve", "mejorar"],
          ["wonder", "preguntarse"],
          ["further", "más a fondo"],
          ["test", "probar"],
        ]),
        { bg: "bg-space", who: ["char-scientist"], thing: "sci-rocket" },
      ),
    ],
  },
];

// "My own idea": the same arc for any topic, written for each group.
const OWN = {
  little: {
    id: "own",
    title: Pair("My Own Idea", "Mi propia idea"),
    blurb: Pair("Make a book about anything you want.", "Haz un libro sobre lo que quieras."),
    cover: { bg: "bg-park", who: ["char-sam"], thing: "obj-pencil" },
    titles: [Pair("My Book", "Mi libro")],
    pages: [
      pg(
        Pair("What is your book about?", "¿De qué trata tu libro?"),
        [Pair("This book is about ", "Este libro trata de ")],
        W([
          ["my", "mi"],
          ["the", "el"],
          ["fun", "divertido"],
        ]),
        { bg: "bg-park", who: ["char-sam"], thing: "" },
      ),
      pg(
        Pair("What happens first?", "¿Qué pasa primero?"),
        [Pair("First, ", "Primero, ")],
        W([
          ["go", "va"],
          ["see", "ve"],
          ["play", "juega"],
        ]),
        { bg: "bg-park", who: ["char-sam"], thing: "" },
      ),
      pg(
        Pair("What happens next?", "¿Qué pasa después?"),
        [Pair("Next, ", "Después, ")],
        W([
          ["then", "luego"],
          ["big", "grande"],
          ["fast", "rápido"],
        ]),
        { bg: "bg-city", who: ["char-sam"], thing: "" },
      ),
      pg(
        Pair("How does it end?", "¿Cómo termina?"),
        [Pair("Last, ", "Al final, ")],
        W([
          ["happy", "feliz"],
          ["home", "casa"],
          ["the end", "fin"],
        ]),
        { bg: "bg-home", who: ["char-sam"], thing: "obj-heart" },
      ),
    ],
  },
  middle: {
    id: "own",
    title: Pair("My Own Idea", "Mi propia idea"),
    blurb: Pair(
      "Any story or topic you want, with a beginning, middle and end.",
      "Cualquier cuento o tema, con principio, medio y final.",
    ),
    cover: { bg: "bg-city", who: ["char-leo"], thing: "obj-pencil" },
    titles: [Pair("My Book", "Mi libro")],
    pages: [
      pg(
        Pair(
          "Introduce your topic or your main character.",
          "Presenta tu tema o tu personaje principal.",
        ),
        [
          Pair("This is the story of ", "Esta es la historia de "),
          Pair("Have you ever ", "¿Alguna vez "),
        ],
        [],
        { bg: "bg-city", who: ["char-leo"], thing: "" },
      ),
      pg(
        Pair(
          "Tell what happens first, or your first big idea.",
          "Cuenta lo que pasa primero, o tu primera idea importante.",
        ),
        [Pair("First, ", "Primero, ")],
        [],
        { bg: "bg-park", who: ["char-leo"], thing: "" },
      ),
      pg(
        Pair("Add the most important part.", "Agrega la parte más importante."),
        [Pair("Then, ", "Luego, "), Pair("The most important part is ", "La parte más importante es ")],
        [],
        { bg: "bg-park", who: ["char-leo"], thing: "" },
      ),
      pg(
        Pair("Add more details or what happens next.", "Agrega más detalles o lo que pasa después."),
        [Pair("After that, ", "Después de eso, ")],
        [],
        { bg: "bg-market", who: ["char-leo"], thing: "" },
      ),
      pg(
        Pair(
          "Wrap it up. How does it end, or what should the reader remember?",
          "Termina. ¿Cómo acaba, o qué debe recordar el lector?",
        ),
        [Pair("In the end, ", "Al final, ")],
        [],
        { bg: "bg-home", who: ["char-leo"], thing: "obj-star" },
      ),
    ],
  },
  upper: {
    id: "own",
    title: Pair("My Own Idea", "Mi propia idea"),
    blurb: Pair(
      "Your topic, your genre. Six pages with a clear opening, development and ending.",
      "Tu tema, tu género. Seis páginas con un inicio claro, desarrollo y final.",
    ),
    cover: { bg: "bg-city", who: ["char-kai"], thing: "obj-pencil" },
    titles: [Pair("My Book", "Mi libro")],
    pages: [
      pg(
        Pair(
          "Open with a hook and introduce your focus.",
          "Empieza con un gancho y presenta tu enfoque.",
        ),
        [Pair("Imagine ", "Imagina "), Pair("It started when ", "Empezó cuando ")],
        [],
        { bg: "bg-city", who: ["char-kai"], thing: "" },
      ),
      pg(
        Pair("Build the context the reader needs.", "Construye el contexto que el lector necesita."),
        [Pair("To understand this, ", "Para entender esto, ")],
        [],
        { bg: "bg-city", who: ["char-kai"], thing: "" },
      ),
      pg(
        Pair(
          "Develop your first main point or event.",
          "Desarrolla tu primer punto o suceso principal.",
        ),
        [Pair("First, ", "Primero, ")],
        [],
        { bg: "bg-park", who: ["char-kai"], thing: "" },
      ),
      pg(
        Pair(
          "Develop the next point or turning point.",
          "Desarrolla el siguiente punto o momento decisivo.",
        ),
        [Pair("However, ", "Sin embargo, "), Pair("Then, ", "Luego, ")],
        [],
        { bg: "bg-forest", who: ["char-kai"], thing: "" },
      ),
      pg(
        Pair(
          "Bring it to a high point or strongest idea.",
          "Llega al punto más alto o a la idea más fuerte.",
        ),
        [Pair("Most importantly, ", "Lo más importante es que ")],
        [],
        { bg: "bg-night", who: ["char-kai"], thing: "" },
      ),
      pg(
        Pair(
          "Close: resolve, reflect or call to action.",
          "Cierra: resuelve, reflexiona o llama a la acción.",
        ),
        [Pair("In the end, ", "Al final, "), Pair("Looking back, ", "Mirando atrás, ")],
        [],
        { bg: "bg-home", who: ["char-kai"], thing: "obj-star" },
      ),
    ],
  },
};

export const IDEAS = Object.freeze({
  little: [...LITTLE, OWN.little],
  middle: [...MIDDLE, OWN.middle],
  upper: [...UPPER, OWN.upper],
});

/** The ideas for a site band. */
export const ideasFor = (band) => IDEAS[groupForBand(band)];

/** One idea by id within a band's group. */
export const ideaById = (band, id) => ideasFor(band).find((i) => i.id === id) || null;

/** Picture choices shown in the maker, by art category, in the order a student sees them. */
export const PICKER = Object.freeze({
  bg: [
    "bg-park",
    "bg-home",
    "bg-classroom",
    "bg-city",
    "bg-forest",
    "bg-beach",
    "bg-space",
    "bg-night",
    "bg-kitchen",
    "bg-market",
    "bg-museum",
    "bg-lab",
    "bg-island",
    "bg-newsroom",
  ],
  who: [
    "char-maya",
    "char-leo",
    "char-amara",
    "char-sam",
    "char-kai",
    "char-mom",
    "char-dad",
    "char-abuela",
    "char-teacher",
    "char-scientist",
    "char-reporter",
    "char-detective",
    "char-robot",
    "char-dog",
    "char-cat",
    "char-owl",
  ],
  thing: [
    "obj-star",
    "obj-heart",
    "obj-book",
    "obj-map",
    "obj-key",
    "obj-gift",
    "obj-trophy",
    "obj-camera",
    "obj-music",
    "obj-food-bowl",
    "obj-clock",
    "obj-lightbulb",
    "obj-magnifier",
    "obj-house",
    "obj-flag",
    "nat-sun",
    "nat-tree",
    "nat-flower",
    "nat-butterfly",
    "nat-rain",
    "sci-rocket",
    "sci-earth",
    "sci-flask",
    "sci-plant",
    "fx-sparkles",
    "fx-pow",
    "fx-idea",
    "fx-question-burst",
  ],
});

/** A page the student adds beyond the idea's plan: the student decides what happens. */
export const EXTRA_PAGE = Object.freeze({
  little: pg(
    Pair("You decide! What happens on this page?", "¡Tú decides! ¿Qué pasa en esta página?"),
    [Pair("Then ", "Luego "), Pair("Look! ", "¡Mira! ")],
    W([["happy", "feliz"], ["big", "grande"], ["fun", "divertido"], ["friend", "amigo"]]),
    { bg: "bg-park", who: [], thing: "" },
  ),
  middle: pg(
    Pair("Your page, your idea. What happens next?", "Tu página, tu idea. ¿Qué pasa después?"),
    [Pair("Next, ", "Después, "), Pair("Suddenly, ", "De repente, "), Pair("Meanwhile, ", "Mientras tanto, ")],
    W([["surprise", "sorpresa"], ["decided", "decidió"], ["because", "porque"], ["finally", "por fin"]]),
    { bg: "bg-city", who: [], thing: "" },
    Pair("Every page should move the book forward. What is new on this one?", "Cada página debe hacer avanzar el libro. ¿Qué hay de nuevo en esta?"),
  ),
  upper: pg(
    Pair("Add a page only you would think of. What does it add to your book?", "Agrega una página que solo a ti se te ocurriría. ¿Qué le aporta a tu libro?"),
    [Pair("Meanwhile, ", "Mientras tanto, "), Pair("What no one expected was ", "Lo que nadie esperaba era "), Pair("In other words, ", "En otras palabras, ")],
    W([["however", "sin embargo"], ["consequently", "en consecuencia"], ["reveals", "revela"], ["significant", "importante"]]),
    { bg: "bg-city", who: [], thing: "" },
    Pair("Ask yourself: would the book be weaker without this page?", "Pregúntate: ¿sería más débil el libro sin esta página?"),
  ),
});

/** The author's own pages: who the book is for, and who wrote it. */
export const AUTHOR = Object.freeze({
  dedications: [
    Pair("For my family", "Para mi familia"),
    Pair("For my mom", "Para mi mamá"),
    Pair("For my teacher", "Para mi maestra"),
    Pair("For my best friend", "Para mi mejor amigo"),
    Pair("For everyone who is learning English", "Para todos los que aprenden inglés"),
  ],
  about: {
    little: [Pair("My name is ", "Me llamo "), Pair("I like ", "Me gusta "), Pair("I am ", "Tengo ")],
    middle: [Pair("I am in grade ", "Estoy en el grado "), Pair("When I am not writing, I like to ", "Cuando no escribo, me gusta "), Pair("I wrote this book because ", "Escribí este libro porque ")],
    upper: [Pair("I wrote this book because ", "Escribí este libro porque "), Pair("Something people don't know about me is ", "Algo que la gente no sabe de mí es "), Pair("Next, I want to write about ", "Después quiero escribir sobre ")],
  },
});
