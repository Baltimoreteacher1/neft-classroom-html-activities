// Original practice content. Each exhibit asks learners to try before receiving feedback.
// Design basis: Kang, Gollan & Pashler (2013), doi:10.3758/s13423-013-0450-z.
// That L2 vocabulary study motivates the retrieval-and-feedback routine; it does not
// establish learning gains or assessment validity for these museum activities.
export const MUSEUM_EXHIBITS = [
  {
    id: "clue", title: "The clue gallery", esTitle: "La galería de pistas",
    skill: "Read and infer", esSkill: "Lee y deduce",
    description: "Look closely. Read the clues. Choose what the evidence supports.",
    esDescription: "Observa con atención. Lee las pistas. Elige lo que apoya la evidencia.",
    color: "#1FA6A2", icon: "search",
  },
  {
    id: "sentence", title: "The sentence workshop", esTitle: "El taller de oraciones",
    skill: "Build and explain", esSkill: "Construye y explica",
    description: "Arrange words and ideas to build a sentence that makes sense.",
    esDescription: "Ordena palabras e ideas para construir una oración con sentido.",
    color: "#F2C15B", icon: "pencil",
  },
  {
    id: "listening", title: "Harbor radio", esTitle: "Radio del puerto",
    skill: "Listen for details", esSkill: "Escucha los detalles",
    description: "Tune in to short messages. Work out where to go and what to do.",
    esDescription: "Escucha mensajes cortos. Descubre adónde ir y qué hacer.",
    color: "#17324D", icon: "headphones",
  },
  {
    id: "words", title: "The word machine", esTitle: "La máquina de palabras",
    skill: "Explore word parts", esSkill: "Explora partes de palabras",
    description: "Take words apart and discover how a small part changes their meaning.",
    esDescription: "Separa las palabras y descubre cómo una parte pequeña cambia su significado.",
    color: "#1FA6A2", icon: "sparkles",
  },
];

const options = (pairs) => pairs.map(([text, esText]) => ({ text, esText }));
const clue = (id, title, esTitle, scene, text, esText, question, esQuestion, choices, answer, feedback, esFeedback, hint, esHint) =>
  ({ id, title, esTitle, scene, text, esText, question, esQuestion, options: options(choices), answer, feedback, esFeedback, hint, esHint });
const sentence = (id, prompt, esPrompt, chunks, order, explanation, esExplanation, hint, esHint) =>
  ({ id, prompt, esPrompt, chunks, order, explanation, esExplanation, hint, esHint });
const listening = (id, direction, esDirection, choices, answer, feedback, esFeedback, hint, esHint) =>
  ({ id, direction, esDirection, options: options(choices), answer, feedback, esFeedback, hint, esHint });
const word = (id, prefix, root, suffix, wordText, meaning, esMeaning, question, esQuestion, choices, answer, feedback, esFeedback, hint, esHint) =>
  ({ id, prefix, root, suffix, word: wordText, meaning, esMeaning, question, esQuestion, options: options(choices), answer, feedback, esFeedback, hint, esHint });

const EARLY = {
  clue: [
    clue("early-wet", "Wet footprints", "Huellas mojadas", "clue-early-wet",
      "A child closes a wet umbrella. Water drips from the child's coat.", "Una niña cierra un paraguas mojado. Cae agua de su abrigo.",
      "What was the weather probably like outside?", "¿Cómo estaba probablemente el tiempo afuera?",
      [["Rainy", "Lluvioso"], ["Snowy", "Nevado"], ["Dry and sunny", "Seco y soleado"]], 0,
      "The wet umbrella and dripping coat are clues that it was raining.", "El paraguas mojado y el abrigo que gotea son pistas de que estaba lloviendo.",
      "What does an umbrella help keep off your head?", "¿Qué evita que caiga sobre tu cabeza un paraguas?"),
    clue("early-sprout", "A new leaf", "Una hoja nueva", "clue-early-sprout",
      "Yesterday, a seed was in the soil. Today, a little green leaf is above the soil.", "Ayer había una semilla en la tierra. Hoy hay una hojita verde sobre la tierra.",
      "What is happening?", "¿Qué está pasando?",
      [["The plant is growing.", "La planta está creciendo."], ["The pot is empty.", "La maceta está vacía."], ["The plant is a rock.", "La planta es una piedra."]], 0,
      "The new leaf shows that the seed has begun to grow.", "La hoja nueva muestra que la semilla ha empezado a crecer.",
      "Look for what changed from yesterday to today.", "Busca lo que cambió de ayer a hoy."),
    clue("early-night", "Lights in the sky", "Luces en el cielo", "clue-early-night",
      "The sky is dark. We can see the moon and many stars.", "El cielo está oscuro. Podemos ver la luna y muchas estrellas.",
      "When does this scene most likely happen?", "¿Cuándo ocurre probablemente esta escena?",
      [["At lunchtime", "A la hora del almuerzo"], ["At night", "De noche"], ["In the morning sun", "Bajo el sol de la mañana"]], 1,
      "A dark sky full of stars is a clue that it is night.", "Un cielo oscuro lleno de estrellas es una pista de que es de noche.",
      "Think about when you can see many stars.", "Piensa en cuándo puedes ver muchas estrellas."),
    clue("early-boat", "Ready to leave", "Listos para salir", "clue-early-boat",
      "People get on a boat. A worker takes the rope off the dock.", "Las personas suben a un barco. Un trabajador suelta la cuerda del muelle.",
      "What will the boat probably do next?", "¿Qué hará probablemente el barco después?",
      [["Grow leaves", "Le crecerán hojas"], ["Turn into a bus", "Se convertirá en autobús"], ["Leave the dock", "Saldrá del muelle"]], 2,
      "The people are aboard and the rope is loose. The boat is ready to leave.", "Las personas ya están a bordo y la cuerda está suelta. El barco está listo para salir.",
      "The rope keeps the boat tied to the dock.", "La cuerda mantiene el barco atado al muelle."),
  ],
  sentence: [
    sentence("early-seed", "Build a sentence about a seed.", "Construye una oración sobre una semilla.",
      ["grows.", "The", "seed"], [1, 2, 0], "The seed is the thing that grows. A sentence starts with a capital letter and ends with a period.", "La semilla es lo que crece. Una oración empieza con mayúscula y termina con punto.", "Start with The.", "Empieza con The."),
    sentence("early-boat", "Tell where the boat is.", "Di dónde está el barco.",
      ["the dock.", "is near", "The boat"], [2, 1, 0], "The boat is near the dock. Near tells where it is.", "El barco está cerca del muelle. Near indica dónde está.", "Name the boat first.", "Nombra primero el barco."),
    sentence("early-bird", "Tell what the bird does.", "Di qué hace el pájaro.",
      ["over", "A bird", "flies", "the garden."], [1, 2, 0, 3], "A bird flies over the garden. Flies tells what the bird does.", "Un pájaro vuela sobre el jardín. Flies indica qué hace el pájaro.", "Put the action after A bird.", "Pon la acción después de A bird."),
    sentence("early-water", "Tell what a plant needs.", "Di qué necesita una planta.",
      ["water", "Plants", "to grow.", "need"], [1, 3, 0, 2], "Plants need water to grow. To grow tells why they need water.", "Las plantas necesitan agua para crecer. To grow indica para qué necesitan agua.", "Start with Plants need.", "Empieza con Plants need."),
  ],
  listening: [
    listening("early-bell", "The boat bell rings. Please walk to the dock. Where should you go?", "Suena la campana del barco. Camina al muelle. ¿Adónde debes ir?",
      [["The garden", "Al jardín"], ["The dock", "Al muelle"], ["The classroom", "Al salón de clase"]], 1,
      "The message asks you to walk to the dock.", "El mensaje te pide que camines al muelle.", "Listen for the place after walk to.", "Escucha el lugar después de walk to."),
    listening("early-can", "The flowers are dry. Bring the watering can to the garden. What should you bring?", "Las flores están secas. Trae la regadera al jardín. ¿Qué debes traer?",
      [["A watering can", "Una regadera"], ["A blanket", "Una manta"], ["A telescope", "Un telescopio"]], 0,
      "Bring the watering can so you can water the dry flowers.", "Trae la regadera para regar las flores secas.", "Listen for the object after bring.", "Escucha el objeto después de bring."),
    listening("early-first", "First, put on your coat. Then go to the boat. What should you do first?", "Primero, ponte el abrigo. Luego ve al barco. ¿Qué debes hacer primero?",
      [["Go to the boat", "Ir al barco"], ["Take off your coat", "Quitarte el abrigo"], ["Put on your coat", "Ponerte el abrigo"]], 2,
      "First tells you to put on your coat before going to the boat.", "First indica que debes ponerte el abrigo antes de ir al barco.", "First means the action that comes before the other one.", "First indica la acción que va antes de la otra."),
    listening("early-red", "There are two garden gates. Use the red gate. Which gate should you use?", "Hay dos puertas del jardín. Usa la puerta roja. ¿Qué puerta debes usar?",
      [["The red gate", "La puerta roja"], ["The blue gate", "La puerta azul"], ["Both gates", "Las dos puertas"]], 0,
      "The speaker says to use the red gate.", "La persona dice que uses la puerta roja.", "Listen for a color.", "Escucha un color."),
  ],
  words: [
    word("early-redo", "re", "do", "", "redo", "do again", "hacer de nuevo", "What does redo mean?", "¿Qué significa redo?",
      [["Do again", "Hacer de nuevo"], ["Never do", "Nunca hacer"], ["Do slowly", "Hacer despacio"]], 0,
      "Re- can mean again. Redo means do again.", "Re- puede significar de nuevo. Redo significa hacer de nuevo.", "You can redo a drawing by doing it again.", "Puedes rehacer un dibujo al hacerlo de nuevo."),
    word("early-unpack", "un", "pack", "", "unpack", "take things out of a bag or box", "sacar cosas de una bolsa o caja", "What do you do when you unpack?", "¿Qué haces cuando desempacas?",
      [["Put things in a bag", "Poner cosas en una bolsa"], ["Take things out", "Sacar las cosas"], ["Carry a full bag", "Cargar una bolsa llena"]], 1,
      "Un- can reverse an action. Unpack means take out what was packed.", "Un- puede invertir una acción. Unpack significa sacar lo que se empacó.", "Packing puts things in. Think about the opposite action.", "Empacar mete las cosas. Piensa en la acción contraria."),
    word("early-helpful", "", "help", "ful", "helpful", "giving help", "que ayuda", "A helpful person is someone who…", "Una persona servicial es alguien que…",
      [["Hides every tool", "Esconde todas las herramientas"], ["Always runs", "Siempre corre"], ["Gives help", "Ayuda"]], 2,
      "The ending -ful turns help into helpful: giving help.", "La terminación -ful convierte help en helpful: que ayuda.", "Look for the small word help.", "Busca la palabra pequeña help."),
    word("early-careless", "", "care", "less", "careless", "not giving enough care or attention", "que no tiene suficiente cuidado o atención", "What does careless mean?", "¿Qué significa careless?",
      [["Not taking enough care", "No tener suficiente cuidado"], ["Taking extra care", "Tener mucho cuidado"], ["Full of water", "Lleno de agua"]], 0,
      "The ending -less means without. Careless describes someone acting without enough care.", "La terminación -less significa sin. Careless describe actuar sin suficiente cuidado.", "Compare careful with careless.", "Compara careful con careless."),
  ],
};

const MIDDLE = {
  clue: [
    clue("middle-bridge", "The closed bridge", "El puente cerrado", "clue-middle-bridge",
      "A sign says: Bridge closed for repairs. Workers carry new wooden boards toward a gap in the bridge.", "Un letrero dice: Puente cerrado por reparaciones. Unos trabajadores llevan tablas nuevas hacia un hueco del puente.",
      "Why is the bridge most likely closed?", "¿Por qué está probablemente cerrado el puente?",
      [["A boat is being painted.", "Están pintando un barco."], ["Part of the bridge needs fixing.", "Una parte del puente necesita reparación."], ["The garden needs water.", "El jardín necesita agua."]], 1,
      "The repair sign and the gap both support the idea that workers are fixing the bridge.", "El letrero de reparaciones y el hueco apoyan la idea de que los trabajadores están arreglando el puente.",
      "Use both the sign and the workers' materials as clues.", "Usa como pistas el letrero y los materiales de los trabajadores."),
    clue("middle-shade", "Two pots", "Dos macetas", "clue-middle-shade",
      "Two identical plants got the same amount of water. One stood in sunlight; the other stayed in a dark cupboard. After a week, the plant in the cupboard had pale leaves.", "Dos plantas iguales recibieron la misma cantidad de agua. Una estuvo al sol y la otra en un armario oscuro. Después de una semana, la del armario tenía hojas pálidas.",
      "Which difference could help explain the pale leaves?", "¿Qué diferencia podría ayudar a explicar las hojas pálidas?",
      [["The amount of light", "La cantidad de luz"], ["The amount of water", "La cantidad de agua"], ["The kind of pot", "El tipo de maceta"]], 0,
      "The plants received equal water, but different amounts of light. Light is the difference described in the evidence.", "Las plantas recibieron la misma cantidad de agua, pero distintas cantidades de luz. La luz es la diferencia que describe la evidencia.",
      "Which condition changed between the two plants?", "¿Qué condición cambió entre las dos plantas?"),
    clue("middle-cloud", "A change of plans", "Un cambio de planes", "clue-middle-cloud",
      "At sunset, thick clouds covered the sky. The telescope guide put a sign on the door: Tonight's star viewing will move indoors to the planetarium.", "Al atardecer, unas nubes espesas cubrieron el cielo. La guía del telescopio puso un letrero: La observación de estrellas de esta noche será dentro del planetario.",
      "Why did the guide probably change the location?", "¿Por qué cambió probablemente la guía el lugar?",
      [["The stars moved indoors.", "Las estrellas se movieron adentro."], ["The telescope became a boat.", "El telescopio se convirtió en barco."], ["Clouds would block the view of the stars.", "Las nubes impedirían ver las estrellas."]], 2,
      "Thick clouds can hide the stars. The indoor planetarium gives visitors another way to explore the sky.", "Las nubes espesas pueden ocultar las estrellas. El planetario ofrece otra forma de explorar el cielo.",
      "Connect the weather clue with the purpose of star viewing.", "Relaciona la pista del tiempo con el propósito de observar estrellas."),
    clue("middle-tide", "The dock steps", "Los escalones del muelle", "clue-middle-tide",
      "At noon, five dock steps were above the water. At four o'clock, only two were above the water. The steps did not move.", "Al mediodía había cinco escalones del muelle sobre el agua. A las cuatro solo había dos. Los escalones no se movieron.",
      "What changed between noon and four o'clock?", "¿Qué cambió entre el mediodía y las cuatro?",
      [["The water level rose.", "El nivel del agua subió."], ["The water level fell.", "El nivel del agua bajó."], ["The steps grew taller.", "Los escalones crecieron."]], 0,
      "Fewer steps were above water, so the water had risen and covered more steps.", "Había menos escalones sobre el agua, así que el agua había subido y cubierto más escalones.",
      "Imagine water covering three more steps.", "Imagina que el agua cubre tres escalones más."),
  ],
  sentence: [
    sentence("middle-because", "Explain why the path is closed.", "Explica por qué está cerrado el sendero.",
      ["because", "The path", "a tree fell.", "is closed"], [1, 3, 0, 2], "Because connects the closed path with its cause: a fallen tree.", "Because conecta el cierre del sendero con su causa: un árbol caído.", "Start with The path. Put the reason after because.", "Empieza con The path. Pon la razón después de because."),
    sentence("middle-but", "Connect two different ideas about a boat.", "Conecta dos ideas distintas sobre un barco.",
      ["it carries", "The boat", "but", "is small,", "ten people."], [1, 3, 2, 0, 4], "But connects ideas that contrast: the boat is small, yet it carries ten people.", "But conecta ideas que contrastan: el barco es pequeño, pero lleva a diez personas.", "Put but between the two ideas.", "Pon but entre las dos ideas."),
    sentence("middle-so", "Explain what happened after the rain.", "Explica qué pasó después de la lluvia.",
      ["the plants", "It rained,", "grew.", "so"], [1, 3, 0, 2], "So introduces the result. The plants grew after getting rainwater.", "So introduce el resultado. Las plantas crecieron después de recibir agua de lluvia.", "The cause comes first. So introduces the result.", "La causa va primero. So introduce el resultado."),
    sentence("middle-before", "Tell the order of two actions.", "Indica el orden de dos acciones.",
      ["before", "the seeds", "We watered", "we left."], [2, 1, 0, 3], "Before shows that watering happened earlier than leaving.", "Before indica que regar ocurrió antes de salir.", "Who did the action? Begin with We watered.", "¿Quién hizo la acción? Empieza con We watered."),
  ],
  listening: [
    listening("middle-move", "Attention, visitors. The boat tour will leave from the east dock today, not the west dock. Bring your ticket to the east dock. Where should you wait?", "Atención, visitantes. Hoy el recorrido en barco saldrá del muelle este, no del oeste. Lleva tu boleto al muelle este. ¿Dónde debes esperar?",
      [["The west dock", "En el muelle oeste"], ["The garden gate", "En la puerta del jardín"], ["The east dock", "En el muelle este"]], 2,
      "The announcement changes the departure point to the east dock.", "El anuncio cambia el punto de salida al muelle este.", "Listen for the new place, not the old place.", "Escucha el lugar nuevo, no el anterior."),
    listening("middle-before", "Before you plant a seed, fill your pot with soil. Then make a small hole and place the seed inside. What should you do first?", "Antes de plantar una semilla, llena la maceta de tierra. Luego haz un hueco pequeño y coloca la semilla dentro. ¿Qué debes hacer primero?",
      [["Fill the pot with soil", "Llenar la maceta de tierra"], ["Put the seed in the hole", "Poner la semilla en el hueco"], ["Make a hole in an empty pot", "Hacer un hueco en una maceta vacía"]], 0,
      "Filling the pot comes before making the hole and planting the seed.", "Llenar la maceta va antes de hacer el hueco y plantar la semilla.", "Listen to the action before Then.", "Escucha la acción anterior a Then."),
    listening("middle-tools", "The garden club needs one tool for collecting dry leaves. Choose the rake, and leave the watering can on the shelf. Which tool should you take?", "El club del jardín necesita una herramienta para juntar hojas secas. Elige el rastrillo y deja la regadera en el estante. ¿Qué herramienta debes llevar?",
      [["The watering can", "La regadera"], ["The rake", "El rastrillo"], ["Both tools", "Las dos herramientas"]], 1,
      "The speaker asks you to take the rake for collecting leaves.", "La persona te pide que lleves el rastrillo para juntar hojas.", "One tool is chosen; the other stays on the shelf.", "Se elige una herramienta; la otra se queda en el estante."),
    listening("middle-cancel", "Because of strong winds, the harbor tour is canceled. You may exchange your ticket at the visitor desk. What can you do with your ticket?", "Por los vientos fuertes, se cancela el recorrido del puerto. Puedes cambiar tu boleto en el mostrador de visitantes. ¿Qué puedes hacer con tu boleto?",
      [["Use it for today's boat tour", "Usarlo para el recorrido de hoy"], ["Leave it on the dock", "Dejarlo en el muelle"], ["Exchange it at the visitor desk", "Cambiarlo en el mostrador de visitantes"]], 2,
      "The boat tour is canceled, and the speaker offers a ticket exchange at the visitor desk.", "El recorrido está cancelado y la persona ofrece cambiar el boleto en el mostrador de visitantes.", "Listen for what you may do after the cancellation.", "Escucha qué puedes hacer después de la cancelación."),
  ],
  words: [
    word("middle-rebuild", "re", "build", "", "rebuild", "build again", "construir de nuevo", "A storm damaged a bridge. Workers will rebuild it. What will they do?", "Una tormenta dañó un puente. Los trabajadores lo reconstruirán. ¿Qué harán?",
      [["Build it again", "Construirlo de nuevo"], ["Describe it briefly", "Describirlo brevemente"], ["Walk past it", "Pasar junto a él"]], 0,
      "Re- means again here. Rebuild means build again.", "Aquí re- significa de nuevo. Rebuild significa construir de nuevo.", "Connect re- with again.", "Relaciona re- con de nuevo."),
    word("middle-unhelpful", "un", "help", "ful", "unhelpful", "not useful or not giving help", "que no resulta útil o no ayuda", "Which action is unhelpful during a group project?", "¿Qué acción no ayuda durante un proyecto en grupo?",
      [["Sharing the tools", "Compartir las herramientas"], ["Hiding the instructions", "Esconder las instrucciones"], ["Answering a question", "Responder una pregunta"]], 1,
      "Helpful means giving help. Un- changes it to not helpful. Hiding instructions makes the work harder.", "Helpful significa que ayuda. Un- lo cambia a que no ayuda. Esconder las instrucciones dificulta el trabajo.", "Un- can mean not.", "Un- puede significar no."),
    word("middle-careful", "", "care", "ful", "careful", "giving attention to avoid mistakes or harm", "que presta atención para evitar errores o daño", "Which action shows someone being careful?", "¿Qué acción muestra que alguien tiene cuidado?",
      [["Running on a slippery dock", "Correr en un muelle resbaloso"], ["Dropping a glass jar", "Dejar caer un frasco de vidrio"], ["Checking that a gate is closed", "Comprobar que una puerta esté cerrada"]], 2,
      "Careful means giving care and attention. Checking the gate shows attention to safety.", "Careful significa actuar con cuidado y atención. Comprobar la puerta muestra atención a la seguridad.", "Look for an action that helps prevent a problem.", "Busca una acción que ayude a evitar un problema."),
    word("middle-hopeless", "", "hope", "less", "hopeless", "without hope", "sin esperanza", "What does the ending -less add to hope?", "¿Qué añade la terminación -less a hope?",
      [["Without", "Sin"], ["Again", "De nuevo"], ["Before", "Antes"]], 0,
      "-Less means without. Hopeless means without hope.", "-Less significa sin. Hopeless significa sin esperanza.", "Compare hopeful and hopeless.", "Compara hopeful y hopeless."),
  ],
};

const UPPER = {
  clue: [
    clue("upper-runoff", "After the storm", "Después de la tormenta", "clue-upper-runoff",
      "Before a storm, the harbor water was clear. After heavy rain, brown water flowed from a construction site through a drain into the harbor. The water nearest the drain became cloudy first.", "Antes de una tormenta, el agua del puerto estaba clara. Después de una lluvia intensa, agua marrón fluyó desde una obra por un desagüe hacia el puerto. El agua cerca del desagüe se volvió turbia primero.",
      "Which explanation is best supported by the observations?", "¿Qué explicación apoyan mejor las observaciones?",
      [["Every fish left the harbor.", "Todos los peces salieron del puerto."], ["Runoff carried soil into the harbor.", "La escorrentía llevó tierra al puerto."], ["The harbor was always cloudy.", "El puerto siempre estuvo turbio."]], 1,
      "The brown runoff and the first cloudy area near the drain support soil entering from the construction site. The observations do not establish effects on fish.", "La escorrentía marrón y la primera zona turbia cerca del desagüe apoyan que entró tierra de la obra. Las observaciones no establecen efectos en los peces.",
      "Track the water's path and where the change appeared first.", "Sigue el recorrido del agua y dónde apareció primero el cambio."),
    clue("upper-fair", "A fair comparison", "Una comparación justa", "clue-upper-fair",
      "A club compared two fertilizers. The plants using fertilizer A received water daily and stood in sunlight. Plants using fertilizer B received water weekly and stood in shade. Plants in group A grew taller.", "Un club comparó dos fertilizantes. Las plantas con el fertilizante A recibieron agua a diario y estuvieron al sol. Las del fertilizante B recibieron agua semanalmente y estuvieron a la sombra. Las del grupo A crecieron más.",
      "Why can the club not conclude that fertilizer A caused the extra growth?", "¿Por qué no puede concluir el club que el fertilizante A causó el crecimiento adicional?",
      [["Water and light also differed between groups.", "El agua y la luz también fueron distintas entre los grupos."], ["No plants grew at all.", "Ninguna planta creció."], ["Plants never need fertilizer.", "Las plantas nunca necesitan fertilizante."]], 0,
      "Water and light changed along with fertilizer. Those differences could also explain the growth, so this comparison does not isolate fertilizer's effect.", "El agua y la luz cambiaron junto con el fertilizante. Esas diferencias también podrían explicar el crecimiento, así que la comparación no aísla el efecto del fertilizante.",
      "Count the conditions that changed, not just the one named in the claim.", "Cuenta las condiciones que cambiaron, no solo la que nombra la afirmación."),
    clue("upper-observation", "A bright point", "Un punto brillante", "clue-upper-observation",
      "A visitor noticed a bright point moving steadily across the sky. It crossed the telescope's view in less than a minute. The guide said, 'It could be a satellite, but this observation alone does not identify it.'", "Una visitante vio un punto brillante que se movía de manera constante por el cielo. Cruzó el campo del telescopio en menos de un minuto. La guía dijo: 'Podría ser un satélite, pero esta observación por sí sola no lo identifica'.",
      "Which statement separates an observation from an interpretation?", "¿Qué afirmación distingue una observación de una interpretación?",
      [["It was definitely a satellite.", "Era sin duda un satélite."], ["Every moving light is a satellite.", "Toda luz que se mueve es un satélite."], ["It moved across the view; a satellite is one possible explanation.", "Cruzó el campo de visión; un satélite es una explicación posible."]], 2,
      "The movement was observed. Calling the object a satellite is an interpretation that needs more evidence.", "Se observó el movimiento. Llamar satélite al objeto es una interpretación que necesita más evidencia.",
      "What did the visitor directly see? What did the guide say was only possible?", "¿Qué vio directamente la visitante? ¿Qué dijo la guía que solo era posible?"),
    clue("upper-wetland", "The quieter shoreline", "La orilla más tranquila", "clue-upper-wetland",
      "During one storm, students measured waves at two nearby shoreline sections. Waves behind a strip of marsh grass averaged 12 cm high. Waves at a bare section averaged 24 cm. Both sections faced the same direction.", "Durante una tormenta, estudiantes midieron las olas en dos secciones cercanas de la orilla. Detrás de una franja de hierba de marisma, las olas midieron en promedio 12 cm. En la sección sin plantas, midieron 24 cm. Ambas secciones miraban en la misma dirección.",
      "Which conclusion stays within the evidence?", "¿Qué conclusión se mantiene dentro de la evidencia?",
      [["The marsh section had smaller waves during this storm.", "La sección de marisma tuvo olas más pequeñas durante esta tormenta."], ["Marshes prevent every flood.", "Las marismas evitan todas las inundaciones."], ["The bare section can never support plants.", "La sección sin plantas nunca puede tener vegetación."]], 0,
      "The measurements show smaller waves at the marsh section during this storm. They do not prove what happens in every storm or whether all floods are prevented.", "Las mediciones muestran olas más pequeñas en la sección de marisma durante esta tormenta. No prueban qué ocurre en todas las tormentas ni que se eviten todas las inundaciones.",
      "Choose the claim limited to the places and event actually measured.", "Elige la afirmación limitada a los lugares y el evento que se midieron."),
  ],
  sentence: [
    sentence("upper-although", "Connect a result with a contrasting condition.", "Conecta un resultado con una condición que contrasta.",
      ["the marsh reduced", "Although", "the storm was strong,", "wave height."], [1, 2, 0, 3], "Although introduces a condition that makes the result surprising: the marsh reduced wave height during a strong storm.", "Although introduce una condición que hace sorprendente el resultado: la marisma redujo la altura de las olas durante una tormenta fuerte.", "Begin with Although and the contrasting condition.", "Empieza con Although y la condición que contrasta."),
    sentence("upper-therefore", "Build a cause-and-effect explanation.", "Construye una explicación de causa y efecto.",
      ["therefore,", "The sample", "we repeated", "was contaminated;", "the test."], [1, 3, 0, 2, 4], "Therefore introduces the response to the contaminated sample: repeating the test.", "Therefore introduce la respuesta a la muestra contaminada: repetir la prueba.", "State the problem before therefore.", "Expresa el problema antes de therefore."),
    sentence("upper-evidence", "Support a claim with a specific observation.", "Apoya una afirmación con una observación específica.",
      ["near the drain", "because the water", "Runoff may have carried soil", "turned brown first."], [2, 1, 0, 3], "The word may marks the explanation as tentative. Because introduces the observation supporting it.", "May indica que la explicación es provisional. Because introduce la observación que la apoya.", "Start with the tentative claim, then give the evidence.", "Empieza con la afirmación provisional y después da la evidencia."),
    sentence("upper-limited", "Make a conclusion with a clear limit.", "Formula una conclusión con un límite claro.",
      ["in this trial,", "but more trials", "The filter removed sediment", "are needed."], [2, 0, 1, 3], "In this trial limits the result to the evidence collected. But adds the need for more evidence.", "In this trial limita el resultado a la evidencia recogida. But añade la necesidad de obtener más evidencia.", "Name the result first, then state its limit.", "Nombra primero el resultado y después indica su límite."),
  ],
  listening: [
    listening("upper-revision", "Harbor field team, this is your updated plan. The west dock is closed, so meet at the east dock instead. Collect your sample jars at the visitor desk before you come to the dock. What should you do before meeting the team?", "Equipo de campo del puerto, este es el plan actualizado. El muelle oeste está cerrado, así que reúnanse en el este. Recojan los frascos en el mostrador de visitantes antes de venir al muelle. ¿Qué deben hacer antes de reunirse con el equipo?",
      [["Wait at the west dock", "Esperar en el muelle oeste"], ["Collect jars at the visitor desk", "Recoger los frascos en el mostrador de visitantes"], ["Collect water without a jar", "Recoger agua sin frasco"]], 1,
      "The updated meeting point is the east dock, but the jars must be collected at the visitor desk first.", "El nuevo punto de reunión es el muelle este, pero primero deben recoger los frascos en el mostrador de visitantes.", "Separate the new meeting place from the action required before arriving.", "Distingue el nuevo lugar de reunión de la acción que hay que hacer antes de llegar."),
    listening("upper-exception", "Garden volunteers, water the outdoor seedlings today unless their soil is already damp. Leave the greenhouse plants for the science club. Which plants should you water?", "Voluntarios del jardín, rieguen hoy las plántulas de afuera, a menos que la tierra ya esté húmeda. Dejen las plantas del invernadero para el club de ciencias. ¿Qué plantas deben regar?",
      [["Outdoor seedlings with dry soil", "Las plántulas de afuera con tierra seca"], ["Every greenhouse plant", "Todas las plantas del invernadero"], ["Only plants with damp soil", "Solo las plantas con tierra húmeda"]], 0,
      "Unless introduces an exception. Water the outdoor seedlings only when their soil is not already damp.", "Unless introduce una excepción. Hay que regar las plántulas de afuera solo cuando su tierra no esté ya húmeda.", "Listen for the exception introduced by unless.", "Escucha la excepción que introduce unless."),
    listening("upper-report", "This morning's sample from the north drain was cloudy, while the sample by the garden was clear. We have not tested either sample for safety. What can the team report now?", "La muestra de esta mañana del desagüe norte estaba turbia, mientras que la del jardín estaba clara. Aún no hemos analizado la seguridad de ninguna muestra. ¿Qué puede informar el equipo ahora?",
      [["The garden water is safe to drink.", "El agua del jardín se puede beber."], ["The drain water contains a known poison.", "El agua del desagüe contiene un veneno conocido."], ["The samples differed in appearance.", "Las muestras tenían un aspecto distinto."]], 2,
      "The team observed a difference in appearance. Clear water is not proof of safe drinking water, and no safety tests have been reported.", "El equipo observó una diferencia de aspecto. El agua clara no demuestra que sea potable y no se han informado análisis de seguridad.", "Distinguish what was observed from what has not been tested.", "Distingue lo observado de lo que aún no se ha analizado."),
    listening("upper-sequence", "To avoid mixing up locations, label each jar before collecting water. After collecting, seal the jar and record the time. Which sequence follows the instructions?", "Para no confundir los lugares, etiqueta cada frasco antes de recoger agua. Después de recogerla, cierra el frasco y anota la hora. ¿Qué secuencia sigue las instrucciones?",
      [["Collect, label, record, seal", "Recoger, etiquetar, anotar, cerrar"], ["Label, collect, seal, record", "Etiquetar, recoger, cerrar, anotar"], ["Seal, collect, label, record", "Cerrar, recoger, etiquetar, anotar"]], 1,
      "Before places labeling first. After collecting, the speaker asks you to seal the jar and record the time.", "Before coloca primero el etiquetado. Después de recoger el agua, la persona pide cerrar el frasco y anotar la hora.", "Use before and after to anchor the sequence.", "Usa before y after para fijar el orden."),
  ],
  words: [
    word("upper-misinterpret", "mis", "interpret", "", "misinterpret", "understand or explain incorrectly", "entender o explicar de forma incorrecta", "A visitor misinterprets a warning. What happened?", "Una visitante interpreta mal una advertencia. ¿Qué pasó?",
      [["The visitor understood it incorrectly.", "La visitante la entendió de forma incorrecta."], ["The visitor wrote it again.", "La visitante la escribió de nuevo."], ["The visitor read it before lunch.", "La visitante la leyó antes del almuerzo."]], 0,
      "Mis- means wrongly or incorrectly. Misinterpret means interpret incorrectly.", "Mis- significa de forma incorrecta. Misinterpret significa interpretar mal.", "Think of other mis- words, such as misread.", "Piensa en otras palabras con mis-, como misread."),
    word("upper-preheat", "pre", "heat", "", "preheat", "heat before the main use", "calentar antes del uso principal", "The instructions say to preheat the chamber before the experiment. When should it be heated?", "Las instrucciones dicen que precalientes la cámara antes del experimento. ¿Cuándo debes calentarla?",
      [["Only after the experiment", "Solo después del experimento"], ["Before the experiment", "Antes del experimento"], ["Never", "Nunca"]], 1,
      "Pre- means before. Preheat means heat beforehand.", "Pre- significa antes. Preheat significa calentar con anticipación.", "Connect pre- with before.", "Relaciona pre- con antes."),
    word("upper-unpredictable", "un", "predict", "able", "unpredictable", "not possible to predict reliably", "que no se puede predecir con fiabilidad", "Which description best matches unpredictable weather?", "¿Qué descripción corresponde mejor a un tiempo impredecible?",
      [["Weather that always follows the same pattern", "Un tiempo que siempre sigue el mismo patrón"], ["Weather that has already happened", "Un tiempo que ya ocurrió"], ["Weather whose changes are hard to forecast", "Un tiempo cuyos cambios son difíciles de pronosticar"]], 2,
      "Predict means say what may happen. -Able adds possible; un- adds not. Unpredictable describes something that cannot be predicted reliably.", "Predict significa decir qué puede ocurrir. -Able añade la idea de posible; un- añade no. Unpredictable describe algo que no se puede predecir con fiabilidad.",
      "Build the meaning in steps: predict, predictable, unpredictable.", "Construye el significado por pasos: predict, predictable, unpredictable."),
    word("upper-reusable", "re", "use", "able", "reusable", "able to be used again", "que se puede usar de nuevo", "A team chooses reusable sample jars. What does reusable tell you?", "Un equipo elige frascos reutilizables para las muestras. ¿Qué indica reusable?",
      [["The jars can be used again.", "Los frascos se pueden usar de nuevo."], ["The jars must be discarded after one use.", "Los frascos deben desecharse después de un uso."], ["The jars cannot hold samples.", "Los frascos no pueden contener muestras."]], 0,
      "Re- adds again and -able adds can be. Reusable means able to be used again.", "Re- añade de nuevo y -able añade que se puede. Reusable significa que se puede usar de nuevo.",
      "Look for both the beginning re- and the ending -able.", "Busca tanto el inicio re- como la terminación -able."),
  ],
};

// Evidence a student may pin for each clue: indexes into the clue's field-notes sentences (src/museum/living.js
// evidenceSentences). A sentence counts when it points to the answer, including the contrast that shows a change
// (yesterday vs today, noon vs four o'clock). A sentence that sets the scene but proves nothing is not listed.
export const CLUE_EVIDENCE = Object.freeze({
  "early-wet": [0, 1], "early-sprout": [0, 1], "early-night": [0, 1], "early-boat": [0, 1],
  "middle-bridge": [0, 1], "middle-shade": [1, 2], "middle-cloud": [0], "middle-tide": [0, 1, 2],
  "upper-runoff": [1, 2], "upper-fair": [1, 2], "upper-observation": [0, 1, 2], "upper-wetland": [1, 2],
});

export function museumContent(band = "6-8") {
  if (["K", "k", "K-1", "k-1", "1"].includes(String(band))) return EARLY;
  if (["2-3", "3-5", "4-5"].includes(String(band))) return MIDDLE;
  return UPPER;
}
