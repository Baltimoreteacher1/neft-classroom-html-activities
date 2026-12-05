// Luma's school phrasebook: words families meet at school and sentences they can play aloud or show at the office.
// Pure data (Node tests import it). Written by the site's author; the Spanish is a draft awaiting native review.
// Nothing here asks for or names a child, an ID, an address, a status or a diagnosis.

export const PHRASE_GROUPS = [
  { id: "office", title: { en: "At the front office", es: "En la oficina" } },
  { id: "teacher", title: { en: "With the teacher", es: "Con el maestro" } },
  { id: "phone", title: { en: "On the phone", es: "Por teléfono" } },
  { id: "words", title: { en: "School words", es: "Palabras de la escuela" } },
];

export const PHRASES = [
  /* ---------- at the front office ---------- */
  {
    id: "need-interpreter",
    group: "office",
    en: "I need an interpreter, please.",
    es: "Necesito un intérprete, por favor.",
  },
  {
    id: "speak-slowly",
    group: "office",
    en: "Can you speak more slowly, please?",
    es: "¿Puede hablar más despacio, por favor?",
  },
  {
    id: "write-it",
    group: "office",
    en: "Can you write it down for me?",
    es: "¿Me lo puede escribir?",
  },
  {
    id: "pick-up-early",
    group: "office",
    en: "I am here to pick up my child early.",
    es: "Vengo a recoger a mi hijo o hija temprano.",
  },
  {
    id: "drop-off-late",
    group: "office",
    en: "My child is late today. I am sorry.",
    es: "Mi hijo o hija llega tarde hoy. Lo siento.",
  },
  {
    id: "see-teacher",
    group: "office",
    en: "I would like to talk with my child's teacher.",
    es: "Me gustaría hablar con el maestro de mi hijo o hija.",
  },
  {
    id: "forms-language",
    group: "office",
    en: "Do you have this form in Spanish?",
    es: "¿Tiene este formulario en español?",
  },
  {
    id: "where-is",
    group: "office",
    en: "Where is the main office, please?",
    es: "¿Dónde está la oficina principal, por favor?",
  },
  /* ---------- with the teacher ---------- */
  {
    id: "how-doing",
    group: "teacher",
    en: "How is my child doing in class?",
    es: "¿Cómo le va a mi hijo o hija en clase?",
  },
  {
    id: "help-home",
    group: "teacher",
    en: "How can I help at home?",
    es: "¿Cómo puedo ayudar en casa?",
  },
  {
    id: "speaks-home",
    group: "teacher",
    en: "We speak Spanish at home.",
    es: "En casa hablamos español.",
  },
  {
    id: "dont-understand",
    group: "teacher",
    en: "I don't understand. Can you explain again?",
    es: "No entiendo. ¿Puede explicarlo otra vez?",
  },
  {
    id: "show-example",
    group: "teacher",
    en: "Can you show me an example?",
    es: "¿Me puede mostrar un ejemplo?",
  },
  {
    id: "best-contact",
    group: "teacher",
    en: "What is the best way to contact you?",
    es: "¿Cuál es la mejor manera de comunicarme con usted?",
  },
  {
    id: "thank-you",
    group: "teacher",
    en: "Thank you for helping my child.",
    es: "Gracias por ayudar a mi hijo o hija.",
  },
  {
    id: "learning-now",
    group: "teacher",
    en: "What is my child learning in class right now?",
    es: "¿Qué está aprendiendo mi hijo o hija en clase ahora?",
  },
  {
    id: "read-home",
    group: "teacher",
    en: "What can we read together at home?",
    es: "¿Qué podemos leer juntos en casa?",
  },
  {
    id: "english-growing",
    group: "teacher",
    en: "How is my child's English growing?",
    es: "¿Cómo va creciendo el inglés de mi hijo o hija?",
  },
  {
    id: "making-friends",
    group: "teacher",
    en: "Does my child have friends in class?",
    es: "¿Mi hijo o hija tiene amigos en la clase?",
  },
  {
    id: "strong-at",
    group: "teacher",
    en: "What is my child good at?",
    es: "¿En qué es bueno mi hijo o hija?",
  },
  {
    id: "next-meeting",
    group: "teacher",
    en: "Can we meet again in a few weeks?",
    es: "¿Podemos reunirnos otra vez en unas semanas?",
  },
  /* ---------- on the phone ---------- */
  {
    id: "absent-today",
    group: "phone",
    en: "My child is sick and will be absent today.",
    es: "Mi hijo o hija está enfermo y va a faltar hoy.",
  },
  {
    id: "call-back",
    group: "phone",
    en: "Can someone call me back with an interpreter?",
    es: "¿Alguien me puede devolver la llamada con un intérprete?",
  },
  {
    id: "missed-call",
    group: "phone",
    en: "I missed a call from the school.",
    es: "Perdí una llamada de la escuela.",
  },
  {
    id: "repeat-please",
    group: "phone",
    en: "Can you repeat that, please?",
    es: "¿Puede repetir eso, por favor?",
  },
  {
    id: "appointment",
    group: "phone",
    en: "My child has an appointment and will leave early.",
    es: "Mi hijo o hija tiene una cita y va a salir temprano.",
  },
  /* ---------- school words ---------- */
  {
    id: "w-report-card",
    group: "words",
    en: "report card",
    es: "boleta de calificaciones",
    note: {
      en: "A paper that shows how your child is doing in each subject.",
      es: "Un papel que muestra cómo le va a su hijo o hija en cada materia.",
    },
  },
  {
    id: "w-conference",
    group: "words",
    en: "parent-teacher conference",
    es: "conferencia de padres y maestros",
    note: {
      en: "A short meeting with the teacher about your child.",
      es: "Una reunión corta con el maestro sobre su hijo o hija.",
    },
  },
  {
    id: "w-attendance",
    group: "words",
    en: "attendance",
    es: "asistencia",
    note: {
      en: "Being at school every day.",
      es: "Estar en la escuela todos los días.",
    },
  },
  {
    id: "w-absent",
    group: "words",
    en: "absent",
    es: "ausente",
    note: { en: "Not at school.", es: "No está en la escuela." },
  },
  {
    id: "w-tardy",
    group: "words",
    en: "tardy",
    es: "tarde (retraso)",
    note: {
      en: "Arriving after school starts.",
      es: "Llegar después de que empieza la escuela.",
    },
  },
  {
    id: "w-early-dismissal",
    group: "words",
    en: "early dismissal",
    es: "salida temprana",
    note: {
      en: "School ends earlier than usual that day.",
      es: "Ese día la escuela termina más temprano.",
    },
  },
  {
    id: "w-permission-slip",
    group: "words",
    en: "permission slip",
    es: "permiso firmado",
    note: {
      en: "A paper you sign so your child can go on a trip or activity.",
      es: "Un papel que usted firma para que su hijo o hija vaya a una excursión o actividad.",
    },
  },
  {
    id: "w-field-trip",
    group: "words",
    en: "field trip",
    es: "excursión",
    note: {
      en: "A class trip outside the school.",
      es: "Un paseo de la clase fuera de la escuela.",
    },
  },
  {
    id: "w-homework",
    group: "words",
    en: "homework",
    es: "tarea",
    note: {
      en: "Schoolwork to do at home.",
      es: "Trabajo de la escuela para hacer en casa.",
    },
  },
  {
    id: "w-nurse",
    group: "words",
    en: "school nurse",
    es: "enfermera de la escuela",
    note: {
      en: "The person who helps when a child feels sick at school.",
      es: "La persona que ayuda cuando un niño se siente mal en la escuela.",
    },
  },
  {
    id: "w-counselor",
    group: "words",
    en: "school counselor",
    es: "consejero escolar",
    note: {
      en: "A person at school who helps with feelings, friends and plans.",
      es: "Una persona de la escuela que ayuda con sentimientos, amistades y planes.",
    },
  },
  {
    id: "w-esol",
    group: "words",
    en: "ESOL teacher",
    es: "maestro de ESOL",
    note: {
      en: "The teacher who helps students learn English.",
      es: "El maestro que ayuda a los estudiantes a aprender inglés.",
    },
  },
  {
    id: "w-cafeteria",
    group: "words",
    en: "cafeteria",
    es: "cafetería (comedor)",
    note: {
      en: "Where students eat lunch.",
      es: "Donde los estudiantes almuerzan.",
    },
  },
  {
    id: "w-bus-stop",
    group: "words",
    en: "bus stop",
    es: "parada del autobús",
    note: {
      en: "Where your child gets on and off the school bus.",
      es: "Donde su hijo o hija sube y baja del autobús escolar.",
    },
  },
  {
    id: "w-snow-day",
    group: "words",
    en: "school closing",
    es: "cierre de la escuela",
    note: {
      en: "No school that day, often because of weather.",
      es: "Ese día no hay escuela, muchas veces por el clima.",
    },
  },
  {
    id: "w-progress-report",
    group: "words",
    en: "progress report",
    es: "informe de progreso",
    note: {
      en: "A short report in the middle of the grading period.",
      es: "Un informe corto a mitad del periodo de calificaciones.",
    },
  },
  {
    id: "w-picture-day",
    group: "words",
    en: "picture day",
    es: "día de fotos",
    note: {
      en: "The day the school takes a photo of each child.",
      es: "El día en que la escuela toma una foto de cada niño.",
    },
  },
  {
    id: "w-uniform",
    group: "words",
    en: "uniform",
    es: "uniforme",
    note: {
      en: "The clothes the school asks students to wear.",
      es: "La ropa que la escuela pide que usen los estudiantes.",
    },
  },
  {
    id: "w-due",
    group: "words",
    en: "due",
    es: "fecha límite (para entregar)",
    note: {
      en: "The last day to give something back.",
      es: "El último día para entregar algo.",
    },
  },
  {
    id: "w-rsvp",
    group: "words",
    en: "RSVP",
    es: "confirmar asistencia",
    note: {
      en: "Tell the school if you will come.",
      es: "Avise a la escuela si va a venir.",
    },
  },
  {
    id: "w-pta",
    group: "words",
    en: "PTA",
    es: "asociación de padres y maestros",
    note: {
      en: "A group of families and teachers who help the school.",
      es: "Un grupo de familias y maestros que ayuda a la escuela.",
    },
  },
  {
    id: "w-dismissal",
    group: "words",
    en: "dismissal",
    es: "salida",
    note: {
      en: "The time school ends and students go home.",
      es: "La hora en que termina la escuela y los estudiantes se van a casa.",
    },
  },
  {
    id: "w-sign-up",
    group: "words",
    en: "sign up",
    es: "inscribirse / anotarse",
    note: {
      en: "Put your name on a list for something.",
      es: "Poner su nombre en una lista para algo.",
    },
  },
];
