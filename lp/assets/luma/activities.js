/**
 * Luma Together: short family activities. Pure data, validated by validateActivity in contract.js.
 * Home language is a strength: most activities invite talking in the home language first,
 * then connecting one or two English words. No printer, no scores, no pressure.
 */
export const ACTIVITIES = [
  /* ---------- 3 minutes ---------- */
  {
    id: "i-spy-home",
    minutes: 3,
    grades: ["K-1", "2-3"],
    goal: "words",
    needs: ["none"],
    title: { en: "I spy at home", es: "Veo, veo en casa" },
    why: {
      en: "Builds the names of everyday things in two languages.",
      es: "Ayuda a aprender los nombres de las cosas de todos los días en dos idiomas.",
    },
    you: [
      {
        en: "Say it in your language or in English: 'I spy something we drink from.'",
        es: "Dígalo en su idioma o en inglés: 'Veo, veo algo de donde tomamos agua.'",
      },
      {
        en: "When your child finds it, ask: 'What is it called in our language? And in English?'",
        es: "Cuando lo encuentre, pregunte: '¿Cómo se llama en nuestro idioma? ¿Y en inglés?'",
      },
      {
        en: "Now switch. Your child hides a word and you guess.",
        es: "Ahora cambien. Su hijo o hija escoge una cosa y usted adivina.",
      },
    ],
    child: [
      { en: "It is a cup!", es: "¡Es un vaso!" },
      { en: "Vaso. Cup.", es: "Vaso. Cup." },
      { en: "I spy something red.", es: "Veo, veo algo rojo." },
    ],
    listen: {
      en: "Does your child name the object in any language? Naming it in the home language counts.",
      es: "¿Su hijo o hija nombra el objeto en algún idioma? Decirlo en su idioma también cuenta.",
    },
    help: {
      en: "Give two choices: 'The cup or the plate?' Or point near it and say the first sound.",
      es: "Dele dos opciones: '¿El vaso o el plato?' O señale cerca y diga el primer sonido.",
    },
    again: {
      en: "Say: 'Tell me one more clue,' or 'Let's hide another one.'",
      es: "Diga: 'Dame una pista más' o 'Escondamos otra cosa.'",
    },
    extend: {
      en: "Ask for a clue about where it is: on, under, next to, between.",
      es: "Pida una pista de dónde está: encima, debajo, al lado, entre.",
    },
    route: "/practice/early-primary/",
  },
  {
    id: "two-good-things",
    minutes: 3,
    grades: ["2-3", "4-5", "6-8"],
    goal: "talk",
    needs: ["none"],
    title: { en: "One good thing, one hard thing", es: "Una cosa buena, una cosa difícil" },
    why: {
      en: "Helps your child retell the school day and explain feelings with reasons.",
      es: "Ayuda a contar el día de escuela y a explicar lo que sintió, con razones.",
    },
    you: [
      {
        en: "Ask in your language: 'What was one good thing today?'",
        es: "Pregunte en su idioma: '¿Qué fue una cosa buena de hoy?'",
      },
      {
        en: "Then: 'What was one hard thing? Why was it hard?'",
        es: "Luego: '¿Qué fue una cosa difícil? ¿Por qué fue difícil?'",
      },
      {
        en: "Share yours too, so it feels like a conversation, not a test.",
        es: "Cuente la suya también, para que sea una conversación y no un examen.",
      },
    ],
    child: [
      {
        en: "A good thing was recess because I played soccer.",
        es: "Una cosa buena fue el recreo porque jugué fútbol.",
      },
      {
        en: "A hard thing was math. It was hard because...",
        es: "Una cosa difícil fue matemáticas. Fue difícil porque...",
      },
    ],
    listen: {
      en: "Listen for the word 'because'. Any reason, in any language, shows your child is thinking.",
      es: "Escuche la palabra 'porque'. Cualquier razón, en cualquier idioma, muestra que su hijo o hija está pensando.",
    },
    help: {
      en: "Give two choices: 'Was it at lunch or in class?' Or start the sentence: 'It was hard because...'",
      es: "Dele dos opciones: '¿Fue en el almuerzo o en la clase?' O empiece la frase: 'Fue difícil porque...'",
    },
    again: {
      en: "Say: 'Tell me more. What happened next?' Then add one English word your child used at school.",
      es: "Diga: 'Cuéntame más. ¿Qué pasó después?' Luego sume una palabra en inglés que su hijo o hija usó en la escuela.",
    },
    extend: {
      en: "Ask: 'What could you try tomorrow to make the hard thing easier?'",
      es: "Pregunte: '¿Qué podrías probar mañana para que lo difícil sea más fácil?'",
    },
  },
  {
    id: "count-the-steps",
    minutes: 3,
    grades: ["K-1"],
    goal: "math",
    needs: ["none"],
    title: { en: "Count the steps", es: "Contemos los pasos" },
    why: {
      en: "Builds counting in order and the idea that the last number tells how many.",
      es: "Ayuda a contar en orden y a entender que el último número dice cuántos hay.",
    },
    you: [
      {
        en: "Pick a path: from the bed to the door, or up the stairs.",
        es: "Escoja un camino: de la cama a la puerta, o las escaleras.",
      },
      {
        en: "Count together out loud, one number for each step. Use your language or English.",
        es: "Cuenten juntos en voz alta, un número por cada paso. En su idioma o en inglés.",
      },
      {
        en: "Ask: 'How many steps in all? Let's walk it again. Is it the same?'",
        es: "Pregunte: '¿Cuántos pasos son en total? Caminemos otra vez. ¿Sale igual?'",
      },
    ],
    child: [
      { en: "One, two, three... eleven steps!", es: "Uno, dos, tres... ¡once pasos!" },
      { en: "Eleven. Once.", es: "Once. Eleven." },
    ],
    listen: {
      en: "Does your child touch or move once for each number? Counting slowly and correctly matters more than counting fast.",
      es: "¿Su hijo o hija dice un número por cada paso? Contar despacio y bien importa más que contar rápido.",
    },
    help: {
      en: "Count with your child and slow down. Put your hand on each step as you say its number.",
      es: "Cuente junto con su hijo o hija y vaya despacio. Toque cada paso al decir su número.",
    },
    again: {
      en: "Say: 'Let's try again, and I will count with you.' Celebrate the tries, not the speed.",
      es: "Diga: 'Intentemos otra vez y cuento contigo.' Celebre el intento, no la rapidez.",
    },
    extend: {
      en: "Ask: 'Do you think you will take more steps or fewer steps if you take giant steps? Why?'",
      es: "Pregunte: '¿Crees que darás más pasos o menos pasos si das pasos gigantes? ¿Por qué?'",
    },
    route: "/practice/early-primary/",
  },
  {
    id: "clock-talk",
    minutes: 3,
    grades: ["2-3", "4-5"],
    goal: "math",
    needs: ["phone"],
    title: { en: "How long until dinner?", es: "¿Cuánto falta para la cena?" },
    why: {
      en: "Builds telling time and finding how many minutes pass between two times.",
      es: "Ayuda a leer la hora y a calcular cuántos minutos pasan entre dos horas.",
    },
    you: [
      {
        en: "Look at the time on your phone. Say it in your language, then in English: 'It is four thirty.'",
        es: "Mire la hora en su teléfono. Dígala en su idioma y luego en inglés: 'Son las cuatro y media. It is four thirty.'",
      },
      {
        en: "Say: 'We eat dinner at five fifteen. How many minutes until dinner?'",
        es: "Diga: 'Cenamos a las cinco y cuarto. ¿Cuántos minutos faltan para la cena?'",
      },
      {
        en: "Ask: 'How did you figure it out?'",
        es: "Pregunte: '¿Cómo lo pensaste?'",
      },
    ],
    child: [
      {
        en: "Thirty minutes to five, then fifteen more. Forty-five minutes.",
        es: "Treinta minutos hasta las cinco y quince más. Cuarenta y cinco minutos.",
      },
      { en: "I counted by fives.", es: "Conté de cinco en cinco." },
    ],
    listen: {
      en: "Listen to the strategy, not only the answer. Counting by fives or jumping to the next hour are both good ways.",
      es: "Escuche la estrategia, no solo la respuesta. Contar de cinco en cinco o saltar a la siguiente hora son buenas formas.",
    },
    help: {
      en: "Ask: 'How many minutes from four thirty to five o'clock?' Solve a small piece first.",
      es: "Pregunte: '¿Cuántos minutos hay de las cuatro y media a las cinco en punto?' Resuelvan primero un pedacito.",
    },
    again: {
      en: "Say: 'Show me another way to think about it,' or 'Let's check with the phone.'",
      es: "Diga: 'Muéstrame otra forma de pensarlo' o 'Revisemos con el teléfono.'",
    },
    extend: {
      en: "Pick a different time tomorrow and let your child write the question for you.",
      es: "Mañana escojan otra hora y deje que su hijo o hija le haga la pregunta a usted.",
    },
    route: "/math/fluency-lab/family/",
  },
  {
    id: "sound-hunt",
    minutes: 3,
    grades: ["K-1", "2-3"],
    goal: "listen",
    needs: ["none"],
    title: { en: "Sound hunt", es: "Cacería de sonidos" },
    why: {
      en: "Builds careful listening and the words to describe what we hear.",
      es: "Ayuda a escuchar con atención y a tener palabras para describir lo que oímos.",
    },
    you: [
      {
        en: "Say: 'Close your eyes. Let's listen for one minute.'",
        es: "Diga: 'Cierra los ojos. Escuchemos un minuto.'",
      },
      {
        en: "Ask: 'What did you hear? Where did it come from?'",
        es: "Pregunte: '¿Qué oíste? ¿De dónde venía?'",
      },
      {
        en: "Say it in your language first. Then give one English word: 'loud, quiet, far, near.'",
        es: "Primero en su idioma. Luego una palabra en inglés: 'fuerte, bajito, lejos, cerca: loud, quiet, far, near.'",
      },
    ],
    child: [
      { en: "I heard a car. It was far.", es: "Oí un carro. Estaba lejos." },
      { en: "The fridge is quiet.", es: "El refri suena bajito. The fridge is quiet." },
    ],
    listen: {
      en: "Does your child name a sound and say something about it (loud, soft, near, far)?",
      es: "¿Su hijo o hija nombra un sonido y dice algo de él (fuerte, suave, cerca, lejos)?",
    },
    help: {
      en: "Make a sound yourself, like tapping a table, and ask: 'Is this loud or quiet?'",
      es: "Haga usted un sonido, como golpear la mesa, y pregunte: '¿Es fuerte o bajito?'",
    },
    again: {
      en: "Say: 'Let's listen one more time. Maybe we will hear something new.'",
      es: "Diga: 'Escuchemos una vez más. A lo mejor oímos algo nuevo.'",
    },
    extend: {
      en: "Ask: 'Which sound do you like best? Why?' or 'Can you make that sound with your voice?'",
      es: "Pregunte: '¿Qué sonido te gusta más? ¿Por qué?' o '¿Puedes hacer ese sonido con tu voz?'",
    },
    route: "/practice/grades-2-3/listening/",
  },
  {
    id: "cognate-catch",
    minutes: 3,
    grades: ["4-5", "6-8"],
    goal: "words",
    needs: ["none"],
    title: { en: "Words that look alike", es: "Palabras que se parecen" },
    why: {
      en: "Shows that the home language helps with English: many words share the same roots.",
      es: "Muestra que el idioma de la casa ayuda con el inglés: muchas palabras tienen la misma raíz.",
    },
    you: [
      {
        en: "Say a word in your language that your child might see at school, like 'familia', 'animal', 'importante'.",
        es: "Diga una palabra que su hijo o hija pueda ver en la escuela, como 'familia', 'animal', 'importante'.",
      },
      {
        en: "Ask: 'Do you know a word in English that sounds almost the same?'",
        es: "Pregunte: '¿Conoces una palabra en inglés que suene casi igual?'",
      },
      {
        en: "If your home language is not Spanish, try any word that sounds alike in both languages.",
        es: "Si su idioma no es el español, pruebe cualquier palabra que suene parecido en los dos idiomas.",
      },
    ],
    child: [
      { en: "Importante is important!", es: "¡Importante es important!" },
      {
        en: "They end differently, but they sound the same.",
        es: "Terminan distinto, pero suenan igual.",
      },
    ],
    listen: {
      en: "Does your child notice how the two words are alike and how they are different (spelling, ending, sound)?",
      es: "¿Su hijo o hija nota en qué se parecen y en qué se diferencian las dos palabras (escritura, final, sonido)?",
    },
    help: {
      en: "Say the English word slowly and ask: 'Does it remind you of a word we use at home?'",
      es: "Diga la palabra en inglés despacio y pregunte: '¿Te recuerda a una palabra que usamos en casa?'",
    },
    again: {
      en: "Say: 'Let's find one more pair.' Some words look alike but mean something different. Those are fun to talk about too.",
      es: "Diga: 'Busquemos otro par.' Algunas palabras se parecen pero significan otra cosa. También es divertido hablar de ellas.",
    },
    extend: {
      en: "Ask your child to use the English word in a sentence, then say the same sentence in your language.",
      es: "Pida que use la palabra en inglés en una oración y que luego diga la misma oración en su idioma.",
    },
    route: "/practice/grades-4-5/reading/",
  },
  {
    id: "three-clues",
    minutes: 3,
    grades: ["2-3", "4-5", "6-8"],
    goal: "talk",
    needs: ["none"],
    title: { en: "Three clues", es: "Tres pistas" },
    why: {
      en: "Builds describing: size, shape, use, and where an object is found.",
      es: "Ayuda a describir: el tamaño, la forma, para qué sirve y dónde se encuentra un objeto.",
    },
    you: [
      {
        en: "Think of an object in the house. Give three clues without saying its name: 'It is round. We use it to eat. It is in the kitchen.'",
        es: "Piense en un objeto de la casa. Dé tres pistas sin decir el nombre: 'Es redondo. Lo usamos para comer. Está en la cocina.'",
      },
      {
        en: "Your child guesses and tells you which clue helped most.",
        es: "Su hijo o hija adivina y dice qué pista le ayudó más.",
      },
      {
        en: "Then trade places.",
        es: "Luego cambien de lugar.",
      },
    ],
    child: [
      {
        en: "I think it is a plate. The clue 'to eat' helped.",
        es: "Creo que es un plato. La pista 'para comer' me ayudó.",
      },
      {
        en: "It is soft. It is on the bed. You sleep on it.",
        es: "Es suave. Está en la cama. Uno duerme en ella.",
      },
    ],
    listen: {
      en: "Do the clues give real information (what it is for, what it looks like)? Any language is fine.",
      es: "¿Las pistas dan información de verdad (para qué sirve, cómo se ve)? En cualquier idioma está bien.",
    },
    help: {
      en: "Give a starting question: 'What shape is it? What do we do with it?'",
      es: "Dele una pregunta para empezar: '¿Qué forma tiene? ¿Qué hacemos con eso?'",
    },
    again: {
      en: "Say: 'Good clue! Can you give me a clue that helps even more?'",
      es: "Diga: '¡Buena pista! ¿Puedes darme una pista que ayude todavía más?'",
    },
    extend: {
      en: "Use only two clues, or ask your child to say each clue in English too.",
      es: "Usen solo dos pistas, o pida que diga cada pista también en inglés.",
    },
    route: "/practice/grades-4-5/speaking/",
  },
  {
    id: "guess-the-page",
    minutes: 3,
    grades: ["K-1", "2-3"],
    goal: "read",
    needs: ["book"],
    title: { en: "What happens next?", es: "¿Qué pasa después?" },
    why: {
      en: "Builds predicting, a key reading skill, before the page is turned.",
      es: "Ayuda a predecir, una destreza clave de la lectura, antes de voltear la página.",
    },
    you: [
      {
        en: "Open any book in any language. Look at the picture on one page before reading.",
        es: "Abra cualquier libro en cualquier idioma. Mire el dibujo de una página antes de leer.",
      },
      {
        en: "Ask: 'What do you think will happen next? Why do you think so?'",
        es: "Pregunte: '¿Qué crees que va a pasar? ¿Por qué lo crees?'",
      },
      {
        en: "Turn the page and check together.",
        es: "Volteen la página y revisen juntos.",
      },
    ],
    child: [
      {
        en: "I think the dog will run, because he looks scared.",
        es: "Creo que el perro va a correr, porque se ve asustado.",
      },
      { en: "I was right! Or: it was different.", es: "¡Acerté! O: fue distinto." },
    ],
    listen: {
      en: "Does your child use the picture to support the guess? A guess with a reason is a strong answer.",
      es: "¿Su hijo o hija usa el dibujo para apoyar su idea? Una idea con una razón es una respuesta fuerte.",
    },
    help: {
      en: "Point to one detail in the picture and ask: 'What is the girl looking at?'",
      es: "Señale un detalle del dibujo y pregunte: '¿Qué está mirando la niña?'",
    },
    again: {
      en: "If the guess did not match, say: 'Interesting! The book did something different. Which idea do you like better?'",
      es: "Si no coincidió, diga: '¡Qué interesante! El libro hizo algo distinto. ¿Cuál idea te gusta más?'",
    },
    extend: {
      en: "Ask your child to predict three pages ahead, or to give the story a new ending.",
      es: "Pida que prediga tres páginas más adelante, o que invente otro final.",
    },
    route: "/practice/early-primary/",
  },

  /* ---------- 5 minutes ---------- */
  {
    id: "photo-describe",
    minutes: 5,
    grades: ["K-1", "2-3", "4-5"],
    goal: "talk",
    needs: ["phone"],
    title: { en: "Describe a photo", es: "Describamos una foto" },
    why: {
      en: "Builds describing what we see, with details, in the language your child chooses.",
      es: "Ayuda a describir lo que vemos, con detalles, en el idioma que su hijo o hija escoja.",
    },
    you: [
      {
        en: "Open a family photo on your phone. Ask in your language: 'Who is here? What are they doing?'",
        es: "Abra una foto de la familia en su teléfono. Pregunte en su idioma: '¿Quiénes están aquí? ¿Qué están haciendo?'",
      },
      {
        en: "Ask: 'Where do you think this is? What happened right before the photo?'",
        es: "Pregunte: '¿Dónde crees que es? ¿Qué pasó justo antes de la foto?'",
      },
      {
        en: "Pick two or three words your child said and say them in English together.",
        es: "Escoja dos o tres palabras que dijo y díganlas juntos en inglés.",
      },
    ],
    child: [
      {
        en: "Grandma is cooking. She wears an apron.",
        es: "La abuela está cocinando. Lleva un delantal.",
      },
      {
        en: "I think it was a birthday because there is a cake.",
        es: "Creo que era un cumpleaños porque hay un pastel.",
      },
    ],
    listen: {
      en: "Listen for details (colors, places, actions) and for ideas that go beyond the picture, like 'I think...'",
      es: "Escuche los detalles (colores, lugares, acciones) y las ideas que van más allá de la foto, como 'Creo que...'",
    },
    help: {
      en: "Point to part of the photo and ask: 'What is this person holding?' Give two choices if needed.",
      es: "Señale una parte de la foto y pregunte: '¿Qué tiene esta persona en la mano?' Dé dos opciones si hace falta.",
    },
    again: {
      en: "Say: 'I see more. Do you see something else?' Then look for one thing nobody has mentioned yet.",
      es: "Diga: 'Yo veo más. ¿Tú ves algo más?' Luego busquen algo que nadie ha mencionado.",
    },
    extend: {
      en: "Ask: 'If this photo could talk, what would it say?'",
      es: "Pregunte: 'Si esta foto pudiera hablar, ¿qué diría?'",
    },
    route: "/practice/grades-2-3/speaking/",
  },
  {
    id: "voice-note-story",
    minutes: 5,
    grades: ["2-3", "4-5", "6-8"],
    goal: "listen",
    needs: ["phone"],
    title: { en: "Record, then listen", es: "Grabar y escuchar" },
    why: {
      en: "Builds careful listening: your child hears their own story and checks the details.",
      es: "Ayuda a escuchar con cuidado: su hijo o hija oye su propio relato y revisa los detalles.",
    },
    you: [
      {
        en: "Open the voice recorder on your phone. Say: 'Tell me about something that happened this week.'",
        es: "Abra la grabadora de voz de su teléfono. Diga: 'Cuéntame algo que pasó esta semana.'",
      },
      {
        en: "Listen to the recording together. Ask: 'What happened first? Who was there?'",
        es: "Escuchen la grabación juntos. Pregunte: '¿Qué pasó primero? ¿Quién estaba?'",
      },
      {
        en: "Your child can tell it in the home language, in English, or in both.",
        es: "Su hijo o hija puede contarlo en su idioma, en inglés o en los dos.",
      },
    ],
    child: [
      {
        en: "First we went to the park. Then it rained.",
        es: "Primero fuimos al parque. Luego llovió.",
      },
      {
        en: "I forgot to say who was with us.",
        es: "Se me olvidó decir quién estaba con nosotros.",
      },
    ],
    listen: {
      en: "Does your child notice something missing or something to add while listening back?",
      es: "¿Su hijo o hija nota algo que falta o algo que quiere añadir al escucharse?",
    },
    help: {
      en: "Pause the recording and ask: 'Is there a part you want to say again?'",
      es: "Pause la grabación y pregunte: '¿Hay una parte que quieras decir otra vez?'",
    },
    again: {
      en: "Say: 'Do you want to make a second version, with one more detail?'",
      es: "Diga: '¿Quieres hacer una segunda versión, con un detalle más?'",
    },
    extend: {
      en: "Send the recording to a grandparent or cousin, only if your family wants to share it.",
      es: "Envíe la grabación a un abuelo o primo, solo si su familia quiere compartirla.",
    },
    route: "/practice/grades-4-5/listening/",
  },
  {
    id: "share-equally-snack",
    minutes: 5,
    grades: ["K-1", "2-3"],
    goal: "math",
    needs: ["kitchen"],
    title: { en: "Share the snack equally", es: "Repartamos la merienda" },
    why: {
      en: "Builds sharing equally, the first step toward division and fractions.",
      es: "Ayuda a repartir en partes iguales, el primer paso hacia la división y las fracciones.",
    },
    you: [
      {
        en: "Take 6 crackers, grapes, or beans. Say: 'We are two people. How can we share them so it is fair?'",
        es: "Tome 6 galletas, uvas o frijoles. Diga: 'Somos dos personas. ¿Cómo los repartimos para que sea justo?'",
      },
      {
        en: "Let your child deal them out one by one. Ask: 'How many does each person get?'",
        es: "Deje que su hijo o hija los reparta uno por uno. Pregunte: '¿Cuántos le tocan a cada persona?'",
      },
      {
        en: "Try again with 3 people. Say the numbers in your language or in English.",
        es: "Prueben con 3 personas. Digan los números en su idioma o en inglés.",
      },
    ],
    child: [
      {
        en: "One for you, one for me. Three each!",
        es: "Uno para ti, uno para mí. ¡Tres para cada uno!",
      },
      { en: "With three people it is two each.", es: "Con tres personas son dos para cada uno." },
    ],
    listen: {
      en: "Does your child give one to each person at a time? Does the child check that every group has the same amount?",
      es: "¿Su hijo o hija da uno a cada persona a la vez? ¿Revisa que todos tengan la misma cantidad?",
    },
    help: {
      en: "Use cups or napkins as 'plates' so there are clear places to put the pieces.",
      es: "Use vasos o servilletas como 'platos' para que haya lugares claros donde poner las piezas.",
    },
    again: {
      en: "Say: 'Let's check together. Count each pile.' Counting again is how mathematicians check.",
      es: "Diga: 'Revisemos juntos. Cuenten cada montón.' Volver a contar es como revisan los matemáticos.",
    },
    extend: {
      en: "Try 7 pieces for 2 people. Ask: 'What can we do with the one that is left over?'",
      es: "Prueben con 7 piezas para 2 personas. Pregunte: '¿Qué hacemos con la que sobra?'",
    },
    route: "/practice/grades-2-3/",
  },
  {
    id: "price-check",
    minutes: 5,
    grades: ["4-5", "6-8"],
    goal: "math",
    needs: ["none"],
    title: { en: "Which is the better price?", es: "¿Cuál es el mejor precio?" },
    why: {
      en: "Builds comparing prices by finding the cost of one unit, a real-life math skill.",
      es: "Ayuda a comparar precios hallando el costo de una unidad, una destreza matemática de la vida real.",
    },
    you: [
      {
        en: "At the store, find two bags of the same food. Example: rice, 2 pounds for $3 and 4 pounds for $5.",
        es: "En la tienda, busquen dos bolsas del mismo alimento. Ejemplo: arroz, 2 libras por $3 y 4 libras por $5.",
      },
      {
        en: "Ask: 'How much is one pound in each bag? Which is the better price?'",
        es: "Pregunte: '¿Cuánto cuesta una libra en cada bolsa? ¿Cuál es el mejor precio?'",
      },
      {
        en: "Ask: 'How did you figure it out?'",
        es: "Pregunte: '¿Cómo lo averiguaste?'",
      },
    ],
    child: [
      {
        en: "The small bag is $1.50 for each pound.",
        es: "La bolsa chica cuesta $1.50 por libra.",
      },
      {
        en: "The big bag is $1.25 a pound, so it is a better price.",
        es: "La bolsa grande cuesta $1.25 la libra, así que es mejor precio.",
      },
    ],
    listen: {
      en: "Listen for division or equal sharing: $3 shared by 2 pounds is $1.50. Estimating out loud is welcome.",
      es: "Escuche la división o el reparto en partes iguales: $3 entre 2 libras son $1.50. Estimar en voz alta es bienvenido.",
    },
    help: {
      en: "Start with a smaller question: 'If 2 pounds cost $3, what do 4 pounds cost at that price?'",
      es: "Empiece con una pregunta más chica: 'Si 2 libras cuestan $3, ¿cuánto costarían 4 libras a ese precio?'",
    },
    again: {
      en: "Say: 'Let's check with the phone calculator, if you want.' Checking is part of math, not a sign of a mistake.",
      es: "Diga: 'Revisemos con la calculadora del teléfono, si quieres.' Revisar es parte de las matemáticas, no una señal de error.",
    },
    extend: {
      en: "Ask: 'When is the cheaper price not the best choice?' (for example, if we cannot use it all).",
      es: "Pregunte: '¿Cuándo el precio más barato no es la mejor opción?' (por ejemplo, si no lo podemos usar todo).",
    },
    route: "/math/fluency-lab/family/",
  },
  {
    id: "first-then-last",
    minutes: 5,
    grades: ["K-1", "2-3"],
    goal: "talk",
    needs: ["none"],
    title: { en: "First, then, last", es: "Primero, luego, al final" },
    why: {
      en: "Builds retelling the school day in order, with a beginning, a middle, and an end.",
      es: "Ayuda a contar el día de escuela en orden, con principio, medio y final.",
    },
    you: [
      {
        en: "Ask in your language: 'What did you do first today? What happened next? What did you do last?'",
        es: "Pregunte en su idioma: '¿Qué hiciste primero hoy? ¿Qué pasó después? ¿Qué hiciste al final?'",
      },
      {
        en: "Hold up three fingers and touch one for each part.",
        es: "Levante tres dedos y toque uno por cada parte.",
      },
      {
        en: "Say the three words in English together: first, then, last.",
        es: "Digan juntos las tres palabras en inglés: first, then, last.",
      },
    ],
    child: [
      { en: "First, we had reading.", es: "Primero tuvimos lectura. First, we had reading." },
      {
        en: "Then we went to lunch. Last, we had art.",
        es: "Luego fuimos al almuerzo. Al final tuvimos arte.",
      },
    ],
    listen: {
      en: "Does the story have an order? Using 'first, then, last' in either language is a strong sign.",
      es: "¿El relato tiene orden? Usar 'primero, luego, al final' en cualquier idioma es una buena señal.",
    },
    help: {
      en: "Give two choices: 'Did you start with reading or with math?' Or start the sentence for your child.",
      es: "Dele dos opciones: '¿Empezaste con lectura o con matemáticas?' O empiece usted la oración.",
    },
    again: {
      en: "Say: 'Tell me the middle part again. I want to hear more.'",
      es: "Diga: 'Cuéntame otra vez la parte del medio. Quiero oír más.'",
    },
    extend: {
      en: "Ask: 'Which part was your favorite? Why?' Or tell it in English from start to end.",
      es: "Pregunte: '¿Cuál parte fue tu favorita? ¿Por qué?' O que lo cuente en inglés de principio a fin.",
    },
    route: "/practice/early-primary/",
  },
  {
    id: "note-for-someone",
    minutes: 5,
    grades: ["2-3", "4-5"],
    goal: "write",
    needs: ["paper"],
    title: { en: "A note for someone", es: "Una nota para alguien" },
    why: {
      en: "Builds writing with a real reason: a message someone will actually read.",
      es: "Ayuda a escribir con un motivo real: un mensaje que alguien de verdad va a leer.",
    },
    you: [
      {
        en: "Give your child any paper, even the back of an envelope. Say: 'Write a note for someone at home.'",
        es: "Dele cualquier papel, aunque sea el reverso de un sobre. Diga: 'Escribe una nota para alguien de la casa.'",
      },
      {
        en: "It can be thank you, a question, or a surprise. Write in your language, in English, or both.",
        es: "Puede ser un agradecimiento, una pregunta o una sorpresa. En su idioma, en inglés o en los dos.",
      },
      {
        en: "Ask: 'Why did you choose that person? What do you want them to feel?'",
        es: "Pregunte: '¿Por qué escogiste a esa persona? ¿Qué quieres que sienta?'",
      },
    ],
    child: [
      { en: "Dear Mom, thank you for the dinner.", es: "Querida mamá, gracias por la cena." },
      { en: "I wrote it for my brother because...", es: "Se la escribí a mi hermano porque..." },
    ],
    listen: {
      en: "Listen to the message and the reason, not the spelling. Every attempt at writing is welcome.",
      es: "Escuche el mensaje y la razón, no la ortografía. Todo intento de escribir es bienvenido.",
    },
    help: {
      en: "Say the first words together: 'Dear...' or 'Querido...' Let your child sound out the rest.",
      es: "Digan juntos las primeras palabras: 'Querido...' o 'Dear...' Deje que su hijo o hija escriba el resto como suene.",
    },
    again: {
      en: "Say: 'Would you like to add one more sentence?' Do not correct spelling now. Celebrate the message.",
      es: "Diga: '¿Quieres agregar una oración más?' No corrija la ortografía ahora. Celebre el mensaje.",
    },
    extend: {
      en: "Ask your child to write the same note a second time, in the other language.",
      es: "Pida que escriba la misma nota una segunda vez, en el otro idioma.",
    },
    route: "/practice/grades-2-3/writing/",
  },
  {
    id: "read-a-label",
    minutes: 5,
    grades: ["2-3", "4-5", "6-8"],
    goal: "read",
    needs: ["kitchen"],
    title: { en: "Read the label", es: "Leamos la etiqueta" },
    why: {
      en: "Builds reading real-world text: finding facts and the meaning of new words.",
      es: "Ayuda a leer textos de la vida real: encontrar datos y el significado de palabras nuevas.",
    },
    you: [
      {
        en: "Pick a food package. Ask: 'What is this? How do you know?'",
        es: "Escoja un empaque de comida. Pregunte: '¿Qué es esto? ¿Cómo lo sabes?'",
      },
      {
        en: "Find one thing to read: the name, how many servings, or the ingredients. Say: 'Find a word you know.'",
        es: "Busquen algo para leer: el nombre, cuántas porciones trae o los ingredientes. Diga: 'Busca una palabra que conozcas.'",
      },
      {
        en: "Ask: 'What does the first ingredient tell us about this food?'",
        es: "Pregunte: '¿Qué nos dice el primer ingrediente sobre esta comida?'",
      },
    ],
    child: [
      {
        en: "I found 'sugar'. It is almost like azúcar.",
        es: "Encontré 'sugar'. Se parece a azúcar.",
      },
      { en: "It has eight servings.", es: "Trae ocho porciones." },
    ],
    listen: {
      en: "Does your child use clues (pictures, similar words, the home language) to figure out a new word?",
      es: "¿Su hijo o hija usa pistas (dibujos, palabras parecidas, su idioma) para descifrar una palabra nueva?",
    },
    help: {
      en: "Point to one line and read it together once. Then let your child read it alone.",
      es: "Señale una línea y léanla juntos una vez. Luego deje que su hijo o hija la lea solo.",
    },
    again: {
      en: "Say: 'Let's read it one more time and look for a word that is new.'",
      es: "Diga: 'Leámoslo una vez más y busquemos una palabra nueva.'",
    },
    extend: {
      en: "Ask: 'Which food has the shortest list of ingredients? What do you think that means?'",
      es: "Pregunte: '¿Qué comida tiene la lista de ingredientes más corta? ¿Qué crees que significa?'",
    },
    route: "/practice/grades-4-5/reading/",
  },
  {
    id: "walk-and-wonder",
    minutes: 5,
    grades: ["K-1", "2-3", "4-5"],
    goal: "talk",
    needs: ["outside"],
    title: { en: "Walk and wonder", es: "Caminemos y preguntémonos" },
    why: {
      en: "Builds asking questions and explaining ideas about the world around us.",
      es: "Ayuda a hacer preguntas y a explicar ideas sobre el mundo que nos rodea.",
    },
    you: [
      {
        en: "On a walk, stop at something interesting: a tree, a puddle, a building. Say: 'I wonder why...'",
        es: "En una caminata, deténgase ante algo interesante: un árbol, un charco, un edificio. Diga: 'Me pregunto por qué...'",
      },
      {
        en: "Ask: 'What do you wonder? What do you think is the answer?'",
        es: "Pregunte: '¿Qué te preguntas tú? ¿Qué crees que es la respuesta?'",
      },
      {
        en: "Talk in your language. Add one English word for something you both saw.",
        es: "Hablen en su idioma. Agreguen una palabra en inglés de algo que vieron los dos.",
      },
    ],
    child: [
      { en: "I wonder why leaves fall.", es: "Me pregunto por qué se caen las hojas." },
      {
        en: "Maybe because it is cold. The tree is sleeping.",
        es: "A lo mejor porque hace frío. El árbol está durmiendo.",
      },
    ],
    listen: {
      en: "Any question is a good question. Listen for 'why', 'how', and 'maybe', which show thinking.",
      es: "Toda pregunta es buena. Escuche 'por qué', 'cómo' y 'a lo mejor', que muestran que piensa.",
    },
    help: {
      en: "Start with what you see: 'Look at the bird. What is it doing?' Then ask why.",
      es: "Empiece con lo que ven: 'Mira el pájaro. ¿Qué está haciendo?' Luego pregunte por qué.",
    },
    again: {
      en: "Say: 'That is an interesting idea. How could we find out?' You do not need to know the answer.",
      es: "Diga: 'Esa es una idea interesante. ¿Cómo podríamos averiguarlo?' No necesita saber la respuesta.",
    },
    extend: {
      en: "Ask: 'What do you think will be different tomorrow, or next month?'",
      es: "Pregunte: '¿Qué crees que será distinto mañana, o el mes que viene?'",
    },
    route: "/practice/grades-4-5/speaking/",
  },

  /* ---------- 10 minutes ---------- */
  {
    id: "story-from-home",
    minutes: 10,
    grades: ["K-1", "2-3", "4-5", "6-8"],
    goal: "listen",
    needs: ["none"],
    title: { en: "A story from our family", es: "Un cuento de nuestra familia" },
    why: {
      en: "Builds listening for details and connects your child to family history in the home language.",
      es: "Ayuda a escuchar los detalles y une a su hijo o hija con la historia de la familia en su idioma.",
    },
    you: [
      {
        en: "Tell a true story from your life in your language: when you were a child, a trip, a first job. Keep it short.",
        es: "Cuente una historia verdadera de su vida en su idioma: cuando era niño o niña, un viaje, un primer trabajo. Que sea corta.",
      },
      {
        en: "Ask: 'What was the most interesting part? How do you think I felt? Why?'",
        es: "Pregunte: '¿Cuál fue la parte más interesante? ¿Cómo crees que me sentí? ¿Por qué?'",
      },
      {
        en: "Ask your child to retell it to you, then to someone else at home.",
        es: "Pida que se la cuente de nuevo a usted y luego a otra persona de la casa.",
      },
    ],
    child: [
      {
        en: "You were scared at first, but then you were happy.",
        es: "Tuviste miedo al principio, pero luego estabas contenta.",
      },
      { en: "My favorite part was when...", es: "Mi parte favorita fue cuando..." },
    ],
    listen: {
      en: "Does your child remember characters, places, and the order of events, and can the child say how the person felt?",
      es: "¿Su hijo o hija recuerda los personajes, los lugares y el orden de los hechos, y puede decir cómo se sintió la persona?",
    },
    help: {
      en: "Tell the story in smaller parts and stop after each one: 'What happened here?'",
      es: "Cuente la historia en partes más pequeñas y pare después de cada una: '¿Qué pasó aquí?'",
    },
    again: {
      en: "Say: 'I forgot a part. Can you help me remember what happened next?' Your child becomes the expert.",
      es: "Diga: 'Se me olvidó una parte. ¿Me ayudas a recordar qué pasó después?' Su hijo o hija se vuelve el experto.",
    },
    extend: {
      en: "Ask your child to retell it in English with 3 or 4 words, or to draw the story and explain the drawing.",
      es: "Pida que la cuente en inglés con 3 o 4 palabras, o que dibuje la historia y explique el dibujo.",
    },
    route: "/practice/grades-2-3/listening/",
  },
  {
    id: "measure-in-kitchen",
    minutes: 10,
    grades: ["2-3", "4-5"],
    goal: "math",
    needs: ["kitchen"],
    title: { en: "Measure in the kitchen", es: "Midamos en la cocina" },
    why: {
      en: "Builds fractions and measuring with real objects: halves and fourths of a cup.",
      es: "Ayuda con las fracciones y la medición con objetos reales: mitades y cuartos de taza.",
    },
    you: [
      {
        en: "Put out a 1 cup measuring cup and a 1/2 cup. Ask: 'How many halves fill one whole cup? Guess first.'",
        es: "Ponga una taza medidora de 1 taza y una de 1/2 taza. Pregunte: '¿Cuántas mitades llenan una taza entera? Primero adivina.'",
      },
      {
        en: "Pour water or rice from the half cup into the cup. Count: 2 halves make 1 whole.",
        es: "Eche agua o arroz de la media taza a la taza. Cuenten: 2 mitades hacen 1 entera.",
      },
      {
        en: "Now try the 1/4 cup. Ask: 'How many fourths make one cup? How many make one half?'",
        es: "Ahora prueben con 1/4 de taza. Pregunte: '¿Cuántos cuartos hacen una taza? ¿Cuántos hacen una mitad?'",
      },
    ],
    child: [
      { en: "Two halves make one whole cup.", es: "Dos mitades hacen una taza entera." },
      {
        en: "It takes four fourths, and two fourths make a half.",
        es: "Se necesitan cuatro cuartos, y dos cuartos hacen una mitad.",
      },
    ],
    listen: {
      en: "Does your child compare the sizes of the cups? Words like 'half', 'whole', 'more', 'less' show understanding.",
      es: "¿Su hijo o hija compara los tamaños de las tazas? Palabras como 'mitad', 'entero', 'más', 'menos' muestran comprensión.",
    },
    help: {
      en: "Do the first pour together, then say: 'Now you try. What did we see?'",
      es: "Hagan juntos el primer vaciado y diga: 'Ahora tú. ¿Qué vimos?'",
    },
    again: {
      en: "Say: 'Let's do it again and check the number.' The result will be the same, which is how we know it is true.",
      es: "Diga: 'Hagámoslo otra vez y revisemos el número.' El resultado será el mismo, y así sabemos que es cierto.",
    },
    extend: {
      en: "Ask: 'If a recipe needs 1 cup and we only have the 1/4 cup, how many scoops do we need?' (4)",
      es: "Pregunte: 'Si una receta pide 1 taza y solo tenemos la de 1/4, ¿cuántas cucharadas de esas necesitamos?' (4)",
    },
    route: "/practice/grades-4-5/",
  },
  {
    id: "label-the-house",
    minutes: 10,
    grades: ["K-1", "2-3"],
    goal: "words",
    needs: ["paper"],
    title: { en: "Label the house", es: "Pongamos nombres en la casa" },
    why: {
      en: "Builds vocabulary and early writing by connecting objects to words in two languages.",
      es: "Ayuda con el vocabulario y la escritura inicial al conectar los objetos con palabras en dos idiomas.",
    },
    you: [
      {
        en: "Tear scrap paper into small notes. Say: 'Let's name things in our house.'",
        es: "Rompa papel en pedazos pequeños. Diga: 'Pongamos nombre a las cosas de la casa.'",
      },
      {
        en: "Your child says the word in your language, then writes it. Write the English word on the other side.",
        es: "Su hijo o hija dice la palabra en su idioma y la escribe. Escriban la palabra en inglés por el otro lado.",
      },
      {
        en: "Stick the notes on the door, table, and window with tape, or lean them against the objects.",
        es: "Pongan las notas en la puerta, la mesa y la ventana con cinta, o apóyenlas contra los objetos.",
      },
    ],
    child: [
      { en: "Puerta. Door.", es: "Puerta. Door." },
      {
        en: "Mesa starts with m. Table starts with t.",
        es: "Mesa empieza con m. Table empieza con t.",
      },
    ],
    listen: {
      en: "Does your child match the sounds to letters? It is fine if spelling is not perfect. Invented spelling is part of learning.",
      es: "¿Su hijo o hija relaciona los sonidos con las letras? No importa si la ortografía no es perfecta. Escribir como suena es parte de aprender.",
    },
    help: {
      en: "Say the word slowly and ask: 'What sound do you hear first? What letter makes it?'",
      es: "Diga la palabra despacio y pregunte: '¿Qué sonido oyes primero? ¿Qué letra lo hace?'",
    },
    again: {
      en: "Say: 'Let's read it together.' Then add a letter the child may have missed, only if your child wants help.",
      es: "Diga: 'Leámosla juntos.' Luego agregue una letra que faltó, solo si su hijo o hija quiere ayuda.",
    },
    extend: {
      en: "Ask your child to be the teacher: point to a note and quiz you in English.",
      es: "Pida que sea el maestro o la maestra: que señale una nota y le pregunte a usted en inglés.",
    },
    route: "/practice/early-primary/",
  },
  {
    id: "retell-book-pictures",
    minutes: 10,
    grades: ["K-1", "2-3"],
    goal: "read",
    needs: ["book"],
    title: { en: "Tell the story from the pictures", es: "Cuenten el cuento con los dibujos" },
    why: {
      en: "Builds understanding of stories: characters, a problem, and how it is solved.",
      es: "Ayuda a entender los cuentos: los personajes, el problema y cómo se resuelve.",
    },
    you: [
      {
        en: "Choose a picture book in any language. Turn the pages slowly and say: 'You tell me the story.'",
        es: "Escoja un libro de dibujos en cualquier idioma. Pase las páginas despacio y diga: 'Tú me cuentas el cuento.'",
      },
      {
        en: "Ask: 'Who is in the story? What is the problem? How does it get solved?'",
        es: "Pregunte: '¿Quiénes salen en el cuento? ¿Cuál es el problema? ¿Cómo se resuelve?'",
      },
      {
        en: "Then read the words together, if you can, and compare with your child's story.",
        es: "Luego lean las palabras juntos, si pueden, y comparen con el cuento de su hijo o hija.",
      },
    ],
    child: [
      { en: "The bear is hungry. He looks for honey.", es: "El oso tiene hambre. Busca miel." },
      { en: "At the end he shares it with his friend.", es: "Al final la comparte con su amigo." },
    ],
    listen: {
      en: "Does the story have characters, a problem, and an ending? Using the pictures for clues is real reading.",
      es: "¿El cuento tiene personajes, un problema y un final? Usar los dibujos como pistas es leer de verdad.",
    },
    help: {
      en: "Point to a picture and ask one small question: 'What is the bear doing here?'",
      es: "Señale un dibujo y haga una pregunta pequeña: '¿Qué hace el oso aquí?'",
    },
    again: {
      en: "Say: 'Tell me the part about the problem again. I want to hear more.'",
      es: "Diga: 'Cuéntame otra vez la parte del problema. Quiero oír más.'",
    },
    extend: {
      en: "Ask: 'What would you do if you were the bear?' or 'Can you tell it a different way?'",
      es: "Pregunte: '¿Qué harías tú si fueras el oso?' o '¿Puedes contarlo de otra manera?'",
    },
    route: "/practice/early-primary/",
  },
  {
    id: "nature-sort",
    minutes: 10,
    grades: ["K-1", "2-3", "4-5"],
    goal: "words",
    needs: ["outside"],
    title: { en: "Collect and sort", es: "Recojamos y clasifiquemos" },
    why: {
      en: "Builds describing words and sorting by a rule, which is how scientists and mathematicians think.",
      es: "Ayuda con las palabras para describir y a clasificar con una regla, como piensan los científicos y los matemáticos.",
    },
    you: [
      {
        en: "On a walk, collect 6 to 10 small things: leaves, stones, sticks. Do not take anything that is not yours to take.",
        es: "En una caminata, junten de 6 a 10 cosas pequeñas: hojas, piedras, palitos. No tomen nada que no se pueda tomar.",
      },
      {
        en: "Say: 'Make two groups. Tell me your rule.' Then ask: 'Can you sort them a different way?'",
        es: "Diga: 'Haz dos grupos. Dime tu regla.' Luego pregunte: '¿Puedes clasificarlos de otra forma?'",
      },
      {
        en: "Name the words your child uses (big, small, rough, smooth) in your language and in English.",
        es: "Digan las palabras que usa su hijo o hija (grande, chico, áspero, liso) en su idioma y en inglés.",
      },
    ],
    child: [
      { en: "These are big and these are small.", es: "Estas son grandes y estas son chicas." },
      {
        en: "This group is rough. This group is smooth.",
        es: "Este grupo es áspero. Este grupo es liso.",
      },
    ],
    listen: {
      en: "Does your child explain the rule for each group? Does the same item fit into two different rules?",
      es: "¿Su hijo o hija explica la regla de cada grupo? ¿Un mismo objeto cabe en dos reglas distintas?",
    },
    help: {
      en: "Start the sorting: put two similar things together and ask: 'Why do these go together?'",
      es: "Empiece la clasificación: junte dos cosas parecidas y pregunte: '¿Por qué van juntas?'",
    },
    again: {
      en: "Say: 'I will guess your rule.' Then guess, and let your child tell you if you are close.",
      es: "Diga: 'Voy a adivinar tu regla.' Adivine y deje que su hijo o hija le diga si va cerca.",
    },
    extend: {
      en: "Count each group and ask: 'Which group has more? How many more?'",
      es: "Cuenten cada grupo y pregunte: '¿Cuál grupo tiene más? ¿Cuántos más?'",
    },
    route: "/practice/grades-2-3/",
  },
  {
    id: "recipe-says",
    minutes: 10,
    grades: ["2-3", "4-5", "6-8"],
    goal: "listen",
    needs: ["kitchen"],
    title: { en: "Follow the steps", es: "Sigamos los pasos" },
    why: {
      en: "Builds listening to directions and explaining a process step by step.",
      es: "Ayuda a escuchar instrucciones y a explicar un proceso paso por paso.",
    },
    you: [
      {
        en: "Choose a simple recipe, like a sandwich or a fruit salad. Say the steps one at a time in your language.",
        es: "Escoja una receta sencilla, como un sándwich o una ensalada de frutas. Diga los pasos uno por uno en su idioma.",
      },
      {
        en: "Your child follows each step. Then ask: 'What did we do first? What came next?'",
        es: "Su hijo o hija sigue cada paso. Luego pregunte: '¿Qué hicimos primero? ¿Qué vino después?'",
      },
      {
        en: "Say the key words in English together: wash, cut, mix, pour.",
        es: "Digan juntos las palabras clave en inglés: wash, cut, mix, pour.",
      },
    ],
    child: [
      {
        en: "First we wash the fruit. Then we cut it.",
        es: "Primero lavamos la fruta. Luego la cortamos.",
      },
      { en: "If we skip washing, it is not clean.", es: "Si no la lavamos, no queda limpia." },
    ],
    listen: {
      en: "Does your child follow the steps in the right order? Does the child explain why the order matters?",
      es: "¿Su hijo o hija sigue los pasos en el orden correcto? ¿Explica por qué importa el orden?",
    },
    help: {
      en: "Give only one step at a time, and show the action as you say it.",
      es: "Dé solo un paso a la vez y muestre la acción mientras la dice.",
    },
    again: {
      en: "Say: 'Let's try it again. This time I will give two steps at once.'",
      es: "Diga: 'Hagámoslo otra vez. Ahora le doy dos pasos juntos.'",
    },
    extend: {
      en: "Ask your child to give you the steps as the 'chef' while you follow them.",
      es: "Pida que sea el 'chef' y le dé los pasos a usted mientras usted los sigue.",
    },
    route: "/practice/grades-4-5/listening/",
  },
  {
    id: "time-schedule",
    minutes: 10,
    grades: ["2-3", "4-5"],
    goal: "math",
    needs: ["none"],
    title: { en: "Plan the morning", es: "Planeemos la mañana" },
    why: {
      en: "Builds telling time and finding how much time passes, with a real routine.",
      es: "Ayuda a leer la hora y a calcular cuánto tiempo pasa, con una rutina de verdad.",
    },
    you: [
      {
        en: "Say: 'If you wake up at 6:45 and we leave at 7:30, how many minutes do you have to get ready?'",
        es: "Diga: 'Si te despiertas a las 6:45 y salimos a las 7:30, ¿cuántos minutos tienes para alistarte?'",
      },
      {
        en: "Ask: 'How do you know?' Then add: 'You need 20 minutes for breakfast and 10 to get dressed. Is there time left?'",
        es: "Pregunte: '¿Cómo lo sabes?' Luego añada: 'Necesitas 20 minutos para desayunar y 10 para vestirte. ¿Sobra tiempo?'",
      },
      {
        en: "Talk through a plan together and say the times in English: 'six forty-five, seven thirty.'",
        es: "Hablen de un plan juntos y digan las horas en inglés: 'six forty-five, seven thirty.'",
      },
    ],
    child: [
      { en: "From 6:45 to 7:30 is 45 minutes.", es: "De las 6:45 a las 7:30 son 45 minutos." },
      {
        en: "Twenty and ten is thirty, so 15 minutes are left.",
        es: "Veinte y diez son treinta, así que sobran 15 minutos.",
      },
    ],
    listen: {
      en: "Listen for the strategy: counting up to 7:00 (15 minutes) and then 30 more, or subtracting. All are good.",
      es: "Escuche la estrategia: contar hasta las 7:00 (15 minutos) y luego 30 más, o restar. Todas sirven.",
    },
    help: {
      en: "Break it up: 'How many minutes from 6:45 to 7:00?' Then continue to 7:30.",
      es: "Divídalo: '¿Cuántos minutos hay de las 6:45 a las 7:00?' Luego sigan hasta las 7:30.",
    },
    again: {
      en: "Say: 'Can you show me with your fingers or on the table how you counted?'",
      es: "Diga: '¿Me puedes mostrar con los dedos o sobre la mesa cómo contaste?'",
    },
    extend: {
      en: "Change the plan: homework 20 minutes and dinner 30 minutes. Ask: 'How many minutes in all?' (50)",
      es: "Cambien el plan: tarea 20 minutos y cena 30 minutos. Pregunte: '¿Cuántos minutos son en total?' (50)",
    },
    route: "/math/fluency-lab/family/",
  },
  {
    id: "three-sentences",
    minutes: 10,
    grades: ["4-5", "6-8"],
    goal: "write",
    needs: ["paper"],
    title: { en: "Three sentences about my day", es: "Tres oraciones sobre mi día" },
    why: {
      en: "Builds writing a clear idea with details and a reason.",
      es: "Ayuda a escribir una idea clara con detalles y una razón.",
    },
    you: [
      {
        en: "First talk in your language: 'What was the most important thing that happened today? Why?'",
        es: "Primero hablen en su idioma: '¿Qué fue lo más importante que pasó hoy? ¿Por qué?'",
      },
      {
        en: "Then say: 'Write three sentences: what happened, one detail, and why it mattered.'",
        es: "Luego diga: 'Escribe tres oraciones: qué pasó, un detalle y por qué importó.'",
      },
      {
        en: "Ask your child to read the sentences to you out loud.",
        es: "Pida que le lea las oraciones en voz alta.",
      },
    ],
    child: [
      {
        en: "Today we did an experiment in science.",
        es: "Hoy hicimos un experimento en ciencias.",
      },
      {
        en: "The water turned blue. It mattered because we learned about mixing.",
        es: "El agua se volvió azul. Importó porque aprendimos sobre las mezclas.",
      },
    ],
    listen: {
      en: "Listen for a main idea, a detail, and a reason. Talking first in the home language builds the ideas for writing.",
      es: "Escuche una idea principal, un detalle y una razón. Hablar primero en su idioma construye las ideas para escribir.",
    },
    help: {
      en: "Offer a starter: 'Today I learned that...' or 'The most interesting thing was...'",
      es: "Ofrezca un comienzo: 'Hoy aprendí que...' o 'Lo más interesante fue...'",
    },
    again: {
      en: "Say: 'I want to know more about this part. Can you add a sentence?' Do not focus on mistakes now.",
      es: "Diga: 'Quiero saber más de esta parte. ¿Puedes agregar una oración?' Ahora no se fije en los errores.",
    },
    extend: {
      en: "Ask your child to choose one sentence and make it more exact by adding a number, a color, or a name.",
      es: "Pida que escoja una oración y la haga más exacta agregando un número, un color o un nombre.",
    },
    route: "/practice/grades-4-5/writing/",
  },

  /* ---------- 15 minutes ---------- */
  {
    id: "cook-and-explain",
    minutes: 15,
    grades: ["K-1", "2-3", "4-5", "6-8"],
    goal: "words",
    needs: ["kitchen"],
    title: { en: "Cook together, explain together", es: "Cocinemos y expliquemos juntos" },
    why: {
      en: "Builds food and action vocabulary and explaining how and why in real time.",
      es: "Ayuda con el vocabulario de comida y acciones, y a explicar cómo y por qué en el momento.",
    },
    you: [
      {
        en: "Cook something simple together. Name each thing in your language: 'Ahora cortamos la cebolla.'",
        es: "Cocinen algo sencillo juntos. Nombre cada cosa en su idioma: 'Ahora cortamos la cebolla.'",
      },
      {
        en: "Ask: 'Why do we do this step? What would happen if we skipped it?'",
        es: "Pregunte: '¿Por qué hacemos este paso? ¿Qué pasaría si no lo hiciéramos?'",
      },
      {
        en: "Pick 3 English words for the day (onion, pot, stir). Use them again at the table.",
        es: "Escojan 3 palabras en inglés para el día (onion, pot, stir). Úsenlas otra vez en la mesa.",
      },
    ],
    child: [
      {
        en: "I stir the rice. Stir means to move around.",
        es: "Yo revuelvo el arroz. Stir quiere decir mover en círculos.",
      },
      {
        en: "We wash the onion first because it is dirty.",
        es: "Lavamos la cebolla primero porque está sucia.",
      },
    ],
    listen: {
      en: "Does your child use action words (cut, pour, stir, mix) and connecting words (first, then, because)?",
      es: "¿Su hijo o hija usa verbos de acción (cortar, echar, revolver, mezclar) y palabras de enlace (primero, luego, porque)?",
    },
    help: {
      en: "Show the action and say the word together. Give two choices: 'Do we stir or cut now?'",
      es: "Muestre la acción y digan la palabra juntos. Dé dos opciones: '¿Revolvemos o cortamos ahora?'",
    },
    again: {
      en: "Say: 'Tell the next person who comes to the table what we did.' Retelling is a second chance to use the words.",
      es: "Diga: 'Cuéntale a la siguiente persona que llegue a la mesa lo que hicimos.' Contarlo es otra oportunidad de usar las palabras.",
    },
    extend: {
      en: "Ask your older child to explain the recipe in English, as if teaching a friend.",
      es: "Pida a su hijo o hija mayor que explique la receta en inglés, como si enseñara a un amigo.",
    },
    route: "/practice/grades-2-3/speaking/",
  },
  {
    id: "read-and-ask-why",
    minutes: 15,
    grades: ["4-5", "6-8"],
    goal: "read",
    needs: ["book"],
    title: { en: "Read a page, ask why", es: "Leamos una página y preguntemos por qué" },
    why: {
      en: "Builds deep reading: inferring, explaining a character's choices, and giving evidence.",
      es: "Ayuda a leer a fondo: inferir, explicar las decisiones de un personaje y dar pruebas.",
    },
    you: [
      {
        en: "Pick a short page from a book, news article, or school reader. Let your child read it, or read it aloud together.",
        es: "Escoja una página corta de un libro, un artículo o el libro de la escuela. Su hijo o hija la lee, o la leen juntos en voz alta.",
      },
      {
        en: "Ask: 'Why do you think the character did that? Which words tell you?'",
        es: "Pregunte: '¿Por qué crees que el personaje hizo eso? ¿Qué palabras te lo dicen?'",
      },
      {
        en: "Talk in any language. You do not need to know the book. Your questions are enough.",
        es: "Hablen en cualquier idioma. No necesita conocer el libro. Con sus preguntas basta.",
      },
    ],
    child: [
      {
        en: "I think she was nervous because it says her hands shook.",
        es: "Creo que estaba nerviosa porque dice que le temblaban las manos.",
      },
      { en: "I disagree. Maybe she was cold.", es: "No estoy de acuerdo. A lo mejor tenía frío." },
    ],
    listen: {
      en: "Does your child point to words in the text to support an idea? A disagreement with a reason is a strong sign of thinking.",
      es: "¿Su hijo o hija señala palabras del texto para apoyar una idea? Estar en desacuerdo con una razón es una buena señal de pensamiento.",
    },
    help: {
      en: "Read the sentence out loud slowly and ask: 'What does this word make you picture?'",
      es: "Lea la oración en voz alta despacio y pregunte: '¿Qué te imaginas con esta palabra?'",
    },
    again: {
      en: "Say: 'Tell me more about that idea. What in the text makes you think so?'",
      es: "Diga: 'Cuéntame más de esa idea. ¿Qué parte del texto te hace pensarlo?'",
    },
    extend: {
      en: "Ask: 'What do you think will happen on the next page? How would you change the story?'",
      es: "Pregunte: '¿Qué crees que pasará en la próxima página? ¿Cómo cambiarías el cuento?'",
    },
    route: "/practice/grades-6-8/reading/",
  },
  {
    id: "shop-with-a-budget",
    minutes: 15,
    grades: ["4-5", "6-8"],
    goal: "math",
    needs: ["none"],
    title: { en: "Plan a meal with a budget", es: "Planeemos una comida con presupuesto" },
    why: {
      en: "Builds adding and subtracting money and making choices with numbers.",
      es: "Ayuda a sumar y restar dinero y a tomar decisiones con números.",
    },
    you: [
      {
        en: "Say: 'We have $10 to plan one dinner. What should we buy?' Use real prices from a flyer, the store, or your memory.",
        es: "Diga: 'Tenemos $10 para planear una cena. ¿Qué compramos?' Use precios reales de un volante, la tienda o su memoria.",
      },
      {
        en: "Example: rice $2, beans $1.50, chicken $5. Ask: 'What is the total? How much is left?'",
        es: "Ejemplo: arroz $2, frijoles $1.50, pollo $5. Pregunte: '¿Cuánto es el total? ¿Cuánto sobra?'",
      },
      {
        en: "Ask: 'What would you change if the chicken cost more?'",
        es: "Pregunte: '¿Qué cambiarías si el pollo costara más?'",
      },
    ],
    child: [
      {
        en: "Two plus one fifty plus five is eight fifty.",
        es: "Dos más uno cincuenta más cinco es ocho cincuenta.",
      },
      {
        en: "Ten minus eight fifty leaves one fifty.",
        es: "Diez menos ocho cincuenta deja uno cincuenta.",
      },
    ],
    listen: {
      en: "Does your child keep track of dollars and cents? Listen for estimating ('about eight') and for reasons behind the choices.",
      es: "¿Su hijo o hija lleva la cuenta de dólares y centavos? Escuche si estima ('como ocho') y las razones de sus decisiones.",
    },
    help: {
      en: "Add two prices first, then add the third. Use coins or fingers if it helps.",
      es: "Primero sume dos precios y luego el tercero. Use monedas o los dedos si ayuda.",
    },
    again: {
      en: "Say: 'Let's check the total another way.' For example, add the dollars first, then the cents.",
      es: "Diga: 'Revisemos el total de otra manera.' Por ejemplo, sumen primero los dólares y luego los centavos.",
    },
    extend: {
      en: "Add a dessert for $1.25 and ask: 'Can we still stay under $10?' (Total $9.75, with $0.25 left.)",
      es: "Agreguen un postre de $1.25 y pregunte: '¿Todavía nos alcanza con $10?' (Total $9.75, sobran $0.25.)",
    },
    route: "/math/fluency-lab/family/",
  },
  {
    id: "dinner-opinion",
    minutes: 15,
    grades: ["4-5", "6-8"],
    goal: "talk",
    needs: ["none"],
    title: { en: "What do you think, and why?", es: "¿Qué piensas y por qué?" },
    why: {
      en: "Builds giving an opinion with reasons and listening to other points of view.",
      es: "Ayuda a dar una opinión con razones y a escuchar otros puntos de vista.",
    },
    you: [
      {
        en: "Ask a real question with no single answer: 'Should kids have a pet? Is it better to live in a city or a small town?'",
        es: "Haga una pregunta real sin una sola respuesta: '¿Deben los niños tener una mascota? ¿Es mejor vivir en la ciudad o en un pueblo?'",
      },
      {
        en: "Each person gives an opinion and one reason. Use 'I think... because...' in any language.",
        es: "Cada persona da su opinión y una razón. Usen 'Pienso que... porque...' en cualquier idioma.",
      },
      {
        en: "Ask: 'What would someone who disagrees say?'",
        es: "Pregunte: '¿Qué diría alguien que no está de acuerdo?'",
      },
    ],
    child: [
      {
        en: "I think we should have a dog because it makes us walk.",
        es: "Pienso que debemos tener un perro porque nos hace caminar.",
      },
      {
        en: "Someone might say it costs too much.",
        es: "Alguien podría decir que cuesta demasiado.",
      },
    ],
    listen: {
      en: "Does your child give a reason and think of another side? Disagreeing with respect is a valuable skill in any language.",
      es: "¿Su hijo o hija da una razón y piensa en el otro lado? Estar en desacuerdo con respeto es una destreza valiosa en cualquier idioma.",
    },
    help: {
      en: "Offer a starter: 'I think... because...' or give two choices to pick from.",
      es: "Ofrezca un comienzo: 'Pienso que... porque...' o dé dos opciones para escoger.",
    },
    again: {
      en: "Say: 'That is a good reason. Do you have a second reason?' Honor every answer, even when you disagree.",
      es: "Diga: 'Esa es una buena razón. ¿Tienes una segunda razón?' Respete toda respuesta, aunque no esté de acuerdo.",
    },
    extend: {
      en: "Ask your child to change your mind with a fact, or to say the opinion sentence in English.",
      es: "Pida que le cambie la opinión a usted con un dato, o que diga la oración de su opinión en inglés.",
    },
    route: "/practice/grades-6-8/speaking/",
  },
  {
    id: "story-maker",
    minutes: 15,
    grades: ["2-3", "4-5"],
    goal: "write",
    needs: ["paper"],
    title: { en: "Make a story", es: "Inventemos un cuento" },
    why: {
      en: "Builds writing a story with a beginning, a middle, and an end.",
      es: "Ayuda a escribir un cuento con principio, medio y final.",
    },
    you: [
      {
        en: "Say: 'Let's invent a story. Who is it about? Where are they? What problem do they have?' Talk in your language.",
        es: "Diga: 'Inventemos un cuento. ¿De quién trata? ¿Dónde están? ¿Qué problema tienen?' Hablen en su idioma.",
      },
      {
        en: "Fold a paper in three parts: beginning, middle, end. Your child writes or draws each part.",
        es: "Doble un papel en tres partes: principio, medio y final. Su hijo o hija escribe o dibuja cada parte.",
      },
      {
        en: "Ask: 'How does your character solve the problem?'",
        es: "Pregunte: '¿Cómo resuelve el problema tu personaje?'",
      },
    ],
    child: [
      {
        en: "A little fox lost his shoe in the forest.",
        es: "Un zorrito perdió su zapato en el bosque.",
      },
      {
        en: "At the end a bird helped him find it.",
        es: "Al final un pájaro lo ayudó a encontrarlo.",
      },
    ],
    listen: {
      en: "Does the story have a character, a problem, and a solution? Writing in the home language or in both is welcome.",
      es: "¿El cuento tiene un personaje, un problema y una solución? Escribir en el idioma de la casa o en los dos es bienvenido.",
    },
    help: {
      en: "Give two choices: 'Is your character an animal or a person?' Or draw the first part first, then write.",
      es: "Dele dos opciones: '¿Tu personaje es un animal o una persona?' O primero dibuje la primera parte y luego escriba.",
    },
    again: {
      en: "Say: 'I want to know more about the middle. What else happened?' Do not fix spelling today.",
      es: "Diga: 'Quiero saber más del medio. ¿Qué más pasó?' Hoy no corrija la ortografía.",
    },
    extend: {
      en: "Ask: 'What if the problem was bigger?' Or ask your child to read the story to a family member.",
      es: "Pregunte: '¿Y si el problema fuera más grande?' O pida que le lea el cuento a un familiar.",
    },
    route: "/practice/grades-2-3/writing/",
  },
  {
    id: "pattern-walk",
    minutes: 15,
    grades: ["K-1", "2-3"],
    goal: "math",
    needs: ["outside"],
    title: { en: "Patterns and counting on a walk", es: "Patrones y conteo en una caminata" },
    why: {
      en: "Builds counting, skip counting, and noticing patterns in the world around us.",
      es: "Ayuda a contar, a contar de a saltos y a notar patrones en el mundo que nos rodea.",
    },
    you: [
      {
        en: "On a walk, count things you see: doors, trees, red cars. Ask: 'How many? Is there a pattern?'",
        es: "En una caminata, cuenten lo que ven: puertas, árboles, carros rojos. Pregunte: '¿Cuántos hay? ¿Hay un patrón?'",
      },
      {
        en: "Say: 'Red car, blue car, red car, blue car. What comes next?'",
        es: "Diga: 'Carro rojo, carro azul, carro rojo, carro azul. ¿Qué sigue?'",
      },
      {
        en: "Count wheels: 'Each car has 4 wheels. How many wheels on 3 cars?' (4, 8, 12)",
        es: "Cuenten ruedas: 'Cada carro tiene 4 ruedas. ¿Cuántas ruedas hay en 3 carros?' (4, 8, 12)",
      },
    ],
    child: [
      {
        en: "Red is next! Red, blue, red, blue, red.",
        es: "¡Sigue el rojo! Rojo, azul, rojo, azul, rojo.",
      },
      { en: "Four, eight, twelve. Twelve wheels!", es: "Cuatro, ocho, doce. ¡Doce ruedas!" },
    ],
    listen: {
      en: "Does your child say the pattern out loud? Counting by 2s or 4s can be hard, so counting one by one is fine too.",
      es: "¿Su hijo o hija dice el patrón en voz alta? Contar de 2 en 2 o de 4 en 4 puede ser difícil, y contar uno por uno también está bien.",
    },
    help: {
      en: "Point to each wheel or each item as you count. Count the first group together.",
      es: "Señale cada rueda o cada cosa al contar. Cuenten juntos el primer grupo.",
    },
    again: {
      en: "Say: 'Let's count again and check. Do we get the same number?'",
      es: "Diga: 'Contemos otra vez y revisemos. ¿Nos da el mismo número?'",
    },
    extend: {
      en: "Ask your child to invent a pattern with steps, claps, or jumps, and have you guess the rule.",
      es: "Pida que invente un patrón con pasos, palmadas o saltos, y que usted adivine la regla.",
    },
    route: "/practice/early-primary/",
  },
  {
    id: "interview-relative",
    minutes: 15,
    grades: ["4-5", "6-8"],
    goal: "listen",
    needs: ["phone"],
    title: { en: "Interview a family member", es: "Entrevistemos a un familiar" },
    why: {
      en: "Builds asking good questions and listening for details with a person who matters.",
      es: "Ayuda a hacer buenas preguntas y a escuchar los detalles con una persona importante.",
    },
    you: [
      {
        en: "Call or video-chat a grandparent, aunt, or friend, if you want to. Say: 'Let's ask three questions about when they were young.'",
        es: "Llamen por teléfono o videollamada a un abuelo, tía o amigo, si quieren. Diga: 'Hagamos tres preguntas sobre cuando eran jóvenes.'",
      },
      {
        en: "Help your child choose open questions: 'What was your school like? What did you eat? What was hard?'",
        es: "Ayude a escoger preguntas abiertas: '¿Cómo era tu escuela? ¿Qué comías? ¿Qué era difícil?'",
      },
      {
        en: "Afterward, ask: 'What surprised you? What would you ask next time?'",
        es: "Después, pregunte: '¿Qué te sorprendió? ¿Qué preguntarías la próxima vez?'",
      },
    ],
    child: [
      {
        en: "What was your school like when you were my age?",
        es: "¿Cómo era tu escuela cuando tenías mi edad?",
      },
      {
        en: "It surprised me that they walked two miles.",
        es: "Me sorprendió que caminaban dos millas.",
      },
    ],
    listen: {
      en: "Does your child listen and ask a follow-up question? Notes in any language are welcome.",
      es: "¿Su hijo o hija escucha y hace otra pregunta a partir de lo que oye? Las notas en cualquier idioma son bienvenidas.",
    },
    help: {
      en: "Write one question together before the call so your child feels ready.",
      es: "Escriban juntos una pregunta antes de la llamada para que se sienta listo o lista.",
    },
    again: {
      en: "Say: 'Do you want to ask one more question about that?' Follow-up questions show careful listening.",
      es: "Diga: '¿Quieres hacer una pregunta más sobre eso?' Las preguntas de seguimiento muestran que escuchó con cuidado.",
    },
    extend: {
      en: "Ask your child to share three facts they learned, in English, with one family member.",
      es: "Pida que cuente tres datos que aprendió, en inglés, a un familiar.",
    },
    route: "/practice/grades-4-5/listening/",
  },
  {
    id: "photo-story-captions",
    minutes: 15,
    grades: ["2-3", "4-5", "6-8"],
    goal: "write",
    needs: ["phone"],
    title: { en: "Photo story with captions", es: "Un cuento de fotos con leyendas" },
    why: {
      en: "Builds writing short, clear captions and putting ideas in order.",
      es: "Ayuda a escribir leyendas cortas y claras y a poner las ideas en orden.",
    },
    you: [
      {
        en: "Take 3 photos of things at home or outside that tell a small story: a plant growing, a meal, a walk.",
        es: "Tomen 3 fotos de cosas de la casa o de afuera que cuenten una historia pequeña: una planta que crece, una comida, un paseo.",
      },
      {
        en: "Ask: 'What do you want people to know about each photo?' Talk first in your language.",
        es: "Pregunte: '¿Qué quieres que la gente sepa de cada foto?' Primero hablen en su idioma.",
      },
      {
        en: "Your child writes one sentence for each photo on paper or in a notes app.",
        es: "Su hijo o hija escribe una oración para cada foto, en papel o en la app de notas.",
      },
    ],
    child: [
      { en: "First: our plant was small.", es: "Primero: nuestra planta era pequeña." },
      { en: "Last: now it has three new leaves.", es: "Al final: ahora tiene tres hojas nuevas." },
    ],
    listen: {
      en: "Does each caption say something the picture does not show by itself, like why or when? Spelling can wait.",
      es: "¿Cada leyenda dice algo que la foto sola no muestra, como por qué o cuándo? La ortografía puede esperar.",
    },
    help: {
      en: "Ask: 'What is happening in this photo? Say it first, then write it.'",
      es: "Pregunte: '¿Qué está pasando en esta foto? Dilo primero y luego escríbelo.'",
    },
    again: {
      en: "Say: 'Can you add one more detail, like a color or a number?'",
      es: "Diga: '¿Puedes agregar un detalle más, como un color o un número?'",
    },
    extend: {
      en: "Write the captions in both languages, or add a title for the whole story.",
      es: "Escriban las leyendas en los dos idiomas, o agreguen un título para toda la historia.",
    },
    route: "/practice/grades-6-8/writing/",
  },
];
