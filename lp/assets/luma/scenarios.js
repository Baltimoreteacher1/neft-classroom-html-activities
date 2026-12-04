/* Luma role-play scenarios. Pure data: schema and checks live in contract.js (validateScenario, checkReply).
 * Every "role" is a pretend person. No scenario asks for names, ID numbers, addresses, phone numbers, or
 * immigration status, and none gives medical advice. */

export const SCENARIOS = [
  {
    id: "teacher-meeting",
    level: "everyday",
    place: {
      en: "A meeting with your child's teacher",
      es: "Una reunión con el maestro o la maestra de su hijo",
    },
    role: { en: "Ms. Rivera, a teacher (pretend)", es: "La Sra. Rivera, una maestra (simulada)" },
    goal: {
      en: "Say hello, ask how your child is doing, and ask how you can help at home.",
      es: "Saludar, preguntar cómo le va a su hijo y cómo puede ayudarle en casa.",
    },
    words: [
      { en: "meeting", es: "reunión" },
      { en: "doing well", es: "le va bien" },
      { en: "reading", es: "lectura" },
      { en: "help at home", es: "ayudar en casa" },
      { en: "again", es: "otra vez" },
      { en: "question", es: "pregunta" },
    ],
    model: [
      {
        who: "luma",
        en: "Hello, welcome. Thank you for coming.",
        es: "Hola, bienvenido. Gracias por venir.",
      },
      { who: "you", en: "Hello. Nice to meet you.", es: "Hola. Mucho gusto." },
      {
        who: "luma",
        en: "What would you like to talk about today?",
        es: "¿De qué le gustaría hablar hoy?",
      },
      {
        who: "you",
        en: "I want to know how my child is doing.",
        es: "Quiero saber cómo le va a mi hijo.",
      },
    ],
    turns: [
      {
        luma: {
          en: "Hello, welcome. Thank you for coming.",
          es: "Hola, bienvenido. Gracias por venir.",
        },
        frames: ["Hello. Nice to meet you.", "Thank you for meeting with me."],
        accept: [["nice", "meet"], ["thank", "you"], ["hello"]],
        tip: {
          en: 'A short greeting is enough. Try: "Hello. Nice to meet you."',
          es: 'Basta con un saludo corto. Pruebe: "Hello. Nice to meet you."',
        },
      },
      {
        luma: {
          en: "What would you like to talk about today?",
          es: "¿De qué le gustaría hablar hoy?",
        },
        frames: ["I want to know how my child is doing.", "How is my child doing in class?"],
        accept: [
          ["how", "doing"],
          ["know", "child"],
          ["child", "class"],
        ],
        tip: {
          en: 'Say what you want to know. "How is my child doing?" gets your message across.',
          es: 'Diga lo que quiere saber. "How is my child doing?" transmite su mensaje.',
        },
      },
      {
        luma: {
          en: "Your child is doing well in reading. Math is a little harder. Do you have any questions?",
          es: "A su hijo le va bien en lectura. Matemáticas le cuesta un poco más. ¿Tiene alguna pregunta?",
        },
        frames: ["How can I help at home?", "Can you say that again, please?"],
        accept: [["help", "home"], ["again"], ["repeat"], ["slowly"]],
        tip: {
          en: 'Asking for help at home is a strong question. If you missed something, say: "Again, please."',
          es: 'Preguntar cómo ayudar en casa es una buena pregunta. Si no entendió algo, diga: "Again, please."',
        },
      },
      {
        luma: {
          en: "Is there anything else you want to ask?",
          es: "¿Hay algo más que quiera preguntar?",
        },
        frames: ["Thank you for your time.", "Can we talk again next month?"],
        accept: [["thank"], ["talk", "again"], ["next", "month"]],
        tip: {
          en: 'End kindly. "Thank you for your time" works in any meeting.',
          es: 'Termine con amabilidad. "Thank you for your time" sirve en cualquier reunión.',
        },
      },
    ],
    transfer: "progress-talk",
    card: [
      "Nice to meet you.",
      "How is my child doing?",
      "How can I help at home?",
      "Can you say that again, please?",
      "Thank you for your time.",
    ],
  },
  {
    id: "conference-prep",
    level: "everyday",
    place: {
      en: "At home, getting ready for a conference",
      es: "En casa, preparándose para una reunión con el maestro",
    },
    role: {
      en: "Luma, your practice partner, pretending to be the teacher (pretend)",
      es: "Luma, su compañera de práctica, que simula ser la maestra (simulada)",
    },
    goal: {
      en: "Practice three things to say at a parent-teacher conference.",
      es: "Practicar tres cosas para decir en una reunión con el maestro.",
    },
    words: [
      { en: "conference", es: "reunión con el maestro" },
      { en: "ask about", es: "preguntar sobre" },
      { en: "good at", es: "bueno para" },
      { en: "likes", es: "le gusta" },
      { en: "slowly", es: "despacio" },
      { en: "interpreter", es: "intérprete" },
    ],
    model: [
      {
        who: "luma",
        en: "Let's practice. What is one thing you want to ask the teacher?",
        es: "Practiquemos. ¿Qué es una cosa que quiere preguntarle al maestro?",
      },
      { who: "you", en: "I want to ask about reading.", es: "Quiero preguntar sobre la lectura." },
      {
        who: "luma",
        en: "Good. What do you want the teacher to know about your child?",
        es: "Bien. ¿Qué quiere que el maestro sepa sobre su hijo?",
      },
      { who: "you", en: "My child likes math.", es: "A mi hijo le gustan las matemáticas." },
    ],
    turns: [
      {
        luma: {
          en: "Let's practice. What is one thing you want to ask the teacher?",
          es: "Practiquemos. ¿Qué es una cosa que quiere preguntarle al maestro?",
        },
        frames: ["I want to ask about reading.", "I want to ask about ___."],
        accept: [["ask", "about"], ["question"], ["want", "know"]],
        tip: {
          en: 'Start with "I want to ask about" and add one topic: reading, math, homework.',
          es: 'Empiece con "I want to ask about" y agregue un tema: reading, math, homework.',
        },
      },
      {
        luma: {
          en: "Good. What do you want the teacher to know about your child?",
          es: "Bien. ¿Qué quiere que el maestro sepa sobre su hijo?",
        },
        frames: ["My child likes ___.", "My child is good at ___.", "My child is shy in class."],
        accept: [
          ["child", "likes"],
          ["child", "good"],
          ["child", "shy"],
          ["child", "learns"],
        ],
        tip: {
          en: 'Tell the teacher one good thing: "My child likes drawing." It helps the teacher know your child.',
          es: 'Cuéntele al maestro algo positivo: "My child likes drawing." Le ayuda a conocer a su hijo.',
        },
      },
      {
        luma: {
          en: "What can you say if you do not understand the teacher?",
          es: "¿Qué puede decir si no entiende al maestro?",
        },
        frames: ["Can you speak more slowly, please?", "Can I have an interpreter, please?"],
        accept: [["slowly"], ["interpreter"], ["translator"], ["again"], ["repeat"]],
        tip: {
          en: 'You can ask for an interpreter. Schools should provide one for free. You can also say: "Slowly, please."',
          es: 'Usted puede pedir un intérprete. Las escuelas deben ofrecerlo gratis. También puede decir: "Slowly, please."',
        },
      },
      {
        luma: {
          en: "Last one. How will you end the meeting?",
          es: "La última. ¿Cómo terminará la reunión?",
        },
        frames: ["Thank you for your help.", "Can I write to you with questions?"],
        accept: [["thank"], ["write", "questions"], ["write", "you"]],
        tip: {
          en: '"Thank you for your help" is a friendly way to close. You can also ask to write with questions later.',
          es: '"Thank you for your help" es una forma amable de cerrar. También puede pedir escribirle con preguntas después.',
        },
      },
    ],
    transfer: "teacher-meeting",
    card: [
      "I want to ask about ___.",
      "My child likes ___.",
      "Can you speak more slowly, please?",
      "I need an interpreter, please.",
      "Thank you for your help.",
    ],
  },
  {
    id: "call-office",
    level: "some",
    place: {
      en: "A phone call to the school office",
      es: "Una llamada telefónica a la oficina de la escuela",
    },
    role: {
      en: "A school office worker (pretend)",
      es: "Una persona de la oficina de la escuela (simulada)",
    },
    goal: {
      en: "Call the school and ask to talk to the teacher.",
      es: "Llamar a la escuela y pedir hablar con el maestro.",
    },
    words: [
      { en: "office", es: "oficina" },
      { en: "teacher", es: "maestro" },
      { en: "message", es: "mensaje" },
      { en: "call back", es: "devolver la llamada" },
      { en: "question", es: "pregunta" },
      { en: "slowly", es: "despacio" },
    ],
    model: [
      {
        who: "luma",
        en: "School office. How can I help you?",
        es: "Oficina de la escuela. ¿En qué puedo ayudarle?",
      },
      {
        who: "you",
        en: "Hello. I need some help, please.",
        es: "Hola. Necesito ayuda, por favor.",
      },
      { who: "luma", en: "Sure. What is your question?", es: "Claro. ¿Cuál es su pregunta?" },
      {
        who: "you",
        en: "Can I talk to my child's teacher?",
        es: "¿Puedo hablar con el maestro de mi hijo?",
      },
    ],
    turns: [
      {
        luma: {
          en: "School office. How can I help you?",
          es: "Oficina de la escuela. ¿En qué puedo ayudarle?",
        },
        frames: ["Hello. I need some help, please.", "Hello. I have a question."],
        accept: [["help"], ["question"], ["need"]],
        tip: {
          en: 'Start simple: "I need some help" or "I have a question."',
          es: 'Empiece sencillo: "I need some help" o "I have a question."',
        },
      },
      {
        luma: { en: "Sure. What is your question?", es: "Claro. ¿Cuál es su pregunta?" },
        frames: ["Can I talk to my child's teacher?", "I want to leave a message for the teacher."],
        accept: [
          ["talk", "teacher"],
          ["speak", "teacher"],
          ["message", "teacher"],
        ],
        tip: {
          en: 'Say who you want to reach: "Can I talk to the teacher?"',
          es: 'Diga con quién quiere hablar: "Can I talk to the teacher?"',
        },
      },
      {
        luma: {
          en: "The teacher is in class right now. Can I take a message?",
          es: "El maestro está en clase ahora. ¿Quiere dejar un mensaje?",
        },
        frames: [
          "Yes. Please ask the teacher to call me.",
          "Can you say that again, please?",
          "Do you speak Spanish?",
        ],
        accept: [["call", "me"], ["call", "back"], ["again"], ["spanish"], ["slowly"]],
        tip: {
          en: 'Ask for a call back: "Please call me." If it was too fast, say: "Again, please."',
          es: 'Pida que le devuelvan la llamada: "Please call me." Si fue muy rápido, diga: "Again, please."',
        },
      },
    ],
    transfer: "report-absence",
    card: [
      "I need some help, please.",
      "Can I talk to the teacher?",
      "Please call me back.",
      "Can you say that again, please?",
      "Thank you. Goodbye.",
    ],
  },
  {
    id: "report-absence",
    level: "some",
    place: {
      en: "A call or message to the school attendance office",
      es: "Una llamada o mensaje a la oficina de asistencia",
    },
    role: {
      en: "An attendance office worker (pretend)",
      es: "Una persona de la oficina de asistencia (simulada)",
    },
    goal: {
      en: "Tell the school your child will be absent, and ask for an interpreter if you need one.",
      es: "Avisar a la escuela que su hijo faltará y pedir un intérprete si lo necesita.",
    },
    words: [
      { en: "absent", es: "ausente" },
      { en: "today", es: "hoy" },
      { en: "sick", es: "enfermo" },
      { en: "come back", es: "regresar" },
      { en: "tomorrow", es: "mañana" },
      { en: "interpreter", es: "intérprete" },
    ],
    model: [
      {
        who: "luma",
        en: "Attendance office. How can I help?",
        es: "Oficina de asistencia. ¿En qué puedo ayudarle?",
      },
      { who: "you", en: "My child is absent today.", es: "Mi hijo está ausente hoy." },
      {
        who: "luma",
        en: "Thank you. Can you tell me the reason?",
        es: "Gracias. ¿Puede decirme el motivo?",
      },
      { who: "you", en: "My child is sick.", es: "Mi hijo está enfermo." },
    ],
    turns: [
      {
        luma: {
          en: "Attendance office. How can I help?",
          es: "Oficina de asistencia. ¿En qué puedo ayudarle?",
        },
        frames: ["My child is absent today.", "My child will be absent tomorrow."],
        accept: [
          ["child", "absent"],
          ["child", "not", "school"],
          ["child", "sick"],
        ],
        tip: {
          en: 'Say it plainly: "My child is absent today." The school only needs to know about the absence.',
          es: 'Dígalo con sencillez: "My child is absent today." La escuela solo necesita saber de la ausencia.',
        },
      },
      {
        luma: {
          en: "Thank you. Can you tell me the reason?",
          es: "Gracias. ¿Puede decirme el motivo?",
        },
        frames: ["My child is sick.", "We have a family appointment."],
        accept: [["sick"], ["appointment"], ["family"]],
        tip: {
          en: 'One short reason is enough: "My child is sick" or "We have a family appointment."',
          es: 'Un motivo breve es suficiente: "My child is sick" o "We have a family appointment."',
        },
      },
      {
        luma: {
          en: "Okay. Will your child come back tomorrow?",
          es: "De acuerdo. ¿Su hijo regresará mañana?",
        },
        frames: ["Yes, my child will come back tomorrow.", "I will call you again on ___."],
        accept: [
          ["back", "tomorrow"],
          ["come", "back"],
          ["call", "again"],
        ],
        tip: {
          en: 'Try: "My child will come back tomorrow." If you are not sure, say: "I will call you again."',
          es: 'Pruebe: "My child will come back tomorrow." Si no está seguro, diga: "I will call you again."',
        },
      },
      {
        luma: { en: "Is there anything else you need?", es: "¿Necesita algo más?" },
        frames: ["Can I have an interpreter, please?", "Can you speak more slowly, please?"],
        accept: [["interpreter"], ["translator"], ["slowly"], ["spanish"]],
        tip: {
          en: 'You can ask for an interpreter. Schools should provide one for free. Say: "An interpreter, please."',
          es: 'Usted puede pedir un intérprete. Las escuelas deben ofrecerlo gratis. Diga: "An interpreter, please."',
        },
      },
    ],
    transfer: "call-office",
    card: [
      "My child is absent today.",
      "My child is sick.",
      "My child will come back tomorrow.",
      "I need an interpreter, please.",
    ],
  },
  {
    id: "ask-interpreter",
    level: "some",
    place: { en: "The front desk at a school", es: "La recepción de una escuela" },
    role: { en: "A front desk worker (pretend)", es: "Una persona de la recepción (simulada)" },
    goal: {
      en: "Ask for an interpreter for a school meeting.",
      es: "Pedir un intérprete para una reunión en la escuela.",
    },
    words: [
      { en: "interpreter", es: "intérprete" },
      { en: "translator", es: "traductor" },
      { en: "by phone", es: "por teléfono" },
      { en: "in person", es: "en persona" },
      { en: "meeting", es: "reunión" },
      { en: "free", es: "gratis" },
    ],
    model: [
      { who: "luma", en: "Hello. Can I help you?", es: "Hola. ¿Puedo ayudarle?" },
      {
        who: "you",
        en: "I need an interpreter, please.",
        es: "Necesito un intérprete, por favor.",
      },
      {
        who: "luma",
        en: "Of course. It is free. What language do you speak?",
        es: "Claro. Es gratis. ¿Qué idioma habla?",
      },
      { who: "you", en: "I speak Spanish.", es: "Hablo español." },
    ],
    turns: [
      {
        luma: { en: "Hello. Can I help you?", es: "Hola. ¿Puedo ayudarle?" },
        frames: ["I need an interpreter, please.", "I speak Spanish. Can you help me?"],
        accept: [["interpreter"], ["translator"], ["spanish", "help"]],
        tip: {
          en: 'You can ask for an interpreter. Schools should provide one for free. Say: "I need an interpreter, please."',
          es: 'Usted puede pedir un intérprete. Las escuelas deben ofrecerlo gratis. Diga: "I need an interpreter, please."',
        },
      },
      {
        luma: { en: "What language do you speak?", es: "¿Qué idioma habla?" },
        frames: ["I speak Spanish.", "Spanish, please."],
        accept: [["spanish"], ["espanol"]],
        tip: {
          en: 'Just name your language: "Spanish." One word is fine.',
          es: 'Solo diga su idioma: "Spanish." Con una palabra basta.',
        },
      },
      {
        luma: {
          en: "Do you want the interpreter in person or by phone?",
          es: "¿Quiere el intérprete en persona o por teléfono?",
        },
        frames: ["By phone is fine.", "In person, please."],
        accept: [["phone"], ["person"], ["either"]],
        tip: {
          en: 'Choose one: "By phone" or "In person." Both are fine.',
          es: 'Elija una: "By phone" o "In person." Las dos están bien.',
        },
      },
      {
        luma: { en: "Is this for a meeting?", es: "¿Es para una reunión?" },
        frames: [
          "Yes, it is for a meeting with the teacher.",
          "Yes. I need the interpreter on ___.",
        ],
        accept: [["meeting"], ["teacher"], ["yes"]],
        tip: {
          en: 'Say "Yes, for a meeting." You can add who the meeting is with.',
          es: 'Diga "Yes, for a meeting." Puede agregar con quién es la reunión.',
        },
      },
    ],
    transfer: "doctor-appointment",
    card: [
      "I need an interpreter, please.",
      "I speak Spanish.",
      "By phone is fine.",
      "In person, please.",
      "It is for a meeting with the teacher.",
    ],
  },
  {
    id: "homework-question",
    level: "some",
    place: {
      en: "A message to the teacher about homework",
      es: "Un mensaje al maestro sobre la tarea",
    },
    role: {
      en: "Your child's teacher, answering by message (pretend)",
      es: "El maestro de su hijo, que responde por mensaje (simulado)",
    },
    goal: {
      en: "Tell the teacher you need help understanding the homework.",
      es: "Decirle al maestro que necesita ayuda para entender la tarea.",
    },
    words: [
      { en: "homework", es: "tarea" },
      { en: "understand", es: "entender" },
      { en: "directions", es: "instrucciones" },
      { en: "hard", es: "difícil" },
      { en: "example", es: "ejemplo" },
      { en: "show me", es: "muéstreme" },
    ],
    model: [
      { who: "luma", en: "Hello. How can I help?", es: "Hola. ¿En qué puedo ayudarle?" },
      { who: "you", en: "I do not understand the homework.", es: "No entiendo la tarea." },
      { who: "luma", en: "Which part is hard?", es: "¿Qué parte es difícil?" },
      {
        who: "you",
        en: "The directions are hard to read.",
        es: "Las instrucciones son difíciles de leer.",
      },
    ],
    turns: [
      {
        luma: { en: "Hello. How can I help?", es: "Hola. ¿En qué puedo ayudarle?" },
        frames: ["I do not understand the homework.", "I have a question about the homework."],
        accept: [
          ["not", "understand"],
          ["question", "homework"],
          ["homework", "help"],
        ],
        tip: {
          en: 'Say what is not clear: "I do not understand the homework."',
          es: 'Diga qué no está claro: "I do not understand the homework."',
        },
      },
      {
        luma: { en: "Which part is hard?", es: "¿Qué parte es difícil?" },
        frames: ["The math problems are hard.", "The directions are hard to read."],
        accept: [["math"], ["directions"], ["reading"], ["hard"]],
        tip: {
          en: 'Name the part: "the directions," "the math problems," or "the reading."',
          es: 'Nombre la parte: "the directions," "the math problems" o "the reading."',
        },
      },
      {
        luma: {
          en: "I can send an example. Would that help?",
          es: "Puedo enviarle un ejemplo. ¿Le ayudaría?",
        },
        frames: ["Yes, an example helps. Thank you.", "Can you show me one example?"],
        accept: [["example"], ["show", "me"], ["yes"]],
        tip: {
          en: 'Say "Yes, an example, please." Asking for an example is a smart way to learn.',
          es: 'Diga "Yes, an example, please." Pedir un ejemplo es una buena manera de aprender.',
        },
      },
    ],
    transfer: "pharmacy-help",
    card: [
      "I do not understand the homework.",
      "The directions are hard to read.",
      "Can you show me one example?",
      "Thank you for your help.",
    ],
  },
  {
    id: "school-schedule",
    level: "some",
    place: {
      en: "A call or visit to the school office",
      es: "Una llamada o visita a la oficina de la escuela",
    },
    role: {
      en: "A school office worker (pretend)",
      es: "Una persona de la oficina de la escuela (simulada)",
    },
    goal: {
      en: "Ask what time school starts and ends.",
      es: "Preguntar a qué hora empieza y termina la escuela.",
    },
    words: [
      { en: "start", es: "empezar" },
      { en: "end", es: "terminar" },
      { en: "pick-up", es: "recoger" },
      { en: "early day", es: "día de salida temprano" },
      { en: "what time", es: "a qué hora" },
      { en: "Monday", es: "lunes" },
    ],
    model: [
      { who: "luma", en: "Hello. How can I help you?", es: "Hola. ¿En qué puedo ayudarle?" },
      { who: "you", en: "What time does school start?", es: "¿A qué hora empieza la escuela?" },
      {
        who: "luma",
        en: "School starts at eight thirty. Anything else?",
        es: "La escuela empieza a las ocho y media. ¿Algo más?",
      },
      { who: "you", en: "What time does school end?", es: "¿A qué hora termina la escuela?" },
    ],
    turns: [
      {
        luma: { en: "Hello. How can I help you?", es: "Hola. ¿En qué puedo ayudarle?" },
        frames: ["What time does school start?", "What time does school begin?"],
        accept: [
          ["time", "start"],
          ["time", "begin"],
          ["what", "time"],
        ],
        tip: {
          en: 'Use "What time" to ask about a clock time: "What time does school start?"',
          es: 'Use "What time" para preguntar una hora: "What time does school start?"',
        },
      },
      {
        luma: {
          en: "School starts at eight thirty. Anything else?",
          es: "La escuela empieza a las ocho y media. ¿Algo más?",
        },
        frames: ["What time does school end?", "What time is pick-up?"],
        accept: [["time", "end"], ["pick", "up"], ["pickup"], ["what", "time"]],
        tip: {
          en: 'Ask about the end of the day: "What time does school end?" or "What time is pick-up?"',
          es: 'Pregunte por la salida: "What time does school end?" o "What time is pick-up?"',
        },
      },
      {
        luma: {
          en: "School ends at three. Some days are early days, and pick-up is at noon.",
          es: "La escuela termina a las tres. Algunos días son de salida temprano, y la salida es a mediodía.",
        },
        frames: [
          "Is there school on Friday?",
          "Is there school on ___?",
          "Is tomorrow an early day?",
        ],
        accept: [
          ["there", "school"],
          ["school", "friday"],
          ["early", "day"],
        ],
        tip: {
          en: 'Ask about a day: "Is there school on Friday?" or "Is tomorrow an early day?"',
          es: 'Pregunte por un día: "Is there school on Friday?" o "Is tomorrow an early day?"',
        },
      },
    ],
    transfer: "work-schedule",
    card: [
      "What time does school start?",
      "What time does school end?",
      "What time is pick-up?",
      "Is there school on Friday?",
    ],
  },
  {
    id: "progress-talk",
    level: "everyday",
    place: { en: "A parent-teacher conference", es: "Una reunión de padres y maestros" },
    role: { en: "Mr. Johnson, a teacher (pretend)", es: "El Sr. Johnson, un maestro (simulado)" },
    goal: {
      en: "Ask how your child is doing and what to practice at home.",
      es: "Preguntar cómo le va a su hijo y qué practicar en casa.",
    },
    words: [
      { en: "progress", es: "progreso" },
      { en: "working hard", es: "esforzándose" },
      { en: "practice", es: "practicar" },
      { en: "at home", es: "en casa" },
      { en: "a little hard", es: "un poco difícil" },
      { en: "next month", es: "el próximo mes" },
    ],
    model: [
      {
        who: "luma",
        en: "Your child is working hard in reading.",
        es: "Su hijo se está esforzando mucho en lectura.",
      },
      {
        who: "you",
        en: "That is good to hear. How is math?",
        es: "Me alegra escucharlo. ¿Cómo va en matemáticas?",
      },
      {
        who: "luma",
        en: "Math is a little hard. Fractions are new this month.",
        es: "Matemáticas le cuesta un poco. Las fracciones son nuevas este mes.",
      },
      { who: "you", en: "What can we practice at home?", es: "¿Qué podemos practicar en casa?" },
    ],
    turns: [
      {
        luma: {
          en: "Your child is working hard in reading.",
          es: "Su hijo se está esforzando mucho en lectura.",
        },
        frames: ["That is good to hear. How is math?", "Thank you. What is hard for my child?"],
        accept: [
          ["how", "math"],
          ["what", "hard"],
          ["hard", "child"],
        ],
        tip: {
          en: 'React, then ask: "That is good to hear. How is math?"',
          es: 'Reaccione y luego pregunte: "That is good to hear. How is math?"',
        },
      },
      {
        luma: {
          en: "Math is a little hard. Fractions are new this month.",
          es: "Matemáticas le cuesta un poco. Las fracciones son nuevas este mes.",
        },
        frames: ["What can we practice at home?", "How can I help my child at home?"],
        accept: [
          ["practice", "home"],
          ["help", "home"],
          ["help", "child"],
        ],
        tip: {
          en: 'Ask for a plan: "What can we practice at home?"',
          es: 'Pida un plan: "What can we practice at home?"',
        },
      },
      {
        luma: {
          en: "Ten minutes a night is enough. Can you do that?",
          es: "Diez minutos cada noche son suficientes. ¿Puede hacerlo?",
        },
        frames: ["Yes, I can do that.", "Can you give me an example?"],
        accept: [["yes"], ["example"], ["can", "do"]],
        tip: {
          en: 'Answer "Yes, I can." If you need more detail, ask: "Can you give me an example?"',
          es: 'Responda "Yes, I can." Si necesita más detalle, pregunte: "Can you give me an example?"',
        },
      },
      {
        luma: {
          en: "Would you like to meet again in a few weeks?",
          es: "¿Le gustaría que nos reunamos otra vez en unas semanas?",
        },
        frames: ["Yes, please. Thank you.", "Can you send me a note?"],
        accept: [["yes"], ["thank"], ["note"], ["meet", "again"]],
        tip: {
          en: 'Say "Yes, please. Thank you." You can also ask for a written note.',
          es: 'Diga "Yes, please. Thank you." También puede pedir una nota por escrito.',
        },
      },
    ],
    transfer: "teacher-meeting",
    card: [
      "How is my child doing?",
      "What can we practice at home?",
      "Can you give me an example?",
      "Can you send me a note?",
      "Thank you for your time.",
    ],
  },
  {
    id: "library-card",
    level: "new",
    place: { en: "The public library desk", es: "El mostrador de la biblioteca pública" },
    role: { en: "A librarian (pretend)", es: "Una bibliotecaria (simulada)" },
    goal: {
      en: "Ask for a library card and find children's books.",
      es: "Pedir una tarjeta de biblioteca y encontrar libros para niños.",
    },
    words: [
      { en: "library card", es: "tarjeta de biblioteca" },
      { en: "books", es: "libros" },
      { en: "for me", es: "para mí" },
      { en: "for my child", es: "para mi hijo" },
      { en: "borrow", es: "pedir prestado" },
    ],
    model: [
      { who: "luma", en: "Hello! Can I help you?", es: "¡Hola! ¿Puedo ayudarle?" },
      { who: "you", en: "A library card, please.", es: "Una tarjeta de biblioteca, por favor." },
      {
        who: "luma",
        en: "Is the card for you or for your child?",
        es: "¿La tarjeta es para usted o para su hijo?",
      },
      { who: "you", en: "It is for me.", es: "Es para mí." },
    ],
    turns: [
      {
        luma: { en: "Hello! Can I help you?", es: "¡Hola! ¿Puedo ayudarle?" },
        frames: ["I want a library card, please.", "A library card, please."],
        accept: [["library", "card"]],
        tip: {
          en: 'Three words are enough: "Library card, please."',
          es: 'Con tres palabras basta: "Library card, please."',
        },
      },
      {
        luma: {
          en: "Is the card for you or for your child?",
          es: "¿La tarjeta es para usted o para su hijo?",
        },
        frames: ["It is for me.", "It is for my child."],
        accept: [
          ["for", "me"],
          ["for", "child"],
          ["for", "my"],
        ],
        tip: {
          en: 'Say "For me" or "For my child."',
          es: 'Diga "For me" o "For my child."',
        },
      },
      {
        luma: {
          en: "Do you want to borrow books today?",
          es: "¿Quiere pedir libros prestados hoy?",
        },
        frames: ["Yes, books for children, please.", "Where are the children's books?"],
        accept: [["books"], ["yes"], ["children"]],
        tip: {
          en: 'Say "Yes, books, please" or ask "Where are the books?"',
          es: 'Diga "Yes, books, please" o pregunte "Where are the books?"',
        },
      },
    ],
    transfer: "grocery",
    card: [
      "A library card, please.",
      "It is for me.",
      "Where are the children's books?",
      "Thank you.",
    ],
  },
  {
    id: "grocery",
    level: "new",
    place: { en: "The grocery store", es: "El supermercado" },
    role: { en: "A store worker (pretend)", es: "Un empleado de la tienda (simulado)" },
    goal: {
      en: "Ask where something is and how much it costs.",
      es: "Preguntar dónde está algo y cuánto cuesta.",
    },
    words: [
      { en: "where", es: "dónde" },
      { en: "milk", es: "leche" },
      { en: "how much", es: "cuánto cuesta" },
      { en: "bag", es: "bolsa" },
      { en: "aisle", es: "pasillo" },
    ],
    model: [
      {
        who: "luma",
        en: "Hi! Can I help you find something?",
        es: "¡Hola! ¿Puedo ayudarle a encontrar algo?",
      },
      { who: "you", en: "Where is the milk?", es: "¿Dónde está la leche?" },
      { who: "luma", en: "Aisle five, on the left.", es: "Pasillo cinco, a la izquierda." },
      { who: "you", en: "Thank you. How much is it?", es: "Gracias. ¿Cuánto cuesta?" },
    ],
    turns: [
      {
        luma: {
          en: "Hi! Can I help you find something?",
          es: "¡Hola! ¿Puedo ayudarle a encontrar algo?",
        },
        frames: ["Where is the milk?", "Where are the eggs?", "Where is ___?"],
        accept: [
          ["where", "milk"],
          ["where", "eggs"],
          ["where", "is"],
          ["where", "are"],
        ],
        tip: {
          en: 'Start with "Where is" and add the food: "Where is the milk?"',
          es: 'Empiece con "Where is" y agregue el producto: "Where is the milk?"',
        },
      },
      {
        luma: { en: "Aisle five, on the left.", es: "Pasillo cinco, a la izquierda." },
        frames: ["Thank you. How much is it?", "How much is this?"],
        accept: [["how", "much"], ["price"]],
        tip: {
          en: 'To ask the price, say "How much is it?"',
          es: 'Para preguntar el precio, diga "How much is it?"',
        },
      },
      {
        luma: {
          en: "That is three dollars. Do you need a bag?",
          es: "Son tres dólares. ¿Necesita una bolsa?",
        },
        frames: ["Yes, a bag, please.", "No, thank you."],
        accept: [["bag"], ["yes"], ["no", "thank"]],
        tip: {
          en: 'Say "Yes, please" or "No, thank you."',
          es: 'Diga "Yes, please" o "No, thank you."',
        },
      },
    ],
    transfer: "library-card",
    card: ["Where is the milk?", "How much is this?", "A bag, please.", "No, thank you."],
  },
  {
    id: "bus-ride",
    level: "new",
    place: { en: "A bus stop", es: "Una parada de autobús" },
    role: { en: "A bus driver (pretend)", es: "Un conductor de autobús (simulado)" },
    goal: {
      en: "Ask if the bus goes where you need to go.",
      es: "Preguntar si el autobús va al lugar al que necesita llegar.",
    },
    words: [
      { en: "bus", es: "autobús" },
      { en: "go to", es: "ir a" },
      { en: "ticket", es: "boleto" },
      { en: "stop", es: "parada" },
      { en: "get off", es: "bajarse" },
    ],
    model: [
      { who: "luma", en: "Good morning. Where are you going?", es: "Buenos días. ¿A dónde va?" },
      { who: "you", en: "Does this bus go to the school?", es: "¿Este autobús va a la escuela?" },
      { who: "luma", en: "Yes, this bus goes there.", es: "Sí, este autobús va allí." },
      { who: "you", en: "How much is the ticket?", es: "¿Cuánto cuesta el boleto?" },
    ],
    turns: [
      {
        luma: { en: "Good morning. Where are you going?", es: "Buenos días. ¿A dónde va?" },
        frames: ["I am going to the school.", "Does this bus go to ___?"],
        accept: [
          ["bus", "go"],
          ["going", "to"],
          ["go", "to"],
        ],
        tip: {
          en: 'Say the place: "Does this bus go to the school?"',
          es: 'Diga el lugar: "Does this bus go to the school?"',
        },
      },
      {
        luma: { en: "Yes, this bus goes there.", es: "Sí, este autobús va allí." },
        frames: ["How much is the ticket?", "How much is it?"],
        accept: [["how", "much"], ["ticket"], ["fare"]],
        tip: {
          en: 'Ask the price: "How much is the ticket?"',
          es: 'Pregunte el precio: "How much is the ticket?"',
        },
      },
      {
        luma: { en: "Two dollars. Please sit down.", es: "Dos dólares. Por favor, siéntese." },
        frames: ["Can you tell me when to get off?", "Please tell me the stop."],
        accept: [["tell", "me"], ["stop"], ["get", "off"]],
        tip: {
          en: 'Ask for help at your stop: "Please tell me the stop."',
          es: 'Pida ayuda en su parada: "Please tell me the stop."',
        },
      },
    ],
    transfer: "pharmacy-help",
    card: [
      "Does this bus go to ___?",
      "How much is the ticket?",
      "Please tell me the stop.",
      "Thank you.",
    ],
  },
  {
    id: "doctor-appointment",
    level: "some",
    place: { en: "A phone call to a clinic", es: "Una llamada telefónica a una clínica" },
    role: { en: "A clinic receptionist (pretend)", es: "Una recepcionista de clínica (simulada)" },
    goal: {
      en: "Make an appointment and ask for an interpreter. Luma does not give medical advice.",
      es: "Hacer una cita y pedir un intérprete. Luma no da consejos médicos.",
    },
    words: [
      { en: "appointment", es: "cita" },
      { en: "morning", es: "mañana (parte del día)" },
      { en: "afternoon", es: "tarde" },
      { en: "interpreter", es: "intérprete" },
      { en: "repeat", es: "repetir" },
      { en: "early", es: "temprano" },
    ],
    model: [
      {
        who: "luma",
        en: "Hello, clinic. How can I help you?",
        es: "Hola, clínica. ¿En qué puedo ayudarle?",
      },
      { who: "you", en: "I want to make an appointment.", es: "Quiero hacer una cita." },
      { who: "luma", en: "What day works for you?", es: "¿Qué día le conviene?" },
      { who: "you", en: "Monday morning, please.", es: "El lunes por la mañana, por favor." },
    ],
    turns: [
      {
        luma: {
          en: "Hello, clinic. How can I help you?",
          es: "Hola, clínica. ¿En qué puedo ayudarle?",
        },
        frames: ["I want to make an appointment.", "I need an appointment, please."],
        accept: [["appointment"], ["see", "doctor"]],
        tip: {
          en: 'Say "I want to make an appointment." You do not need to explain more on this call.',
          es: 'Diga "I want to make an appointment." No necesita explicar más en esta llamada.',
        },
      },
      {
        luma: { en: "What day works for you?", es: "¿Qué día le conviene?" },
        frames: ["Monday morning, please.", "Do you have an appointment on ___?"],
        accept: [["morning"], ["afternoon"], ["monday"], ["appointment", "on"]],
        tip: {
          en: 'Name a day and a time: "Monday morning, please."',
          es: 'Diga un día y un horario: "Monday morning, please."',
        },
      },
      {
        luma: {
          en: "Okay. Do you need anything else for the visit?",
          es: "Muy bien. ¿Necesita algo más para la visita?",
        },
        frames: ["I need an interpreter, please.", "Can you speak slowly, please?"],
        accept: [["interpreter"], ["translator"], ["spanish", "help"], ["slowly"]],
        tip: {
          en: 'Many clinics offer an interpreter. It is fine to ask: "I need an interpreter, please."',
          es: 'Muchas clínicas ofrecen un intérprete. Está bien pedirlo: "I need an interpreter, please."',
        },
      },
      {
        luma: {
          en: "Yes, we can do that. Please arrive ten minutes early.",
          es: "Sí, podemos hacerlo. Por favor, llegue diez minutos antes.",
        },
        frames: ["Can you repeat the day and time?", "Thank you. See you then."],
        accept: [["repeat"], ["again"], ["thank"]],
        tip: {
          en: 'Checking is smart: "Can you repeat the day and time?"',
          es: 'Confirmar es buena idea: "Can you repeat the day and time?"',
        },
      },
    ],
    transfer: "call-office",
    card: [
      "I want to make an appointment.",
      "Monday morning, please.",
      "I need an interpreter, please.",
      "Can you repeat the day and time?",
    ],
  },
  {
    id: "work-schedule",
    level: "everyday",
    place: {
      en: "A conversation with your supervisor at work",
      es: "Una conversación con su supervisor en el trabajo",
    },
    role: { en: "Your supervisor (pretend)", es: "Su supervisor (simulado)" },
    goal: {
      en: "Ask about your schedule and ask for time off for a school meeting.",
      es: "Preguntar por su horario y pedir permiso para una reunión en la escuela.",
    },
    words: [
      { en: "schedule", es: "horario" },
      { en: "leave early", es: "salir temprano" },
      { en: "day off", es: "día libre" },
      { en: "school meeting", es: "reunión en la escuela" },
      { en: "confirm", es: "confirmar" },
      { en: "week", es: "semana" },
    ],
    model: [
      {
        who: "luma",
        en: "Hi. Do you have a question about the schedule?",
        es: "Hola. ¿Tiene alguna pregunta sobre el horario?",
      },
      { who: "you", en: "What is my schedule this week?", es: "¿Cuál es mi horario esta semana?" },
      {
        who: "luma",
        en: "You work Monday to Thursday, eight to four.",
        es: "Usted trabaja de lunes a jueves, de ocho a cuatro.",
      },
      { who: "you", en: "Can I leave early on Thursday?", es: "¿Puedo salir temprano el jueves?" },
    ],
    turns: [
      {
        luma: {
          en: "Hi. Do you have a question about the schedule?",
          es: "Hola. ¿Tiene alguna pregunta sobre el horario?",
        },
        frames: ["What is my schedule this week?", "What time do I start on ___?"],
        accept: [
          ["my", "schedule"],
          ["what", "time"],
          ["schedule", "week"],
        ],
        tip: {
          en: 'Ask directly: "What is my schedule this week?"',
          es: 'Pregunte directamente: "What is my schedule this week?"',
        },
      },
      {
        luma: {
          en: "You work Monday to Thursday, eight to four.",
          es: "Usted trabaja de lunes a jueves, de ocho a cuatro.",
        },
        frames: ["Can I leave early on Thursday?", "Can I have Friday off?"],
        accept: [
          ["leave", "early"],
          ["friday", "off"],
          ["have", "off"],
        ],
        tip: {
          en: 'Use "Can I" to ask for permission: "Can I leave early on Thursday?"',
          es: 'Use "Can I" para pedir permiso: "Can I leave early on Thursday?"',
        },
      },
      {
        luma: { en: "Why do you need it?", es: "¿Para qué lo necesita?" },
        frames: ["I have a school meeting for my child.", "I have a family appointment."],
        accept: [["school", "meeting"], ["appointment"], ["family"]],
        tip: {
          en: 'Give one short reason: "I have a school meeting."',
          es: 'Dé un motivo corto: "I have a school meeting."',
        },
      },
      {
        luma: {
          en: "Okay. Please send me a message to confirm.",
          es: "Está bien. Por favor, envíeme un mensaje para confirmar.",
        },
        frames: ["Thank you. I will send a message.", "Can I tell you tomorrow?"],
        accept: [["thank"], ["send", "message"], ["tell", "tomorrow"]],
        tip: {
          en: 'Say "Thank you. I will send a message."',
          es: 'Diga "Thank you. I will send a message."',
        },
      },
    ],
    transfer: "school-schedule",
    card: [
      "What is my schedule this week?",
      "Can I leave early on Thursday?",
      "I have a school meeting.",
      "Thank you. I will send a message.",
    ],
  },
  {
    id: "public-signs",
    level: "new",
    place: { en: "Out in the community, reading signs", es: "En la comunidad, leyendo letreros" },
    role: {
      en: "Luma, showing you a sign and asking what it means (pretend)",
      es: "Luma, que le muestra un letrero y le pregunta qué significa (simulada)",
    },
    goal: {
      en: "Say what common signs mean: exit, closed, wet floor, no parking.",
      es: "Decir qué significan letreros comunes: salida, cerrado, piso mojado, prohibido estacionarse.",
    },
    words: [
      { en: "exit", es: "salida" },
      { en: "closed", es: "cerrado" },
      { en: "wet floor", es: "piso mojado" },
      { en: "no parking", es: "prohibido estacionarse" },
      { en: "careful", es: "con cuidado" },
    ],
    model: [
      {
        who: "luma",
        en: "You see a sign: EXIT. What does it mean?",
        es: "Ve un letrero: EXIT. ¿Qué significa?",
      },
      { who: "you", en: "It means the way out.", es: "Significa la salida." },
      {
        who: "luma",
        en: "The sign says CLOSED. What do you do?",
        es: "El letrero dice CLOSED. ¿Qué hace?",
      },
      {
        who: "you",
        en: "It is closed. I come back later.",
        es: "Está cerrado. Regreso más tarde.",
      },
    ],
    turns: [
      {
        luma: {
          en: "You see a sign: EXIT. What does it mean?",
          es: "Ve un letrero: EXIT. ¿Qué significa?",
        },
        frames: ["It means the way out.", "Exit means go out."],
        accept: [["way", "out"], ["go", "out"], ["leave"]],
        tip: {
          en: 'EXIT shows the way out of a building. Try: "The way out."',
          es: 'EXIT indica la salida de un edificio. Pruebe: "The way out."',
        },
      },
      {
        luma: {
          en: "The sign says CLOSED. What do you do?",
          es: "El letrero dice CLOSED. ¿Qué hace?",
        },
        frames: ["It is closed. I come back later.", "I come back tomorrow."],
        accept: [["closed"], ["back", "later"], ["come", "back"]],
        tip: {
          en: 'CLOSED means not open now. Say: "I come back later."',
          es: 'CLOSED significa que no está abierto ahora. Diga: "I come back later."',
        },
      },
      {
        luma: {
          en: "The sign says WET FLOOR. What should you do?",
          es: "El letrero dice WET FLOOR. ¿Qué debe hacer?",
        },
        frames: ["I am careful. I walk slowly.", "I walk slowly."],
        accept: [["careful"], ["slowly"], ["walk"]],
        tip: {
          en: 'WET FLOOR means the floor can be slippery. Say: "I walk slowly."',
          es: 'WET FLOOR significa que el piso puede resbalar. Diga: "I walk slowly."',
        },
      },
      {
        luma: {
          en: "You see NO PARKING. What does it mean?",
          es: "Ve NO PARKING. ¿Qué significa?",
        },
        frames: ["I cannot park here.", "Do not park here."],
        accept: [
          ["not", "park"],
          ["cannot", "park"],
          ["no", "park"],
        ],
        tip: {
          en: 'NO PARKING means you cannot leave a car here. Say: "I cannot park here."',
          es: 'NO PARKING significa que no puede dejar un auto aquí. Diga: "I cannot park here."',
        },
      },
    ],
    transfer: "bus-ride",
    card: [
      "Exit: the way out.",
      "Closed: not open now.",
      "Wet floor: walk slowly.",
      "No parking: do not park here.",
    ],
  },
  {
    id: "small-talk",
    level: "everyday",
    place: {
      en: "School pick-up, chatting with another parent",
      es: "A la salida de la escuela, conversando con otro padre",
    },
    role: { en: "Another parent (pretend)", es: "Otro padre de familia (simulado)" },
    goal: {
      en: "Say hello and keep a short, friendly chat going.",
      es: "Saludar y mantener una conversación breve y amable.",
    },
    words: [
      { en: "nice day", es: "buen día" },
      { en: "kind", es: "amable" },
      { en: "grade", es: "grado" },
      { en: "see you tomorrow", es: "hasta mañana" },
      { en: "have a good day", es: "que tenga un buen día" },
    ],
    model: [
      {
        who: "luma",
        en: "Hi! Nice weather today, right?",
        es: "¡Hola! Qué lindo clima hoy, ¿verdad?",
      },
      { who: "you", en: "Yes, it is a nice day.", es: "Sí, es un día muy bonito." },
      { who: "luma", en: "Do you like this school?", es: "¿Le gusta esta escuela?" },
      {
        who: "you",
        en: "Yes, I like the school. The teachers are kind.",
        es: "Sí, me gusta la escuela. Los maestros son amables.",
      },
    ],
    turns: [
      {
        luma: { en: "Hi! Nice weather today, right?", es: "¡Hola! Qué lindo clima hoy, ¿verdad?" },
        frames: ["Yes, it is a nice day.", "Hello! Yes, it is nice."],
        accept: [["nice", "day"], ["yes", "nice"], ["hello"]],
        tip: {
          en: 'Agree and smile: "Yes, it is a nice day."',
          es: 'Responda con una sonrisa: "Yes, it is a nice day."',
        },
      },
      {
        luma: { en: "Do you like this school?", es: "¿Le gusta esta escuela?" },
        frames: [
          "Yes, I like the school. The teachers are kind.",
          "I like the school. It is new for us.",
        ],
        accept: [["like", "school"], ["teachers"], ["new"]],
        tip: {
          en: 'Say one thing you like: "I like the school."',
          es: 'Diga algo que le guste: "I like the school."',
        },
      },
      {
        luma: { en: "What grade is your child in?", es: "¿En qué grado está su hijo?" },
        frames: ["My child is in grade ___.", "My child is in second grade."],
        accept: [
          ["child", "grade"],
          ["child", "second"],
        ],
        tip: {
          en: 'Use "My child is in grade" and a number. No names are needed.',
          es: 'Use "My child is in grade" y un número. No necesita decir nombres.',
        },
      },
      {
        luma: { en: "Nice! See you tomorrow?", es: "¡Qué bien! ¿Nos vemos mañana?" },
        frames: ["Yes, see you tomorrow. Have a good day!", "Nice to meet you. See you soon."],
        accept: [
          ["see", "you"],
          ["good", "day"],
          ["nice", "meet"],
        ],
        tip: {
          en: 'End with a friendly goodbye: "See you tomorrow. Have a good day!"',
          es: 'Despídase con amabilidad: "See you tomorrow. Have a good day!"',
        },
      },
    ],
    transfer: "teacher-meeting",
    card: [
      "Nice to meet you.",
      "I like the school.",
      "My child is in grade ___.",
      "See you tomorrow. Have a good day!",
    ],
  },
  {
    id: "pharmacy-help",
    level: "new",
    place: { en: "A pharmacy", es: "Una farmacia" },
    role: {
      en: "A pharmacy clerk (pretend). Luma gives no medical advice.",
      es: "Un empleado de farmacia (simulado). Luma no da consejos médicos.",
    },
    goal: {
      en: "Ask where something is and ask to talk to the pharmacist with Spanish help.",
      es: "Preguntar dónde está algo y pedir hablar con el farmacéutico con ayuda en español.",
    },
    words: [
      { en: "where", es: "dónde" },
      { en: "pharmacist", es: "farmacéutico" },
      { en: "aisle", es: "pasillo" },
      { en: "show me", es: "muéstreme" },
      { en: "interpreter", es: "intérprete" },
    ],
    model: [
      { who: "luma", en: "Hello. Can I help you?", es: "Hola. ¿Puedo ayudarle?" },
      { who: "you", en: "Where can I find bandages?", es: "¿Dónde encuentro curitas?" },
      { who: "luma", en: "Aisle four.", es: "Pasillo cuatro." },
      { who: "you", en: "Thank you. Can you show me?", es: "Gracias. ¿Puede mostrarme?" },
    ],
    turns: [
      {
        luma: { en: "Hello. Can I help you?", es: "Hola. ¿Puedo ayudarle?" },
        frames: ["Where can I find bandages?", "Where is ___?"],
        accept: [
          ["where", "bandages"],
          ["where", "find"],
          ["where", "is"],
        ],
        tip: {
          en: 'Start with "Where is" or "Where can I find" and add the item.',
          es: 'Empiece con "Where is" o "Where can I find" y agregue el artículo.',
        },
      },
      {
        luma: { en: "Aisle four.", es: "Pasillo cuatro." },
        frames: ["Thank you. Can you show me?", "Thank you. Where is aisle four?"],
        accept: [["show", "me"], ["thank"], ["where", "aisle"]],
        tip: {
          en: 'If you are not sure, say: "Can you show me?"',
          es: 'Si no está seguro, diga: "Can you show me?"',
        },
      },
      {
        luma: { en: "Do you need anything else?", es: "¿Necesita algo más?" },
        frames: ["Can I talk to the pharmacist?", "I need an interpreter, please."],
        accept: [
          ["talk", "pharmacist"],
          ["speak", "pharmacist"],
          ["interpreter"],
          ["spanish", "help"],
        ],
        tip: {
          en: 'The pharmacist answers health questions. You can say: "Can I talk to the pharmacist? I need Spanish help."',
          es: 'El farmacéutico responde preguntas de salud. Puede decir: "Can I talk to the pharmacist? I need Spanish help."',
        },
      },
    ],
    transfer: "bus-ride",
    card: [
      "Where is ___?",
      "Can you show me?",
      "Can I talk to the pharmacist?",
      "I need Spanish help, please.",
    ],
  },
];
