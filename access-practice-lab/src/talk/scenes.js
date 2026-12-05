// Talking Characters: the authored scene scripts. Pure data, no DOM, no model.
//
// A scene is a small branching script. Every character line below was written by a person; a student's reply moves
// the scene only through the authored `options` they pick (or the neutral `open` node for a typed or recorded reply,
// which is the same node whatever was typed or said). Nothing here judges, scores or labels speech.
//
// Node shape (all text is { en, es }; Spanish is a draft pending native review):
//   say      what the character says at this node
//   hint     optional authored hint (the Hint button falls back to a bank line when it is missing)
//   options  2 or 3 sentence frames the student can choose: { id, en, es, next }
//   open     node reached by a typed or recorded reply: always the same node, never read from the reply
//   end      true on the last lines of a scene (no options, no open)
// `level` is the TARGET support level the lines were written for (WIDA-style 1-6). tools/talk-characters.test.mjs
// checks every English line against it with the level engine and checks the graph for dead ends.
const T = (en, es) => ({ en, es });
const opt = (id, en, es, next) => ({ id, en, es, next });

export const CHARACTERS = Object.freeze({
  pip: Object.freeze({
    id: "pip",
    kind: "owl",
    name: T("Pip", "Pip"),
    blurb: T(
      "A friendly owl who helps in the lunch room and the library.",
      "Un búho amigable que ayuda en el comedor y en la biblioteca.",
    ),
  }),
  mari: Object.freeze({
    id: "mari",
    kind: "fox",
    name: T("Mari", "Mari"),
    blurb: T(
      "A fox in your class who always has a question.",
      "Una zorra de tu clase que siempre tiene una pregunta.",
    ),
  }),
});

const lunch = {
  id: "pip-lunch",
  character: "pip",
  band: "3-5",
  level: 2,
  title: T("In the lunch line", "En la fila del almuerzo"),
  setting: T(
    "You are in the lunch line. Pip is next to you.",
    "Estás en la fila del almuerzo. Pip está a tu lado.",
  ),
  start: "hello",
  nodes: {
    hello: {
      say: T("Hi! I am Pip. What do you want to eat?", "¡Hola! Soy Pip. ¿Qué quieres comer?"),
      hint: T("Look at the menu. Say one food.", "Mira el menú. Di una comida."),
      options: [
        opt("pizza", "I want pizza.", "Quiero pizza.", "pizza"),
        opt("salad", "I want a salad.", "Quiero una ensalada.", "salad"),
        opt("unsure", "I do not know. Can you help?", "No sé. ¿Me ayudas?", "unsure"),
      ],
      open: "neutral",
    },
    unsure: {
      say: T(
        "Today we have pizza and salad. Which food do you want?",
        "Hoy hay pizza y ensalada. ¿Qué comida quieres?",
      ),
      options: [
        opt("pizza", "Pizza, please.", "Pizza, por favor.", "pizza"),
        opt("salad", "A salad, please.", "Una ensalada, por favor.", "salad"),
      ],
      open: "neutral",
    },
    pizza: {
      say: T(
        "Pizza! It is hot. Do you want milk or water?",
        "¡Pizza! Está caliente. ¿Quieres leche o agua?",
      ),
      hint: T("Say milk or say water.", "Di leche o di agua."),
      options: [
        opt("milk", "Milk, please.", "Leche, por favor.", "seat"),
        opt("water", "Water, please.", "Agua, por favor.", "seat"),
      ],
      open: "seat",
    },
    salad: {
      say: T(
        "A salad! It is cold. Do you want milk or water?",
        "¡Una ensalada! Está fría. ¿Quieres leche o agua?",
      ),
      hint: T("Say milk or say water.", "Di leche o di agua."),
      options: [
        opt("milk", "Milk, please.", "Leche, por favor.", "seat"),
        opt("water", "Water, please.", "Agua, por favor.", "seat"),
      ],
      open: "seat",
    },
    neutral: {
      say: T(
        "Thanks! Do you want milk or water?",
        "¡Gracias! ¿Quieres leche o agua?",
      ),
      hint: T("Say milk or say water.", "Di leche o di agua."),
      options: [
        opt("milk", "Milk, please.", "Leche, por favor.", "seat"),
        opt("water", "Water, please.", "Agua, por favor.", "seat"),
      ],
      open: "seat",
    },
    seat: {
      say: T(
        "Now we find a seat. Do you want to sit with me?",
        "Ahora buscamos un asiento. ¿Quieres sentarte conmigo?",
      ),
      hint: T("Say yes or say no.", "Di sí o di no."),
      options: [
        opt("yes", "Yes, let's sit together.", "Sí, sentémonos juntos.", "together"),
        opt(
          "no",
          "No, thank you. I will sit with a friend.",
          "No, gracias. Me sentaré con mis amigos.",
          "apart",
        ),
      ],
      open: "bye",
    },
    together: {
      say: T(
        "Yes! We can sit here. Enjoy your lunch!",
        "¡Sí! Podemos sentarnos aquí. ¡Buen provecho!",
      ),
      end: true,
    },
    apart: {
      say: T("OK! See you later. Enjoy your lunch!", "¡Bien! Nos vemos luego. ¡Buen provecho!"),
      end: true,
    },
    bye: {
      say: T(
        "Thank you for talking with me. Enjoy your lunch!",
        "Gracias por hablar conmigo. ¡Buen provecho!",
      ),
      end: true,
    },
  },
};

const pencil = {
  id: "mari-pencil",
  character: "mari",
  band: "3-5",
  level: 3,
  title: T("I lost my pencil", "Perdí mi lápiz"),
  setting: T(
    "Math class is about to start. Mari sits next to you.",
    "La clase de matemáticas va a empezar. Mari se sienta a tu lado.",
  ),
  start: "hello",
  nodes: {
    hello: {
      say: T(
        "Hi, it's Mari. I lost my pencil. Do you have an extra one?",
        "Hola, soy Mari. Perdí mi lápiz. ¿Tienes uno de sobra?",
      ),
      hint: T(
        "You can say yes, say no, or offer to look.",
        "Puedes decir sí, decir no u ofrecer buscar.",
      ),
      options: [
        opt("yes", "Yes, you can use mine.", "Sí, puedes usar el mío.", "yes"),
        opt(
          "no",
          "No, but we can ask the teacher.",
          "No, pero podemos preguntarle a la maestra.",
          "ask",
        ),
        opt("look", "Let me look in my bag.", "Déjame buscar en mi mochila.", "look"),
      ],
      open: "open",
    },
    yes: {
      say: T(
        "Thank you! That is kind of you. What do we do first today?",
        "¡Gracias! Eres muy amable. ¿Qué hacemos primero hoy?",
      ),
      hint: T(
        "Look at the board. Tell Mari the first step.",
        "Mira el pizarrón. Dile a Mari el primer paso.",
      ),
      options: [
        opt("read", "We read the problem.", "Leemos el problema.", "doneShare"),
        opt("write", "We write our names.", "Escribimos nuestros nombres.", "doneShare"),
      ],
      open: "doneNeutral",
    },
    ask: {
      say: T(
        "Good idea. What can I say to the teacher?",
        "Buena idea. ¿Qué le puedo decir a la maestra?",
      ),
      hint: T("Pick one sentence for Mari to say.", "Elige una oración para que Mari la diga."),
      options: [
        opt(
          "may",
          'You can say, "May I have a pencil, please?"',
          "Puedes decir: «¿Me da un lápiz, por favor?»",
          "doneTeacher",
        ),
        opt(
          "lost",
          'You can say, "I lost my pencil."',
          "Puedes decir: «Perdí mi lápiz.»",
          "doneTeacher",
        ),
      ],
      open: "doneNeutral",
    },
    look: {
      say: T("Thanks for looking. Did you find one?", "Gracias por buscar. ¿Encontraste uno?"),
      hint: T(
        "Say yes or say no.",
        "Di sí o di no.",
      ),
      options: [
        opt("found", "Yes, here you go.", "Sí, toma.", "doneShare"),
        opt("notfound", "No, I cannot find one.", "No, no encuentro ninguno.", "ask"),
      ],
      open: "doneNeutral",
    },
    open: {
      say: T(
        "Thanks! I still need a pencil. Can you help me ask the teacher?",
        "¡Gracias! Todavía necesito un lápiz. ¿Me ayudas a pedírselo a la maestra?",
      ),
      options: [opt("ok", "OK, let's go.", "Bueno, vamos.", "doneTeacher")],
      open: "doneNeutral",
    },
    doneShare: {
      say: T(
        "Great, now we can both start. Thank you for helping me!",
        "Muy bien, ahora podemos empezar. ¡Gracias por ayudarme!",
      ),
      end: true,
    },
    doneNeutral: {
      say: T(
        "Thank you for talking with me. Now we are ready for class!",
        "Gracias por hablar conmigo. ¡Ahora sí, a la clase!",
      ),
      end: true,
    },
    doneTeacher: {
      say: T(
        "Thank you for going with me. Now we are ready for class!",
        "Gracias por ir conmigo. ¡Ahora sí, a la clase!",
      ),
      end: true,
    },
  },
};

const library = {
  id: "pip-library",
  character: "pip",
  band: "6-8",
  level: 4,
  title: T("At the library desk", "En el mostrador de la biblioteca"),
  setting: T(
    "You walk up to the library desk. Pip works there after school.",
    "Te acercas al mostrador de la biblioteca. Pip trabaja allí después de la escuela.",
  ),
  start: "hello",
  nodes: {
    hello: {
      say: T(
        "Hello! I work at the library desk. How can I help you today?",
        "¡Hola! Trabajo en el mostrador de la biblioteca. ¿En qué te puedo ayudar hoy?",
      ),
      hint: T(
        "Tell Pip why you came to the library.",
        "Dile a Pip por qué viniste a la biblioteca.",
      ),
      options: [
        opt("return", "I would like to return a book.", "Quisiera devolver un libro.", "return"),
        opt("find", "I need a book about space.", "Necesito un libro sobre el espacio.", "find"),
        opt("look", "I am just looking around.", "Solo estoy mirando.", "browse"),
      ],
      open: "general",
    },
    return: {
      say: T(
        "Of course. Please put the book on the desk. Was it a long book?",
        "Claro. Por favor, pon el libro en el mostrador. ¿Era un libro largo?",
      ),
      hint: T(
        "You can describe the book in a few words.",
        "Puedes describir el libro en pocas palabras.",
      ),
      options: [
        opt(
          "long",
          "Yes, it was long, but it was interesting.",
          "Sí, era largo, pero era interesante.",
          "done",
        ),
        opt("short", "No, I read it in two days.", "No, lo leí en dos días.", "done"),
      ],
      open: "done",
    },
    find: {
      say: T(
        "Space is a popular topic. Do you want a story or a book with facts?",
        "El espacio es un tema popular. ¿Quieres un cuento o un libro con datos?",
      ),
      hint: T("Choose a story or choose facts.", "Elige un cuento o elige datos."),
      options: [
        opt("story", "I would like a story, please.", "Quisiera un cuento, por favor.", "doneFind"),
        opt(
          "facts",
          "I want a book with facts, please.",
          "Quiero un libro con datos, por favor.",
          "doneFind",
        ),
      ],
      open: "general",
    },
    browse: {
      say: T(
        "That is fine. Take your time. Would you like me to show you where the new books are?",
        "Está bien. Tómate tu tiempo. ¿Quieres que te muestre dónde están los libros nuevos?",
      ),
      hint: T(
        "Say yes if you want help. Say no if you want to look alone.",
        "Di sí si quieres ayuda. Di no si quieres mirar por tu cuenta.",
      ),
      options: [
        opt("yes", "Yes, please show me.", "Sí, por favor, muéstrame.", "doneFind"),
        opt(
          "no",
          "No, thank you. I will look myself.",
          "No, gracias. Voy a mirar por mi cuenta.",
          "done",
        ),
      ],
      open: "done",
    },
    general: {
      say: T(
        "Please come to the desk if you need help.",
        "Ven al mostrador si necesitas ayuda.",
      ),
      options: [opt("ok", "Thank you, I will.", "Gracias, lo haré.", "done")],
      open: "done",
    },
    doneFind: {
      say: T(
        "Follow me, and I will show you the shelf. I hope you enjoy your book!",
        "Sígueme y te mostraré el estante. ¡Espero que disfrutes tu libro!",
      ),
      end: true,
    },
    done: {
      say: T(
        "Thank you for visiting the library. Come back any time!",
        "Gracias por visitar la biblioteca. ¡Vuelve cuando quieras!",
      ),
      end: true,
    },
  },
};

const directions = {
  id: "mari-directions",
  character: "mari",
  band: "6-8",
  level: 5,
  title: T("Missed directions in math group", "Indicaciones que no oí en el grupo de matemáticas"),
  setting: T(
    "Your math group is starting a project. Mari missed some of the directions.",
    "Tu grupo de matemáticas empieza un proyecto. Mari no oyó parte de las indicaciones.",
  ),
  start: "hello",
  nodes: {
    hello: {
      say: T(
        "Hi, it's Mari. I missed part of the directions because the room was noisy. Can you help me understand what our group has to do?",
        "Hola, soy Mari. No oí parte de las indicaciones porque había mucho ruido. ¿Me ayudas a entender qué tiene que hacer nuestro grupo?",
      ),
      hint: T(
        "You can explain, ask a question, or suggest asking the teacher.",
        "Puedes explicar, hacer una pregunta o sugerir preguntarle a la maestra.",
      ),
      options: [
        opt(
          "explain",
          "I can explain what I understood, and then we can compare notes.",
          "Puedo explicar lo que entendí y luego comparamos nuestras notas.",
          "explain",
        ),
        opt(
          "question",
          "I am not sure about every step, either. Which part did you miss?",
          "Yo tampoco tengo claros todos los pasos. ¿Qué parte no oíste?",
          "question",
        ),
        opt(
          "teacher",
          "Let's ask the teacher to repeat the directions for our group.",
          "Pidámosle a la maestra que repita las indicaciones para nuestro grupo.",
          "teacher",
        ),
      ],
      open: "general",
    },
    explain: {
      say: T(
        "That would help a lot. Please start with the first step, and I will write it down.",
        "Eso ayudaría mucho. Empieza con el primer paso y yo lo anoto.",
      ),
      hint: T(
        "Use a word like first, next or then.",
        "Usa una palabra como primero, luego o después.",
      ),
      options: [
        opt(
          "first",
          "First, we choose a real-life problem that uses ratios.",
          "Primero, elegimos un problema de la vida real que use razones.",
          "wrapShare",
        ),
        opt(
          "next",
          "Next, each person solves it a different way.",
          "Luego, cada persona lo resuelve de una manera distinta.",
          "wrapShare",
        ),
      ],
      open: "wrapNeutral",
    },
    question: {
      say: T(
        "I missed the part about what we have to hand in. Do you remember what the teacher said about that?",
        "No oí la parte de lo que tenemos que entregar. ¿Recuerdas qué dijo la maestra sobre eso?",
      ),
      hint: T("It is fine to say you are not sure.", "Está bien decir que no tienes seguridad."),
      options: [
        opt(
          "remember",
          "I think we hand in one poster for the whole group.",
          "Creo que entregamos un cartel para todo el grupo.",
          "wrapShare",
        ),
        opt(
          "unsure",
          "I am not sure. Let's ask the teacher together.",
          "No estoy seguro. Preguntemos a la maestra.",
          "wrapTeacher",
        ),
      ],
      open: "wrapNeutral",
    },
    teacher: {
      say: T(
        "Good plan. When the teacher comes over, what should I ask?",
        "Buen plan. Cuando venga la maestra, ¿qué debo preguntar?",
      ),
      hint: T("Pick one polite question.", "Elige una pregunta cortés."),
      options: [
        opt(
          "repeat",
          'You could say, "Could you please repeat the directions?"',
          "Podrías decir: «¿Podría repetir las indicaciones, por favor?»",
          "wrapTeacher",
        ),
        opt(
          "steps",
          'You could say, "Could you tell us the steps one more time?"',
          "Podrías decir: «¿Podría decirnos los pasos una vez más?»",
          "wrapTeacher",
        ),
      ],
      open: "wrapNeutral",
    },
    general: {
      say: T(
        "Thanks! Let's work on this together, one step at a time.",
        "¡Gracias! Trabajemos en esto juntos, un paso a la vez.",
      ),
      options: [opt("ok", "Sounds good. Let's start.", "Muy bien. Empecemos.", "wrapShare")],
      open: "wrapNeutral",
    },
    wrapShare: {
      say: T(
        "Thanks to you, I understand the plan now. Let's get started on the project!",
        "Gracias a ti, ya entiendo el plan. ¡Empecemos el proyecto!",
      ),
      end: true,
    },
    wrapNeutral: {
      say: T(
        "Thank you for talking with me. Let's get started on the project!",
        "Gracias por hablar conmigo. ¡Empecemos el proyecto!",
      ),
      end: true,
    },
    wrapTeacher: {
      say: T(
        "Thank you for working this out with me. Now we can get the directions we need!",
        "Gracias por resolver esto conmigo. ¡Ahora podemos conseguir las indicaciones que necesitamos!",
      ),
      end: true,
    },
  },
};

export const SCENES = Object.freeze(
  [lunch, pencil, library, directions].map((s) => Object.freeze(s)),
);
export const sceneById = (id) => SCENES.find((s) => s.id === id) ?? null;
