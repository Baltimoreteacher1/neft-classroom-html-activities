// Future Language Lab — who is listening. Every classic mission has one person (or animal) who needs the student's words
// for a reason: what they ask first, what they say back when an idea reaches them, and what they still need to know.
//
// All lines are written in advance and picked by the same matcher that scores the mission (action-engine.js). Nothing here
// is generated, and the page says so. A reply only repeats what a match can prove ("You told me about the shade"): it
// never claims the student wrote a detail the matcher did not check.
//
// Shape: { who: [name, roleEn, roleEs], open: [en, es], done: [en, es], say: { conceptId: [gotEn, gotEs, askEn, askEs] } }
// Missions whose data already carries a character keep it; lines here win where both exist.
// ES-REVIEW: Spanish is machine-assisted and needs native review.

const L = {
  // ── Kindergarten ──────────────────────────────────────────────────────────────────────────────
  "sk-water-sun-plant": {
    who: ["Sprout", "Little Plant", "Plantita"],
    open: ["Hi! I am very small. What do I need to grow?", "¡Hola! Soy muy pequeña. ¿Qué necesito para crecer?"],
    done: ["Water and sun! Look at me grow. Thank you!", "¡Agua y sol! Mírame crecer. ¡Gracias!"],
    say: {
      water: ["Yum, water! My roots are happy.", "¡Qué rica, agua! Mis raíces están felices.", "I am thirsty. What can I drink?", "Tengo sed. ¿Qué puedo beber?"],
      sun: ["Ooh, warm sun! My leaves open up.", "¡Oh, sol calentito! Mis hojas se abren.", "It is dark in here. What light do I need?", "Está oscuro aquí. ¿Qué luz necesito?"],
    },
  },
  "ek-lost-teddy": {
    say: {
      color: ["Red! I was looking for the wrong color.", "¡Rojo! Yo buscaba el color equivocado.", "What color is my hat?", "¿De qué color es mi sombrero?"],
      place: ["The bench! I will look there.", "¡La banca! Voy a mirar ahí.", "Where is my hat?", "¿Dónde está mi sombrero?"],
    },
  },
  "vk-hello-school": {
    who: ["Lulu", "New Classmate", "Compañera nueva"],
    open: ["I am new today. Who are you? What do you like to do at school?", "Soy nueva hoy. ¿Quién eres? ¿Qué te gusta hacer en la escuela?"],
    done: ["Nice to meet you! Let's do that together.", "¡Mucho gusto! Vamos a hacerlo juntos."],
    say: {
      greet: ["Hello! Now I feel welcome.", "¡Hola! Ahora me siento bienvenida.", "Can you say hello to me?", "¿Me dices hola?"],
      activity: ["That sounds fun! I want to try.", "¡Qué divertido! Yo quiero probar.", "What do you like to do here?", "¿Qué te gusta hacer aquí?"],
    },
  },
  "dk-sunny-picnic": {
    who: ["Little Owl", "Story Listener", "Oyente de cuentos"],
    open: ["I love stories! What happened at the picnic?", "¡Me gustan los cuentos! ¿Qué pasó en el picnic?"],
    done: ["What a cozy ending! Tell it again!", "¡Qué final tan bonito! ¡Cuéntalo otra vez!"],
    say: {
      rain: ["Oh! I can see it in my head. Then what?", "¡Oh! Lo veo en mi mente. ¿Y luego?", "What surprise came to the picnic?", "¿Qué sorpresa llegó al picnic?"],
      "happy-end": ["Phew! I am glad they are okay.", "¡Uf! Qué bueno que están bien.", "How does the story end?", "¿Cómo termina el cuento?"],
    },
  },
  "ck-class-pet": {
    who: ["Ms. Kim", "Class Teacher", "Maestra de la clase"],
    open: ["We have space for one new corner. Which one do you want?", "Tenemos espacio para un rincón nuevo. ¿Cuál quieres?"],
    done: ["You picked, and you told me why. Let's build it!", "Elegiste y me dijiste por qué. ¡Vamos a hacerlo!"],
    say: {
      choice: ["Good, I know which corner you like.", "Bien, ya sé qué rincón te gusta.", "Which corner do you pick?", "¿Qué rincón eliges?"],
      reason: ["That helps the class. Thank you.", "Eso ayuda a la clase. Gracias.", "Why is it good for our class?", "¿Por qué es bueno para la clase?"],
    },
  },
  "ek-rainy-boots": {
    say: {
      weather: ["Oh! I hear drops on the roof.", "¡Oh! Oigo gotas en el techo.", "What is the weather today?", "¿Qué tiempo hace hoy?"],
      clothes: ["Good idea! My feet will stay dry.", "¡Buena idea! Mis patas estarán secas.", "What should I wear?", "¿Qué me pongo?"],
    },
  },
  "dk-bubble-day": {
    who: ["Little Owl", "Story Listener", "Oyente de cuentos"],
    open: ["A bubble! What does the bubble do?", "¡Una burbuja! ¿Qué hace la burbuja?"],
    done: ["Ha! I love that bubble story.", "¡Ja! Me encanta ese cuento de la burbuja."],
    say: {
      "bubble-float": ["Wow! I look up and see it.", "¡Guau! Miro hacia arriba y la veo.", "What does the bubble do in the air?", "¿Qué hace la burbuja en el aire?"],
      "pop-end": ["Pop! That made me laugh.", "¡Pum! Eso me dio risa.", "What happens at the end?", "¿Qué pasa al final?"],
    },
  },
  "ck-walk-pick": {
    who: ["Mr. Ray", "Walk Leader", "Guía del paseo"],
    open: ["Shoes on! Where should our class walk today?", "¡Zapatos puestos! ¿A dónde caminamos hoy?"],
    done: ["Great pick and a great reason. Let's go!", "Buena elección y buena razón. ¡Vamos!"],
    say: {
      choice: ["Okay, I know the way there.", "Bien, conozco el camino.", "Which place do you pick?", "¿Qué lugar eliges?"],
      reason: ["Now I know why you want to go.", "Ahora sé por qué quieres ir.", "Why do you want to go there?", "¿Por qué quieres ir ahí?"],
    },
  },

  // ── Grade 1 ───────────────────────────────────────────────────────────────────────────────────
  "s1-sun-water-lab": {
    who: ["Ivy", "Garden Helper", "Ayudante del jardín"],
    open: ["My sunflower will not bloom. What did your test show?", "Mi girasol no florece. ¿Qué mostró tu prueba?"],
    done: ["Water and sunlight. I will do both today!", "Agua y luz del sol. ¡Hoy haré las dos cosas!"],
    say: {
      water: ["Water goes to the roots. I will fill my can.", "El agua va a las raíces. Llenaré mi regadera.", "Does it need something to drink?", "¿Necesita algo de beber?"],
      sun: ["Sunlight! I will move the pot to the window.", "¡Luz del sol! Moveré la maceta a la ventana.", "Should it stay in the dark?", "¿Debe estar en la oscuridad?"],
    },
  },
  "e1-build-tower": {
    say: {
      base: ["Okay, I am moving the big block.", "Bien, estoy moviendo el bloque grande.", "Which block goes on the bottom?", "¿Qué bloque va abajo?"],
      steady: ["Oh! So it can hold the others up.", "¡Ah! Así puede sostener a los otros.", "Why will that help my tower?", "¿Por qué ayuda eso a mi torre?"],
    },
  },
  "v1-animal-fact": {
    who: ["Ranger Bo", "Zoo Guide", "Guía del zoológico"],
    open: ["Visitors are here! Tell them about your animal.", "¡Llegaron los visitantes! Háblales de tu animal."],
    done: ["Two good facts! The visitors are smiling.", "¡Dos buenos datos! Los visitantes sonríen."],
    say: {
      habitat: ["Now the visitors know its home.", "Ahora los visitantes conocen su hogar.", "Where does your animal live?", "¿Dónde vive tu animal?"],
      action: ["Wow! They want to see it do that.", "¡Guau! Quieren verlo hacer eso.", "What can your animal do?", "¿Qué puede hacer tu animal?"],
    },
  },
  "d1-lost-kite": {
    who: ["Theo", "Movie Fan", "Fan del cine"],
    open: ["I have my popcorn! What happens to the kite?", "¡Tengo mis palomitas! ¿Qué le pasa a la cometa?"],
    done: ["Hooray! I clapped at the end.", "¡Hurra! Aplaudí al final."],
    say: {
      problem: ["Oh no! I am worried about that kite.", "¡Oh no! Me preocupa esa cometa.", "What goes wrong?", "¿Qué sale mal?"],
      ending: ["Phew! I like how it turned out.", "¡Uf! Me gusta cómo terminó.", "How do they fix it?", "¿Cómo lo arreglan?"],
    },
  },
  "c1-playground-pick": {
    who: ["Nurse Rosa", "School Nurse", "Enfermera escolar"],
    open: ["I want children to be safe and cool. What should we add?", "Quiero que los niños estén seguros y frescos. ¿Qué agregamos?"],
    done: ["You picked one and told me how it helps. I vote yes!", "Elegiste uno y me dijiste cómo ayuda. ¡Voto que sí!"],
    say: {
      pick: ["Good, I can see your choice.", "Bien, veo tu elección.", "Which one do you pick?", "¿Cuál eliges?"],
      benefit: ["That is good for the children.", "Eso es bueno para los niños.", "How does it help the children?", "¿Cómo ayuda a los niños?"],
    },
  },
  "e1-melting-ice": {
    say: {
      melt: ["It turned into that puddle? Wow!", "¿Se volvió ese charco? ¡Guau!", "Where did my ice go?", "¿A dónde fue mi hielo?"],
      cause: ["The step was very warm!", "¡El escalón estaba muy caliente!", "What made that happen?", "¿Qué causó eso?"],
    },
  },
  "d1-sleepy-bear": {
    who: ["Theo", "Movie Fan", "Fan del cine"],
    open: ["Shh! Is the bear asleep? What happens next?", "¡Shh! ¿El oso duerme? ¿Qué pasa después?"],
    done: ["Good morning, Bear! I loved your movie.", "¡Buenos días, Oso! Me encantó tu película."],
    say: {
      "sleep-wake": ["I can see Bear in the cave.", "Veo al oso en la cueva.", "Is Bear sleeping or awake?", "¿El oso duerme o está despierto?"],
      "food-end": ["Now I am hungry too!", "¡Ahora yo también tengo hambre!", "What does Bear look for at the end?", "¿Qué busca el oso al final?"],
    },
  },
  "c1-read-aloud": {
    who: ["Ms. Chen", "School Librarian", "Bibliotecaria"],
    open: ["I can read one book today. Which one should it be?", "Hoy puedo leer un libro. ¿Cuál leemos?"],
    done: ["Everyone, come sit down. I will read your pick!", "Todos, vengan a sentarse. ¡Leeré tu libro!"],
    say: {
      pick: ["I have that book right here.", "Tengo ese libro aquí mismo.", "Which book do you pick?", "¿Qué libro eliges?"],
      benefit: ["Yes, that is good for the whole class.", "Sí, eso es bueno para toda la clase.", "Why is it good for everyone?", "¿Por qué es bueno para todos?"],
    },
  },

  // ── Grades 2–3 ────────────────────────────────────────────────────────────────────────────────
  "w23-reef-rescue": {
    open: ["The coral looks pale today. What should my team do first?", "El coral se ve pálido hoy. ¿Qué debe hacer mi equipo primero?"],
    done: ["Two clear steps. My divers are in the water now!", "Dos pasos claros. ¡Mis buzos ya están en el agua!"],
    say: {
      sensor: ["Good. We will measure the heat in the water.", "Bien. Mediremos el calor del agua.", "How can we check if the water is too warm?", "¿Cómo sabemos si el agua está muy caliente?"],
      protect: ["Yes. The coral needs a safe place.", "Sí. El coral necesita un lugar seguro.", "Boats drop anchors here. How do we keep the coral safe?", "Los barcos tiran anclas aquí. ¿Cómo cuidamos el coral?"],
    },
  },
  "s23-shade-playground": {
    who: ["Coach Lee", "Recess Coach", "Entrenador del recreo"],
    open: ["It is 110°F out there. How can we make recess safe?", "Hace 110°F afuera. ¿Cómo hacemos seguro el recreo?"],
    done: ["Now I can explain it to the principal. Recess is back!", "Ahora puedo explicárselo a la dirección. ¡Vuelve el recreo!"],
    say: {
      shade: ["Shade! I will ask for more trees.", "¡Sombra! Pediré más árboles.", "What can block the hot sun?", "¿Qué puede bloquear el sol?"],
      light: ["So the ground itself can get cooler.", "Entonces el suelo mismo puede estar más fresco.", "What did you change about the ground?", "¿Qué cambiaste del suelo?"],
    },
  },
  "e23-bridge-helper": {
    say: {
      fold: ["Fold it? Okay, I am bending the paper now.", "¿Doblarlo? Bien, ya doblo el papel.", "What should I do with this flat paper?", "¿Qué hago con este papel plano?"],
      strong: ["I see! Then it can hold the cars.", "¡Ya veo! Así puede sostener los carros.", "Why will that work better?", "¿Por qué funciona mejor?"],
    },
  },
  "v23-school-guide": {
    who: ["Amir", "New Student", "Estudiante nuevo"],
    open: ["This school is big! What place should I see first?", "¡Esta escuela es grande! ¿Qué lugar veo primero?"],
    done: ["I can picture it now. Will you walk there with me?", "Ya me lo imagino. ¿Caminas conmigo hasta allá?"],
    say: {
      place: ["Good, now I know where to go.", "Bien, ya sé a dónde ir.", "What is the name of the place?", "¿Cómo se llama el lugar?"],
      details: ["I would like to do that too.", "A mí también me gustaría hacer eso.", "What do people do there?", "¿Qué hace la gente ahí?"],
    },
  },
  "d23-garden-mystery": {
    who: ["Detective Fern", "Mystery Fan", "Fan de los misterios"],
    open: ["Someone ate the strawberries! What did the class see?", "¡Alguien se comió las fresas! ¿Qué vio la clase?"],
    done: ["Case closed! You gave me a clue and an ending.", "¡Caso cerrado! Me diste una pista y un final."],
    say: {
      clue: ["Hmm, a clue! I am writing it down.", "Mmm, ¡una pista! La estoy anotando.", "What clue did they find?", "¿Qué pista encontraron?"],
      solve: ["Aha! So that is how it ends.", "¡Ajá! Así es como termina.", "Who did it, and what did the class do?", "¿Quién fue y qué hizo la clase?"],
    },
  },
  "c23-library-corner": {
    who: ["Grandpa Luis", "Neighbor", "Vecino"],
    open: ["I walk here every day. What should we put in this corner?", "Camino por aquí todos los días. ¿Qué ponemos en esta esquina?"],
    done: ["You thought about your neighbors. I am with you!", "Pensaste en tus vecinos. ¡Estoy contigo!"],
    say: {
      choice: ["I can picture that right here.", "Me lo imagino aquí mismo.", "Which plan do you choose?", "¿Qué plan eliges?"],
      reason: ["That would help people like me.", "Eso ayudaría a personas como yo.", "How does it help us, or fix the rain puddles?", "¿Cómo nos ayuda, o arregla los charcos?"],
    },
  },
  "e23-recycling-sort": {
    say: {
      bin: ["Oops! I will hold on to this bottle.", "¡Uy! Voy a guardar esta botella un momento.", "Which bin should I use?", "¿Qué bote debo usar?"],
      why: ["Now I know why we sort.", "Ahora sé por qué separamos.", "Why can't they all go together?", "¿Por qué no pueden ir todos juntos?"],
    },
  },
  "d23-new-friend": {
    who: ["Bea", "Theater Friend", "Amiga del teatro"],
    open: ["Omar just walked in. How does he feel?", "Omar acaba de entrar. ¿Cómo se siente?"],
    done: ["I felt sad, and then I felt happy. Great story!", "Me sentí triste y luego feliz. ¡Gran historia!"],
    say: {
      feeling: ["Oh, I have felt that way too.", "Oh, yo también me he sentido así.", "How does Omar feel on day one?", "¿Cómo se siente Omar el primer día?"],
      kindness: ["That was kind. I am smiling!", "Eso fue amable. ¡Estoy sonriendo!", "What kind thing does someone do?", "¿Qué cosa amable hace alguien?"],
    },
  },
  "c23-safe-way-school": {
    who: ["Officer Ortiz", "Crossing Guard", "Guardia de cruce"],
    open: ["Many cars pass here. How should children get to school?", "Pasan muchos carros aquí. ¿Cómo deben llegar los niños?"],
    done: ["A plan and a reason. I will share it with every family.", "Un plan y una razón. Lo compartiré con cada familia."],
    say: {
      choice: ["Okay, I know which plan you mean.", "Bien, ya sé cuál es tu plan.", "Which plan do you choose?", "¿Qué plan eliges?"],
      reason: ["Good. That is what families want to hear.", "Bien. Eso quieren oír las familias.", "How does it keep children safe, even far away?", "¿Cómo cuida a los niños, aunque vivan lejos?"],
    },
  },

  // ── Grades 3–5 ────────────────────────────────────────────────────────────────────────────────
  "w35-neighborhood-garden": {
    open: ["We have the seeds. Nobody agrees on the spot. What is your plan?", "Tenemos las semillas. Nadie se pone de acuerdo en el lugar. ¿Cuál es tu plan?"],
    done: ["Sun for the plants and a way in for everyone. We start Saturday!", "Sol para las plantas y entrada para todos. ¡Empezamos el sábado!"],
    say: {
      sunlight: ["Good. The plants will get their light there.", "Bien. Las plantas tendrán su luz ahí.", "Where should the garden go so the plants get enough sun?", "¿Dónde va el jardín para que las plantas tengan suficiente sol?"],
      accessibility: ["Ms. Rivera will be glad you thought of the way in.", "La Sra. Rivera se alegrará de que pensaste en la entrada.", "Ms. Rivera uses a wheelchair. How will she get in?", "La Sra. Rivera usa silla de ruedas. ¿Cómo va a entrar?"],
    },
  },
  "w35-ocean-station": {
    open: ["The coral is losing its color. What should my crew do?", "El coral pierde su color. ¿Qué debe hacer mi equipo?"],
    done: ["Now we can measure the heat and keep boats away. Crew, let's go!", "Ahora podemos medir el calor y alejar los barcos. ¡Equipo, vamos!"],
    say: {
      sensor: ["We will watch the water temperature.", "Vigilaremos la temperatura del agua.", "How will we know when the water is too warm?", "¿Cómo sabremos cuándo el agua está muy caliente?"],
      protect: ["Yes, that keeps the coral safer.", "Sí, eso protege mejor al coral.", "How do we stop boats from hurting the reef?", "¿Cómo evitamos que los barcos dañen el arrecife?"],
    },
  },
  "s35-plant-lab": {
    who: ["Rosa", "Greenhouse Grower", "Cultivadora del invernadero"],
    open: ["I have 200 seedlings. What did your test teach you?", "Tengo 200 plantitas. ¿Qué aprendiste con tu prueba?"],
    done: ["Water and light. I will set up my greenhouse your way.", "Agua y luz. Prepararé mi invernadero a tu manera."],
    say: {
      "water-effect": ["That tells me how to set my hoses.", "Eso me dice cómo poner mis mangueras.", "What happened when you changed the water?", "¿Qué pasó cuando cambiaste el agua?"],
      "sun-effect": ["Then I will think about my windows too.", "Entonces pensaré también en mis ventanas.", "What did the sunlight do?", "¿Qué hizo la luz del sol?"],
    },
  },
  "s35-cool-playground": {
    who: ["Principal Grant", "School Principal", "Dirección de la escuela"],
    open: ["I closed the playground because of the heat. What works?", "Cerré el patio por el calor. ¿Qué funciona?"],
    done: ["You tested it and you can explain it. I will open the playground.", "Lo probaste y lo puedes explicar. Abriré el patio."],
    say: {
      shade: ["Shade. I can ask the city for that.", "Sombra. Puedo pedírsela a la ciudad.", "What happened when you added shade?", "¿Qué pasó cuando agregaste sombra?"],
      surface: ["I did not know the ground mattered so much.", "No sabía que el suelo importaba tanto.", "What did the light-colored ground do?", "¿Qué hizo el suelo de color claro?"],
    },
  },
  "e35-science-fair-repair": {
    say: {
      fold: ["Wait, not flat? Okay, I am changing the shape.", "Espera, ¿no es plano? Bien, cambio la forma.", "What shape should I make with the paper?", "¿Qué forma hago con el papel?"],
      strength: ["So the shape is what holds the coins up.", "Entonces la forma es lo que sostiene las monedas.", "Why is that better than flat paper?", "¿Por qué es mejor que el papel plano?"],
    },
  },
  "e35-library-helper": {
    say: {
      destination: ["Perfect. I am drawing the line on the map.", "Perfecto. Estoy trazando la línea en el mapa.", "Where do the butterflies go?", "¿A dónde van las mariposas?"],
      reason: ["Visitors always ask why. Now I can tell them.", "Los visitantes siempre preguntan por qué. Ahora puedo decirles.", "Why do they leave their summer home?", "¿Por qué dejan su hogar de verano?"],
    },
  },
  "v35-neighborhood-audio-guide": {
    who: ["Mr. Sol", "Visitor", "Visitante"],
    open: ["This is my first time here. Where are we?", "Es mi primera vez aquí. ¿Dónde estamos?"],
    done: ["I can see it with my ears! I want to go today.", "¡Puedo verlo con mis oídos! Quiero ir hoy."],
    say: {
      "place-id": ["Good. Now I know what place this is.", "Bien. Ahora sé qué lugar es.", "What is this place called?", "¿Cómo se llama este lugar?"],
      "why-matters": ["I can tell that this place is special to you.", "Se nota que este lugar es especial para ti.", "Why should I visit it?", "¿Por qué debo visitarlo?"],
    },
  },
  "v35-weather-reporter": {
    who: ["Mrs. Diaz", "Parent at Pickup", "Mamá a la salida"],
    open: ["I pick up my kids at three. What is the weather going to do?", "Recojo a mis hijos a las tres. ¿Qué va a hacer el tiempo?"],
    done: ["Thank you! I know what is coming and what to bring.", "¡Gracias! Sé qué viene y qué llevar."],
    say: {
      condition: ["Oh! Then I will leave work a little early.", "¡Oh! Entonces saldré un poco antes del trabajo.", "What weather is coming?", "¿Qué tiempo viene?"],
      advice: ["Good advice. We will be ready.", "Buen consejo. Estaremos listos.", "What should my family do or bring?", "¿Qué debe hacer o llevar mi familia?"],
    },
  },
  "d35-lost-compass": {
    who: ["Zadie", "Front-Row Audience", "Público en primera fila"],
    open: ["The lights are down. What goes wrong on this adventure?", "Se apagaron las luces. ¿Qué sale mal en esta aventura?"],
    done: ["I held my breath, and then I cheered! What a story.", "¡Aguanté la respiración y luego aplaudí! Qué historia."],
    say: {
      problem: ["Uh-oh. Now I need to know what happens.", "Ay, no. Ahora necesito saber qué pasa.", "What is the problem?", "¿Cuál es el problema?"],
      resolution: ["Phew. They got through it.", "Uf. Lo lograron.", "How do they get out of trouble?", "¿Cómo salen del problema?"],
    },
  },
  "d35-time-capsule-story": {
    who: ["Mr. Hall", "Class of 1995", "Alumno de 1995"],
    open: ["We buried that box when I was ten! What did you find?", "¡Enterramos esa caja cuando yo tenía diez años! ¿Qué encontraron?"],
    done: ["You joined my school days to yours. Thank you.", "Uniste mis días de escuela con los tuyos. Gracias."],
    say: {
      discovery: ["Yes! I remember that day.", "¡Sí! Recuerdo ese día.", "What was in the box?", "¿Qué había en la caja?"],
      "future-action": ["I am so glad it did not end there.", "Me alegra que no terminara ahí.", "What did your class do with it?", "¿Qué hizo tu clase con la caja?"],
    },
  },
  "c35-vacant-lot-council": {
    who: ["Ms. Ortiz", "Neighborhood Elder", "Vecina mayor"],
    open: ["I have lived here forty years. What should this lot become?", "He vivido aquí cuarenta años. ¿Qué debe ser este terreno?"],
    done: ["You listened to us before you chose. I will vote for it.", "Nos escuchaste antes de elegir. Votaré por tu plan."],
    say: {
      claim: ["I know where you stand.", "Ya sé cuál es tu posición.", "Which plan do you choose?", "¿Qué plan eliges?"],
      stakeholder: ["Good. You are thinking about real people here.", "Bien. Piensas en la gente de aquí.", "How will your plan help a neighbor, or handle the rain?", "¿Cómo ayuda tu plan a un vecino, o qué hace con la lluvia?"],
    },
  },
  "c35-school-cafeteria": {
    who: ["Chef Marcus", "Cafeteria Chef", "Chef de la cafetería"],
    open: ["We throw away so much every day. What is your plan?", "Tiramos demasiado cada día. ¿Cuál es tu plan?"],
    done: ["A clear plan and a real fact. My kitchen can start Monday.", "Un plan claro y un dato real. Mi cocina puede empezar el lunes."],
    say: {
      solution: ["I can picture that in my lunch line.", "Me lo imagino en mi fila del almuerzo.", "Which plan do you want us to try?", "¿Qué plan quieres que probemos?"],
      impact: ["That matters to my kitchen.", "Eso le importa a mi cocina.", "How does it cut trash or keep my line fast?", "¿Cómo reduce la basura o mantiene rápida mi fila?"],
    },
  },

  // ── Grades 6–8 ────────────────────────────────────────────────────────────────────────────────
  "w68-sustainable-city": {
    open: ["This street hits 9°F over the suburbs, then it floods. Where do we start?", "Esta calle tiene 9°F más que los suburbios y luego se inunda. ¿Por dónde empezamos?"],
    done: ["It cools the street and it handles the storm. I am sending this to the city.", "Enfría la calle y resiste la tormenta. Lo envío a la ciudad."],
    say: {
      cooling: ["That goes straight at the heat problem.", "Eso ataca directamente el problema del calor.", "The dark road takes in 85% of the sun's heat. How will you lower that?", "La calle oscura absorbe el 85% del calor del sol. ¿Cómo lo vas a bajar?"],
      runoff: ["Good. The storm water has to go somewhere.", "Bien. El agua de la tormenta tiene que ir a algún lugar.", "Big storms still flood this street. What will you add?", "Las tormentas todavía inundan esta calle. ¿Qué vas a agregar?"],
    },
  },
  "w68-lunar-habitat": {
    open: ["Four astronauts will live wherever you choose. Convince me.", "Cuatro astronautas vivirán donde tú elijas. Convénceme."],
    done: ["Power, water and protection. You have a go for launch.", "Energía, agua y protección. Tienes luz verde para el lanzamiento."],
    say: {
      "power-water": ["That gives the crew something to live on.", "Eso le da a la tripulación con qué vivir.", "How will the base get power and water?", "¿Cómo obtendrá la base energía y agua?"],
      shielding: ["You planned for the danger we cannot see.", "Pensaste en el peligro que no vemos.", "How will the crew stay safe from radiation?", "¿Cómo se protegerá la tripulación de la radiación?"],
    },
  },
  "s68-wetland-ecosystem": {
    who: ["Captain Reyna", "Bay Fisher", "Pescadora de la bahía"],
    open: ["My nets come up empty. What is happening in the water?", "Mis redes suben vacías. ¿Qué pasa en el agua?"],
    done: ["So one change upstream reaches my nets. I will tell the farmers.", "Entonces un cambio río arriba llega a mis redes. Se lo diré a los agricultores."],
    say: {
      "runoff-wetland": ["So it starts on land, before it reaches the bay.", "Entonces empieza en tierra, antes de llegar a la bahía.", "What did the wetlands and the runoff do?", "¿Qué hicieron los humedales y la escorrentía?"],
      "oxygen-fish": ["Now I see why the fish count moves.", "Ahora veo por qué cambia el número de peces.", "How does oxygen change the number of fish?", "¿Cómo cambia el oxígeno el número de peces?"],
    },
  },
  "s68-energy-tradeoffs": {
    who: ["Treasurer Bell", "City Treasurer", "Tesorera de la ciudad"],
    open: ["I have $95 million and one chance. Why should I trust your mix?", "Tengo $95 millones y una sola oportunidad. ¿Por qué confiar en tu mezcla?"],
    done: ["You told me what we gain and what it costs. I will sign it.", "Me dijiste qué ganamos y cuánto cuesta. Lo firmaré."],
    say: {
      "solar-storage": ["Good. The lights have to stay on.", "Bien. Las luces tienen que seguir encendidas.", "The sun goes down every night. What keeps the power on?", "El sol se pone cada noche. ¿Qué mantiene la energía?"],
      "budget-emissions": ["That is the kind of number I need.", "Ese es el tipo de número que necesito.", "Show me a number: the cost or the emissions.", "Muéstrame un número: el costo o las emisiones."],
    },
  },
  "e68-journalist-factcheck": {
    say: {
      flaw: ["Hmm. That is a real hole in my story.", "Mmm. Eso es un hueco de verdad en mi historia.", "One shop owner told me about Tuesday. Why is that not enough?", "Un dueño me habló del martes. ¿Por qué no es suficiente?"],
      "better-data": ["I can go and get that.", "Puedo ir a conseguir eso.", "What evidence should I collect first?", "¿Qué evidencia debo reunir primero?"],
    },
  },
  "e68-historical-perspective": {
    say: {
      bias: ["You are right to ask who wrote it, and why.", "Haces bien en preguntar quién lo escribió y por qué.", "It is from 1905. Why is it not enough by itself?", "Es de 1905. ¿Por qué no es suficiente por sí solo?"],
      "second-source": ["I will look for that in the archive today.", "Lo buscaré hoy en el archivo.", "What should we put next to the pamphlet?", "¿Qué ponemos junto al folleto?"],
    },
  },
  "v68-policy-pitch": {
    who: ["Ms. Okoye", "School Board Member", "Miembro de la junta escolar"],
    open: ["You have one minute. What should change, and why?", "Tienes un minuto. ¿Qué debe cambiar y por qué?"],
    done: ["You answered my worry before I asked. That is persuasive.", "Respondiste a mi preocupación antes de que preguntara. Eso convence."],
    say: {
      "claim-ev": ["I know what you want and I am listening.", "Sé lo que quieres y te escucho.", "What is your idea, and what fact supports it?", "¿Cuál es tu idea y qué dato la apoya?"],
      counter: ["Thank you for thinking about the other side.", "Gracias por pensar en el otro lado.", "Some families worry about cost. What do you tell them?", "A algunas familias les preocupa el costo. ¿Qué les dices?"],
    },
  },
  "v68-science-explainer": {
    who: ["Kofi", "Podcast Listener", "Oyente del podcast"],
    open: ["It is midnight and my street is still hot. Why?", "Es medianoche y mi calle sigue caliente. ¿Por qué?"],
    done: ["Now I get it, and I can explain it to my brother.", "Ahora lo entiendo y se lo puedo explicar a mi hermano."],
    say: {
      "urban-store": ["So the city is still giving off heat from the day.", "Entonces la ciudad todavía suelta el calor del día.", "What happens to the heat in roads and buildings?", "¿Qué pasa con el calor en las calles y los edificios?"],
      "forest-contrast": ["That is why it feels better near the trees.", "Por eso se siente mejor cerca de los árboles.", "How is a forest different at night?", "¿En qué es diferente un bosque de noche?"],
    },
  },
  "d68-two-perspectives": {
    who: ["Noor", "Festival Judge", "Jueza del festival"],
    open: ["One mural, two people. What does each one see?", "Un mural, dos personas. ¿Qué ve cada una?"],
    done: ["I understood both of them, and then something moved. Strong work.", "Entendí a los dos y luego algo cambió. Buen trabajo."],
    say: {
      "two-views": ["I can hear a point of view in that.", "Puedo oír un punto de vista en eso.", "What does each character think about the mural?", "¿Qué piensa cada personaje del mural?"],
      shift: ["There. That is the moment I was waiting for.", "Ahí. Ese es el momento que esperaba.", "What changes between them at the end?", "¿Qué cambia entre ellos al final?"],
    },
  },
  "d68-documentary-script": {
    who: ["Noor", "Festival Judge", "Jueza del festival"],
    open: ["I have never seen this tradition. Let me see it and hear it.", "Nunca he visto esta tradición. Déjame verla y oírla."],
    done: ["I came in as a stranger. Now I know why it matters.", "Llegué sin conocerla. Ahora sé por qué importa."],
    say: {
      "scene-detail": ["That detail puts me in the room.", "Ese detalle me pone en el lugar.", "What do people see, hear or say there?", "¿Qué ve, oye o dice la gente ahí?"],
      takeaway: ["So that is why people keep it alive.", "Por eso la gente la mantiene viva.", "Why does this tradition matter?", "¿Por qué importa esta tradición?"],
    },
  },
  "c68-research-supply-council": {
    who: ["Captain Mori", "Ship Captain", "Capitana del barco"],
    open: ["Three teams, 1,200 kilograms. How do we share the space?", "Tres equipos, 1,200 kilogramos. ¿Cómo repartimos el espacio?"],
    done: ["The numbers work and the ship is safe. Load the crates.", "Los números funcionan y el barco está seguro. Carguen las cajas."],
    say: {
      "ratio-plan": ["I can turn that into a loading list.", "Puedo convertir eso en una lista de carga.", "How much space does each team get?", "¿Cuánto espacio recibe cada equipo?"],
      "constraint-adapt": ["Good. You checked it against a real limit.", "Bien. Lo comparaste con un límite real.", "The storm cuts us to 960 kg. Does the water team still get 450?", "La tormenta nos baja a 960 kg. ¿El equipo de agua aún recibe 450?"],
    },
  },
  "d68b-blackout-night": {
    who: ["Noor", "Festival Judge", "Jueza del festival"],
    open: ["The power just went out. What do you hear?", "Se acaba de ir la luz. ¿Qué oyes?"],
    done: ["I was in the dark with you, and then the night changed.", "Estuve en la oscuridad contigo y luego la noche cambió."],
    say: {
      "voice-detail": ["I can feel that dark hallway.", "Puedo sentir ese pasillo oscuro.", "What do you hear, smell or feel in the dark?", "¿Qué oyes, hueles o sientes en la oscuridad?"],
      "turning-point": ["Everything turns right there.", "Todo cambia justo ahí.", "What moment changes your night?", "¿Qué momento cambia tu noche?"],
    },
  },
  "d68b-wrong-stop": {
    who: ["Noor", "Festival Judge", "Jueza del festival"],
    open: ["Dani wakes up and nothing looks familiar. What is in Dani's head?", "Dani despierta y nada le parece conocido. ¿Qué piensa?"],
    done: ["I was afraid with Dani, and brave with Dani. Well told.", "Tuve miedo con Dani y valor con Dani. Bien contado."],
    say: {
      "inner-thought": ["Now I am inside Dani's thoughts.", "Ahora estoy dentro de los pensamientos de Dani.", "What is Dani thinking or afraid of?", "¿Qué piensa o qué teme Dani?"],
      "turning-choice": ["There is the choice. I leaned forward.", "Ahí está la decisión. Me incliné hacia adelante.", "What does Dani decide to do?", "¿Qué decide hacer Dani?"],
    },
  },

  // ── Missions with a playable world: their reactions live in the mission data; these are the first words ───────
  "fw35-transit-hub": { open: ["I follow your words exactly. Which way do we go first?", "Sigo tus palabras exactamente. ¿Por dónde vamos primero?"], done: ["We are at the platform! Grandma Rosa says thank you.", "¡Estamos en el andén! La abuela Rosa te da las gracias."] },
  "fs35-eco-station": { open: ["Fewer frogs every week. What do the numbers tell you?", "Menos ranas cada semana. ¿Qué te dicen los números?"], done: ["You read the data and picked a fix that fits. Let's help the frogs.", "Leíste los datos y elegiste una solución que encaja. Ayudemos a las ranas."] },
  "fc35-market": { open: ["You have one stall. What will you sell, and why?", "Tienes un puesto. ¿Qué vas a vender y por qué?"], done: ["You backed it up. The stall is yours on Saturday.", "Lo respaldaste. El puesto es tuyo el sábado."] },
  "fs35-comms-center": { open: ["I am waiting in Lagos! How will Amara's voice get to me?", "¡Espero en Lagos! ¿Cómo me llegará la voz de Amara?"], done: ["I heard every word, all the way from Baltimore!", "¡Oí cada palabra, desde Baltimore!"] },
  "fw35-space-station": { open: ["Capsule in sight. Tell me each step, in order.", "Cápsula a la vista. Dime cada paso, en orden."], done: ["Docking complete. That was clear radio work.", "Acoplamiento completo. Fue una comunicación clara."] },
  "fc35-green-city": { open: ["Shady park or bus stop? I need your reasons.", "¿Parque con sombra o parada de autobús? Necesito tus razones."], done: ["A clear claim with evidence. I can take that to a vote.", "Una idea clara con evidencia. Puedo llevarla a votación."] },
  "fc35-museum": { open: ["Whistle or oil lamp? What does the evidence say?", "¿Silbato o lámpara de aceite? ¿Qué dice la evidencia?"], done: ["I will write your claim on the museum label.", "Escribiré tu idea en la etiqueta del museo."] },
  "fc35-emergency": { open: ["The water is rising. Up the stairs, or onto the buses?", "El agua sube. ¿Al segundo piso o a los autobuses?"], done: ["Clear plan, clear evidence. My team is moving now.", "Plan claro, evidencia clara. Mi equipo se mueve ahora."] },
  "fw68-transit-hub": { open: ["Eight minutes, and Tunnel B is closed. Where do I go?", "Ocho minutos y el túnel B está cerrado. ¿Por dónde voy?"], done: ["On the train with time to spare. Thank you.", "Estoy en el tren y me sobró tiempo. Gracias."] },
  "fs68-robot-lab": { open: ["ARC-7 shuts down every ten minutes. What does the log show you?", "ARC-7 se apaga cada diez minutos. ¿Qué te muestra el registro?"], done: ["Evidence, cause and mechanism. I will order the repair.", "Evidencia, causa y mecanismo. Pediré la reparación."] },
  "fs68-eco-station": { open: ["Fish die after every storm. What pattern do you see?", "Los peces mueren después de cada tormenta. ¿Qué patrón ves?"], done: ["Your solution goes after the cause. I will put it in my report.", "Tu solución ataca la causa. La pondré en mi informe."] },
  "fc68-market": { open: ["One stall left: repair café or food truck? Make your case.", "Queda un puesto: ¿café de reparación o camión de comida? Defiende tu idea."], done: ["Evidence, and an answer to the other side. The council agrees.", "Evidencia y una respuesta al otro lado. El consejo está de acuerdo."] },
  "fs68-comms-center": { open: ["The storm is two hours away. How does the alert reach every family?", "La tormenta llega en dos horas. ¿Cómo llega la alerta a cada familia?"], done: ["Every step in order. The family got the alert in time.", "Cada paso en orden. La familia recibió la alerta a tiempo."] },
  "fw68-space-station": { open: ["Vehicle closing at 2 meters per second. Give me the procedure.", "Vehículo acercándose a 2 metros por segundo. Dame el procedimiento."], done: ["Safe docking. Every term was exact.", "Acoplamiento seguro. Cada término fue exacto."] },
  "fc68-green-city": { open: ["Solar canopy or pocket forest for Lot 14? Defend one.", "¿Techo solar o bosque pequeño para el lote 14? Defiende uno."], done: ["You answered the evidence against you. You have my vote.", "Respondiste a la evidencia en contra. Tienes mi voto."] },
  "fc68-museum": { open: ["The Ashwood Nation carved this paddle. Return it, or keep it here?", "La Nación Ashwood talló este remo. ¿Devolverlo o dejarlo aquí?"], done: ["You weighed both perspectives. The board will hear this.", "Consideraste las dos perspectivas. La junta lo escuchará."] },
  "fc68-emergency": { open: ["Five days of heat. Cooling centers or vans? I decide tonight.", "Cinco días de calor. ¿Centros o camionetas? Decido esta noche."], done: ["Your plan stands up to the other evidence. We start at dawn.", "Tu plan resiste la otra evidencia. Empezamos al amanecer."] },
};

const pair = (en, es) => ({ en, es: es || en });
// "Mateo asks: The plants have sun." reads as his own line without the speaker tag.
const ownWords = (t) => String(t || "").replace(/^[^:?!]{1,40}\s(?:asks|says|pregunta|dice):\s*/i, "");

/**
 * The listener for a mission: `{ name, roleEn, roleEs, accent, open, done, concepts: { id: { got, ask } } }`.
 * Always complete: a mission without authored lines (the step-loop ones) falls back to its own data.
 */
export function listenerFor(mission) {
  const own = L[mission.id] || {};
  const c = mission.character || {};
  const [name, roleEn, roleEs] = own.who || [c.name || "", c.roleEn || "", c.roleEs || ""];
  const concepts = {};
  for (const k of mission.rubric?.contentConcepts || []) {
    const s = own.say?.[k.id];
    const ask = k.concernPrompt || k.hint || k.label;
    concepts[k.id] = {
      got: s ? pair(s[0], s[1]) : k.characterReaction ? pair(k.characterReaction.en, k.characterReaction.es) : pair(k.label.en, k.label.es),
      ask: s ? pair(s[2], s[3]) : pair(ownWords(ask.en), ownWords(ask.es)),
    };
  }
  return {
    name,
    roleEn,
    roleEs,
    accent: c.accent,
    open: c.openingEn ? pair(c.openingEn, c.openingEs) : own.open ? pair(...own.open) : pair(mission.purpose.en, mission.purpose.es),
    done: c.resolvedEn ? pair(c.resolvedEn, c.resolvedEs) : own.done ? pair(...own.done) : pair("Thank you. That is what I needed to know.", "Gracias. Eso era lo que necesitaba saber."),
    concepts,
  };
}

/** Ids with authored lines (for the completeness test). */
export const LISTENER_IDS = Object.freeze(Object.keys(L));
