// Original fictional school/community stories. English is the practice language; Spanish is optional support.
const w = (id, term, definition, esDefinition, example, esExample) => ({ id, term, definition, esDefinition, example, esExample });
const s = (id, title, esTitle, scene, text, esText, question, esQuestion, words) => ({ id, title, esTitle, scene, text, esText, question, esQuestion, words });
const EARLY = [
  s("early-seed", "A small green surprise", "Una pequeña sorpresa verde", "garden",
    "Mia puts a seed in a [[pot]]. She adds water. Each day, she looks at the pot. One day, a little green [[stem]] comes up. Mia is [[gentle]] with the new plant.",
    "Mia pone una semilla en una maceta. Añade agua. Cada día mira la maceta. Un día sale un pequeño tallo verde. Mia trata la planta nueva con cuidado.",
    "What changed in the pot? Tell someone what you noticed.", "¿Qué cambió en la maceta? Cuéntele a alguien lo que observó.", [
      w("pot", "pot", "a container that a plant can grow in", "un recipiente donde puede crecer una planta", "The seed is in a pot.", "La semilla está en una maceta."),
      w("stem", "stem", "the part that holds a plant up", "la parte que sostiene una planta", "A leaf grows from the stem.", "Una hoja crece del tallo."),
      w("gentle", "gentle", "careful and soft, without hurting", "cuidadoso y suave, sin lastimar", "Use a gentle touch with the leaf.", "Toque la hoja con cuidado."),
    ]),
  s("early-boat", "The boat comes home", "El barco vuelve a casa", "harbor",
    "A little boat is near the [[dock]]. Jo can see a long [[rope]]. A worker ties the boat to the dock. Now it is [[safe]] to step off. Jo waves to the worker.",
    "Un barquito está cerca del muelle. Jo ve una cuerda larga. Una trabajadora ata el barco al muelle. Ahora es seguro bajar. Jo saluda a la trabajadora.",
    "Why does the worker tie the boat to the dock?", "¿Por qué ata la trabajadora el barco al muelle?", [
      w("dock", "dock", "a place beside the water where a boat can stop", "un lugar junto al agua donde puede parar un barco", "The boat stops at the dock.", "El barco para en el muelle."),
      w("rope", "rope", "a long, thick cord used to tie things", "un cordón largo y grueso para atar cosas", "The worker holds a rope.", "La trabajadora sostiene una cuerda."),
      w("safe", "safe", "protected from danger", "protegido del peligro", "Wait until it is safe to step off.", "Espere hasta que sea seguro bajar."),
    ]),
  s("early-book", "A book for two", "Un libro para dos", "school",
    "Sam finds a book on a [[shelf]]. The book has a blue [[cover]]. Sam and Lee sit down. They [[share]] the book. Lee points to a bird. Sam makes a bird sound. They both laugh.",
    "Sam encuentra un libro en un estante. El libro tiene una portada azul. Sam y Lee se sientan. Comparten el libro. Lee señala un pájaro. Sam hace el sonido de un pájaro. Los dos se ríen.",
    "What can you do to share a book with someone?", "¿Qué puede hacer para compartir un libro con alguien?", [
      w("shelf", "shelf", "a flat board where things can be kept", "una tabla plana donde se guardan cosas", "The books are on the shelf.", "Los libros están en el estante."),
      w("cover", "cover", "the outside part of a book", "la parte exterior de un libro", "The cover shows a blue bird.", "La portada muestra un pájaro azul."),
      w("share", "share", "use or enjoy something with another person", "usar o disfrutar algo con otra persona", "We share the book and take turns.", "Compartimos el libro y tomamos turnos."),
    ]),
];
const MIDDLE = [
  s("middle-garden", "The mystery of the drooping leaves", "El misterio de las hojas caídas", "garden",
    "The garden club noticed that one plant had drooping leaves. Before adding more water, the students decided to [[observe]] the soil. It was already wet. A student found that the pot had no hole for water to [[drain]]. They moved the plant to another pot with a hole. A few days later, the leaves looked stronger. The club wrote down the change as [[evidence]], but they kept watching before making a final conclusion.",
    "El club del jardín notó que una planta tenía las hojas caídas. Antes de añadir más agua, los estudiantes observaron la tierra. Ya estaba mojada. Un estudiante descubrió que la maceta no tenía un agujero para que saliera el agua. Pasaron la planta a otra maceta con un agujero. Unos días después, las hojas se veían más fuertes. Anotaron el cambio como evidencia, pero siguieron observando antes de llegar a una conclusión final.",
    "Which observation helped the club decide what to try?", "¿Qué observación ayudó al club a decidir qué probar?", [
      w("observe", "observe", "look closely to learn about something", "mirar con atención para aprender sobre algo", "Observe the soil before watering.", "Observe la tierra antes de regar."),
      w("drain", "drain", "let water flow out", "dejar que salga el agua", "The hole lets extra water drain.", "El agujero deja salir el agua que sobra."),
      w("evidence", "evidence", "details that help support an idea", "detalles que ayudan a apoyar una idea", "The notes provide evidence of a change.", "Las notas aportan evidencia de un cambio."),
    ]),
  s("middle-sign", "A sign everyone could use", "Un letrero para todos", "harbor",
    "At the harbor, visitors kept asking where the picnic area was. The old sign was [[faded]], so its words were hard to read. A class made a new sign with large letters and a clear picture. First, they asked visitors to [[compare]] two designs. Then they used the comments to [[improve]] the sign. The class did not assume everyone read the same language. They added pictures and checked the route together.",
    "En el puerto, los visitantes preguntaban dónde estaba el área de pícnic. El letrero viejo estaba descolorido y costaba leerlo. Una clase hizo uno nuevo con letras grandes y una imagen clara. Primero pidió a los visitantes que compararan dos diseños. Después usó sus comentarios para mejorar el letrero. No supuso que todos leían el mismo idioma. Añadió imágenes y comprobó la ruta en grupo.",
    "How did the class use other people's ideas?", "¿Cómo usó la clase las ideas de otras personas?", [
      w("faded", "faded", "having lost some color or brightness", "que ha perdido parte del color o brillo", "The faded letters were hard to read.", "Costaba leer las letras descoloridas."),
      w("compare", "compare", "look for what is alike and different", "buscar semejanzas y diferencias", "Compare the two signs.", "Compare los dos letreros."),
      w("improve", "improve", "make something better", "hacer que algo sea mejor", "We improve the sign after hearing ideas.", "Mejoramos el letrero después de escuchar ideas."),
    ]),
  s("middle-library", "The quiet corner experiment", "El experimento del rincón tranquilo", "school",
    "The library's quiet corner was often empty. Some students thought it felt too dark. Others wanted a place to read with a partner. The class made a [[survey]] with two short questions. The replies showed that students wanted both brighter light and more than one kind of seat. The librarian helped them [[rearrange]] the corner. After a week, the class checked the number of visitors. They planned to [[revise]] the space again if readers needed something different.",
    "El rincón tranquilo de la biblioteca estaba vacío con frecuencia. Algunos estudiantes pensaban que estaba oscuro. Otros querían leer con una pareja. La clase hizo una encuesta con dos preguntas. Las respuestas mostraron que querían más luz y distintos asientos. La bibliotecaria les ayudó a reorganizar el rincón. Después de una semana contaron las visitas. Pensaban revisar el espacio de nuevo si los lectores necesitaban otra cosa.",
    "Why did the class ask questions before changing the corner?", "¿Por qué hizo preguntas la clase antes de cambiar el rincón?", [
      w("survey", "survey", "questions used to learn what people think", "preguntas para conocer lo que piensa la gente", "Our survey asks about reading spaces.", "Nuestra encuesta pregunta sobre los lugares de lectura."),
      w("rearrange", "rearrange", "put things in a different order or place", "poner las cosas en otro orden o lugar", "We rearrange the chairs.", "Reorganizamos las sillas."),
      w("revise", "revise", "change something after thinking about it again", "cambiar algo después de volver a pensarlo", "We revise our plan when we learn more.", "Revisamos el plan cuando aprendemos más."),
    ]),
];
const UPPER = [
  s("upper-shade", "The shade that changed the question", "La sombra que cambió la pregunta", "garden",
    "The student garden team expected the sunniest bed to produce the tallest plants. Their first [[hypothesis]] sounded reasonable, but they agreed to measure before deciding. After two weeks, the partly shaded bed had taller seedlings. The team considered several explanations. That bed also stayed damp longer, and its soil was different. Those details introduced a [[variable]] they had not controlled. Rather than declaring that shade caused better growth, they proposed a more careful trial using the same soil and watering schedule. The unexpected result did not ruin their work. It helped them [[refine]] the question.",
    "El equipo del jardín esperaba que el bancal más soleado produjera las plantas más altas. Su primera hipótesis parecía razonable, pero decidieron medir antes de concluir. Después de dos semanas, las plántulas del bancal con sombra parcial eran más altas. Consideraron varias explicaciones. Ese bancal también conservaba la humedad y tenía otra tierra. Esos detalles introducían una variable que no habían controlado. En vez de afirmar que la sombra causó más crecimiento, propusieron una prueba con la misma tierra y el mismo riego. El resultado inesperado les ayudó a precisar la pregunta.",
    "Why could the team not conclude that shade caused taller plants? Use a detail from the story.", "¿Por qué no podía concluir el equipo que la sombra causó plantas más altas? Use un detalle de la historia.", [
      w("hypothesis", "hypothesis", "a possible explanation that can be tested", "una explicación posible que se puede poner a prueba", "Our hypothesis predicts a difference between the beds.", "Nuestra hipótesis predice una diferencia entre los bancales."),
      w("variable", "variable", "a factor that can change in an investigation", "un factor que puede cambiar en una investigación", "Soil type is one variable in the trial.", "El tipo de tierra es una variable de la prueba."),
      w("refine", "refine", "make an idea more precise through small changes", "hacer una idea más precisa con pequeños cambios", "The new evidence helped us refine our question.", "La nueva evidencia nos ayudó a precisar la pregunta."),
    ]),
  s("upper-harbor", "The harbor notice", "El aviso del puerto", "harbor",
    "A student newspaper received a photograph of cloudy water beside a dock. The caption claimed that the harbor was unsafe. Before publishing, the editors asked what the photograph actually showed. It documented the water's [[appearance]], but it could not identify what was in the water. One student suggested finding a [[reliable]] water-quality report. Another wanted to explain which measurements were still missing. They rewrote the caption to describe the photograph without claiming more than they knew. The editors did not ignore the concern. They made the [[distinction]] between an observation and a conclusion clear enough for readers to question it too.",
    "Un periódico estudiantil recibió una foto de agua turbia junto a un muelle. El pie de foto afirmaba que el puerto no era seguro. Antes de publicarla, los editores preguntaron qué mostraba realmente. Documentaba el aspecto del agua, pero no identificaba qué contenía. Un estudiante sugirió buscar un informe fiable de calidad del agua. Otra quería explicar qué mediciones faltaban. Reescribieron el pie de foto para describir lo visible sin afirmar más de lo que sabían. Dejaron clara la diferencia entre observación y conclusión para que los lectores también pudieran cuestionarla.",
    "How did the revised caption become more useful to readers?", "¿Cómo se volvió más útil para los lectores el pie de foto revisado?", [
      w("appearance", "appearance", "the way something looks", "el aspecto de algo", "The water's appearance alone does not show its safety.", "El aspecto del agua por sí solo no indica si es segura."),
      w("reliable", "reliable", "able to be trusted for a particular purpose", "que se puede considerar digno de confianza para un fin concreto", "A reliable report explains how the samples were tested.", "Un informe fiable explica cómo se analizaron las muestras."),
      w("distinction", "distinction", "a difference that helps separate two ideas", "una diferencia que permite separar dos ideas", "Make a distinction between what you saw and what you inferred.", "Distinga entre lo que vio y lo que dedujo."),
    ]),
  s("upper-library", "A room that listens", "Una sala que escucha", "school",
    "A school committee planned to replace library tables with individual reading pods. A colorful drawing made the plan look finished, but several students asked who had been consulted. Some readers needed quiet. Others relied on group tables to discuss difficult texts. The committee gathered [[perspectives]] from students who used the library in different ways. Their feedback revealed a [[constraint]]: the room had to support both conversation and silence without adding space. The revised design kept a quiet zone and a flexible discussion area. The committee described the change as a [[compromise]], then scheduled a review after students had actually used the room.",
    "Un comité escolar planeaba cambiar las mesas de la biblioteca por espacios individuales. Un dibujo colorido hacía parecer que el plan estaba terminado, pero varios estudiantes preguntaron a quién habían consultado. Algunos necesitaban silencio. Otros dependían de las mesas para discutir textos difíciles. El comité reunió perspectivas de distintos usuarios. Los comentarios revelaron una limitación: la sala debía permitir conversación y silencio sin añadir espacio. El diseño revisado mantuvo una zona tranquila y otra flexible para hablar. El comité lo describió como un acuerdo y planeó revisarlo después de que se usara la sala.",
    "Which perspectives shaped the compromise, and what still needs to be checked?", "¿Qué perspectivas dieron forma al acuerdo y qué falta comprobar?", [
      w("perspectives", "perspectives", "different ways people understand or experience something", "distintas formas de entender o vivir algo", "The committee listened to several perspectives.", "El comité escuchó varias perspectivas."),
      w("constraint", "constraint", "a limit that a plan must work within", "un límite que un plan debe respetar", "The size of the room is a constraint.", "El tamaño de la sala es una limitación."),
      w("compromise", "compromise", "an agreement in which different needs are partly met", "un acuerdo que atiende en parte distintas necesidades", "The compromise keeps room for quiet and discussion.", "El acuerdo conserva espacio para el silencio y la conversación."),
    ]),
];
export function discoveryStories(band = "6-8") {
  if (["K", "1", "k-1", "K-1"].includes(String(band))) return EARLY;
  if (["2-3", "3-5", "4-5"].includes(String(band))) return MIDDLE;
  return UPPER;
}
