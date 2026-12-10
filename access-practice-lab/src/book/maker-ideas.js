// Book Maker ideas: the guided, page-by-page books a student can make in /book-studio/make. One list per grade group
// (K–2 "little", 3–5 "middle", 6–8 "upper"), each written for that group: K–2 pages ask for one short sentence with a
// pattern and picture words; 3–5 pages ask for a few sentences with starters; 6–8 pages ask for a developed paragraph
// with an author's move. Every page suggests a picture (place, character, thing) from the Book Studio art library
// (src/book/art.js keys); the student can change all of it. Pure data: Node-testable.

const L = (en, es) => ({ en, es });

/** Grade group for a site band. */
export const groupForBand = (band) =>
  ["K", "1", "2-3", "K-2"].includes(band) ? "little" : band === "6-8" ? "upper" : "middle";

/** How each group writes: font size on the page, the sentence goal shown to the student, and the help it gets. */
export const GROUPS = Object.freeze({
  little: {
    textSize: 4.6,
    goal: L(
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
    goal: L("Write 2 to 4 sentences.", "Escribe de 2 a 4 oraciones."),
    minWords: 10,
    goodWords: 25,
    starterOpen: true,
    sayIt: true,
    font: "atkinson",
  },
  upper: {
    textSize: 3,
    goal: L("Write a paragraph: 3 to 6 sentences.", "Escribe un párrafo: de 3 a 6 oraciones."),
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

const W = (list) => list.map(([en, es]) => L(en, es));

const LITTLE = [
  {
    id: "all-about-me",
    title: L("All About Me", "Todo sobre mí"),
    blurb: L(
      "A book about you: who you are, what you like and what you can do.",
      "Un libro sobre ti: quién eres, qué te gusta y qué puedes hacer.",
    ),
    cover: { bg: "bg-park", who: ["char-maya"], thing: "obj-star" },
    titles: [
      L("All About Me", "Todo sobre mí"),
      L("This Is Me!", "¡Este soy yo!"),
      L("Me, Me, Me", "Yo, yo, yo"),
    ],
    pages: [
      pg(
        L(
          "Who are you? Tell your name and one thing about you.",
          "¿Quién eres? Di tu nombre y una cosa sobre ti.",
        ),
        [L("My name is ", "Me llamo "), L("I am ", "Yo soy ")],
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
        L("Who is in your family?", "¿Quién está en tu familia?"),
        [L("My family has ", "Mi familia tiene "), L("I live with ", "Vivo con ")],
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
        L("What do you like to do?", "¿Qué te gusta hacer?"),
        [L("I like to ", "Me gusta "), L("My favorite thing is ", "Lo que más me gusta es ")],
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
        L(
          "What can you do now? Show how you are growing.",
          "¿Qué puedes hacer ahora? Muestra cómo creces.",
        ),
        [L("I can ", "Puedo "), L("Now I can ", "Ahora puedo ")],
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
    title: L("My Animal Friend", "Mi amigo animal"),
    blurb: L(
      "Pick an animal friend. Tell what it looks like and what you do together.",
      "Elige un amigo animal. Cuenta cómo es y qué hacen juntos.",
    ),
    cover: { bg: "bg-park", who: ["char-dog"], thing: "nat-sun" },
    titles: [
      L("My Best Friend", "Mi mejor amigo"),
      L("My Animal Friend", "Mi amigo animal"),
      L("A Pet for Me", "Una mascota para mí"),
    ],
    pages: [
      pg(
        L(
          "Meet your animal friend. What is its name?",
          "Conoce a tu amigo animal. ¿Cómo se llama?",
        ),
        [L("This is ", "Este es "), L("My friend is a ", "Mi amigo es un ")],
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
        L("What does your friend look like?", "¿Cómo es tu amigo?"),
        [L("It has ", "Tiene "), L("It is ", "Es ")],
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
        L("What does your friend like to eat or do?", "¿Qué le gusta comer o hacer a tu amigo?"),
        [L("It likes to ", "Le gusta "), L("It eats ", "Come ")],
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
        L("What do you do together?", "¿Qué hacen juntos?"),
        [L("We like to ", "Nos gusta "), L("Together we ", "Juntos ")],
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
    title: L("Trip to Space", "Viaje al espacio"),
    blurb: L(
      "Blast off in a rocket! Tell what you see and what happens.",
      "¡Despega en un cohete! Cuenta lo que ves y lo que pasa.",
    ),
    cover: { bg: "bg-space", who: ["char-kai"], thing: "sci-rocket" },
    titles: [
      L("Trip to Space", "Viaje al espacio"),
      L("Blast Off!", "¡Despegue!"),
      L("My Space Adventure", "Mi aventura espacial"),
    ],
    pages: [
      pg(
        L("Get ready! Who is going to space?", "¡Prepárate! ¿Quién va al espacio?"),
        [L("I get in my ", "Me subo a mi "), L("3, 2, 1, ", "3, 2, 1, ")],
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
        L("What do you see in space?", "¿Qué ves en el espacio?"),
        [L("I see ", "Veo "), L("Look at the ", "Mira el ")],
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
        L(
          "Oh no! Something surprising happens. What is it?",
          "¡Oh no! Pasa algo sorprendente. ¿Qué es?",
        ),
        [L("Oh no! ", "¡Oh no! "), L("Then I see a ", "Luego veo un ")],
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
        L("How do you get home? How do you feel?", "¿Cómo vuelves a casa? ¿Cómo te sientes?"),
        [L("I fly home and I feel ", "Vuelo a casa y me siento "), L("At home, I ", "En casa, ")],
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
    title: L("My Busy Day", "Mi día ocupado"),
    blurb: L(
      "Tell your day in order: first, next, then, last.",
      "Cuenta tu día en orden: primero, después, luego, al final.",
    ),
    cover: { bg: "bg-city", who: ["char-sam"], thing: "obj-clock" },
    titles: [
      L("My Busy Day", "Mi día ocupado"),
      L("A Day with Me", "Un día conmigo"),
      L("Morning to Night", "De la mañana a la noche"),
    ],
    pages: [
      pg(
        L("What do you do first in the morning?", "¿Qué haces primero en la mañana?"),
        [L("First, I ", "Primero, ")],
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
        L("What do you do next?", "¿Qué haces después?"),
        [L("Next, I ", "Después, ")],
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
        L("What do you do after school?", "¿Qué haces después de la escuela?"),
        [L("Then, I ", "Luego, ")],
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
        L("What do you do last, at night?", "¿Qué haces al final, en la noche?"),
        [L("Last, I ", "Al final, ")],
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
    title: L("Adventure Story", "Cuento de aventura"),
    blurb: L(
      "Make up a hero, give them a big problem, and show how they solve it.",
      "Inventa un héroe, dale un gran problema y muestra cómo lo resuelve.",
    ),
    cover: { bg: "bg-forest", who: ["char-amara"], thing: "obj-map" },
    titles: [
      L("The Lost Map", "El mapa perdido"),
      L("Into the Forest", "Dentro del bosque"),
      L("The Brave Explorer", "La exploradora valiente"),
    ],
    pages: [
      pg(
        L(
          "Meet your hero. Who are they, and what do they love?",
          "Conoce a tu héroe. ¿Quién es y qué le encanta?",
        ),
        [L("Once upon a time, there was ", "Había una vez "), L(" loved to ", " le encantaba ")],
        W([
          ["curious", "curioso"],
          ["brave", "valiente"],
          ["explore", "explorar"],
          ["dreamed", "soñaba"],
        ]),
        { bg: "bg-home", who: ["char-amara"], thing: "obj-map" },
        L(
          "Tell one thing that makes your hero special.",
          "Di una cosa que hace especial a tu héroe.",
        ),
      ),
      pg(
        L(
          "Where does the adventure begin? Describe the place.",
          "¿Dónde empieza la aventura? Describe el lugar.",
        ),
        [L("One day, ", "Un día, "), L("The ___ was so ", "El ___ era tan ")],
        W([
          ["forest", "bosque"],
          ["island", "isla"],
          ["quiet", "silencioso"],
          ["huge", "enorme"],
          ["mysterious", "misterioso"],
        ]),
        { bg: "bg-forest", who: ["char-amara"], thing: "" },
        L(
          "Use your senses: what can your hero see and hear?",
          "Usa los sentidos: ¿qué puede ver y oír tu héroe?",
        ),
      ),
      pg(
        L("Uh-oh! What is the big problem?", "¡Ay! ¿Cuál es el gran problema?"),
        [L("Suddenly, ", "De repente, "), L("Oh no! ", "¡Oh no! ")],
        W([
          ["lost", "perdido"],
          ["storm", "tormenta"],
          ["trapped", "atrapado"],
          ["worried", "preocupado"],
          ["missing", "desaparecido"],
        ]),
        { bg: "bg-forest", who: ["char-amara"], thing: "fx-question-burst" },
        L(
          "Show the feeling: what does your hero's body do?",
          "Muestra el sentimiento: ¿qué hace el cuerpo de tu héroe?",
        ),
      ),
      pg(
        L(
          "What does your hero try? Does it work right away?",
          "¿Qué intenta tu héroe? ¿Funciona enseguida?",
        ),
        [L("First, ", "Primero, "), L(" tried to ", " intentó "), L("Then, ", "Luego, ")],
        W([
          ["tried", "intentó"],
          ["climbed", "subió"],
          ["found", "encontró"],
          ["helped", "ayudó"],
          ["finally", "por fin"],
        ]),
        { bg: "bg-island", who: ["char-amara", "char-owl"], thing: "obj-key" },
        L("Use order words: first, next, then.", "Usa palabras de orden: primero, después, luego."),
      ),
      pg(
        L("How does it end? What did your hero learn?", "¿Cómo termina? ¿Qué aprendió tu héroe?"),
        [L("In the end, ", "Al final, "), L(" learned that ", " aprendió que ")],
        W([
          ["proud", "orgulloso"],
          ["home", "casa"],
          ["learned", "aprendió"],
          ["friendship", "amistad"],
          ["never give up", "nunca rendirse"],
        ]),
        { bg: "bg-home", who: ["char-amara"], thing: "obj-trophy" },
        L("End with a feeling or a lesson.", "Termina con un sentimiento o una lección."),
      ),
    ],
  },
  {
    id: "real-moment",
    title: L("A Moment I Remember", "Un momento que recuerdo"),
    blurb: L(
      "Tell a true story from your life, from beginning to end.",
      "Cuenta una historia real de tu vida, del principio al final.",
    ),
    cover: { bg: "bg-city", who: ["char-leo"], thing: "obj-camera" },
    titles: [
      L("The Day I Remember", "El día que recuerdo"),
      L("My Big Day", "Mi gran día"),
      L("I Will Never Forget", "Nunca lo olvidaré"),
    ],
    pages: [
      pg(
        L("Where were you, and who was with you?", "¿Dónde estabas y quién estaba contigo?"),
        [
          L("It was a ___ day, and I was at ", "Era un día ___ y yo estaba en "),
          L("I was with ", "Estaba con "),
        ],
        W([
          ["sunny", "soleado"],
          ["rainy", "lluvioso"],
          ["family", "familia"],
          ["excited", "emocionado"],
        ]),
        { bg: "bg-city", who: ["char-leo", "char-dad"], thing: "" },
        L(
          "Hook your reader: start with a sound or someone talking.",
          "Atrapa a tu lector: empieza con un sonido o alguien que habla.",
        ),
      ),
      pg(
        L("What happened first?", "¿Qué pasó primero?"),
        [L("First, ", "Primero, "), L("At the beginning, ", "Al principio, ")],
        W([
          ["noticed", "noté"],
          ["started", "empecé"],
          ["walked", "caminé"],
          ["heard", "oí"],
        ]),
        { bg: "bg-market", who: ["char-leo"], thing: "obj-camera" },
      ),
      pg(
        L("What was the most important part?", "¿Cuál fue la parte más importante?"),
        [
          L("Then, the most exciting part happened: ", "Luego pasó la parte más emocionante: "),
          L("All of a sudden, ", "De pronto, "),
        ],
        W([
          ["heart", "corazón"],
          ["pounding", "latiendo"],
          ["surprised", "sorprendido"],
          ["shouted", "grité"],
        ]),
        { bg: "bg-park", who: ["char-leo"], thing: "fx-sparkles" },
        L(
          "Slow down here. Tell what you saw, heard and felt.",
          "Ve despacio aquí. Cuenta lo que viste, oíste y sentiste.",
        ),
      ),
      pg(
        L("What happened after that?", "¿Qué pasó después?"),
        [L("After that, ", "Después de eso, "), L("Next, ", "Luego, ")],
        W([
          ["laughed", "reímos"],
          ["hugged", "abrazamos"],
          ["calm", "tranquilo"],
          ["finally", "por fin"],
        ]),
        { bg: "bg-home", who: ["char-leo", "char-mom"], thing: "obj-heart" },
      ),
      pg(
        L("Why do you remember this moment?", "¿Por qué recuerdas este momento?"),
        [
          L("I will always remember this because ", "Siempre recordaré esto porque "),
          L("Now I know ", "Ahora sé "),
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
    title: L("Animal Expert", "Experto en animales"),
    blurb: L(
      "Teach your reader about an animal: where it lives, what it eats and an amazing fact.",
      "Enseña a tu lector sobre un animal: dónde vive, qué come y un dato increíble.",
    ),
    cover: { bg: "bg-forest", who: ["char-owl"], thing: "obj-magnifier" },
    titles: [
      L("All About Owls", "Todo sobre los búhos"),
      L("Amazing Animals", "Animales increíbles"),
      L("Animal Facts", "Datos de animales"),
    ],
    pages: [
      pg(
        L(
          "Which animal is your book about? Why is it interesting?",
          "¿De qué animal es tu libro? ¿Por qué es interesante?",
        ),
        [
          L("Have you ever seen a ", "¿Alguna vez has visto un "),
          L("This book is about ", "Este libro trata sobre "),
        ],
        W([
          ["mammal", "mamífero"],
          ["bird", "ave"],
          ["reptile", "reptil"],
          ["interesting", "interesante"],
        ]),
        { bg: "bg-forest", who: ["char-owl"], thing: "obj-book" },
        L(
          "Start with a question to hook your reader.",
          "Empieza con una pregunta para atrapar a tu lector.",
        ),
      ),
      pg(
        L("Where does it live? Describe its habitat.", "¿Dónde vive? Describe su hábitat."),
        [L("lives in ", "vive en "), L("Its habitat is ", "Su hábitat es ")],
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
        L("What does it eat, and how does it get food?", "¿Qué come y cómo consigue comida?"),
        [L("eat ", "comen "), L("To find food, they ", "Para encontrar comida, ")],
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
        L("Share an amazing fact.", "Comparte un dato increíble."),
        [
          L("Did you know that ", "¿Sabías que "),
          L("One amazing fact is ", "Un dato increíble es "),
        ],
        W([
          ["can", "pueden"],
          ["special", "especial"],
          ["adaptation", "adaptación"],
          ["fast", "rápido"],
        ]),
        { bg: "bg-forest", who: ["char-owl"], thing: "fx-idea" },
        L(
          "Use a number or a comparison: “as fast as a car.”",
          "Usa un número o una comparación: “tan rápido como un carro.”",
        ),
      ),
      pg(
        L(
          "Why does this animal matter? How can people help?",
          "¿Por qué importa este animal? ¿Cómo puede ayudar la gente?",
        ),
        [
          L("This animal is important because ", "Este animal es importante porque "),
          L("We can help by ", "Podemos ayudar "),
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
    title: L("How-To Book", "Libro de instrucciones"),
    blurb: L(
      "Teach your reader how to make or do something, step by step.",
      "Enseña a tu lector a hacer algo, paso a paso.",
    ),
    cover: { bg: "bg-kitchen", who: ["char-abuela"], thing: "obj-food-bowl" },
    titles: [
      L("How to Make Pancakes", "Cómo hacer panqueques"),
      L("How to Plant a Seed", "Cómo sembrar una semilla"),
      L("How to Be a Good Friend", "Cómo ser un buen amigo"),
    ],
    pages: [
      pg(
        L(
          "What will your reader learn to do? Why is it fun or useful?",
          "¿Qué va a aprender a hacer tu lector? ¿Por qué es divertido o útil?",
        ),
        [
          L("Do you want to learn how to ", "¿Quieres aprender a "),
          L("In this book, you will learn how to ", "En este libro aprenderás a "),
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
        L("What do you need? List the materials.", "¿Qué necesitas? Haz una lista de materiales."),
        [L("You will need ", "Vas a necesitar ")],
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
        L("Step 1: What does the reader do first?", "Paso 1: ¿Qué hace primero el lector?"),
        [L("First, ", "Primero, ")],
        W([
          ["put", "pon"],
          ["mix", "mezcla"],
          ["pour", "vierte"],
          ["carefully", "con cuidado"],
        ]),
        { bg: "bg-kitchen", who: ["char-maya"], thing: "sci-flask" },
        L(
          "Start each step with an action verb: mix, pour, fold.",
          "Empieza cada paso con un verbo de acción: mezcla, vierte, dobla.",
        ),
      ),
      pg(
        L("Steps 2 and 3: What comes next?", "Pasos 2 y 3: ¿Qué sigue?"),
        [L("Next, ", "Después, "), L("Then, ", "Luego, ")],
        W([
          ["wait", "espera"],
          ["stir", "revuelve"],
          ["minutes", "minutos"],
          ["until", "hasta que"],
        ]),
        { bg: "bg-kitchen", who: ["char-maya"], thing: "obj-clock" },
      ),
      pg(
        L(
          "Last step: How does it end? Give one tip.",
          "Último paso: ¿Cómo termina? Da un consejo.",
        ),
        [L("Finally, ", "Por último, "), L("Tip: ", "Consejo: ")],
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
    title: L("Mystery Story", "Cuento de misterio"),
    blurb: L(
      "Something is missing! Follow the clues and solve the mystery.",
      "¡Algo desapareció! Sigue las pistas y resuelve el misterio.",
    ),
    cover: { bg: "bg-museum", who: ["char-detective"], thing: "obj-magnifier" },
    titles: [
      L("The Missing Trophy", "El trofeo perdido"),
      L("The Museum Mystery", "El misterio del museo"),
      L("Case Closed!", "¡Caso cerrado!"),
    ],
    pages: [
      pg(
        L("Meet the detective. What is missing?", "Conoce al detective. ¿Qué desapareció?"),
        [
          L("Detective ", "La detective "),
          L("One morning, the ___ was gone!", "Una mañana, ¡el ___ había desaparecido!"),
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
        L("What is the first clue?", "¿Cuál es la primera pista?"),
        [
          L("The first clue was ", "La primera pista fue "),
          L("Near the door, she found ", "Cerca de la puerta, encontró "),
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
        L(
          "Who could have done it? Name a suspect.",
          "¿Quién pudo hacerlo? Nombra a un sospechoso.",
        ),
        [
          L("Maybe it was ", "Tal vez fue "),
          L("The detective asked, “", "La detective preguntó: “"),
        ],
        W([
          ["suspect", "sospechoso"],
          ["asked", "preguntó"],
          ["nervous", "nervioso"],
          ["alibi", "coartada"],
        ]),
        { bg: "bg-city", who: ["char-detective", "char-reporter"], thing: "fx-question-burst" },
        L("Add a speech bubble feeling: have a character talk.", "Haz que un personaje hable."),
      ),
      pg(
        L("What is the big clue that solves it?", "¿Cuál es la gran pista que lo resuelve?"),
        [L("Then she noticed ", "Entonces notó "), L("That's when she knew ", "Ahí supo ")],
        W([
          ["realized", "se dio cuenta"],
          ["evidence", "evidencia"],
          ["solved", "resolvió"],
          ["because", "porque"],
        ]),
        { bg: "bg-museum", who: ["char-detective"], thing: "fx-idea" },
      ),
      pg(
        L(
          "Reveal the answer! How does the story end?",
          "¡Revela la respuesta! ¿Cómo termina el cuento?",
        ),
        [L("It turns out ", "Resulta que "), L("In the end, ", "Al final, ")],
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
    title: L("Short Story with a Twist", "Cuento con un giro"),
    blurb: L(
      "A character wants something. Build the tension, then surprise your reader.",
      "Un personaje quiere algo. Aumenta la tensión y luego sorprende al lector.",
    ),
    cover: { bg: "bg-night", who: ["char-kai"], thing: "obj-key" },
    titles: [
      L("The Last Key", "La última llave"),
      L("What We Didn't See", "Lo que no vimos"),
      L("After Midnight", "Después de medianoche"),
    ],
    pages: [
      pg(
        L(
          "Introduce your main character. What do they want more than anything?",
          "Presenta a tu personaje principal. ¿Qué quiere más que nada?",
        ),
        [
          L(" had wanted one thing for as long as ", " había querido una sola cosa desde que "),
          L("Nobody knew that ", "Nadie sabía que "),
        ],
        W([
          ["determined", "decidido"],
          ["secretly", "en secreto"],
          ["desperate", "desesperado"],
          ["ambitious", "ambicioso"],
        ]),
        { bg: "bg-city", who: ["char-kai"], thing: "" },
        L(
          "Show the want through an action, not only by naming it.",
          "Muestra el deseo con una acción, no solo nombrándolo.",
        ),
      ),
      pg(
        L(
          "Set the scene and the mood. Where and when does this happen?",
          "Crea la escena y el ambiente. ¿Dónde y cuándo pasa esto?",
        ),
        [
          L("The ___ was silent except for ", "El ___ estaba en silencio salvo por "),
          L("By the time the sun set, ", "Cuando se puso el sol, "),
        ],
        W([
          ["eerie", "inquietante"],
          ["flickering", "parpadeante"],
          ["deserted", "desierto"],
          ["tense", "tenso"],
        ]),
        { bg: "bg-night", who: ["char-kai"], thing: "nat-cloud" },
        L(
          "Pick details that build a mood: light, sound, weather.",
          "Elige detalles que creen un ambiente: luz, sonido, clima.",
        ),
      ),
      pg(
        L(
          "What stands in the way? Introduce the conflict.",
          "¿Qué se interpone? Presenta el conflicto.",
        ),
        [
          L("But there was a problem: ", "Pero había un problema: "),
          L("Just as ___, ", "Justo cuando ___, "),
        ],
        W([
          ["obstacle", "obstáculo"],
          ["refused", "se negó"],
          ["warning", "advertencia"],
          ["risk", "riesgo"],
        ]),
        { bg: "bg-city", who: ["char-kai", "char-reporter"], thing: "fx-pow" },
        L("Use dialogue to show the conflict.", "Usa diálogo para mostrar el conflicto."),
      ),
      pg(
        L(
          "Raise the stakes. What does your character risk?",
          "Sube el riesgo. ¿Qué arriesga tu personaje?",
        ),
        [
          L("Every step closer made ", "Cada paso más cerca hacía "),
          L("There was no turning back now.", "Ya no había vuelta atrás."),
        ],
        W([
          ["hesitated", "dudó"],
          ["pounding", "latiendo"],
          ["consequences", "consecuencias"],
          ["closer", "más cerca"],
        ]),
        { bg: "bg-forest", who: ["char-kai"], thing: "obj-key" },
        L(
          "Vary sentence length: short sentences speed the reader up.",
          "Varía el largo de las oraciones: las cortas aceleran la lectura.",
        ),
      ),
      pg(
        L("The twist! What does your character discover?", "¡El giro! ¿Qué descubre tu personaje?"),
        [
          L("That was when ___ realized ", "Fue entonces cuando ___ se dio cuenta de que "),
          L("It had never been about ", "Nunca se había tratado de "),
        ],
        W([
          ["realized", "se dio cuenta"],
          ["all along", "todo el tiempo"],
          ["revealed", "reveló"],
          ["unexpected", "inesperado"],
        ]),
        { bg: "bg-night", who: ["char-kai"], thing: "fx-sparkles" },
        L(
          "Plant a hint earlier so the twist feels fair.",
          "Deja una pista antes para que el giro sea justo.",
        ),
      ),
      pg(
        L(
          "Resolve the story. How has your character changed?",
          "Resuelve el cuento. ¿Cómo cambió tu personaje?",
        ),
        [L("Later, ", "Más tarde, "), L("Now ___ understood that ", "Ahora ___ entendía que ")],
        W([
          ["changed", "cambió"],
          ["understood", "entendió"],
          ["finally", "por fin"],
          ["lesson", "lección"],
        ]),
        { bg: "bg-home", who: ["char-kai"], thing: "obj-star" },
        L(
          "Leave the reader with an image or a line that shows the theme.",
          "Deja al lector con una imagen o una frase que muestre el tema.",
        ),
      ),
    ],
  },
  {
    id: "memoir",
    title: L("Memoir Moment", "Momento de memorias"),
    blurb: L(
      "Write about a moment that changed how you see something. Show it, then reflect.",
      "Escribe sobre un momento que cambió tu forma de ver algo. Muéstralo y luego reflexiona.",
    ),
    cover: { bg: "bg-city", who: ["char-amara"], thing: "obj-newspaper" },
    titles: [
      L("The Day Everything Changed", "El día que todo cambió"),
      L("Lessons from Home", "Lecciones de casa"),
      L("Between Two Languages", "Entre dos idiomas"),
    ],
    pages: [
      pg(
        L(
          "Open in the middle of the moment. Where are you, and what is happening?",
          "Empieza en medio del momento. ¿Dónde estás y qué pasa?",
        ),
        [L("“", "“"), L("I remember the exact moment ", "Recuerdo el momento exacto en que ")],
        W([
          ["vivid", "vívido"],
          ["overwhelmed", "abrumado"],
          ["unfamiliar", "desconocido"],
          ["anxious", "ansioso"],
        ]),
        { bg: "bg-city", who: ["char-amara"], thing: "" },
        L(
          "Start with dialogue, a sound or an action.",
          "Empieza con diálogo, un sonido o una acción.",
        ),
      ),
      pg(
        L("Give the background the reader needs.", "Da el contexto que el lector necesita."),
        [
          L("Before this, ", "Antes de esto, "),
          L("At the time, I believed ", "En ese momento, yo creía que "),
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
        L(
          "Slow down the most important part. Use your senses.",
          "Ve despacio en la parte más importante. Usa los sentidos.",
        ),
        [
          L("Time seemed to slow down as ", "El tiempo pareció detenerse mientras "),
          L("I could hear ", "Podía oír "),
        ],
        W([
          ["trembling", "temblando"],
          ["echoed", "resonó"],
          ["glanced", "miré"],
          ["whispered", "susurré"],
        ]),
        { bg: "bg-classroom", who: ["char-amara"], thing: "obj-microphone" },
        L("Stretch one minute into a whole page.", "Estira un minuto hasta llenar la página."),
      ),
      pg(
        L("What happened as a result?", "¿Qué pasó como resultado?"),
        [L("Afterward, ", "Después, "), L("As a result, ", "Como resultado, ")],
        W([
          ["consequently", "en consecuencia"],
          ["relief", "alivio"],
          ["respond", "responder"],
          ["gradually", "poco a poco"],
        ]),
        { bg: "bg-park", who: ["char-amara", "char-sam"], thing: "obj-heart" },
      ),
      pg(
        L("Reflect. How did this moment change you?", "Reflexiona. ¿Cómo te cambió este momento?"),
        [
          L("Looking back, I realize ", "Mirando atrás, me doy cuenta de que "),
          L("This taught me that ", "Esto me enseñó que "),
        ],
        W([
          ["realize", "darse cuenta"],
          ["perspective", "perspectiva"],
          ["identity", "identidad"],
          ["grew", "crecí"],
        ]),
        { bg: "bg-night", who: ["char-amara"], thing: "obj-star" },
        L(
          "Reflection answers “so what?”: why it still matters.",
          "La reflexión responde “¿y qué?”: por qué todavía importa.",
        ),
      ),
      pg(
        L(
          "End with an image or line that stays with the reader.",
          "Termina con una imagen o frase que se quede con el lector.",
        ),
        [L("Even now, ", "Incluso ahora, "), L("Whenever I ", "Cada vez que ")],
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
    title: L("Make a Case", "Presenta tu argumento"),
    blurb: L(
      "Pick a change you want at school or in your community and convince your reader.",
      "Elige un cambio que quieres en tu escuela o comunidad y convence a tu lector.",
    ),
    cover: { bg: "bg-newsroom", who: ["char-reporter"], thing: "obj-microphone" },
    titles: [
      L("Why We Need Longer Recess", "Por qué necesitamos más recreo"),
      L("A Better Lunchroom", "Un mejor comedor"),
      L("Change Starts Here", "El cambio empieza aquí"),
    ],
    pages: [
      pg(
        L(
          "State your claim. What should change, and why does it matter?",
          "Di tu postura. ¿Qué debe cambiar y por qué importa?",
        ),
        [L("Our school should ", "Nuestra escuela debería "), L("It is time to ", "Es hora de ")],
        W([
          ["should", "debería"],
          ["claim", "postura"],
          ["essential", "esencial"],
          ["benefit", "beneficio"],
        ]),
        { bg: "bg-classroom", who: ["char-reporter"], thing: "obj-flag" },
        L(
          "Make the claim one clear, debatable sentence.",
          "Haz que la postura sea una oración clara y debatible.",
        ),
      ),
      pg(
        L("Give your first reason with evidence.", "Da tu primera razón con evidencia."),
        [L("First, ", "Primero, "), L("According to ", "Según ")],
        W([
          ["evidence", "evidencia"],
          ["research", "investigación"],
          ["for example", "por ejemplo"],
          ["shows", "muestra"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "obj-newspaper" },
        L(
          "Name your source, then explain what the evidence shows.",
          "Nombra tu fuente y explica lo que muestra la evidencia.",
        ),
      ),
      pg(
        L("Give your second reason with evidence.", "Da tu segunda razón con evidencia."),
        [L("In addition, ", "Además, "), L("Another reason is ", "Otra razón es que ")],
        W([
          ["furthermore", "además"],
          ["improve", "mejorar"],
          ["students", "estudiantes"],
          ["data", "datos"],
        ]),
        { bg: "bg-park", who: ["char-sam", "char-amara"], thing: "obj-clock" },
      ),
      pg(
        L("What would someone who disagrees say?", "¿Qué diría alguien que no está de acuerdo?"),
        [
          L("Some people argue that ", "Algunas personas dicen que "),
          L("Others might say ", "Otros podrían decir que "),
        ],
        W([
          ["however", "sin embargo"],
          ["argue", "argumentar"],
          ["concern", "preocupación"],
          ["although", "aunque"],
        ]),
        { bg: "bg-classroom", who: ["char-teacher"], thing: "fx-question-burst" },
        L(
          "Describe the other side fairly; it makes you more convincing.",
          "Describe el otro lado con justicia; te hace más convincente.",
        ),
      ),
      pg(
        L(
          "Answer them. Why is your claim still stronger?",
          "Respóndeles. ¿Por qué tu postura sigue siendo más fuerte?",
        ),
        [L("However, ", "Sin embargo, "), L("While that is true, ", "Aunque eso es cierto, ")],
        W([
          ["outweigh", "superar"],
          ["solution", "solución"],
          ["still", "aún así"],
          ["evidence", "evidencia"],
        ]),
        { bg: "bg-newsroom", who: ["char-reporter"], thing: "obj-lightbulb" },
      ),
      pg(
        L(
          "Call your reader to act. What should they do now?",
          "Llama al lector a actuar. ¿Qué debe hacer ahora?",
        ),
        [L("Together, we can ", "Juntos podemos "), L("Join me and ", "Únete a mí y ")],
        W([
          ["act", "actuar"],
          ["together", "juntos"],
          ["support", "apoyar"],
          ["future", "futuro"],
        ]),
        { bg: "bg-city", who: ["char-reporter", "char-leo"], thing: "obj-flag" },
        L(
          "End strong: a clear request and a reason to care.",
          "Termina fuerte: una petición clara y una razón para que importe.",
        ),
      ),
    ],
  },
  {
    id: "investigation",
    title: L("Investigation Report", "Informe de investigación"),
    blurb: L(
      "Ask a science question, explain what you did and what you found.",
      "Haz una pregunta científica y explica lo que hiciste y lo que encontraste.",
    ),
    cover: { bg: "bg-lab", who: ["char-scientist"], thing: "sci-microscope" },
    titles: [
      L("What Makes Plants Grow?", "¿Qué hace crecer a las plantas?"),
      L("The Magnet Question", "La pregunta del imán"),
      L("Testing Our Water", "Probando nuestra agua"),
    ],
    pages: [
      pg(
        L("What question did you investigate, and why?", "¿Qué pregunta investigaste y por qué?"),
        [
          L("Our question was: ", "Nuestra pregunta fue: "),
          L("We wanted to find out ", "Queríamos averiguar "),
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
        L("What did you already know? What did you predict?", "¿Qué sabías ya? ¿Qué predijiste?"),
        [
          L("We predicted that ___ because ", "Predijimos que ___ porque "),
          L("Scientists know that ", "Los científicos saben que "),
        ],
        W([
          ["hypothesis", "hipótesis"],
          ["because", "porque"],
          ["variable", "variable"],
          ["expected", "esperábamos"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "obj-lightbulb" },
        L(
          "A hypothesis says what you expect AND why.",
          "Una hipótesis dice lo que esperas Y por qué.",
        ),
      ),
      pg(
        L("What did you do? Explain your procedure.", "¿Qué hicieron? Explica el procedimiento."),
        [L("First, we ", "Primero, "), L("We measured ", "Medimos ")],
        W([
          ["measured", "medimos"],
          ["materials", "materiales"],
          ["trial", "prueba"],
          ["controlled", "controlamos"],
        ]),
        { bg: "bg-lab", who: ["char-scientist", "char-sam"], thing: "sci-flask" },
        L(
          "Write it so another scientist could repeat it.",
          "Escríbelo para que otro científico pueda repetirlo.",
        ),
      ),
      pg(
        L("What did you find? Give the data.", "¿Qué encontraron? Da los datos."),
        [
          L("The results showed that ", "Los resultados mostraron que "),
          L("After ___ days, ", "Después de ___ días, "),
        ],
        W([
          ["results", "resultados"],
          ["increased", "aumentó"],
          ["decreased", "disminuyó"],
          ["data", "datos"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "sci-thermometer" },
        L("Use numbers and units.", "Usa números y unidades."),
      ),
      pg(
        L(
          "What does it mean? Was your prediction right?",
          "¿Qué significa? ¿Era correcta tu predicción?",
        ),
        [
          L("This means that ", "Esto significa que "),
          L("Our hypothesis was ___ because ", "Nuestra hipótesis fue ___ porque "),
        ],
        W([
          ["conclude", "concluir"],
          ["evidence", "evidencia"],
          ["supports", "apoya"],
          ["therefore", "por lo tanto"],
        ]),
        { bg: "bg-lab", who: ["char-scientist"], thing: "fx-idea" },
        L(
          "Connect the claim to the evidence with reasoning.",
          "Conecta la conclusión con la evidencia usando razonamiento.",
        ),
      ),
      pg(
        L("What would you investigate next?", "¿Qué investigarías después?"),
        [
          L("Next time, we would ", "La próxima vez, "),
          L("A new question we have is ", "Una nueva pregunta que tenemos es "),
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
    title: L("My Own Idea", "Mi propia idea"),
    blurb: L("Make a book about anything you want.", "Haz un libro sobre lo que quieras."),
    cover: { bg: "bg-park", who: ["char-sam"], thing: "obj-pencil" },
    titles: [L("My Book", "Mi libro")],
    pages: [
      pg(
        L("What is your book about?", "¿De qué trata tu libro?"),
        [L("This book is about ", "Este libro trata de ")],
        W([
          ["my", "mi"],
          ["the", "el"],
          ["fun", "divertido"],
        ]),
        { bg: "bg-park", who: ["char-sam"], thing: "" },
      ),
      pg(
        L("What happens first?", "¿Qué pasa primero?"),
        [L("First, ", "Primero, ")],
        W([
          ["go", "va"],
          ["see", "ve"],
          ["play", "juega"],
        ]),
        { bg: "bg-park", who: ["char-sam"], thing: "" },
      ),
      pg(
        L("What happens next?", "¿Qué pasa después?"),
        [L("Next, ", "Después, ")],
        W([
          ["then", "luego"],
          ["big", "grande"],
          ["fast", "rápido"],
        ]),
        { bg: "bg-city", who: ["char-sam"], thing: "" },
      ),
      pg(
        L("How does it end?", "¿Cómo termina?"),
        [L("Last, ", "Al final, ")],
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
    title: L("My Own Idea", "Mi propia idea"),
    blurb: L(
      "Any story or topic you want, with a beginning, middle and end.",
      "Cualquier cuento o tema, con principio, medio y final.",
    ),
    cover: { bg: "bg-city", who: ["char-leo"], thing: "obj-pencil" },
    titles: [L("My Book", "Mi libro")],
    pages: [
      pg(
        L(
          "Introduce your topic or your main character.",
          "Presenta tu tema o tu personaje principal.",
        ),
        [
          L("This is the story of ", "Esta es la historia de "),
          L("Have you ever ", "¿Alguna vez "),
        ],
        [],
        { bg: "bg-city", who: ["char-leo"], thing: "" },
      ),
      pg(
        L(
          "Tell what happens first, or your first big idea.",
          "Cuenta lo que pasa primero, o tu primera idea importante.",
        ),
        [L("First, ", "Primero, ")],
        [],
        { bg: "bg-park", who: ["char-leo"], thing: "" },
      ),
      pg(
        L("Add the most important part.", "Agrega la parte más importante."),
        [L("Then, ", "Luego, "), L("The most important part is ", "La parte más importante es ")],
        [],
        { bg: "bg-park", who: ["char-leo"], thing: "" },
      ),
      pg(
        L("Add more details or what happens next.", "Agrega más detalles o lo que pasa después."),
        [L("After that, ", "Después de eso, ")],
        [],
        { bg: "bg-market", who: ["char-leo"], thing: "" },
      ),
      pg(
        L(
          "Wrap it up. How does it end, or what should the reader remember?",
          "Termina. ¿Cómo acaba, o qué debe recordar el lector?",
        ),
        [L("In the end, ", "Al final, ")],
        [],
        { bg: "bg-home", who: ["char-leo"], thing: "obj-star" },
      ),
    ],
  },
  upper: {
    id: "own",
    title: L("My Own Idea", "Mi propia idea"),
    blurb: L(
      "Your topic, your genre. Six pages with a clear opening, development and ending.",
      "Tu tema, tu género. Seis páginas con un inicio claro, desarrollo y final.",
    ),
    cover: { bg: "bg-city", who: ["char-kai"], thing: "obj-pencil" },
    titles: [L("My Book", "Mi libro")],
    pages: [
      pg(
        L(
          "Open with a hook and introduce your focus.",
          "Empieza con un gancho y presenta tu enfoque.",
        ),
        [L("Imagine ", "Imagina "), L("It started when ", "Empezó cuando ")],
        [],
        { bg: "bg-city", who: ["char-kai"], thing: "" },
      ),
      pg(
        L("Build the context the reader needs.", "Construye el contexto que el lector necesita."),
        [L("To understand this, ", "Para entender esto, ")],
        [],
        { bg: "bg-city", who: ["char-kai"], thing: "" },
      ),
      pg(
        L(
          "Develop your first main point or event.",
          "Desarrolla tu primer punto o suceso principal.",
        ),
        [L("First, ", "Primero, ")],
        [],
        { bg: "bg-park", who: ["char-kai"], thing: "" },
      ),
      pg(
        L(
          "Develop the next point or turning point.",
          "Desarrolla el siguiente punto o momento decisivo.",
        ),
        [L("However, ", "Sin embargo, "), L("Then, ", "Luego, ")],
        [],
        { bg: "bg-forest", who: ["char-kai"], thing: "" },
      ),
      pg(
        L(
          "Bring it to a high point or strongest idea.",
          "Llega al punto más alto o a la idea más fuerte.",
        ),
        [L("Most importantly, ", "Lo más importante es que ")],
        [],
        { bg: "bg-night", who: ["char-kai"], thing: "" },
      ),
      pg(
        L(
          "Close: resolve, reflect or call to action.",
          "Cierra: resuelve, reflexiona o llama a la acción.",
        ),
        [L("In the end, ", "Al final, "), L("Looking back, ", "Mirando atrás, ")],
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
    L("You decide! What happens on this page?", "¡Tú decides! ¿Qué pasa en esta página?"),
    [L("Then ", "Luego "), L("Look! ", "¡Mira! ")],
    W([["happy", "feliz"], ["big", "grande"], ["fun", "divertido"], ["friend", "amigo"]]),
    { bg: "bg-park", who: [], thing: "" },
  ),
  middle: pg(
    L("Your page, your idea. What happens next?", "Tu página, tu idea. ¿Qué pasa después?"),
    [L("Next, ", "Después, "), L("Suddenly, ", "De repente, "), L("Meanwhile, ", "Mientras tanto, ")],
    W([["surprise", "sorpresa"], ["decided", "decidió"], ["because", "porque"], ["finally", "por fin"]]),
    { bg: "bg-city", who: [], thing: "" },
    L("Every page should move the book forward. What is new on this one?", "Cada página debe hacer avanzar el libro. ¿Qué hay de nuevo en esta?"),
  ),
  upper: pg(
    L("Add a page only you would think of. What does it add to your book?", "Agrega una página que solo a ti se te ocurriría. ¿Qué le aporta a tu libro?"),
    [L("Meanwhile, ", "Mientras tanto, "), L("What no one expected was ", "Lo que nadie esperaba era "), L("In other words, ", "En otras palabras, ")],
    W([["however", "sin embargo"], ["consequently", "en consecuencia"], ["reveals", "revela"], ["significant", "importante"]]),
    { bg: "bg-city", who: [], thing: "" },
    L("Ask yourself: would the book be weaker without this page?", "Pregúntate: ¿sería más débil el libro sin esta página?"),
  ),
});

/** The author's own pages: who the book is for, and who wrote it. */
export const AUTHOR = Object.freeze({
  dedications: [
    L("For my family", "Para mi familia"),
    L("For my mom", "Para mi mamá"),
    L("For my teacher", "Para mi maestra"),
    L("For my best friend", "Para mi mejor amigo"),
    L("For everyone who is learning English", "Para todos los que aprenden inglés"),
  ],
  about: {
    little: [L("My name is ", "Me llamo "), L("I like ", "Me gusta "), L("I am ", "Tengo ")],
    middle: [L("I am in grade ", "Estoy en el grado "), L("When I am not writing, I like to ", "Cuando no escribo, me gusta "), L("I wrote this book because ", "Escribí este libro porque ")],
    upper: [L("I wrote this book because ", "Escribí este libro porque "), L("Something people don't know about me is ", "Algo que la gente no sabe de mí es "), L("Next, I want to write about ", "Después quiero escribir sobre ")],
  },
});
