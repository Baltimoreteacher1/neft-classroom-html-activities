// Short, learner-first situations connect the illustrated word bank to real choices.
// Spanish lines are drafts and remain covered by the lab's existing review notice.
export const NEWCOMER_MISSIONS = [
  {
    id: "find-your-class",
    topicId: "school",
    title: { en: "Find your next class", es: "Encuentra tu próxima clase" },
    scene: {
      en: "Your schedule names a room. You need the place where your next class meets.",
      es: "Tu horario indica un salón. Necesitas encontrar el lugar donde se reúne tu próxima clase.",
    },
    prompt: { en: "Which word names that place?", es: "¿Qué palabra nombra ese lugar?" },
    hint: {
      en: "It is the room where you learn with your class.",
      es: "Es el salón donde aprendes con tu clase.",
    },
    answerId: "school-classroom",
    choices: ["school-classroom", "school-teacher", "school-student", "getting-around-office"],
    frame: {
      en: "My next class is in the classroom.",
      es: "Mi próxima clase es en el salón.",
    },
  },
  {
    id: "measure-a-line",
    topicId: "classroom-objects",
    title: { en: "Choose a tool", es: "Elige una herramienta" },
    scene: {
      en: "Your science group needs to measure a line on a diagram. Choose a classroom tool that can show its length.",
      es: "Tu grupo de ciencias necesita medir una línea en un diagrama. Elige una herramienta del salón que muestre su longitud.",
    },
    prompt: { en: "Which word names the tool?", es: "¿Qué palabra nombra la herramienta?" },
    hint: {
      en: "Look for the tool with marks for measuring length.",
      es: "Busca la herramienta con marcas para medir la longitud.",
    },
    answerId: "classroom-objects-ruler",
    choices: ["classroom-objects-ruler", "classroom-objects-marker", "classroom-objects-scissors", "classroom-objects-notebook"],
    frame: { en: "May I borrow a ruler?", es: "¿Me prestas una regla?" },
  },
  {
    id: "start-a-conversation",
    topicId: "greetings",
    title: { en: "Start a conversation", es: "Inicia una conversación" },
    scene: {
      en: "A partner is talking with the teacher. You want to ask a question politely when they finish.",
      es: "Un compañero habla con el docente. Quieres hacer una pregunta con cortesía cuando termine.",
    },
    prompt: { en: "Which phrase can get someone's attention politely?", es: "¿Qué frase puedes usar para llamar la atención con cortesía?" },
    hint: {
      en: "It is a short phrase you can use before asking a question.",
      es: "Es una frase corta que puedes usar antes de hacer una pregunta.",
    },
    answerId: "greetings-excuse-me",
    choices: ["greetings-excuse-me", "greetings-hello", "greetings-please", "greetings-thank-you"],
    frame: { en: "Excuse me. May I ask a question?", es: "Con permiso. ¿Puedo hacer una pregunta?" },
  },
  {
    id: "ask-for-clarity",
    topicId: "feelings",
    title: { en: "Ask for a clearer direction", es: "Pide una instrucción más clara" },
    scene: {
      en: "You heard a new direction, but you are not sure what to do yet. Naming the feeling can help you ask for support.",
      es: "Escuchaste una instrucción nueva, pero aún no sabes qué hacer. Nombrar lo que sientes puede ayudarte a pedir apoyo.",
    },
    prompt: { en: "Which word can describe not understanding yet?", es: "¿Qué palabra describe que aún no entiendes?" },
    hint: {
      en: "The word means your thinking needs one more explanation.",
      es: "La palabra indica que necesitas otra explicación.",
    },
    answerId: "feelings-confused",
    choices: ["feelings-confused", "feelings-proud", "feelings-excited", "feelings-tired"],
    frame: {
      en: "I feel confused about this step. Could you show me?",
      es: "Me siento confundido/a con este paso. ¿Me lo puedes mostrar?",
    },
  },
  {
    id: "visit-the-nurse",
    topicId: "body-health",
    title: { en: "Tell the nurse what is wrong", es: "Dile a la enfermera qué te pasa" },
    scene: {
      en: "Your arm is painful during class. You go to the nurse and need to explain what your body is doing.",
      es: "Te duele el brazo durante la clase. Vas con la enfermera y necesitas explicar qué le pasa a tu cuerpo.",
    },
    prompt: { en: "Which word tells what your arm does?", es: "¿Qué palabra dice lo que le pasa a tu brazo?" },
    hint: {
      en: "Use this word to tell someone that a body part is painful.",
      es: "Usa esta palabra para decir que una parte del cuerpo te causa dolor.",
    },
    answerId: "body-health-hurt",
    choices: ["body-health-hurt", "body-health-nurse", "body-health-medicine", "body-health-hand"],
    frame: { en: "My arm hurts.", es: "Me duele el brazo." },
  },
  {
    id: "choose-a-safe-lunch",
    topicId: "food-cafeteria",
    title: { en: "Share an important food need", es: "Comunica una necesidad de comida" },
    scene: {
      en: "Before lunch, you need to tell the cafeteria adult that a food can make you sick. Use the important health word first.",
      es: "Antes del almuerzo, necesitas decirle al personal de la cafetería que un alimento puede enfermarte. Empieza con la palabra de salud importante.",
    },
    prompt: { en: "Which word should you say?", es: "¿Qué palabra debes decir?" },
    hint: {
      en: "It names a reaction to a food or another substance.",
      es: "Nombra una reacción a un alimento u otra sustancia.",
    },
    answerId: "food-cafeteria-allergy",
    choices: ["food-cafeteria-allergy", "food-cafeteria-lunch", "food-cafeteria-water", "food-cafeteria-milk"],
    frame: {
      en: "I have an allergy to ___. Who can help me choose a safe lunch?",
      es: "Tengo alergia a ___. ¿Quién puede ayudarme a elegir un almuerzo seguro?",
    },
  },
  {
    id: "check-your-plan",
    topicId: "time-calendar",
    title: { en: "Check your day", es: "Revisa tu día" },
    scene: {
      en: "You want to see when each class begins and where it meets. Look for the plan that lists class times and places.",
      es: "Quieres ver cuándo empieza cada clase y dónde se reúne. Busca el plan que muestra las horas y los lugares.",
    },
    prompt: { en: "Which word names that plan?", es: "¿Qué palabra nombra ese plan?" },
    hint: {
      en: "You can check this plan when you need to know what comes next.",
      es: "Puedes consultar este plan para saber qué viene después.",
    },
    answerId: "time-calendar-schedule",
    choices: ["time-calendar-schedule", "time-calendar-week", "time-calendar-clock", "time-calendar-tomorrow"],
    frame: { en: "Can I check my schedule?", es: "¿Puedo consultar mi horario?" },
  },
  {
    id: "ask-about-cost",
    topicId: "numbers-money",
    title: { en: "Ask about a cost", es: "Pregunta cuánto cuesta" },
    scene: {
      en: "You are choosing a snack and want to know how much it costs before you buy it.",
      es: "Estás eligiendo un bocadillo y quieres saber cuánto cuesta antes de comprarlo.",
    },
    prompt: { en: "Which word means how much something costs?", es: "¿Qué palabra significa cuánto cuesta algo?" },
    hint: {
      en: "You might see this word on a tag beside an item.",
      es: "Puedes ver esta palabra en una etiqueta junto a un artículo.",
    },
    answerId: "numbers-money-price",
    choices: ["numbers-money-price", "numbers-money-dollar", "numbers-money-coin", "numbers-money-change"],
    frame: { en: "What is the price?", es: "¿Cuál es el precio?" },
  },
  {
    id: "prepare-for-rain",
    topicId: "weather",
    title: { en: "Prepare for the weather", es: "Prepárate para el clima" },
    scene: {
      en: "The forecast says rain is coming. You want something that can help keep you dry on the way home.",
      es: "El pronóstico anuncia lluvia. Quieres llevar algo que te ayude a mantenerte seco/a al volver a casa.",
    },
    prompt: { en: "Which word names what you can carry?", es: "¿Qué palabra nombra lo que puedes llevar?" },
    hint: {
      en: "It opens above you and helps block the rain.",
      es: "Se abre sobre ti y te ayuda a protegerte de la lluvia.",
    },
    answerId: "weather-umbrella",
    choices: ["weather-umbrella", "weather-coat", "weather-storm", "weather-cold"],
    frame: { en: "I will bring an umbrella because rain is expected.", es: "Llevaré un paraguas porque se espera lluvia." },
  },
  {
    id: "dress-for-a-cold-day",
    topicId: "clothing",
    title: { en: "Dress for a cold day", es: "Vístete para un día frío" },
    scene: {
      en: "It is cold outside after school. Choose a warm outer layer to wear on the trip home.",
      es: "Hace frío afuera después de la escuela. Elige una prenda exterior abrigada para volver a casa.",
    },
    prompt: { en: "Which word names that clothing?", es: "¿Qué palabra nombra esa prenda?" },
    hint: {
      en: "It has sleeves and goes over your other clothes.",
      es: "Tiene mangas y se pone sobre la ropa.",
    },
    answerId: "clothing-coat",
    choices: ["clothing-coat", "clothing-shirt", "clothing-socks", "clothing-hat"],
    frame: { en: "I need my coat because it is cold.", es: "Necesito mi abrigo porque hace frío." },
  },
  {
    id: "find-a-safe-crossing",
    topicId: "getting-around",
    title: { en: "Find a safe place to cross", es: "Encuentra un lugar seguro para cruzar" },
    scene: {
      en: "You reach a busy street. Follow the walk signal and use the marked place where people cross.",
      es: "Llegas a una calle transitada. Sigue la señal peatonal y usa el lugar marcado para cruzar.",
    },
    prompt: { en: "Which word names that marked place?", es: "¿Qué palabra nombra ese lugar marcado?" },
    hint: {
      en: "Look for the word about a path across a street for people walking.",
      es: "Busca la palabra que nombra el paso de las personas por la calle.",
    },
    answerId: "getting-around-crosswalk",
    choices: ["getting-around-crosswalk", "getting-around-bus", "getting-around-stop", "getting-around-street"],
    frame: { en: "I will cross at the crosswalk when the signal says walk.", es: "Cruzaré por el cruce peatonal cuando la señal lo indique." },
  },
  {
    id: "ask-for-help",
    topicId: "safety",
    title: { en: "Ask for help", es: "Pide ayuda" },
    scene: {
      en: "You cannot find the front office. Ask a trusted adult for support finding the right place.",
      es: "No encuentras la oficina principal. Pídele apoyo a una persona adulta de confianza para llegar al lugar correcto.",
    },
    prompt: { en: "Which word invites someone to support you?", es: "¿Qué palabra invita a alguien a apoyarte?" },
    hint: {
      en: "Use this word when you need support with something difficult.",
      es: "Usa esta palabra cuando necesites apoyo con algo difícil.",
    },
    answerId: "safety-help",
    choices: ["safety-help", "safety-wait", "safety-phone", "safety-adult"],
    frame: { en: "Could you help me find the front office?", es: "¿Me ayuda a encontrar la oficina principal?" },
  },
];
