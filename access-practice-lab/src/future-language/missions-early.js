// Future Language Lab — Early Grade-Band Mission Catalog (Kindergarten K, Grade 1, Grades 2–3)
// 18 complete missions (1 per flagship system per early band) tailored for audio-first, picture-rich,
// concrete discovery and joyful oral/early-writing production.

export function makeEarlyMission(spec) {
  return {
    version: "1.0.0",
    provenance: { author: "Future Language Lab Early Curriculum Team", standardSource: "WIDA 2020 ELD Standards" },
    ...spec,
  };
}

export const MISSIONS_EARLY = [
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // KINDERGARTEN (K) — Audio-first, grown-up co-play, concrete naming & simple because-talk
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  makeEarlyMission({
    id: "wk-sunny-garden",
    system: "worlds",
    gradeBand: "K",
    widaCluster: "Kindergarten",
    widaStandard: "ELD-SC.K.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Name living things and tell where a plant grows best using picture clues.",
    title: { en: "Help the Seed Find the Sun", es: "Ayuda a la Semilla a Buscar el Sol" },
    intro: { en: "Tap the pictures with a grown-up! Tell the garden where to put the little seed so it can grow.", es: "¡Toca los dibujos con un adulto! Dile al jardín dónde poner la semilla para que crezca." },
    purpose: { en: "Say where the plant belongs (sunny spot) and how friends can walk to it.", es: "Di dónde va la planta (lugar soleado) y cómo pueden llegar los amigos." },
    contentObjective: { en: "Recognize that plants need sunlight to grow.", es: "Reconocer que las plantas necesitan sol para crecer." },
    languageObjective: { en: "Use location and naming words (sun, sunny, path, grow).", es: "Usar palabras de lugar y nombres (sun, sunny, path, grow)." },
    sceneId: "garden",
    character: { name: "Pepita", roleEn: "Garden Helper", roleEs: "Ayudante del jardín", accent: "#0d7a74" },
    hotspots: [
      { id: "sun", labelEn: "Sunny Spot", labelEs: "Lugar soleado", clueEn: "Bright warm sun! Plants love sunny spots.", clueEs: "¡Sol brillante y cálido! A las plantas les encanta." },
      { id: "curb", labelEn: "Smooth Path", labelEs: "Camino liso", clueEn: "A wide path lets every friend visit the flowers.", clueEs: "Un camino ancho deja que todos visiten las flores." },
    ],
    vocabulary: [
      { word: "sun", aliases: ["sunny", "sunlight"], def: { en: "The bright light in the sky that warms plants.", es: "La luz brillante del cielo que calienta las plantas." }, example: { en: "Put the seed in the sun.", es: "Pon la semilla en el sol." }, cognate: "sol" },
      { word: "path", aliases: ["ramp", "walk"], def: { en: "A safe way to walk or roll.", es: "Un camino seguro para caminar o rodar." }, example: { en: "Make a wide path for friends.", es: "Haz un camino ancho." }, cognate: "camino" },
      { word: "grow", aliases: ["plant", "flower"], def: { en: "To get bigger and taller.", es: "Hacerse más grande y alto." }, example: { en: "The plant will grow in the sun.", es: "La planta crecerá al sol." }, cognate: "crecer" },
    ],
    scaffolds: {
      tier1: { en: "Put the plant in the ___ so it can ___. Make a ___ for friends.", es: "Pon la planta en el ___ para que pueda ___. Haz un ___ para amigos." },
      tier2: { en: "Use the words: sun, grow, path.", es: "Usa las palabras: sun, grow, path." },
      tier3: { en: "Tell Pepita where to put the plant and how friends can reach it.", es: "Dile a Pepita dónde poner la planta." },
    },
    rubric: {
      contentConcepts: [
        { id: "sunlight", label: { en: "Sunny spot", es: "Lugar con sol" }, keywords: ["sun", "sunny", "light", "bright", "grow"], hint: { en: "Say the word 'sun' or 'sunny' so the garden lights up!", es: "Di 'sun' o 'sunny' para que el jardín brille." } },
        { id: "accessibility", label: { en: "Path for friends", es: "Camino para amigos" }, keywords: ["path", "ramp", "walk", "friend", "wide", "wheelchair", "everyone"], hint: { en: "Add 'path' or 'ramp' so every friend can visit!", es: "Agrega 'path' o 'ramp' para todos." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "k-idea", label: { en: "Complete naming idea", es: "Idea completa" }, markers: ["sun", "sunny", "path", "grow", "in", "for", "so"], modelCue: { en: "Try saying: 'Put the plant in the sun and make a path.'", es: "Prueba decir: 'Put the plant in the sun and make a path.'" } }],
    },
    transferTask: {
      prompt: { en: "New Spot: Where should we put a birdbath—in a quiet yard or on a busy street? Tell why!", es: "Nuevo lugar: ¿Dónde ponemos un bebedero para pájaros, en un patio tranquilo o en una calle con carros?" },
      expectedKeywords: ["quiet", "yard", "safe", "bird", "sun"],
    },
  }),

  makeEarlyMission({
    id: "sk-water-sun-plant",
    system: "simulations",
    gradeBand: "K",
    widaCluster: "Kindergarten",
    widaStandard: "ELD-SC.K.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Observe what happens when water and sun change and tell what helped the plant grow.",
    title: { en: "Watch the Sprout Grow!", es: "¡Mira Crecer el Brote!" },
    intro: { en: "Move the water and sun sliders with a grown-up. Watch the flower bloom, then tell what the plant needed!", es: "Mueve el agua y el sol con un adulto. Mira florecer la planta y cuenta qué necesitó." },
    purpose: { en: "Tell what two things helped the sprout grow tall.", es: "Di qué dos cosas ayudaron a crecer al brote." },
    contentObjective: { en: "Identify water and sunlight as basic plant needs.", es: "Identificar el agua y el sol como necesidades básicas." },
    languageObjective: { en: "Use 'needs' and 'grew' in a short spoken or typed sentence.", es: "Usar 'needs' y 'grew' en una oración corta." },
    modelId: "plant-growth",
    controls: [
      { id: "water", labelEn: "Water Drops", labelEs: "Gotas de agua", min: 0, max: 100, step: 10, defaultVal: 20 },
      { id: "sun", labelEn: "Sunshine", labelEs: "Sol", min: 0, max: 100, step: 10, defaultVal: 20 },
    ],
    predictionPrompt: { en: "What do you think will happen when we give the sprout water and sun?", es: "¿Qué crees que pasará si le damos agua y sol?" },
    vocabulary: [
      { word: "water", aliases: ["rain", "drops"], def: { en: "What plants drink through their roots.", es: "Lo que beben las plantas por sus raíces." }, example: { en: "The plant needs water.", es: "La planta necesita agua." }, cognate: "agua" },
      { word: "sun", aliases: ["sunlight", "sunshine"], def: { en: "Warm light that helps leaves grow.", es: "Luz cálida que ayuda a las hojas." }, example: { en: "The plant needs sun.", es: "La planta necesita sol." }, cognate: "sol" },
      { word: "tall", aliases: ["grow", "grew", "big", "bloom"], def: { en: "High and healthy.", es: "Alto y saludable." }, example: { en: "My sprout grew tall!", es: "¡Mi brote creció alto!" }, cognate: "alto" },
    ],
    scaffolds: {
      tier1: { en: "The plant grew tall because it got ___ and ___.", es: "La planta creció alta porque recibió ___ y ___." },
      tier2: { en: "Name both things the plant needed: water and sun.", es: "Nombra las dos cosas: water y sun." },
      tier3: { en: "Tell what happened to the plant when you moved the sliders.", es: "Cuenta qué pasó con la planta." },
    },
    rubric: {
      contentConcepts: [
        { id: "water", label: { en: "Water", es: "Agua" }, keywords: ["water", "drink", "drops"], hint: { en: "Say 'water'!", es: "¡Di 'water'!" } },
        { id: "sun", label: { en: "Sun", es: "Sol" }, keywords: ["sun", "sunlight", "sunshine", "light"], hint: { en: "Say 'sun'!", es: "¡Di 'sun'!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "k-need", label: { en: "Simple cause word", es: "Palabra de causa" }, markers: ["need", "needs", "grew", "grow", "because", "and"], modelCue: { en: "Say: 'The plant needs water and sun.'", es: "Di: 'The plant needs water and sun.'" } }],
    },
    transferTask: {
      prompt: { en: "New Plant: A puppy knocked over a flowerpot in a dark room. What does the plant need?", es: "Nueva planta: Una planta está en un cuarto oscuro. ¿Qué necesita?" },
      expectedKeywords: ["sun", "light", "water", "soil"],
    },
  }),

  makeEarlyMission({
    id: "ek-lost-teddy",
    system: "encounters",
    gradeBand: "K",
    widaCluster: "Kindergarten",
    widaStandard: "ELD-SI.K-3.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Give color and place clues to help a friendly character find a lost object.",
    title: { en: "Help Bear Find His Red Hat", es: "Ayuda al Oso a Encontrar su Gorro Rojo" },
    intro: { en: "Bear is looking for his blue hat—wait, his hat is RED and on the bench! Tell Bear the right color and place.", es: "El oso busca un gorro azul, ¡pero es ROJO y está en el banco! Dile el color y el lugar." },
    purpose: { en: "Help Bear by naming the color (red) and where it is (bench).", es: "Ayuda al oso diciendo el color (red) y el lugar (bench)." },
    contentObjective: { en: "Use descriptive attributes (color and location) to clarify.", es: "Usar color y lugar para aclarar." },
    languageObjective: { en: "Use color + location words ('No, it is red. It is on the bench.').", es: "Usar palabras de color y lugar." },
    character: {
      name: "Bear",
      roleEn: "Friendly Helper",
      roleEs: "Amigo",
      accent: "#e8a838",
      openingEn: "Oh no! I am looking for my blue hat under the tree. Can you help me?",
      openingEs: "¡Oh no! Busco mi gorro azul debajo del árbol. ¿Me ayudas?",
      followUpEn: "Oh, it is red! Where should I look for it?",
      followUpEs: "¡Ah, es rojo! ¿Dónde debo buscarlo?",
      resolvedEn: "Hooray! I found my red hat on the bench! Thank you for telling me!",
      resolvedEs: "¡Bravo! ¡Encontré mi gorro rojo en el banco! ¡Gracias!",
    },
    vocabulary: [
      { word: "red", aliases: ["color"], def: { en: "The color of an apple or strawberry.", es: "El color de una manzana o fresa." }, example: { en: "Your hat is red.", es: "Tu gorro es rojo." }, cognate: "rojo" },
      { word: "bench", aliases: ["chair", "seat", "on"], def: { en: "A long seat in a park.", es: "Un asiento largo en el parque." }, example: { en: "Look on the bench.", es: "Mira en el banco." }, cognate: "banco" },
      { word: "hat", aliases: ["cap"], def: { en: "Something you wear on your head.", es: "Algo que usas en la cabeza." }, example: { en: "The red hat is on the bench.", es: "El gorro rojo está en el banco." }, cognate: "gorro" },
    ],
    scaffolds: {
      tier1: { en: "Your hat is ___. Look on the ___.", es: "Tu gorro es ___. Mira en el ___." },
      tier2: { en: "Tell Bear two clues: red + bench.", es: "Dile dos pistas: red + bench." },
      tier3: { en: "Help Bear find his hat!", es: "¡Ayuda al oso a encontrar su gorro!" },
    },
    rubric: {
      contentConcepts: [
        { id: "color", label: { en: "Hat color (red)", es: "Color (rojo)" }, keywords: ["red"], hint: { en: "Tell Bear the hat is red!", es: "¡Dile que es red (rojo)!" } },
        { id: "place", label: { en: "Place (bench)", es: "Lugar (banco)" }, keywords: ["bench", "seat", "on"], hint: { en: "Tell Bear to look on the bench!", es: "¡Dile que mire en the bench!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "k-tell", label: { en: "Clear clue phrase", es: "Frase con pista" }, markers: ["red", "bench", "is", "on", "look"], modelCue: { en: "Say: 'Your hat is red. It is on the bench.'", es: "Di: 'Your hat is red. It is on the bench.'" } }],
    },
    transferTask: {
      prompt: { en: "New Clue: Tell a friend where a yellow ball is (in the basket).", es: "Nueva pista: Dile a un amigo dónde está una pelota amarilla (in the basket)." },
      expectedKeywords: ["yellow", "ball", "basket", "in"],
    },
  }),

  makeEarlyMission({
    id: "vk-hello-school",
    system: "voice",
    gradeBand: "K",
    widaCluster: "Kindergarten",
    widaStandard: "ELD-SI.K-3.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Greet a listener and name a favorite school activity.",
    title: { en: "My Favorite Spot at School", es: "Mi Lugar Favorito en la Escuela" },
    intro: { en: "Listen to two friendly voices. Practice saying hello and telling what you like to do at school!", es: "Escucha dos voces amigables. ¡Practica saludar y decir qué te gusta hacer en la escuela!" },
    purpose: { en: "Greet a listener and name one favorite activity.", es: "Saluda y nombra una actividad favorita." },
    contentObjective: { en: "Share a personal preference clearly with an audience.", es: "Compartir una preferencia personal con claridad." },
    languageObjective: { en: "Use 'Hi! I like to ___.' in spoken or typed form.", es: "Usar 'Hi! I like to ___.'" },
    models: [
      { labelEn: "Model A", labelEs: "Modelo A", text: "Hi! I like to read books in the library." },
      { labelEn: "Model B", labelEs: "Modelo B", text: "Hello! My favorite spot is the art table because I love to paint." },
    ],
    vocabulary: [
      { word: "hello", aliases: ["hi", "welcome"], def: { en: "A friendly word to start talking.", es: "Una palabra amable para empezar." }, example: { en: "Hello, friend!", es: "¡Hola, amigo!" }, cognate: "hola" },
      { word: "like", aliases: ["love", "favorite"], def: { en: "Something that makes you happy.", es: "Algo que te hace feliz." }, example: { en: "I like to draw.", es: "Me gusta dibujar." }, cognate: "gustar" },
      { word: "play", aliases: ["read", "draw", "paint", "sing", "learn"], def: { en: "To have fun and learn.", es: "Divertirse y aprender." }, example: { en: "I like to play outside.", es: "Me gusta jugar afuera." }, cognate: "jugar" },
    ],
    scaffolds: {
      tier1: { en: "Hi! I like to ___ at school.", es: "¡Hola! Me gusta ___ en la escuela." },
      tier2: { en: "Say hello + what you like to do.", es: "Saluda + qué te gusta hacer." },
      tier3: { en: "Record or write your friendly greeting!", es: "¡Graba o escribe tu saludo!" },
    },
    rubric: {
      contentConcepts: [
        { id: "greet", label: { en: "Friendly greeting", es: "Saludo amable" }, keywords: ["hi", "hello", "welcome", "my"], hint: { en: "Start with 'Hi' or 'Hello'!", es: "¡Empieza con 'Hi' o 'Hello'!" } },
        { id: "activity", label: { en: "Favorite activity", es: "Actividad favorita" }, keywords: ["like", "love", "read", "play", "draw", "paint", "sing", "art", "books", "park", "learn"], hint: { en: "Tell one thing you like to do!", es: "¡Di una cosa que te gusta hacer!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "k-voice", label: { en: "Friendly sentence", es: "Oración amable" }, markers: ["hi", "hello", "like", "love", "favorite"], modelCue: { en: "Try: 'Hi! I like to read books.'", es: "Prueba: 'Hi! I like to read books.'" } }],
    },
    transferTask: {
      prompt: { en: "Say hello to a new classmate and invite them to play!", es: "¡Saluda a un compañero nuevo e invítalo a jugar!" },
      expectedKeywords: ["hi", "hello", "play", "friend", "come"],
    },
  }),

  makeEarlyMission({
    id: "dk-sunny-picnic",
    system: "director",
    gradeBand: "K",
    widaCluster: "Kindergarten",
    widaStandard: "ELD-LA.K.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Tell a simple beginning-middle-end story using First, Next, Finally.",
    title: { en: "The Rainy Day Picnic", es: "El Picnic del Día Lluvioso" },
    intro: { en: "Direct a 3-picture story about friends who plan a picnic when rain starts! Tap the stage and tell what happens.", es: "Dirige una historia de 3 escenas sobre amigos en un picnic cuando empieza a llover." },
    purpose: { en: "Put a story in order: beginning, rain surprise, happy ending.", es: "Ordena una historia: inicio, lluvia y final feliz." },
    contentObjective: { en: "Sequence a 3-part narrative with a simple solution.", es: "Ordenar una historia en 3 partes." },
    languageObjective: { en: "Use First, Next, Finally to tell a story.", es: "Usar First, Next, Finally." },
    settings: ["Sunny Park", "Cozy Porch", "Living Room Tent"],
    moods: ["bright", "stormy", "sunset"],
    twrFocus: { en: "Story Helper: Use FIRST, NEXT, and FINALLY!", es: "Ayuda: ¡Usa FIRST, NEXT y FINALLY!" },
    starterBeats: ["First, we packed apples for a picnic.", "Next, rain fell so...", "Finally, we had fun..."],
    vocabulary: [
      { word: "first", aliases: ["start"], def: { en: "What happens at the beginning.", es: "Lo que pasa al principio." }, example: { en: "First, we packed apples.", es: "Primero empacamos manzanas." }, cognate: "primero" },
      { word: "rain", aliases: ["wet", "storm"], def: { en: "Drops of water falling from clouds.", es: "Gotas de agua que caen de las nubes." }, example: { en: "Next, rain fell.", es: "Luego cayó lluvia." }, cognate: "lluvia" },
      { word: "inside", aliases: ["tent", "porch", "home", "happy", "fun"], def: { en: "Safe under a roof.", es: "Seguro bajo techo." }, example: { en: "Finally, we ate inside!", es: "¡Finalmente comimos adentro!" }, cognate: "adentro" },
    ],
    scaffolds: {
      tier1: { en: "First, we packed ___. Next, rain fell so we went ___. Finally, we ___.", es: "Primero empacamos ___. Luego llovió así que fuimos ___. Finalmente ___." },
      tier2: { en: "Tell what happened first, what the rain did, and how the picnic ended.", es: "Cuenta qué pasó primero, qué hizo la lluvia y cómo terminó." },
      tier3: { en: "Tell your whole picnic story!", es: "¡Cuenta tu historia del picnic!" },
    },
    rubric: {
      contentConcepts: [
        { id: "rain", label: { en: "Rain surprise", es: "Sorpresa de lluvia" }, keywords: ["rain", "wet", "cloud", "storm", "picnic"], hint: { en: "Mention the rain or picnic!", es: "¡Menciona la lluvia o el picnic!" } },
        { id: "happy-end", label: { en: "Cozy ending", es: "Final feliz" }, keywords: ["inside", "porch", "tent", "home", "fun", "ate", "happy", "safe"], hint: { en: "Tell where they went to stay dry and have fun!", es: "¡Di adónde fueron para divertirse!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "k-seq", label: { en: "Order words (first / next / finally)", es: "Palabras de orden" }, markers: ["first", "next", "finally", "then", "so"], modelCue: { en: "Use 'First', 'Next', or 'Finally'!", es: "¡Usa 'First', 'Next' o 'Finally'!" } }],
    },
    transferTask: {
      prompt: { en: "Tell a quick 2-part story: First a kite got stuck in a tree, then how did friends get it?", es: "Cuenta una historia rápida: primero una cometa se atascó, ¿cómo la bajaron?" },
      expectedKeywords: ["first", "then", "help", "kite", "got", "wind"],
    },
  }),

  makeEarlyMission({
    id: "ck-class-pet",
    system: "council",
    gradeBand: "K",
    widaCluster: "Kindergarten",
    widaStandard: "ELD-SI.K-3.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "State a choice and give one simple reason.",
    title: { en: "Pick Our Class Helper Corner", es: "Elige Nuestro Rincón del Salón" },
    intro: { en: "Our class has space for one new corner! Listen to the choices, pick your favorite, and tell why.", es: "¡Nuestro salón tiene espacio para un rincón nuevo! Escucha las opciones, elige una y di por qué." },
    purpose: { en: "Choose a corner and give one reason using 'because'.", es: "Elige un rincón y da una razón usando 'because'." },
    contentObjective: { en: "Make a group choice and consider what classmates need.", es: "Tomar una decisión grupal pensando en los compañeros." },
    languageObjective: { en: "Use 'I pick ___ because ___.'", es: "Usar 'I pick ___ because ___.'" },
    options: [
      { id: "reading", labelEn: "Cozy Book Nook", labelEs: "Rincón de libros", detailEn: "Soft pillows and picture books.", detailEs: "Almohadas suaves y cuentos." },
      { id: "blocks", labelEn: "Building Blocks Table", labelEs: "Mesa de bloques", detailEn: "Wooden blocks to build towers together.", detailEs: "Bloques para construir torres juntos." },
    ],
    stakeholders: [
      { name: "Ms. Kim", concernEn: "Wants a calm spot where friends can share.", concernEs: "Quiere un lugar tranquilo para compartir.", keywords: ["share", "calm", "quiet", "together", "book", "blocks", "friends"] },
    ],
    twistEvidence: { en: "NEW IDEA: Two friends want to use the corner at the same time! Tell how friends can share it.", es: "NUEVA IDEA: ¡Dos amigos quieren usarlo a la vez! Di cómo pueden compartirlo." },
    twistKeywords: ["share", "turn", "turns", "together", "two", "both"],
    vocabulary: [
      { word: "pick", aliases: ["choose", "want"], def: { en: "To choose your favorite.", es: "Elegir tu favorito." }, example: { en: "I pick the book nook.", es: "Elijo el rincón de libros." }, cognate: "elegir" },
      { word: "share", aliases: ["together", "turns"], def: { en: "To let everyone have a turn.", es: "Dejar que todos participen." }, example: { en: "We can share the blocks.", es: "Podemos compartir los bloques." }, cognate: "compartir" },
      { word: "because", aliases: ["so"], def: { en: "A word that tells your reason.", es: "Una palabra que dice tu razón." }, example: { en: "I pick books because I love stories.", es: "Elijo libros porque amo los cuentos." }, cognate: "porque" },
    ],
    scaffolds: {
      tier1: { en: "I pick ___ because ___. Friends can share by ___.", es: "Elijo ___ porque ___. Los amigos pueden compartir ___." },
      tier2: { en: "Name your choice + say 'because' + tell how to share.", es: "Di tu elección + 'because' + cómo compartir." },
      tier3: { en: "Tell your class which corner to pick and why!", es: "¡Dile a tu clase qué rincón elegir y por qué!" },
    },
    rubric: {
      contentConcepts: [
        { id: "choice", label: { en: "Named choice", es: "Elección nombrada" }, keywords: ["book", "nook", "block", "blocks", "read", "build", "pick", "choose"], hint: { en: "Pick either the Book Nook or Building Blocks!", es: "¡Elige libros o bloques!" } },
        { id: "reason", label: { en: "Reason or sharing", es: "Razón o compartir" }, keywords: ["share", "fun", "read", "build", "together", "friends", "calm", "learn", "turns"], hint: { en: "Tell why you picked it or how friends share!", es: "¡Di por qué lo elegiste!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "k-because", label: { en: "Reason word (because)", es: "Palabra de razón" }, markers: ["because", "so", "share"], modelCue: { en: "Add 'because' to give your reason!", es: "¡Agrega 'because' para dar tu razón!" } }],
    },
    transferTask: {
      prompt: { en: "Pick a snack for class—apples or crackers—and say why using 'because'!", es: "Elige una merienda—manzanas o galletas—y di por qué usando 'because'." },
      expectedKeywords: ["apple", "cracker", "because", "healthy", "like", "good"],
    },
  }),

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // GRADE 1 (1) — Concrete discovery, short full sentences, cause/effect & visual clues
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  makeEarlyMission({
    id: "w1-school-garden",
    system: "worlds",
    gradeBand: "1",
    widaCluster: "Grade 1",
    widaStandard: "ELD-SC.1.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Explain where to place a garden using sunlight and walkway clues.",
    title: { en: "Our Class Vegetable Box", es: "Nuestra Caja de Vegetales" },
    intro: { en: "Explore the schoolyard clues! Tell Mateo where to put our class vegetable box so plants grow and everyone can water them.", es: "¡Explora el patio! Dile a Mateo dónde poner la caja de vegetales para que crezcan y todos puedan regarlos." },
    purpose: { en: "Explain the best sunny spot and add a smooth path for everyone.", es: "Explica el mejor lugar soleado y agrega un camino liso." },
    contentObjective: { en: "Connect sunlight and safe access to a garden design.", es: "Conectar el sol y el acceso seguro con el jardín." },
    languageObjective: { en: "Write or say two connected ideas using 'because' and 'so'.", es: "Decir o escribir dos ideas usando 'because' y 'so'." },
    sceneId: "garden",
    character: { name: "Mateo", roleEn: "Garden Guide", roleEs: "Guía del jardín", accent: "#0d7a74" },
    hotspots: [
      { id: "sun", labelEn: "Sunny Grass", labelEs: "Pasto soleado", clueEn: "Warm sun shines here all day.", clueEs: "Aquí brilla el sol todo el día." },
      { id: "curb", labelEn: "Bumpy Step", labelEs: "Escalón alto", clueEn: "A smooth ramp helps wheelchairs and wagons roll in.", clueEs: "Una rampa lisa ayuda a sillas de ruedas y carritos." },
    ],
    vocabulary: [
      { word: "sunlight", aliases: ["sun", "sunny"], def: { en: "Light from the sun.", es: "Luz del sol." }, example: { en: "Plants need sunlight to grow.", es: "Las plantas necesitan sol." }, cognate: "luz solar" },
      { word: "ramp", aliases: ["path", "smooth", "wide"], def: { en: "A flat, sloping path instead of steps.", es: "Un camino inclinado sin escalones." }, example: { en: "Add a ramp so everyone can enter.", es: "Agrega una rampa para todos." }, cognate: "rampa" },
      { word: "because", aliases: ["so"], def: { en: "Tells the reason why.", es: "Dice la razón." }, example: { en: "Use the sunny spot because plants need light.", es: "Usa el lugar soleado porque necesitan luz." }, cognate: "porque" },
    ],
    scaffolds: {
      tier1: { en: "Put the garden in the ___ because ___. Add a ___ so everyone can help.", es: "Pon el jardín en ___ porque ___. Agrega una ___ para que todos ayuden." },
      tier2: { en: "Tell where to put the garden (sunny spot) and how everyone reaches it (ramp/path).", es: "Di dónde ponerlo y cómo llegan todos." },
      tier3: { en: "Explain your class garden plan to Mateo!", es: "¡Explica tu plan del jardín a Mateo!" },
    },
    rubric: {
      contentConcepts: [
        { id: "sunlight", label: { en: "Sunny location", es: "Lugar soleado" }, keywords: ["sun", "sunny", "sunlight", "south", "light"], hint: { en: "Tell Mateo to use the sunny spot.", es: "Dile que use el lugar soleado." } },
        { id: "accessibility", label: { en: "Ramp or path", es: "Rampa o camino" }, keywords: ["ramp", "path", "wide", "smooth", "wheelchair", "everyone"], hint: { en: "Tell Mateo to add a ramp or smooth path.", es: "Dile que agregue una rampa o camino." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g1-because", label: { en: "Causal connector (because / so)", es: "Conector causal" }, markers: ["because", "so"], modelCue: { en: "Use 'because' or 'so' to give your reason.", es: "Usa 'because' o 'so'." } }],
    },
    transferTask: {
      prompt: { en: "Where should we place a class book cart—near a wide aisle or behind a tight desk? Explain why!", es: "¿Dónde ponemos el carrito de libros, en un pasillo ancho o detrás de un escritorio?" },
      expectedKeywords: ["wide", "aisle", "reach", "everyone", "because"],
    },
  }),

  makeEarlyMission({
    id: "s1-sun-water-lab",
    system: "simulations",
    gradeBand: "1",
    widaCluster: "Grade 1",
    widaStandard: "ELD-SC.1.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Test water and sunlight and explain what caused the plant to grow.",
    title: { en: "Grow a Healthy Sunflower", es: "Haz Crecer un Girasol Sano" },
    intro: { en: "Slide water and sun to make the sunflower bloom! Then tell what happened in your test.", es: "¡Mueve agua y sol para que florezca el girasol! Luego cuenta qué pasó." },
    purpose: { en: "Explain how water and sunlight helped the sunflower grow.", es: "Explica cómo el agua y el sol ayudaron al girasol." },
    contentObjective: { en: "Connect balanced water and sunlight to healthy plant height.", es: "Conectar agua y sol con una planta sana." },
    languageObjective: { en: "Use 'when' and 'because' to explain what changed.", es: "Usar 'when' y 'because'." },
    modelId: "plant-growth",
    controls: [
      { id: "water", labelEn: "Water (%)", labelEs: "Agua (%)", min: 0, max: 100, step: 10, defaultVal: 20 },
      { id: "sun", labelEn: "Sunlight (%)", labelEs: "Luz solar (%)", min: 0, max: 100, step: 10, defaultVal: 30 },
    ],
    predictionPrompt: { en: "What will happen when you raise both water and sun?", es: "¿Qué pasará si subes el agua y el sol?" },
    vocabulary: [
      { word: "water", aliases: ["wet"], def: { en: "Liquid plants drink.", es: "Líquido que beben las plantas." }, example: { en: "I gave the plant enough water.", es: "Le di suficiente agua." }, cognate: "agua" },
      { word: "sunlight", aliases: ["sun", "light"], def: { en: "Warm light from the sun.", es: "Luz del sol." }, example: { en: "Sunlight helped it bloom.", es: "La luz ayudó a florecer." }, cognate: "luz solar" },
      { word: "bloom", aliases: ["grow", "grew", "tall", "healthy"], def: { en: "To open into a healthy flower.", es: "Abrirse en una flor sana." }, example: { en: "The sunflower bloomed!", es: "¡El girasol floreció!" }, cognate: "florecer" },
    ],
    scaffolds: {
      tier1: { en: "When I gave the plant ___ and ___, it grew ___ because ___.", es: "Cuando le di ___ y ___, creció ___ porque ___." },
      tier2: { en: "Tell what you changed (water + sun) and what happened to the flower.", es: "Cuenta qué cambiaste y qué pasó con la flor." },
      tier3: { en: "Explain how you made the sunflower thrive!", es: "¡Explica cómo lograste que creciera el girasol!" },
    },
    rubric: {
      contentConcepts: [
        { id: "water", label: { en: "Water", es: "Agua" }, keywords: ["water", "roots"], hint: { en: "Mention water!", es: "¡Menciona el agua!" } },
        { id: "sun", label: { en: "Sunlight", es: "Luz solar" }, keywords: ["sun", "sunlight", "light"], hint: { en: "Mention sunlight!", es: "¡Menciona el sol!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g1-when", label: { en: "Cause word (when / because)", es: "Palabra de causa" }, markers: ["when", "because", "so"], modelCue: { en: "Start with 'When I gave...' or use 'because'.", es: "Usa 'When...' o 'because'." } }],
    },
    transferTask: {
      prompt: { en: "Your friend's plant looks droopy in dry soil. What should your friend do and why?", es: "La planta de tu amigo tiene tierra seca. ¿Qué debe hacer y por qué?" },
      expectedKeywords: ["water", "soil", "grow", "because", "sun"],
    },
  }),

  makeEarlyMission({
    id: "e1-build-tower",
    system: "encounters",
    gradeBand: "1",
    widaCluster: "Grade 1",
    widaStandard: "ELD-SI.K-3.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Fix a partner's misunderstanding about how to build a steady block tower.",
    title: { en: "Fix the Wobbly Tower", es: "Arregla la Torre Tambaleante" },
    intro: { en: "Sam put the tiny block on the bottom and the giant block on top! Explain how to switch them so the tower stands tall.", es: "¡Sam puso el bloque pequeño abajo y el grande arriba! Explica cómo cambiarlos para que no se caiga." },
    purpose: { en: "Tell Sam to put big blocks on the bottom and explain why.", es: "Dile a Sam que ponga los bloques grandes abajo y por qué." },
    contentObjective: { en: "Recognize that a wide, heavy base supports a stable tower.", es: "Reconocer que una base ancha da estabilidad." },
    languageObjective: { en: "Use position words (bottom, top) and 'because'.", es: "Usar palabras de posición (bottom, top) y 'because'." },
    character: {
      name: "Sam",
      roleEn: "Block Builder",
      roleEs: "Constructor",
      accent: "#e8a838",
      openingEn: "Whoa! My tower keeps falling! I put the tiny block on the bottom and the big block on top. What should I change?",
      openingEs: "¡Uy! ¡Mi torre se cae! Puse el bloque pequeño abajo y el grande arriba. ¿Qué cambio?",
      followUpEn: "Oh, put the big block on the bottom! Why does that help it stay up?",
      followUpEs: "¡Ah, el bloque grande abajo! ¿Por qué ayuda a que no se caiga?",
      resolvedEn: "Yes! Now my tower is super steady and didn't fall! Thanks!",
      resolvedEs: "¡Sí! ¡Ahora mi torre es firme y no se cae! ¡Gracias!",
    },
    vocabulary: [
      { word: "bottom", aliases: ["base", "under"], def: { en: "The lowest part touching the table.", es: "La parte más baja." }, example: { en: "Put the big block on the bottom.", es: "Pon el bloque grande abajo." }, cognate: "base" },
      { word: "wide", aliases: ["big", "large", "heavy"], def: { en: "Broad and strong.", es: "Ancho y fuerte." }, example: { en: "A wide base keeps it steady.", es: "Una base ancha la mantiene firme." }, cognate: "ancho" },
      { word: "steady", aliases: ["strong", "fall", "hold", "support"], def: { en: "Not wobbling or tipping over.", es: "Que no se tambalea ni se cae." }, example: { en: "Now the tower is steady!", es: "¡Ahora la torre está firme!" }, cognate: "firme" },
    ],
    scaffolds: {
      tier1: { en: "Put the ___ block on the ___ because ___.", es: "Pon el bloque ___ en ___ porque ___." },
      tier2: { en: "Tell Sam where the big block goes and why it stops falling.", es: "Dile a Sam dónde va el bloque grande y por qué." },
      tier3: { en: "Explain to Sam how to make the tower steady!", es: "¡Explica a Sam cómo hacer firme la torre!" },
    },
    rubric: {
      contentConcepts: [
        { id: "base", label: { en: "Big block on bottom", es: "Bloque grande abajo" }, keywords: ["big", "large", "wide", "bottom", "base"], hint: { en: "Tell Sam to put the big block on the bottom.", es: "Dile que ponga el grande abajo." } },
        { id: "steady", label: { en: "Stays steady / holds weight", es: "Se mantiene firme" }, keywords: ["steady", "strong", "fall", "hold", "support", "stand", "top"], hint: { en: "Explain that it holds the top blocks so they don't fall.", es: "Explica que sostiene los bloques de arriba." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g1-pos", label: { en: "Position + reason", es: "Posición y razón" }, markers: ["bottom", "top", "because", "so"], modelCue: { en: "Use 'on the bottom' and 'because'.", es: "Usa 'on the bottom' y 'because'." } }],
    },
    transferTask: {
      prompt: { en: "You are stacking books in a backpack. Should heavy books go at the bottom or the top? Why?", es: "Guardas libros en una mochila. ¿Los pesados van abajo o arriba? ¿Por qué?" },
      expectedKeywords: ["heavy", "bottom", "because", "balance", "steady", "strong"],
    },
  }),

  makeEarlyMission({
    id: "v1-animal-fact",
    system: "voice",
    gradeBand: "1",
    widaCluster: "Grade 1",
    widaStandard: "ELD-SC.1.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Share two clear spoken facts about an animal and its habitat.",
    title: { en: "Junior Animal Guide", es: "Guía Junior de Animales" },
    intro: { en: "Listen to two short animal guides. Record your own voice sharing two facts about a frog, turtle, or your favorite animal!", es: "Escucha dos guías cortas de animales. ¡Graba tu voz compartiendo dos datos sobre un animal!" },
    purpose: { en: "Tell what an animal is, where it lives, and one thing it does.", es: "Di qué animal es, dónde vive y algo que hace." },
    contentObjective: { en: "Connect an animal to its habitat and behavior.", es: "Conectar un animal con su hábitat." },
    languageObjective: { en: "Speak clearly in two complete sentences ('A ___ lives in ___. It can ___.').", es: "Hablar en dos oraciones completas." },
    models: [
      { labelEn: "Model A (Frog)", labelEs: "Modelo A (Rana)", text: "A frog lives near a pond. It uses strong back legs to jump and catch bugs." },
      { labelEn: "Model B (Turtle)", labelEs: "Modelo B (Tortuga)", text: "A turtle lives in water and on land. Its hard shell keeps it safe." },
    ],
    vocabulary: [
      { word: "habitat", aliases: ["lives", "home", "pond", "ocean", "forest"], def: { en: "The natural home where an animal lives.", es: "El hogar natural donde vive un animal." }, example: { en: "A pond is a frog's habitat.", es: "El estanque es el hábitat de la rana." }, cognate: "hábitat" },
      { word: "safe", aliases: ["shell", "hide", "protect"], def: { en: "Protected from danger.", es: "Protegido del peligro." }, example: { en: "A shell keeps a turtle safe.", es: "El caparazón mantiene segura a la tortuga." }, cognate: "seguro" },
      { word: "can", aliases: ["jump", "swim", "fly", "climb", "run"], def: { en: "What an animal is able to do.", es: "Lo que un animal puede hacer." }, example: { en: "A frog can jump far.", es: "La rana puede saltar lejos." }, cognate: "poder" },
    ],
    scaffolds: {
      tier1: { en: "A ___ lives in ___. It can ___ to stay safe or find food.", es: "Un ___ vive en ___. Puede ___ para estar seguro." },
      tier2: { en: "Share: (1) animal name + where it lives, (2) one thing it can do.", es: "Comparte: dónde vive y qué puede hacer." },
      tier3: { en: "Record your two-sentence animal guide!", es: "¡Graba tu guía de dos oraciones!" },
    },
    rubric: {
      contentConcepts: [
        { id: "habitat", label: { en: "Animal & home", es: "Animal y hogar" }, keywords: ["lives", "pond", "water", "ocean", "forest", "tree", "land", "habitat", "frog", "turtle", "bird", "fish", "dog", "cat", "bear"], hint: { en: "Tell where your animal lives!", es: "¡Di dónde vive tu animal!" } },
        { id: "action", label: { en: "What it does", es: "Qué hace" }, keywords: ["can", "jump", "swim", "fly", "shell", "safe", "eat", "run", "climb", "catch"], hint: { en: "Tell one thing your animal can do!", es: "¡Di algo que puede hacer!" } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g1-inform", label: { en: "Informational verbs (lives / can)", es: "Verbos informativos" }, markers: ["lives", "can", "uses", "has", "because"], modelCue: { en: "Use 'lives in' and 'can' to share your facts.", es: "Usa 'lives in' y 'can'." } }],
    },
    transferTask: {
      prompt: { en: "Tell one fact about where a fish lives and how it moves!", es: "¡Di un dato sobre dónde vive un pez y cómo se mueve!" },
      expectedKeywords: ["fish", "water", "ocean", "swim", "fins", "lives"],
    },
  }),

  makeEarlyMission({
    id: "d1-lost-kite",
    system: "director",
    gradeBand: "1",
    widaCluster: "Grade 1",
    widaStandard: "ELD-LA.1.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Direct a 3-scene story using sequence words and 'but' or 'so'.",
    title: { en: "The Windy Kite Adventure", es: "La Aventura de la Cometa" },
    intro: { en: "Direct three scenes about a kite flying high in the park! Use First, But, and Finally to complete your movie.", es: "Dirige tres escenas sobre una cometa en el parque usando First, But y Finally." },
    purpose: { en: "Direct opening, windy problem, and teamwork ending.", es: "Dirige inicio, problema con el viento y final en equipo." },
    contentObjective: { en: "Sequence beginning, problem, and resolution in a story.", es: "Ordenar inicio, problema y solución." },
    languageObjective: { en: "Use First, Next/But, and Finally/So.", es: "Usar First, But y Finally." },
    settings: ["Windy Hill", "Sunny Park", "Sandy Beach"],
    moods: ["bright", "sunset", "stormy"],
    twrFocus: { en: "Story Move: Use BUT for the problem and SO for the ending!", es: "Usa BUT para el problema y SO para el final." },
    starterBeats: ["First, Mia flew her red kite on the hill.", "Next, the wind blew hard, but...", "Finally, her friend helped so..."],
    vocabulary: [
      { word: "wind", aliases: ["windy", "blew", "gust"], def: { en: "Moving air that lifts kites.", es: "Aire en movimiento que eleva cometas." }, example: { en: "The wind blew the kite high.", es: "El viento elevó la cometa." }, cognate: "viento" },
      { word: "stuck", aliases: ["tree", "branch", "caught", "problem"], def: { en: "Caught in one spot and unable to move.", es: "Atrapado en un lugar." }, example: { en: "The kite got stuck in a branch.", es: "La cometa se atascó en una rama." }, cognate: "atascado" },
      { word: "helped", aliases: ["friend", "team", "caught", "saved", "happy"], def: { en: "Worked together to fix a problem.", es: "Trabajaron juntos." }, example: { en: "Her friend helped catch the string.", es: "Su amigo ayudó a atrapar el hilo." }, cognate: "ayudó" },
    ],
    scaffolds: {
      tier1: { en: "First, Mia flew ___. Next, ___ but ___. Finally, ___ so ___.", es: "Primero Mia voló ___. Luego ___ pero ___. Finalmente ___ así que ___." },
      tier2: { en: "Tell what happened in all 3 beats using 'but' and 'so'.", es: "Cuenta las 3 escenas usando 'but' y 'so'." },
      tier3: { en: "Direct your complete kite adventure!", es: "¡Dirige tu aventura completa!" },
    },
    rubric: {
      contentConcepts: [
        { id: "problem", label: { en: "Windy problem", es: "Problema con el viento" }, keywords: ["wind", "blew", "stuck", "tree", "fell", "lost", "string", "kite"], hint: { en: "Show what went wrong with the kite in Beat 2.", es: "Muestra qué pasó con la cometa en la escena 2." } },
        { id: "ending", label: { en: "Helpful ending", es: "Final feliz" }, keywords: ["help", "helped", "caught", "found", "safe", "flew", "happy", "again", "friend"], hint: { en: "Show how they solved it in Beat 3.", es: "Muestra cómo lo resolvieron en la escena 3." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g1-bbs", label: { en: "But / So connector", es: "Conector But / So" }, markers: ["but", "so", "because", "finally"], modelCue: { en: "Use 'but' or 'so' to connect your scenes.", es: "Usa 'but' o 'so'." } }],
    },
    transferTask: {
      prompt: { en: "Finish this mini-story with 'so': 'The dog dropped his ball in a puddle, so...'", es: "Termina con 'so': 'The dog dropped his ball in a puddle, so...'" },
      expectedKeywords: ["so", "washed", "cleaned", "got", "found", "ball", "dry"],
    },
  }),

  makeEarlyMission({
    id: "c1-playground-pick",
    system: "council",
    gradeBand: "1",
    widaCluster: "Grade 1",
    widaStandard: "ELD-SS.1.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "State an opinion for a school playground addition with a reason.",
    title: { en: "New Playground Helper Vote", es: "Votación del Nuevo Patio" },
    intro: { en: "Our school can add one new thing to the playground! Pick your favorite, tell why it helps kids, and answer a new question.", es: "¡Nuestra escuela puede agregar algo nuevo al patio! Elige tu favorito y explica cómo ayuda." },
    purpose: { en: "Give a clear choice and reason that helps classmates.", es: "Da una elección clara y una razón que ayude a todos." },
    contentObjective: { en: "Consider fairness and safety when choosing for a group.", es: "Pensar en la equidad y seguridad del grupo." },
    languageObjective: { en: "Use 'I think we should pick ___ because ___.'", es: "Usar 'I think we should pick ___ because ___.'" },
    options: [
      { id: "swings", labelEn: "Inclusive Swings", labelEs: "Columpios inclusivos", detailEn: "Has a big seat so every child can swing safely.", detailEs: "Asiento grande para que todos puedan columpiarse." },
      { id: "shade", labelEn: "Shady Chalk Wall", labelEs: "Muro de tiza con sombra", detailEn: "A cool spot to draw pictures with friends.", detailEs: "Lugar fresco para dibujar con amigos." },
    ],
    stakeholders: [
      { name: "Nurse Rosa", concernEn: "Wants kids to stay safe and cool at recess.", concernEs: "Quiere que los niños estén seguros y frescos.", keywords: ["safe", "cool", "shade", "everyone", "draw", "swing"] },
    ],
    twistEvidence: { en: "NEW FACT: It gets very sunny at noon! Tell how kids can stay cool using your choice.", es: "NUEVO DATO: ¡Hace mucho sol al mediodía! Di cómo pueden mantenerse frescos." },
    twistKeywords: ["cool", "shade", "water", "tree", "hat", "rest", "safe"],
    vocabulary: [
      { word: "safe", aliases: ["careful"], def: { en: "Not likely to get hurt.", es: "Sin peligro de lastimarse." }, example: { en: "The swings are safe for everyone.", es: "Los columpios son seguros." }, cognate: "seguro" },
      { word: "shade", aliases: ["cool", "sun"], def: { en: "A cool place out of the hot sun.", es: "Un lugar fresco fuera del sol." }, example: { en: "The chalk wall gives shade.", es: "El muro da sombra." }, cognate: "sombra" },
      { word: "everyone", aliases: ["all", "friends", "kids"], def: { en: "Every single classmate.", es: "Todos los compañeros." }, example: { en: "Everyone can play together.", es: "Todos pueden jugar juntos." }, cognate: "todos" },
    ],
    scaffolds: {
      tier1: { en: "I think we should pick ___ because ___. To stay cool in the sun, we can ___.", es: "Creo que debemos elegir ___ porque ___. Para estar frescos, podemos ___." },
      tier2: { en: "Name your choice, give a reason with 'because', and mention staying cool.", es: "Nombra tu elección, usa 'because' y menciona el sol." },
      tier3: { en: "Tell the council your playground choice and why!", es: "¡Cuenta tu elección y por qué!" },
    },
    rubric: {
      contentConcepts: [
        { id: "pick", label: { en: "Clear choice", es: "Elección clara" }, keywords: ["swing", "swings", "chalk", "wall", "shade", "pick", "choose"], hint: { en: "Pick either Swings or the Shady Chalk Wall.", es: "Elige columpios o muro de tiza." } },
        { id: "benefit", label: { en: "Helps kids stay safe/cool", es: "Ayuda a estar seguros o frescos" }, keywords: ["safe", "cool", "shade", "everyone", "friends", "play", "draw", "water", "sun"], hint: { en: "Explain how your choice helps everyone or keeps kids cool.", es: "Explica cómo ayuda a todos." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g1-op", label: { en: "Opinion + because", es: "Opinión y because" }, markers: ["because", "think", "should", "pick"], modelCue: { en: "Use 'I think we should...' and 'because'.", es: "Usa 'I think...' y 'because'." } }],
    },
    transferTask: {
      prompt: { en: "Should our class visit the zoo or the aquarium? State your choice and one reason using 'because'.", es: "¿Visitamos el zoológico o el acuario? Da tu elección y una razón con 'because'." },
      expectedKeywords: ["zoo", "aquarium", "because", "animals", "fish", "learn"],
    },
  }),

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // GRADES 2–3 (2-3) — Hands-on investigations, cause & effect, evidence, multi-step stories
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  makeEarlyMission({
    id: "w23-reef-rescue",
    system: "worlds",
    gradeBand: "2-3",
    widaCluster: "Grades 2–3",
    widaStandard: "ELD-SC.2-3.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Inform a team of two concrete steps to monitor and protect an ocean habitat.",
    title: { en: "Coral Reef Helper Station", es: "Estación de Ayuda al Arrecife" },
    intro: { en: "The ocean water near the reef is getting warm! Inspect the clues and tell Dr. Lin two steps to check the water and keep the coral safe.", es: "¡El agua cerca del arrecife se calienta! Explora las pistas y dile a la Dra. Lin dos pasos para cuidarlo." },
    purpose: { en: "Tell Dr. Lin to use the temperature sensor and protect the reef from boat anchors.", es: "Dile a la Dra. Lin que use el sensor y proteja el arrecife de los barcos." },
    contentObjective: { en: "Connect ocean temperature tools to animal habitat care.", es: "Conectar herramientas de medición con el cuidado del hábitat." },
    languageObjective: { en: "Inform using First, Next, and science vocabulary (sensor, warm, protect).", es: "Informar usando First, Next y vocabulario científico." },
    sceneId: "ocean",
    character: { name: "Dr. Lin", roleEn: "Ocean Scientist", roleEs: "Científica marina", accent: "#0d7a74" },
    hotspots: [
      { id: "buoy", labelEn: "Water Sensor", labelEs: "Sensor de agua", clueEn: "Measures if the ocean water is too warm for coral.", clueEs: "Mide si el agua está demasiado caliente." },
      { id: "boats", labelEn: "Safe Reef Zone", labelEs: "Zona segura", clueEn: "Keeps boat anchors away so coral can stay healthy.", clueEs: "Mantiene lejos las anclas de los barcos." },
    ],
    vocabulary: [
      { word: "sensor", aliases: ["tool", "measure", "temperature"], def: { en: "A tool that checks water temperature.", es: "Herramienta que revisa la temperatura del agua." }, example: { en: "First, put the sensor in the water.", es: "Primero pon el sensor en el agua." }, cognate: "sensor" },
      { word: "protect", aliases: ["safe", "zone", "boats"], def: { en: "To keep living things safe from harm.", es: "Mantener seguros a los seres vivos." }, example: { en: "Next, protect the reef from boats.", es: "Luego protege el arrecife." }, cognate: "proteger" },
      { word: "coral", aliases: ["reef", "habitat"], def: { en: "Living ocean animals that build colorful reefs.", es: "Animales marinos que forman arrecifes." }, example: { en: "Warm water hurts the coral.", es: "El agua caliente daña el coral." }, cognate: "coral" },
    ],
    scaffolds: {
      tier1: { en: "First, put the ___ in the water to check if it is ___. Next, ___ the coral from ___.", es: "Primero pon el ___ para ver si está ___. Luego ___ el coral de ___." },
      tier2: { en: "Give two steps: (1) check water heat with sensor, (2) keep boats away to protect coral.", es: "Da dos pasos: sensor y proteger de barcos." },
      tier3: { en: "Write your two-step ocean rescue report for Dr. Lin.", es: "Escribe tu informe de dos pasos para la Dra. Lin." },
    },
    rubric: {
      contentConcepts: [
        { id: "sensor", label: { en: "Use temperature sensor", es: "Usar sensor de temperatura" }, keywords: ["sensor", "temperature", "warm", "heat", "check", "measure"], hint: { en: "Tell Dr. Lin to use the temperature sensor.", es: "Dile que use el sensor de temperatura." } },
        { id: "protect", label: { en: "Protect coral from boats", es: "Proteger coral de barcos" }, keywords: ["protect", "safe", "boat", "boats", "anchor", "zone"], hint: { en: "Tell Dr. Lin how to keep boats away from the coral.", es: "Dile cómo alejar los barcos." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g23-seq", label: { en: "Sequence words (first / next)", es: "Palabras de secuencia" }, markers: ["first", "next", "then", "also"], modelCue: { en: "Use 'First' and 'Next' to order your two steps.", es: "Usa 'First' y 'Next'." } }],
    },
    transferTask: {
      prompt: { en: "A neighborhood creek has plastic bottles in it. Tell a helper two steps using First and Next to clean and protect it.", es: "Un arroyo tiene botellas plásticas. Di dos pasos usando First y Next para limpiarlo y protegerlo." },
      expectedKeywords: ["first", "next", "clean", "trash", "protect", "water"],
    },
  }),

  makeEarlyMission({
    id: "s23-shade-playground",
    system: "simulations",
    gradeBand: "2-3",
    widaCluster: "Grades 2–3",
    widaStandard: "ELD-SC.2-3.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Test shade and surface color and explain how both cooled the playground.",
    title: { en: "Cool Down the Recess Blacktop", es: "Enfría el Patio de Recreo" },
    intro: { en: "The playground is too hot at 110°F! Slide shade trees and light paint until it reaches 88°F or cooler, then explain what worked.", es: "¡El patio está a 110°F! Sube la sombra y la pintura clara hasta 88°F o menos y explica qué funcionó." },
    purpose: { en: "Lower the surface temperature and explain why shade and light colors cool it down.", es: "Baja la temperatura y explica por qué la sombra y los colores claros ayudan." },
    contentObjective: { en: "Observe that shade blocks sun and lighter surfaces stay cooler than dark ones.", es: "Observar que la sombra y los colores claros enfrían." },
    languageObjective: { en: "Use comparative words (cooler, lower) and 'because'.", es: "Usar palabras comparativas y 'because'." },
    modelId: "playground-shade",
    controls: [
      { id: "shade", labelEn: "Tree Shade (%)", labelEs: "Sombra de árboles (%)", min: 0, max: 100, step: 10, defaultVal: 10 },
      { id: "reflect", labelEn: "Light Surface (%)", labelEs: "Superficie clara (%)", min: 0, max: 100, step: 10, defaultVal: 10 },
    ],
    predictionPrompt: { en: "Will adding shade make the temperature go up or down?", es: "¿Agregar sombra subirá o bajará la temperatura?" },
    vocabulary: [
      { word: "shade", aliases: ["tree", "trees", "canopy"], def: { en: "A cool spot blocked from direct sun.", es: "Lugar fresco sin sol directo." }, example: { en: "Shade blocks the hot sun.", es: "La sombra bloquea el sol." }, cognate: "sombra" },
      { word: "cooler", aliases: ["lower", "dropped", "88", "safe"], def: { en: "Less hot and more comfortable.", es: "Menos caliente y más cómodo." }, example: { en: "The ground got cooler.", es: "El suelo se puso más fresco." }, cognate: "más fresco" },
      { word: "light", aliases: ["lighter", "reflect", "paint"], def: { en: "Bright color that does not soak up as much heat.", es: "Color claro que absorbe menos calor." }, example: { en: "Light paint reflects sunlight.", es: "La pintura clara refleja el sol." }, cognate: "claro" },
    ],
    scaffolds: {
      tier1: { en: "When I added ___ and ___, the playground got cooler because ___.", es: "Cuando agregué ___ y ___, el patio se enfrió porque ___." },
      tier2: { en: "Mention shade, light surface, and why the temperature dropped.", es: "Menciona sombra, superficie clara y por qué bajó." },
      tier3: { en: "Explain how your changes cooled the playground!", es: "¡Explica cómo enfriaste el patio!" },
    },
    rubric: {
      contentConcepts: [
        { id: "shade", label: { en: "Shade blocks sun", es: "La sombra bloquea el sol" }, keywords: ["shade", "tree", "trees", "block", "canopy"], hint: { en: "Explain how shade helped cool the ground.", es: "Explica cómo ayudó la sombra." } },
        { id: "light", label: { en: "Light surface / temperature drop", es: "Superficie clara o menor temperatura" }, keywords: ["light", "lighter", "reflect", "paint", "cooler", "lower", "88", "dropped"], hint: { en: "Mention the light surface or the cooler temperature.", es: "Menciona la superficie clara o la temperatura más baja." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g23-comp", label: { en: "Comparative + causal words", es: "Comparativos y causa" }, markers: ["cooler", "lower", "because", "when", "dropped"], modelCue: { en: "Use 'cooler' and 'because' to explain your result.", es: "Usa 'cooler' y 'because'." } }],
    },
    transferTask: {
      prompt: { en: "On a hot sunny day, would you wear a white T-shirt or a black T-shirt outside? Explain why!", es: "En un día soleado, ¿usarías camiseta blanca o negra? ¡Explica por qué!" },
      expectedKeywords: ["white", "light", "cooler", "reflect", "because", "sun"],
    },
  }),

  makeEarlyMission({
    id: "e23-bridge-helper",
    system: "encounters",
    gradeBand: "2-3",
    widaCluster: "Grades 2–3",
    widaStandard: "ELD-SI.K-3.Explain.Expressive",
    keyLanguageUse: "Explain",
    languageExpectation: "Clarify a building step when a partner misunderstands.",
    title: { en: "Fix Sam's Paper Bridge", es: "Arregla el Puente de Papel de Sam" },
    intro: { en: "Sam thinks one flat piece of paper will hold toy cars! Clarify how to fold the paper so the bridge becomes strong.", es: "¡Sam cree que una hoja plana sostendrá carros de juguete! Aclara cómo doblar el papel." },
    purpose: { en: "Politely clarify that Sam should fold the paper and explain why.", es: "Aclara con amabilidad que debe doblar el papel y por qué." },
    contentObjective: { en: "Connect folded shapes to structural strength.", es: "Conectar dobleces con resistencia." },
    languageObjective: { en: "Use polite repair phrases ('Actually, we should...', 'because').", es: "Usar frases amables de aclaración." },
    character: {
      name: "Sam",
      roleEn: "Build Partner",
      roleEs: "Compañero",
      accent: "#e8a838",
      openingEn: "I put one flat sheet of paper between the two chairs! Ready to test the toy cars?",
      openingEs: "¡Puse una hoja plana entre las dos sillas! ¿Listos para probar los carros?",
      followUpEn: "Oh! Folding it like a fan sounds smart—why does folding help?",
      followUpEs: "¡Ah! Doblarlo como abanico suena bien, ¿por qué ayuda?",
      resolvedEn: "Awesome! I folded the bridge and it held three toy cars! Thanks for explaining!",
      resolvedEs: "¡Genial! ¡Doblé el puente y sostuvo tres carros! ¡Gracias!",
    },
    vocabulary: [
      { word: "fold", aliases: ["folded", "fan", "accordion", "triangle"], def: { en: "To bend paper back and forth.", es: "Doblar papel de un lado a otro." }, example: { en: "Fold the paper like a fan.", es: "Dobla el papel como un abanico." }, cognate: "doblar" },
      { word: "stronger", aliases: ["strong", "hold", "weight", "support"], def: { en: "Able to hold more weight without bending.", es: "Capaz de sostener más peso." }, example: { en: "Folds make the bridge stronger.", es: "Los dobleces lo hacen más fuerte." }, cognate: "más fuerte" },
      { word: "actually", aliases: ["wait", "meant", "clarify", "instead"], def: { en: "A polite word to fix a mix-up.", es: "Palabra amable para corregir un malentendido." }, example: { en: "Actually, let's fold the paper first.", es: "En realidad, doblemos el papel primero." }, cognate: "en realidad" },
    ],
    scaffolds: {
      tier1: { en: "Actually, we should ___ the paper instead of flat paper because ___.", es: "En realidad, debemos ___ el papel en vez de dejarlo plano porque ___." },
      tier2: { en: "Tell Sam politely to fold the paper and explain that it holds more weight.", es: "Dile a Sam que doble el papel y por qué sostiene más peso." },
      tier3: { en: "Clarify your bridge plan for Sam!", es: "¡Aclara el plan del puente para Sam!" },
    },
    rubric: {
      contentConcepts: [
        { id: "fold", label: { en: "Fold the paper", es: "Doblar el papel" }, keywords: ["fold", "folded", "fan", "accordion", "triangle", "bend"], hint: { en: "Tell Sam to fold the paper.", es: "Dile a Sam que doble el papel." } },
        { id: "strong", label: { en: "Makes it stronger", es: "Lo hace más fuerte" }, keywords: ["strong", "stronger", "hold", "weight", "cars", "support"], hint: { en: "Explain that folding makes it stronger.", es: "Explica que lo hace más fuerte." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g23-repair", label: { en: "Polite clarification + because", es: "Aclaración amable + because" }, markers: ["actually", "wait", "instead", "meant", "because"], modelCue: { en: "Start with 'Actually' or 'Wait' and use 'because'.", es: "Empieza con 'Actually' o 'Wait' y usa 'because'." } }],
    },
    transferTask: {
      prompt: { en: "Your friend forgot to put glue on both sides of a craft bookmark. Politely clarify what to do!", es: "Tu amigo olvidó poner pegamento en ambos lados. ¡Aclara con amabilidad qué hacer!" },
      expectedKeywords: ["actually", "wait", "both", "glue", "stick", "because"],
    },
  }),

  makeEarlyMission({
    id: "v23-school-guide",
    system: "voice",
    gradeBand: "2-3",
    widaCluster: "Grades 2–3",
    widaStandard: "ELD-LA.2-3.Inform.Expressive",
    keyLanguageUse: "Inform",
    languageExpectation: "Record a clear spoken tour of a school spot with two helpful details.",
    title: { en: "School Tour Audio Guide", es: "Guía de Audio Escolar" },
    intro: { en: "Listen to two student tour guides. Record your own voice welcoming a new student to your favorite spot at school!", es: "Escucha dos guías escolares. ¡Graba tu voz dando la bienvenida a un lugar favorito de la escuela!" },
    purpose: { en: "Welcome a listener, name a place, and share two details.", es: "Da la bienvenida, nombra el lugar y comparte dos detalles." },
    contentObjective: { en: "Organize an oral welcome with topic and two details.", es: "Organizar una bienvenida oral con tema y detalles." },
    languageObjective: { en: "Use 'Welcome to...', 'First', and 'Also'.", es: "Usar 'Welcome to...', 'First' y 'Also'." },
    models: [
      { labelEn: "Model A", labelEs: "Modelo A", text: "Welcome to our library! First, you can pick picture books or chapter books. Also, there is a cozy rug for reading." },
      { labelEn: "Model B", labelEs: "Modelo B", text: "Welcome to the art room! First, we paint and build models here. I love it because everyone shares creative ideas." },
    ],
    vocabulary: [
      { word: "welcome", aliases: ["hi", "hello"], def: { en: "A warm greeting for a visitor.", es: "Un saludo cálido." }, example: { en: "Welcome to our school!", es: "¡Bienvenidos a nuestra escuela!" }, cognate: "bienvenida" },
      { word: "first", aliases: ["also", "next"], def: { en: "A helper word that organizes your ideas.", es: "Palabra que ordena tus ideas." }, example: { en: "First, you can choose a book.", es: "Primero puedes elegir un libro." }, cognate: "primero" },
      { word: "favorite", aliases: ["love", "like", "special", "because"], def: { en: "The one you enjoy most.", es: "El que más te gusta." }, example: { en: "This is my favorite room because it is bright.", es: "Es mi salón favorito porque es luminoso." }, cognate: "favorito" },
    ],
    scaffolds: {
      tier1: { en: "Welcome to ___! First, you can ___. Also, ___ because ___.", es: "¡Bienvenidos a ___! Primero puedes ___. También ___ porque ___." },
      tier2: { en: "Include: greeting + place name + two details.", es: "Incluye saludo + lugar + dos detalles." },
      tier3: { en: "Record your welcoming school tour!", es: "¡Graba tu recorrido escolar!" },
    },
    rubric: {
      contentConcepts: [
        { id: "place", label: { en: "Names the spot", es: "Nombra el lugar" }, keywords: ["welcome", "library", "art", "gym", "park", "room", "school", "playground", "garden"], hint: { en: "Name the school spot at the start!", es: "¡Nombra el lugar al principio!" } },
        { id: "details", label: { en: "Shares helpful detail/reason", es: "Comparte detalle o razón" }, keywords: ["can", "read", "play", "paint", "learn", "books", "friends", "because", "love", "like"], hint: { en: "Tell what students do there or why you like it.", es: "Di qué hacen los estudiantes allí." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g23-guide", label: { en: "Guide words (welcome / first / also)", es: "Palabras guía" }, markers: ["welcome", "first", "also", "next", "because"], modelCue: { en: "Use 'Welcome', 'First', or 'Also'.", es: "Usa 'Welcome', 'First' o 'Also'." } }],
    },
    transferTask: {
      prompt: { en: "Welcome a visitor to your classroom and tell one rule that helps everyone learn.", es: "Da la bienvenida a tu salón y cuenta una regla que ayuda a todos." },
      expectedKeywords: ["welcome", "class", "listen", "help", "kind", "because"],
    },
  }),

  makeEarlyMission({
    id: "d23-garden-mystery",
    system: "director",
    gradeBand: "2-3",
    widaCluster: "Grades 2–3",
    widaStandard: "ELD-LA.2-3.Narrate.Expressive",
    keyLanguageUse: "Narrate",
    languageExpectation: "Direct a 3-scene mystery story using Because, But, and So.",
    title: { en: "The Case of the Missing Strawberries", es: "El Caso de las Fresas Perdidas" },
    intro: { en: "Someone nibbled the class garden strawberries! Direct three scenes and use Because / But / So to solve the mystery.", es: "¡Alguien mordisqueó las fresas del jardín! Dirige tres escenas usando Because / But / So." },
    purpose: { en: "Tell a 3-beat mystery with a clue and a friendly ending.", es: "Cuenta un misterio en 3 escenas con pista y final amigable." },
    contentObjective: { en: "Connect clues to a logical story resolution.", es: "Conectar pistas con la resolución del cuento." },
    languageObjective: { en: "Expand story beats using Because, But, and So.", es: "Ampliar escenas usando Because, But y So." },
    settings: ["School Garden", "Backyard Fence", "Sunny Greenhouse"],
    moods: ["bright", "sunset", "stormy"],
    twrFocus: { en: "TWR Move: Expand your scenes with BECAUSE, BUT, and SO!", es: "Amplía tus escenas con BECAUSE, BUT y SO." },
    starterBeats: ["First, our class noticed red footprints near the strawberries.", "Next, we looked closely, but...", "Finally, we saw a tiny bunny so..."],
    vocabulary: [
      { word: "clue", aliases: ["footprint", "tracks", "noticed"], def: { en: "A hint that helps solve a mystery.", es: "Una pista que ayuda a resolver un misterio." }, example: { en: "Tiny footprints were our first clue.", es: "Las huellas fueron nuestra primera pista." }, cognate: "pista" },
      { word: "bunny", aliases: ["rabbit", "squirrel", "bird"], def: { en: "A furry garden visitor.", es: "Un visitante peludo del jardín." }, example: { en: "A hungry bunny visited the garden.", es: "Un conejo hambriento visitó el jardín." }, cognate: "conejo" },
      { word: "fence", aliases: ["net", "share", "safe", "solved"], def: { en: "A gentle barrier that protects plants.", es: "Una cerca que protege las plantas." }, example: { en: "We added a small fence so the berries stayed safe.", es: "Pusimos una cerca pequeña." }, cognate: "cerca" },
    ],
    scaffolds: {
      tier1: { en: "First, we saw ___. Next, we searched, but ___. Finally, we found ___ so we ___.", es: "Primero vimos ___. Luego buscamos, pero ___. Finalmente encontramos ___ así que ___." },
      tier2: { en: "Include the clue, the surprise visitor, and how the class solved it with because/but/so.", es: "Incluye la pista, el visitante y cómo lo resolvieron." },
      tier3: { en: "Direct your complete 3-beat garden mystery!", es: "¡Dirige tu misterio completo de 3 escenas!" },
    },
    rubric: {
      contentConcepts: [
        { id: "clue", label: { en: "Mystery clue", es: "Pista del misterio" }, keywords: ["clue", "footprint", "tracks", "strawberr", "noticed", "looked", "missing"], hint: { en: "Include the clue the class noticed.", es: "Incluye la pista que notó la clase." } },
        { id: "solve", label: { en: "Friendly solution", es: "Solución amigable" }, keywords: ["bunny", "rabbit", "squirrel", "bird", "fence", "share", "safe", "solved", "found"], hint: { en: "Tell who took the berries and how the class solved it.", es: "Cuenta quién fue y cómo lo resolvieron." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g23-bbs", label: { en: "Because / But / So", es: "Because / But / So" }, markers: ["because", "but", "so"], modelCue: { en: "Use 'because', 'but', or 'so' in your story.", es: "Usa 'because', 'but' o 'so'." } }],
    },
    transferTask: {
      prompt: { en: "Write two sentences using 'but' and 'so' about a cat that hid a teacher's chalk.", es: "Escribe dos oraciones usando 'but' y 'so' sobre un gato que escondió una tiza." },
      expectedKeywords: ["cat", "but", "so", "found", "chalk"],
    },
  }),

  makeEarlyMission({
    id: "c23-library-corner",
    system: "council",
    gradeBand: "2-3",
    widaCluster: "Grades 2–3",
    widaStandard: "ELD-SS.2-3.Argue.Expressive",
    keyLanguageUse: "Argue",
    languageExpectation: "Recommend a school community choice with evidence and revise for a new need.",
    title: { en: "Neighborhood Park Council", es: "Consejo del Parque Comunitario" },
    intro: { en: "Neighbors are deciding how to use a sunny park corner! Choose a plan, give evidence for why it helps, and adjust when rain puddles appear.", es: "¡Los vecinos deciden qué hacer en una esquina del parque! Elige un plan, da evidencia y ajústalo si llueve." },
    purpose: { en: "Recommend a park plan with a reason and adapt for rain.", es: "Recomienda un plan con una razón y ajústalo para la lluvia." },
    contentObjective: { en: "Weigh community needs and adjust a plan after new facts.", es: "Evaluar necesidades comunitarias y ajustar un plan." },
    languageObjective: { en: "Use 'I recommend...', 'because', and 'also'.", es: "Usar 'I recommend...', 'because' y 'also'." },
    options: [
      { id: "park", labelEn: "Shaded Benches & Trees", labelEs: "Bancos con sombra y árboles", detailEn: "Gives grandparents and kids a cool place to rest.", detailEs: "Lugar fresco para descansar." },
      { id: "garden", labelEn: "Butterfly & Flower Garden", labelEs: "Jardín de flores y mariposas", detailEn: "Helps bees and butterflies while teaching kids about plants.", detailEs: "Ayuda a abejas y mariposas." },
    ],
    stakeholders: [
      { name: "Grandpa Luis", concernEn: "Needs a shady bench to rest after walking.", concernEs: "Necesita un banco con sombra.", keywords: ["shade", "bench", "rest", "tree", "cool", "sit"] },
      { name: "Science Club", concernEn: "Wants flowers for butterflies and bees.", concernEs: "Quiere flores para mariposas y abejas.", keywords: ["flower", "butterfly", "butterflies", "bee", "garden", "plants"] },
    ],
    twistEvidence: { en: "NEW FACT: Heavy rain makes muddy puddles in the middle! Tell how to keep shoes dry (stepping stones or raised paths).", es: "NUEVO DATO: ¡La lluvia hace charcos de lodo! Di cómo mantener los zapatos secos." },
    twistKeywords: ["stone", "path", "raised", "dry", "rain", "drain", "puddle"],
    vocabulary: [
      { word: "recommend", aliases: ["pick", "choose", "plan"], def: { en: "To suggest the best idea.", es: "Sugerir la mejor idea." }, example: { en: "I recommend adding shady benches.", es: "Recomiendo agregar bancos con sombra." }, cognate: "recomendar" },
      { word: "neighbors", aliases: ["community", "everyone", "grandpa", "kids"], def: { en: "People who live nearby.", es: "Personas que viven cerca." }, example: { en: "Neighbors can rest and talk.", es: "Los vecinos pueden descansar." }, cognate: "vecinos" },
      { word: "path", aliases: ["stones", "dry", "rain", "raised"], def: { en: "A dry walkway.", es: "Un camino seco." }, example: { en: "Stepping stones keep feet dry.", es: "Las piedras mantienen los pies secos." }, cognate: "camino" },
    ],
    scaffolds: {
      tier1: { en: "I recommend ___ because ___. To keep shoes dry in the rain, we can add ___.", es: "Recomiendo ___ porque ___. Para la lluvia, podemos agregar ___." },
      tier2: { en: "State your choice, explain who it helps, and add a dry path for rain.", es: "Di tu elección, a quién ayuda y el camino seco." },
      tier3: { en: "Share your council recommendation with evidence!", es: "¡Comparte tu recomendación con evidencia!" },
    },
    rubric: {
      contentConcepts: [
        { id: "choice", label: { en: "Park choice", es: "Elección del parque" }, keywords: ["bench", "tree", "shade", "garden", "flower", "butterfly", "recommend", "both"], hint: { en: "Name which park plan (or both!) you recommend.", es: "Nombra tu plan del parque." } },
        { id: "reason", label: { en: "Neighbor need or rain fix", es: "Necesidad o solución para lluvia" }, keywords: ["rest", "cool", "bee", "butterfly", "neighbors", "rain", "path", "stone", "dry", "everyone"], hint: { en: "Explain how it helps neighbors or solves the muddy rain puddles.", es: "Explica cómo ayuda a los vecinos o resuelve los charcos." } },
      ],
      misconceptions: [],
      languageFeatures: [{ id: "g23-arg", label: { en: "Recommendation + because", es: "Recomendación + because" }, markers: ["recommend", "because", "also", "so"], modelCue: { en: "Use 'I recommend...' and 'because'.", es: "Usa 'I recommend...' y 'because'." } }],
    },
    transferTask: {
      prompt: { en: "Your school can plant either shade trees or berry bushes by the track. Recommend one and give a reason!", es: "Tu escuela puede plantar árboles de sombra o arbustos junto a la pista. Recomienda uno y da una razón." },
      expectedKeywords: ["recommend", "tree", "shade", "berry", "because", "cool"],
    },
  }),
];
