// Keyed bilingual UI copy for the family experience. Every entry carries English and Spanish;
// {name} marks a value the app fills in. tools/access-i18n.test.mjs fails on a missing language,
// on placeholders that differ between the two, and on a key the source uses but this file lacks.
// Long-form guidance (tips, help topics, coaching) lives in content/family-help.json and
// content/family-coach.json. Spanish addresses the caregiver as "usted" and the child as "tú".
const s = (en, es) => ({ en, es });

export const STRINGS = {
  // ── family home ──────────────────────────────────────────────────────────
  "hub.eyebrow": s("Family Corner", "Rincón de la familia"),
  "hub.title": s("Talk together. Any language helps.", "Conversen juntos. Cualquier idioma ayuda."),
  "hub.lead": s(
    "You do not need English to start. A two-minute talk at the table, in the car, or before bed makes school language stronger. Short practice is here when you want it.",
    "No necesita inglés para empezar. Una conversación de dos minutos en la mesa, en el auto o antes de dormir fortalece el lenguaje escolar. Hay práctica corta cuando la quieran.",
  ),
  "hub.lang.heading": s("Choose your language", "Elija su idioma"),
  "hub.lang.note": s(
    "The practice stays in English. Menus, help and guidance change language.",
    "La práctica sigue en inglés. Los menús, la ayuda y las guías cambian de idioma.",
  ),
  "hub.cta.together": s("Practice with my child", "Practicar con mi hijo o hija"),
  "hub.cta.independent": s(
    "My child can practice independently",
    "Mi hijo o hija puede practicar por su cuenta",
  ),
  "hub.cta.continue": s("Continue where we left off", "Seguir donde nos quedamos"),
  "hub.cta.how": s("How does this work?", "¿Cómo funciona?"),
  "hub.quest.eyebrow": s(
    "Optional family quest · this week",
    "Reto familiar opcional · esta semana",
  ),
  "hub.quest.title": s("Find the clue together", "Encuentren la pista juntos"),
  "hub.quest.lead": s(
    "Look at a picture or short text in today’s practice. Then tell one detail that helped you decide. Try it in any language you like.",
    "Miren una imagen o un texto corto de la práctica de hoy. Luego digan un detalle que les ayudó a decidir. Pueden hacerlo en el idioma que prefieran.",
  ),
  "hub.quest.adult": s("Adult · ask and listen", "Persona adulta · pregunte y escuche"),
  "hub.quest.adult.prompt": s(
    "What detail helped you choose that answer?",
    "¿Qué detalle te ayudó a elegir esa respuesta?",
  ),
  "hub.quest.child": s("Child · find the evidence", "Niño o niña · encuentre la evidencia"),
  "hub.quest.child.prompt": s(
    "Point to a clue and explain how it helped.",
    "Señala una pista y explica cómo te ayudó.",
  ),
  "hub.quest.listen": s("Read this prompt aloud", "Leer esta pregunta en voz alta"),
  "hub.quest.listen.en": s("Listen in English", "Escuchar en inglés"),
  "hub.quest.listen.es": s("Listen in Spanish", "Escuchar en español"),
  "hub.quest.independent": s(
    "No adult available? The child can do the same evidence-finding activity independently. Family participation is optional and never changes school progress or rewards.",
    "¿No hay una persona adulta disponible? El estudiante puede hacer la misma actividad de evidencia por su cuenta. La participación familiar es opcional y nunca cambia el progreso escolar ni las recompensas.",
  ),
  "hub.quest.done": s(
    "Quest complete! You shared an idea and listened to each other.",
    "¡Reto completado! Compartieron una idea y se escucharon.",
  ),
  "hub.quest.print": s("Print a celebration card", "Imprimir una tarjeta de celebración"),
  "hub.quest.complete": s("We tried this together", "Lo intentamos juntos"),
  "hub.quest.independent.complete": s("I did this on my own", "Lo hice por mi cuenta"),
  "hub.quest.independent.action": s(
    "Try the independent activity",
    "Probar la actividad independiente",
  ),
  "hub.encourage.heading": s("A message from your family", "Un mensaje de tu familia"),
  "hub.encourage.child": s("Go to student practice", "Ir a la práctica del estudiante"),
  "hub.encourage.choose": s("Choose a short encouragement", "Elija un mensaje breve de ánimo"),
  "hub.encourage.note": s(
    "This message stays on this device and appears on the student home screen.",
    "Este mensaje se guarda en este dispositivo y aparece en la pantalla de inicio del estudiante.",
  ),
  "hub.encourage.none": s("No message", "Sin mensaje"),
  "hub.encourage.proud": s(
    "I’m proud of the way you kept trying.",
    "Me enorgullece que hayas seguido intentando.",
  ),
  "hub.encourage.keepgoing": s(
    "Your ideas are worth sharing. Keep going.",
    "Tus ideas merecen ser compartidas. Sigue adelante.",
  ),
  "hub.encourage.strategy": s(
    "I noticed you used a helpful strategy today.",
    "Noté que usaste una estrategia útil hoy.",
  ),
  "hub.reminder.title": s("Optional reminders", "Recordatorios opcionales"),
  "hub.settings.more": s("Encouragement and reminders", "Mensajes de ánimo y recordatorios"),
  "hub.reminder.explain": s(
    "Choose days and a time. This browser can remind you only while this lab is open and notifications are allowed. It cannot send background reminders after you close the page.",
    "Elija los días y la hora. Este navegador solo puede recordarle mientras el laboratorio esté abierto y las notificaciones estén permitidas. No puede enviar recordatorios en segundo plano cuando cierre la página.",
  ),
  "hub.reminder.days": s("Practice days", "Días de práctica"),
  "hub.reminder.time": s(
    "Preferred time · 7 a.m. to 9 p.m.",
    "Hora preferida · de 7 a. m. a 9 p. m.",
  ),
  "hub.reminder.quiet": s(
    "Keep reminders within quiet hours (7 a.m.–9 p.m.)",
    "Mantener recordatorios dentro del horario tranquilo (7 a. m.–9 p. m.)",
  ),
  "hub.reminder.enable": s("Turn reminders on", "Activar recordatorios"),
  "hub.reminder.enabled": s(
    "Reminders on · turn off anytime",
    "Recordatorios activados · puede apagarlos cuando quiera",
  ),
  "hub.reminder.off": s("Turn reminders off", "Desactivar recordatorios"),
  "hub.reminder.tabonly": s(
    "No permission is requested until you press Turn reminders on. No background reminder is promised.",
    "No se solicita permiso hasta que presione Activar recordatorios. No se prometen recordatorios en segundo plano.",
  ),
  "hub.reminder.day.0": s("Sun", "Dom"),
  "hub.reminder.day.1": s("Mon", "Lun"),
  "hub.reminder.day.2": s("Tue", "Mar"),
  "hub.reminder.day.3": s("Wed", "Mié"),
  "hub.reminder.day.4": s("Thu", "Jue"),
  "hub.reminder.day.5": s("Fri", "Vie"),
  "hub.reminder.day.6": s("Sat", "Sáb"),
  "hub.steps.heading": s("Three easy steps", "Tres pasos fáciles"),
  "hub.skills.heading": s("Practice by skill", "Practicar por destreza"),
  "hub.skills.lead": s(
    "Pick one skill, or let us mix them.",
    "Elija una destreza, o nosotros las combinamos.",
  ),
  "hub.skill.Listening": s("Hear and understand.", "Escuchar y comprender."),
  "hub.skill.Reading": s("Read and find meaning.", "Leer y encontrar el significado."),
  "hub.skill.Speaking": s("Practice saying your ideas.", "Practicar cómo decir sus ideas."),
  "hub.skill.Writing": s("Put your ideas into words.", "Poner sus ideas en palabras."),
  "hub.skill.name.Listening": s("Listening", "Escuchar"),
  "hub.skill.name.Reading": s("Reading", "Leer"),
  "hub.skill.name.Speaking": s("Speaking", "Hablar"),
  "hub.skill.name.Writing": s("Writing", "Escribir"),
  "hub.skill.time": s("About {min} min each", "Unos {min} min cada una"),
  "hub.skill.start": s("Start", "Empezar"),
  "hub.reco.heading": s("Recommended practice", "Práctica recomendada"),
  "hub.reco.basis.history": s(
    "Chosen from the practice saved on this device. Unfinished work comes first.",
    "Elegida según la práctica guardada en este dispositivo. Lo que quedó sin terminar va primero.",
  ),
  "hub.reco.basis.start": s(
    "A good place to start. Nothing is saved on this device yet, so this is a general starting point, not a measure of your child’s level.",
    "Un buen lugar para empezar. Aún no hay nada guardado en este dispositivo, así que es un punto de partida general, no una medida del nivel de su hijo o hija.",
  ),
  "hub.reco.retrieval": s(
    "This plan includes a quick check of a skill you practiced earlier.",
    "Este plan incluye una comprobación breve de una destreza que practicaste antes.",
  ),
  "hub.reco.start": s("Start this practice", "Empezar esta práctica"),
  "hub.reco.size": s("{n} activities · about {min} min", "{n} actividades · unos {min} min"),
  "hub.reco.empty": s(
    "No activities are available for this grade group yet.",
    "Todavía no hay actividades para este grupo de grados.",
  ),
  "hub.tips.heading": s(
    "How to help — without giving the answers",
    "Cómo ayudar sin dar las respuestas",
  ),
  "hub.progress.heading": s("Your progress at a glance", "Su progreso de un vistazo"),
  "hub.progress.empty": s(
    "Nothing practiced on this device yet. After the first activity, this area shows what you practiced.",
    "Todavía no se ha practicado nada en este dispositivo. Después de la primera actividad, aquí verá lo que practicaron.",
  ),
  "hub.progress.link": s("See full progress", "Ver todo el progreso"),
  "hub.more.heading": s("More for families", "Más para las familias"),
  "hub.more.help": s("Help Center", "Centro de ayuda"),
  "hub.more.save": s("Save & Continue Later", "Guardar y continuar después"),
  "hub.more.cards": s(
    "Word cards and partner talk",
    "Tarjetas de palabras y conversación en pareja",
  ),
  "hub.more.setup": s("Change my setup", "Cambiar mi configuración"),
  "hub.more.choose": s("Choose my own activities", "Elegir mis propias actividades"),
  "hub.window.label": s("Maryland ACCESS testing", "Pruebas ACCESS en Maryland"),
  "hub.window.note": s(
    "Your child’s school picks the exact days.",
    "La escuela de su hijo o hija escoge los días exactos.",
  ),
  "hub.disclaimer": s(
    "Original practice inspired by WIDA ACCESS. It is not an official WIDA test, score or placement.",
    "Práctica original inspirada en WIDA ACCESS. No es una prueba, puntaje ni ubicación oficial de WIDA.",
  ),

  // ── setup ────────────────────────────────────────────────────────────────
  "setup.title": s("Quick setup", "Configuración rápida"),
  "setup.lead": s(
    "Four quick questions, about 30 seconds. We never ask for a name, birthday or email.",
    "Cuatro preguntas rápidas, unos 30 segundos. Nunca pedimos nombre, fecha de nacimiento ni correo electrónico.",
  ),
  "setup.step": s("Step {n} of {total}", "Paso {n} de {total}"),
  "setup.q.lang": s(
    "Which language should the menus and help use?",
    "¿En qué idioma quiere los menús y la ayuda?",
  ),
  "setup.q.grade": s("Which grades is your child in?", "¿En qué grados está su hijo o hija?"),
  "setup.q.who": s("Who is practicing?", "¿Quién va a practicar?"),
  "setup.q.time": s("How much time do you have?", "¿Cuánto tiempo tienen?"),
  "setup.grade.K": s("Kindergarten", "Kínder"),
  "setup.grade.K.sub": s(
    "Pictures, stories and talk with a grown-up",
    "Dibujos, cuentos y conversación con un adulto",
  ),
  "setup.grade.1": s("Grade 1", "1.er grado"),
  "setup.grade.1.sub": s(
    "Listen, point and say, with read-aloud help",
    "Escuchar, señalar y decir, con lectura en voz alta",
  ),
  "setup.grade.23": s("Grades 2–3", "Grados 2 y 3"),
  "setup.grade.23.sub": s(
    "Short practice with read-aloud help",
    "Práctica corta con lectura en voz alta",
  ),
  "setup.grade.35": s("Grades 3–5", "Grados 3 a 5"),
  "setup.grade.35.sub": s("Short, guided activities", "Actividades cortas y guiadas"),
  "setup.grade.68": s("Grades 6–8", "Grados 6 a 8"),
  "setup.grade.68.sub": s("Practice and challenge", "Práctica y retos"),
  "setup.who.together": s("Together", "Juntos"),
  "setup.who.together.sub": s(
    "An adult sits with the child and helps.",
    "Un adulto se sienta junto al niño o la niña y le ayuda.",
  ),
  "setup.who.independent": s(
    "My child practices on their own",
    "Mi hijo o hija practica por su cuenta",
  ),
  "setup.who.independent.sub": s(
    "The Help My Child panel stays out of the way.",
    "El panel «Ayudar a mi hijo o hija» no estorba.",
  ),
  "setup.time.5": s("5 minutes", "5 minutos"),
  "setup.time.10": s("10 minutes", "10 minutos"),
  "setup.time.15": s("15 minutes", "15 minutos"),
  "setup.time.0": s("I’ll choose my own", "Yo elegiré"),
  "setup.time.note": s(
    "Times are estimates, not countdowns. There is no timer.",
    "Los tiempos son aproximados, no una cuenta regresiva. No hay temporizador.",
  ),
  "setup.skip": s("Skip setup", "Omitir la configuración"),
  "setup.back": s("Back", "Atrás"),
  "setup.next": s("Next", "Siguiente"),
  "setup.done.title": s("You’re ready", "Todo listo"),
  "setup.done.lead": s(
    "You can change these answers any time. Nothing is sent anywhere; they stay on this device.",
    "Puede cambiar estas respuestas cuando quiera. No se envía nada a ningún lugar: todo se queda en este dispositivo.",
  ),
  "setup.done.start": s("Choose a practice session", "Elegir una sesión de práctica"),
  "setup.done.change": s("Change", "Cambiar"),
  "setup.summary.lang": s("Language", "Idioma"),
  "setup.summary.grade": s("Grades", "Grados"),
  "setup.summary.who": s("Practicing", "Quién practica"),
  "setup.summary.time": s("Time", "Tiempo"),
  "setup.unset": s("Not chosen", "Sin elegir"),

  // ── practice planner ─────────────────────────────────────────────────────
  "plan.title": s("Choose a practice session", "Elija una sesión de práctica"),
  "plan.lead": s(
    "Pick how long you have. We build a short, purposeful session from the lab’s activities.",
    "Elija cuánto tiempo tienen. Armamos una sesión corta y bien enfocada con las actividades del laboratorio.",
  ),
  "plan.time.label": s("How long?", "¿Cuánto tiempo?"),
  "plan.time.own": s("Choose my own", "Elegir por mi cuenta"),
  "plan.recommended": s("Today’s recommended practice", "Práctica recomendada de hoy"),
  "plan.oneSkill": s("Practice one skill", "Practicar una destreza"),
  "plan.allFour": s("Practice all four skills", "Practicar las cuatro destrezas"),
  "plan.continue": s("Continue previous practice", "Seguir con la práctica anterior"),
  "plan.review": s("Review something challenging", "Repasar algo difícil"),
  "plan.own": s("Choose my own activities", "Elegir mis propias actividades"),
  "plan.basis.history": s("Based on your saved practice", "Según su práctica guardada"),
  "plan.basis.start": s("General starting suggestion", "Sugerencia general para empezar"),
  "plan.retrieval": s(
    "Includes a quick check of a skill you practiced earlier.",
    "Incluye una comprobación breve de una destreza que practicaste antes.",
  ),
  "plan.size": s("{n} activities · about {min} min", "{n} actividades · unos {min} min"),
  "plan.start": s("Start", "Empezar"),
  "plan.none": s(
    "Nothing to continue or review right now.",
    "No hay nada que continuar ni repasar por ahora.",
  ),
  "plan.none.reason.continue": s(
    "You have no unfinished activities.",
    "No tiene actividades sin terminar.",
  ),
  "plan.none.reason.review": s(
    "No activity needs another try right now.",
    "Ninguna actividad necesita otro intento por ahora.",
  ),
  "plan.estimate": s(
    "Times are estimates, not countdowns.",
    "Los tiempos son aproximados, no una cuenta regresiva.",
  ),
  "plan.grade": s("Grade group", "Grupo de grados"),
  "plan.finder.heading": s("Find an activity", "Buscar una actividad"),
  "plan.finder.matches": s("{n} matches", "{n} resultados"),
  "plan.filter.skill": s("Skill", "Destreza"),
  "plan.filter.time": s("Time", "Tiempo"),
  "plan.filter.support": s("Support", "Apoyo"),
  "plan.filter.any": s("Any", "Cualquiera"),
  "plan.filter.upTo": s("Up to {n} min", "Hasta {n} min"),
  "plan.support.A": s("More support", "Más apoyo"),
  "plan.support.B": s("Some support", "Algo de apoyo"),
  "plan.support.C": s("More independence", "Más independencia"),

  // ── progress ─────────────────────────────────────────────────────────────
  "prog.title": s("What my child practiced", "Lo que practicó mi hijo o hija"),
  "prog.lead": s(
    "What we practiced on this device. Finishing an activity shows effort and practice, not mastery or a test score.",
    "Lo que practicamos en este dispositivo. Terminar una actividad muestra esfuerzo y práctica, no dominio ni un puntaje de examen.",
  ),
  "prog.scope": s(
    "Saved work for {alias} · grades {band} · this device",
    "Trabajo guardado para {alias} · grados {band} · este dispositivo",
  ),
  "prog.scope.learner": s("this device’s learner", "el estudiante de este dispositivo"),
  "prog.week.summary": s(
    "This week: {days} practice days · skills practiced: {skills}",
    "Esta semana: {days} días de práctica · destrezas practicadas: {skills}",
  ),
  "prog.week.none": s("none yet", "ninguna todavía"),
  "prog.practiced.heading": s("What we practiced", "Lo que practicamos"),
  "prog.evidence.heading": s("Recent language practice", "Práctica reciente de lenguaje"),
  "prog.evidence.note": s(
    "A few recent practice events saved on this device. They describe the task and support used, not a score or a judgment about ability.",
    "Algunas actividades recientes guardadas en este dispositivo. Describen la tarea y el apoyo usado, no un puntaje ni una evaluación de capacidad.",
  ),
  "prog.evidence.empty": s(
    "No recent language-studio evidence is saved for this grade band yet.",
    "Todavía no hay evidencia reciente del estudio de lenguaje guardada para estos grados.",
  ),
  "prog.evidence.independent": s(
    "{date}: tried to {use} independently during {domain} practice.",
    "{date}: intentó {use} sin ayuda durante la práctica de {domain}.",
  ),
  "prog.evidence.supported": s(
    "{date}: practiced how to {use} with support in {domain}.",
    "{date}: practicó cómo {use} con apoyo en {domain}.",
  ),
  "prog.evidence.revision": s(
    "{date}: revised a response after feedback during {domain} practice.",
    "{date}: revisó una respuesta después de recibir comentarios durante la práctica de {domain}.",
  ),
  "prog.evidence.transfer": s(
    "{date}: tried to {use} in a new {domain} context.",
    "{date}: intentó {use} en un contexto nuevo de {domain}.",
  ),
  "prog.growth.heading": s("A change we can see", "Un cambio que podemos observar"),
  "prog.growth.note": s(
    "These examples show how the practice changed. They do not tell us whether every response was correct.",
    "Estos ejemplos muestran cómo cambió la práctica. No indican si todas las respuestas fueron correctas.",
  ),
  "prog.growth.independent": s(
    "On {earlier}, your child practiced how to {use} in {domain} with support. On {later}, they tried it independently in a different activity.",
    "El {earlier}, su hijo o hija practicó cómo {use} en {domain} con apoyo. El {later}, lo intentó sin ayuda en otra actividad.",
  ),
  "prog.growth.transfer": s(
    "On {earlier}, your child practiced how to {use} in {domain} with support. On {later}, they tried it independently in a new context.",
    "El {earlier}, su hijo o hija practicó cómo {use} en {domain} con apoyo. El {later}, lo intentó sin ayuda en un contexto nuevo.",
  ),
  "prog.practiced.today": s("Most recent practice", "Práctica más reciente"),
  "prog.practiced.line": s(
    "On {date} your child practiced {skill} in a {domain} activity.",
    "El {date} su hijo o hija practicó {skill} en una actividad de {domain}.",
  ),
  "prog.practiced.line.general": s(
    "On {date} your child practiced a {domain} activity.",
    "El {date} su hijo o hija practicó una actividad de {domain}.",
  ),
  "prog.next.line": s(
    "Next time, try another short {domain} activity and ask your child which words helped them understand.",
    "La próxima vez, hagan otra actividad corta de {domain} y pregúntele a su hijo o hija qué palabras le ayudaron a entender.",
  ),
  "prog.empty": s(
    "No practice saved on this device yet. Start with a short session and this page fills in.",
    "Todavía no hay práctica guardada en este dispositivo. Empiecen con una sesión corta y esta página se llenará.",
  ),
  "prog.empty.lead": s(
    "Nothing is saved here yet. Practice together for a few minutes, and this page will show what your child did.",
    "Todavía no hay nada guardado aquí. Practiquen juntos unos minutos y esta página mostrará lo que hizo su hijo o hija.",
  ),
  "prog.empty.start": s("Start 5 minutes together", "Empezar 5 minutos juntos"),
  "prog.empty.how": s(
    "How this page works: it only shows practice saved on this device. It is practice, not a test score.",
    "Cómo funciona esta página: solo muestra la práctica guardada en este dispositivo. Es práctica, no un puntaje de examen.",
  ),
  "prog.empty.restore": s(
    "Practiced on another device? Bring that work here with a backup code.",
    "¿Practicaron en otro dispositivo? Traiga ese trabajo aquí con un código de respaldo.",
  ),
  "prog.glance.heading": s("At a glance", "En resumen"),
  "prog.more": s("See all the details", "Ver todos los detalles"),
  "prog.keep.heading": s("Keep a copy", "Guardar una copia"),
  "prog.completed.heading": s("Activities completed", "Actividades terminadas"),
  "prog.skills.heading": s("Skills we’ve tried", "Destrezas que hemos probado"),
  "prog.skills.caption": s(
    "How many activities were completed in each skill. This shows participation, not ability.",
    "Cuántas actividades se terminaron en cada destreza. Muestra participación, no capacidad.",
  ),
  "prog.skills.count": s("{n} completed", "{n} terminadas"),
  "prog.skills.none": s("Not tried yet", "Aún sin probar"),
  "prog.improved.heading": s("What my child improved", "En qué ha mejorado mi hijo o hija"),
  "prog.improved.revised": s(
    "Revised a draft after feedback: {n} time(s).",
    "Veces que revisó un borrador después de recibir comentarios: {n}.",
  ),
  "prog.improved.retry": s(
    "Found the right answer after a retry or help: {n} time(s).",
    "Veces que encontró la respuesta correcta después de reintentar o recibir ayuda: {n}.",
  ),
  "prog.improved.none": s(
    "There is not enough practice yet to show improvement. We only report what the saved work shows.",
    "Todavía no hay suficiente práctica para mostrar mejoras. Solo informamos lo que muestra el trabajo guardado.",
  ),
  "prog.next.heading": s("What to practice next", "Qué practicar a continuación"),
  "prog.next.start": s("Try this activity", "Probar esta actividad"),
  "prog.next.reason.checkin": s(
    "A recent starting-point check suggested more practice to {use}.",
    "Una comprobación reciente del punto de partida sugirió practicar más para {use}.",
  ),
  "prog.next.reason.dimension": s(
    "This activity gives your child another chance to use language from recent practice.",
    "Esta actividad le da a su hijo o hija otra oportunidad para usar el lenguaje de la práctica reciente.",
  ),
  "prog.next.reason.pattern": s(
    "This activity offers another chance to practice a sentence pattern from recent drafts.",
    "Esta actividad ofrece otra oportunidad para practicar un patrón de oración de borradores recientes.",
  ),
  "prog.next.reason.keyUse": s(
    "This activity offers a chance to {use} independently.",
    "Esta actividad ofrece la oportunidad de {use} sin ayuda.",
  ),
  "prog.next.reason.world": s(
    "Connect a completed language-world mission to a full academic-language task.",
    "Conecten una misión de lenguaje terminada con una tarea completa de lenguaje académico.",
  ),
  "prog.next.reason.standard": s(
    "This activity brings in a subject context not yet seen in recent practice.",
    "Esta actividad presenta un contexto de materia que aún no aparece en la práctica reciente.",
  ),
  "prog.next.reason.new": s(
    "This is a new activity to continue the language practice saved on this device.",
    "Esta es una actividad nueva para continuar la práctica de lenguaje guardada en este dispositivo.",
  ),
  "prog.next.try": s(
    "Try a {domain} activity. You have not tried this skill yet.",
    "Prueben una actividad de {domain}. Todavía no han probado esta destreza.",
  ),
  "prog.next.balance": s(
    "Try another {domain} activity to keep the four skills balanced.",
    "Prueben otra actividad de {domain} para equilibrar las cuatro destrezas.",
  ),
  "prog.next.go": s("Start a short session", "Empezar una sesión corta"),
  "prog.measures.heading": s("What each measure means", "Qué significa cada medida"),
  "prog.m.completed": s("Completed", "Terminadas"),
  "prog.m.completed.text": s(
    "An activity was finished. It shows effort, not how well it went.",
    "Se terminó una actividad. Muestra esfuerzo, no qué tan bien salió.",
  ),
  "prog.m.independent": s("Independent", "Sin ayuda"),
  "prog.m.independent.text": s(
    "A choice was correct on the first try, with no help opened.",
    "Una opción fue correcta al primer intento, sin abrir la ayuda.",
  ),
  "prog.m.help": s("With help or a retry", "Con ayuda o un reintento"),
  "prog.m.help.text": s(
    "The answer was right after a hint, a model or another try. This is how learning happens.",
    "La respuesta fue correcta después de una pista, un modelo u otro intento. Así se aprende.",
  ),
  "prog.m.revised": s("Revised", "Escritos revisados"),
  "prog.m.revised.text": s(
    "A written draft was improved. Earlier tries are kept.",
    "Se mejoró un borrador escrito. Los intentos anteriores se conservan.",
  ),
  "prog.counts.completed": s("Completed", "Terminadas"),
  "prog.counts.independent": s("Independent and correct", "Sin ayuda y correctas"),
  "prog.counts.help": s("Correct with help or a retry", "Correctas con ayuda o reintento"),
  "prog.counts.revised": s("Writing revised", "Escritos revisados"),
  "prog.days": s("Days practiced", "Días de práctica"),
  "prog.print": s("Print this page", "Imprimir esta página"),
  "prog.print.note": s(
    "The printed page uses the language you have selected.",
    "La página impresa usa el idioma que usted seleccionó.",
  ),
  "prog.save": s("Save & Continue Later", "Guardar y continuar después"),
  "prog.disclaimer": s(
    "This is practice information from this device. It is not an ACCESS score and does not predict one.",
    "Esta es información de práctica de este dispositivo. No es un puntaje de ACCESS ni lo predice.",
  ),

  // ── save & continue later ───────────────────────────────────────────────
  "save.title": s("Save & Continue Later", "Guardar y continuar después"),
  "save.lead": s(
    "Your work is already saved on this device. Use a backup code to keep it safe or to move to another device.",
    "Su trabajo ya está guardado en este dispositivo. Use un código de respaldo para guardarlo de forma segura o llevarlo a otro dispositivo.",
  ),
  "save.where.heading": s("Where your work is saved", "Dónde se guarda su trabajo"),
  "save.where.1": s(
    "Saved in this browser, on this device. No account is needed.",
    "Guardado en este navegador, en este dispositivo. No necesita cuenta.",
  ),
  "save.where.2": s(
    "A backup code lets you restore the work later or on another device.",
    "Un código de respaldo le permite recuperar el trabajo después o en otro dispositivo.",
  ),
  "save.where.3": s(
    "A different device only sees your work after you paste the backup code there.",
    "Otro dispositivo solo verá su trabajo cuando pegue allí el código de respaldo.",
  ),
  "save.where.4": s(
    "Voice recordings are not saved. They disappear when the page closes.",
    "Las grabaciones de voz no se guardan. Desaparecen al cerrar la página.",
  ),
  "save.where.5": s(
    "Clearing browser data can erase saved work. Copy a code first.",
    "Borrar los datos del navegador puede eliminar el trabajo guardado. Antes, copie un código.",
  ),
  "save.copy": s("Copy backup code", "Copiar código de respaldo"),
  "save.download": s("Download backup file", "Descargar archivo de respaldo"),
  "save.copied": s(
    "Backup code copied. Paste it in a safe place, like a note to yourself.",
    "Código de respaldo copiado. Péguelo en un lugar seguro, como una nota personal.",
  ),
  "save.copyFail": s(
    "Copy did not work. Select the code in the box and copy it by hand.",
    "No se pudo copiar. Seleccione el código en el cuadro y cópielo a mano.",
  ),
  "save.downloaded": s("Backup file downloaded.", "Archivo de respaldo descargado."),
  "save.private": s(
    "Keep codes private: they can include written answers and postcards marked “Keep for my teacher.”",
    "Guarde los códigos en privado: pueden incluir respuestas escritas y postales marcadas “Guardar para mi docente”.",
  ),
  "save.restore.heading": s("Restore from a backup code", "Recuperar con un código de respaldo"),
  "save.restore.label": s("Paste your backup code", "Pegue su código de respaldo"),
  "save.restore.button": s("Restore my work", "Recuperar mi trabajo"),
  "save.restore.keep": s(
    "Work already on this device is kept. Only missing activities are added.",
    "El trabajo que ya está en este dispositivo se conserva. Solo se agregan las actividades que faltan.",
  ),
  "save.restore.ok": s(
    "Backup restored. {n} saved record(s) and {postcards} postcard(s) added.",
    "Respaldo recuperado. Registros agregados: {n}; postales agregadas: {postcards}.",
  ),
  "save.restore.empty": s(
    "Nothing to add: this device already has that work.",
    "No hay nada que agregar: este dispositivo ya tiene ese trabajo.",
  ),
  "save.restore.bad": s(
    "That is not a backup code. Paste the whole code, which starts with ACCESS1.",
    "Eso no es un código de respaldo. Pegue el código completo, que empieza con ACCESS1.",
  ),
  "save.restore.short": s(
    "That looks like a short site code from Save & Resume. Use the site code button below instead.",
    "Eso parece un código corto del sitio de «Guardar y continuar». Mejor use el botón del código del sitio que aparece más abajo.",
  ),
  "save.restore.empty.input": s("Paste a code first.", "Primero pegue un código."),
  "save.site.heading": s("Short site code (optional)", "Código corto del sitio (opcional)"),
  "save.site.text": s(
    "The whole site can give you a short code too. It is separate from the backup code and depends on the site’s storage service. The backup code above always works.",
    "También puede obtener un código corto para todo el sitio. Es distinto del código de respaldo y depende del servicio de almacenamiento del sitio. El código de respaldo de arriba siempre funciona.",
  ),
  "save.site.open": s("Open site Save & Resume", "Abrir «Guardar y continuar» del sitio"),
  "save.site.unavailable": s(
    "Site saving is not available right now. Use the backup code above.",
    "El guardado del sitio no está disponible ahora. Use el código de respaldo de arriba.",
  ),
  "save.shared.heading": s("Sharing this device", "Compartir este dispositivo"),
  "save.shared.text": s(
    "Another child will see your child’s work unless you switch. First save a backup code, then start fresh for the next learner.",
    "Otro niño o niña verá el trabajo de su hijo o hija a menos que usted haga el cambio. Primero guarde un código de respaldo y luego empiece de cero para el siguiente estudiante.",
  ),
  "save.shared.have": s(
    "I saved a backup code for the current learner",
    "Guardé un código de respaldo del estudiante actual",
  ),
  "save.shared.switch": s(
    "Start fresh for a new learner",
    "Empezar de cero para un estudiante nuevo",
  ),
  "save.shared.confirm": s(
    "Yes, clear this device and start fresh",
    "Sí, borrar este dispositivo y empezar de cero",
  ),
  "save.shared.cancel": s("Cancel", "Cancelar"),
  "save.shared.warn": s(
    "This removes the saved practice from this browser. Your language choice stays. Restore it later with the backup code.",
    "Esto elimina la práctica guardada en este navegador. Su elección de idioma se conserva. Podrá recuperarla después con el código de respaldo.",
  ),
  "save.shared.done": s(
    "This device is ready for a new learner.",
    "Este dispositivo está listo para un estudiante nuevo.",
  ),
  "save.shared.need": s(
    "Copy a backup code first, or check the box to say you already saved one.",
    "Primero copie un código de respaldo, o marque la casilla para indicar que ya guardó uno.",
  ),
  "save.status.unsaved": s(
    "Storage is blocked in this browser. Work is kept only in this tab. Copy a backup code before you close it.",
    "El almacenamiento está bloqueado en este navegador. El trabajo solo se conserva en esta pestaña. Copie un código de respaldo antes de cerrarla.",
  ),

  // ── help center ──────────────────────────────────────────────────────────
  "help.title": s("Family Help Center", "Centro de ayuda para familias"),
  "help.lead": s(
    "Short answers in plain language. Search, or open a card.",
    "Respuestas cortas en lenguaje sencillo. Busque o abra una tarjeta.",
  ),
  "help.search.label": s("Search the help", "Buscar en la ayuda"),
  "help.search.placeholder": s(
    "For example: microphone, save, print",
    "Por ejemplo: micrófono, guardar, imprimir",
  ),
  "help.count": s("{n} help topics shown", "Se muestran {n} temas de ayuda"),
  "help.none": s(
    "No help topic matches. Try a shorter word.",
    "Ningún tema coincide. Pruebe con una palabra más corta.",
  ),
  "help.quick.heading": s("Printable quick-start", "Guía de inicio rápido para imprimir"),
  "help.quick.print": s("Print quick-start", "Imprimir guía de inicio rápido"),
  "help.walk.heading": s("The practice page, step by step", "La página de práctica, paso a paso"),
  "help.walk.1": s(
    "Directions at the top, with a Hear directions button.",
    "Las instrucciones arriba, con un botón para escucharlas.",
  ),
  "help.walk.2": s(
    "Help My Child opens tips for the adult: before, during, after.",
    "«Ayudar a mi hijo o hija» abre consejos para el adulto: antes, durante y después.",
  ),
  "help.walk.3": s(
    "The activity: listen, read, speak or write, then check.",
    "La actividad: escuchar, leer, hablar o escribir, y luego revisar.",
  ),
  "help.walk.4": s(
    "Feedback explains what to notice. You can try again.",
    "Los comentarios explican en qué fijarse. Se puede intentar de nuevo.",
  ),

  // ── Co-Pilot ─────────────────────────────────────────────────────────────
  "copilot.title": s("Help My Child", "Ayudar a mi hijo o hija"),
  "copilot.optional": s("Tips for the adult", "Consejos para el adulto"),
  "copilot.time": s("about {time}", "unos {time}"),
  "copilot.scope": s(
    "Your child is practicing: {skill}",
    "Su hijo o hija está practicando: {skill}",
  ),
  "copilot.general": s(
    "General tips. This activity does not list a specific goal, so these ideas work for any activity.",
    "Consejos generales. Esta actividad no indica una meta específica, así que estas ideas sirven para cualquier actividad.",
  ),
  "copilot.note": s(
    "Ask and listen. Let your child find the answer. You can talk in your home language.",
    "Pregunte y escuche. Deje que su hijo o hija encuentre la respuesta. Pueden hablar en el idioma que usan en casa.",
  ),
  "copilot.phase.before": s("Before practice", "Antes de practicar"),
  "copilot.phase.during": s("During practice", "Durante la práctica"),
  "copilot.phase.after": s("After practice", "Después de practicar"),

  // ── shared bits ──────────────────────────────────────────────────────────
  "nav.family.home": s("Family home", "Inicio para familias"),
  "nav.family.setup": s("Setup", "Configuración"),
  "nav.family.trip": s("Trip", "Viaje"),
  "trip.cta": s("Start a Family Trip", "Empezar un viaje en familia"),
  "trip.title": s("Family Trip", "Viaje en familia"),
  "trip.lead": s(
    "One skill, six stops, about 10 minutes each. Do one stop a week with a grown-up. Stops open in order.",
    "Una destreza, seis paradas, unos 10 minutos cada una. Haz una parada por semana con un adulto. Las paradas se abren en orden.",
  ),
  "trip.route": s(
    "Trip route: {done} of {total} stops finished",
    "Ruta del viaje: {done} de {total} paradas terminadas",
  ),
  "trip.stop": s("Stop {n} of {total}", "Parada {n} de {total}"),
  "trip.pick": s("Choose a skill for this trip", "Elige una destreza para este viaje"),
  "trip.why": s(
    "Suggested: the skill with the least finished practice on this device.",
    "Sugerida: la destreza con menos práctica terminada en este dispositivo.",
  ),
  "trip.teacher": s(
    "Your teacher chose this skill for your trip.",
    "Tu docente eligió esta destreza para tu viaje.",
  ),
  "trip.begin": s("Begin this trip", "Empezar este viaje"),
  "trip.step.look": s("Look", "Mira"),
  "trip.step.do": s("Do", "Haz"),
  "trip.step.say": s("Say", "Di"),
  "trip.do": s(
    "Do these {n} activities together, about {min} minutes. Finished so far: {done} of {n}.",
    "Hagan estas {n} actividades juntos, unos {min} minutos. Terminadas hasta ahora: {done} de {n}.",
  ),
  "trip.start": s("Start this stop", "Empezar esta parada"),
  "trip.stop.done": s("Stop {n} finished!", "¡Parada {n} terminada!"),
  "trip.paper": s(
    "Check the box for this stop in the Trip Log on your paper passport, and add a star.",
    "Marca el cuadro de esta parada en el Registro del viaje de tu pasaporte de papel y pega una estrella.",
  ),
  "trip.next": s("Go to the next stop", "Ir a la siguiente parada"),
  "trip.souvenir": s(
    "Souvenir stop: choose a sentence or recording from your practice to keep for your teacher.",
    "Parada recuerdo: elige una oración o grabación de tu práctica para guardarla para tu docente.",
  ),
  "trip.keep": s(
    "Open Speaking Studio to keep a recording",
    "Abre el Estudio de expresión oral para guardar una grabación",
  ),
  "trip.finished": s("Trip finished!", "¡Viaje terminado!"),
  "trip.finished.text": s(
    "Six stops done. Add the trip stamp to your Trip Log. Choose a new trip when you are ready.",
    "Seis paradas terminadas. Pega el sello del viaje en tu Registro del viaje. Elige un nuevo viaje cuando quieras.",
  ),
  "trip.new": s("Start a new trip", "Empezar un viaje nuevo"),
  "trip.empty": s(
    "No activities are left for this skill at this grade level. Choose another skill.",
    "No quedan actividades de esta destreza en este grado. Elige otra destreza.",
  ),
  "trip.note": s(
    "Stops show finished practice, not a score or a level.",
    "Las paradas muestran práctica terminada, no un puntaje ni un nivel.",
  ),
  "trip.look.Reading.1": s(
    "Look at the title and pictures first. What do you think the text is about?",
    "Mira primero el título y las imágenes. ¿De qué crees que trata el texto?",
  ),
  "trip.say.Reading.1": s(
    "Tell your grown-up one detail from the text that proves your answer.",
    "Cuéntale a tu adulto un detalle del texto que apoye tu respuesta.",
  ),
  "trip.look.Reading.2": s(
    "Scan the page. Which word or picture catches your eye?",
    "Mira la página. ¿Qué palabra o imagen te llama la atención?",
  ),
  "trip.say.Reading.2": s(
    "Share one new thing you learned from the text.",
    "Comparte una cosa nueva que aprendiste del texto.",
  ),
  "trip.look.Reading.3": s(
    "Notice the headings and labels. What might they help you find?",
    "Fíjate en los títulos y las etiquetas. ¿Qué te pueden ayudar a encontrar?",
  ),
  "trip.say.Reading.3": s(
    "Point to a sentence that helps explain the main idea.",
    "Señala una oración que ayude a explicar la idea principal.",
  ),
  "trip.look.Writing.1": s(
    "Say your idea out loud before you write. Tell it in any language.",
    "Di tu idea en voz alta antes de escribir. Puedes contarla en cualquier idioma.",
  ),
  "trip.say.Writing.1": s(
    "Read your grown-up one sentence you wrote.",
    "Léele a tu adulto una oración que escribiste.",
  ),
  "trip.look.Writing.2": s(
    "Think of one detail that would help a reader picture your idea.",
    "Piensa en un detalle que ayude al lector a imaginar tu idea.",
  ),
  "trip.say.Writing.2": s(
    "Tell your grown-up which word you chose carefully.",
    "Cuéntale a tu adulto qué palabra elegiste con cuidado.",
  ),
  "trip.look.Writing.3": s(
    "Plan the beginning, middle, and end of what you want to write.",
    "Planea el inicio, el medio y el final de lo que quieres escribir.",
  ),
  "trip.say.Writing.3": s(
    "Share one change that made your writing clearer.",
    "Comparte un cambio que hizo más claro tu texto.",
  ),
  "trip.look.Speaking.1": s(
    "Think about what you will say. Plan it in any language.",
    "Piensa en lo que vas a decir. Planéalo en el idioma que quieras.",
  ),
  "trip.say.Speaking.1": s(
    "Say your best sentence out loud to your grown-up.",
    "Di tu mejor oración en voz alta a tu adulto.",
  ),
  "trip.look.Speaking.2": s(
    "Choose one detail you want your listener to remember.",
    "Elige un detalle que quieras que recuerde quien te escucha.",
  ),
  "trip.say.Speaking.2": s(
    "Tell your grown-up what helped you explain your idea.",
    "Cuéntale a tu adulto qué te ayudó a explicar tu idea.",
  ),
  "trip.look.Speaking.3": s(
    "Practice the first words of your response before you begin.",
    "Practica las primeras palabras de tu respuesta antes de empezar.",
  ),
  "trip.say.Speaking.3": s(
    "Share one idea you added after listening to yourself.",
    "Comparte una idea que agregaste después de escucharte.",
  ),
  "trip.look.Listening.1": s(
    "Before you listen, guess what you will hear.",
    "Antes de escuchar, adivina qué vas a oír.",
  ),
  "trip.say.Listening.1": s(
    "Tell your grown-up one thing you heard.",
    "Cuéntale a tu adulto una cosa que escuchaste.",
  ),
  "trip.look.Listening.2": s(
    "Listen for a name, place, or other important detail.",
    "Escucha para encontrar un nombre, lugar u otro detalle importante.",
  ),
  "trip.say.Listening.2": s(
    "Describe one detail that helped you understand.",
    "Describe un detalle que te ayudó a comprender.",
  ),
  "trip.look.Listening.3": s(
    "Notice when the speaker changes topic or gives an example.",
    "Fíjate cuándo la persona cambia de tema o da un ejemplo.",
  ),
  "trip.say.Listening.3": s(
    "Tell your grown-up the main idea in your own words.",
    "Cuéntale a tu adulto la idea principal con tus propias palabras.",
  ),
  "nav.family.practice": s("Practice", "Practicar"),
  "nav.family.progress": s("Progress", "Progreso"),
  "nav.family.help": s("Help", "Ayuda"),
  "nav.family.understand": s("Understand ACCESS", "Entender ACCESS"),
  "nav.family.save": s("Save", "Guardar"),
  "nav.family.label": s("Family pages", "Páginas para familias"),
  "crumb.lab": s("Lab", "Laboratorio"),
  "crumb.family": s("Families", "Familias"),
  "common.grades": s("Grades {band}", "Grados {band}"),
  "common.minutes": s("{n} min", "{n} min"),

  // ── engagement ───────────────────────────────────────────────────────────
  "chal.heading": s("This week’s family challenge", "El reto familiar de esta semana"),
  "chal.week": s("Week {n}", "Semana {n}"),
  "chal.try": s(
    "Try the week’s short playlist together",
    "Hagan juntos la lista corta de actividades de esta semana",
  ),
  "chal.progress": s(
    "{done} of {total} activities finished this week",
    "{done} de {total} actividades terminadas esta semana",
  ),
  "chal.done": s(
    "You finished this week’s playlist. Thank you for practicing together.",
    "Terminaron la lista de esta semana. Gracias por practicar juntos.",
  ),
  "chal.note": s(
    "There is no streak and nothing is lost if you skip a week.",
    "No hay rachas y no se pierde nada si se saltan una semana.",
  ),
  "chal.none": s(
    "The weekly challenge is not available for this grade group yet.",
    "El reto semanal aún no está disponible para este grupo de grados.",
  ),
  "chal.prompt": s("Talk about it at home", "Para conversar en casa"),
  "recog.heading": s("Recognition for effort", "Reconocimiento al esfuerzo"),
  "recog.note": s(
    "These celebrate trying, retrying and revising. They are for your family, not official ACCESS achievements.",
    "Celebran intentar, reintentar y revisar. Son para su familia, no son logros oficiales de ACCESS.",
  ),
  "recog.first": s("First {domain} activity done", "Primera actividad de {domain} terminada"),
  "recog.allFour": s("Tried all four skills", "Probaron las cuatro destrezas"),
  "recog.days": s("Practiced on 3 different days", "Practicaron en 3 días distintos"),
  "recog.retry": s(
    "Kept going and found the answer after trying again",
    "Siguieron intentando y encontraron la respuesta al intentar de nuevo",
  ),
  "recog.revised": s("Revised a draft and made it better", "Revisaron un borrador y lo mejoraron"),
  "recog.next": s("Next to try: {what}", "Para intentar después: {what}"),
  "recog.none": s(
    "Your first recognition appears after the first activity.",
    "El primer reconocimiento aparece después de la primera actividad.",
  ),
  "session.done.heading": s("Session complete", "Sesión terminada"),
  "session.done.text": s(
    "You finished this session. Thank you for practicing together. Here is what you did.",
    "Terminaron esta sesión. Gracias por practicar juntos. Esto es lo que hicieron.",
  ),
};
