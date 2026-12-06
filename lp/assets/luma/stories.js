/**
 * Luma Read Together: short original stories a family reads with Luma. Pure data, checked by tools/luma.test.mjs.
 * { id, band: "K-3" | "4-5" | "6-8", minutes, title:{en,es}, lines:[{en,es}], words:{ word: {en,es} }, talk:[{en,es}] }
 * `words` keys are lower-case words that appear in the English lines; their meanings show when a word is tapped.
 * `talk` questions invite talk in any language: there are no right answers and no scores.
 */
export const STORIES = [
  {
    id: "read-lost-hat",
    band: "K-3",
    minutes: 3,
    title: { en: "The Lost Hat", es: "El gorro perdido" },
    lines: [
      { en: "Mia has a red hat.", es: "Mia tiene un gorro rojo." },
      {
        en: "The wind takes the hat up, up, up.",
        es: "El viento se lleva el gorro arriba, arriba, arriba.",
      },
      { en: "Mia runs to the park.", es: "Mia corre al parque." },
      {
        en: "A dog sits under a tree with the hat.",
        es: "Un perro está sentado debajo de un árbol con el gorro.",
      },
      {
        en: 'Mia says, "Thank you, dog!" and they play.',
        es: 'Mia dice: "¡Gracias, perro!" y juegan juntos.',
      },
    ],
    words: {
      wind: { en: "air that moves outside", es: "viento: aire que se mueve afuera" },
      park: {
        en: "a place with grass and trees to play",
        es: "parque: un lugar con pasto y árboles para jugar",
      },
      under: { en: "below something", es: "debajo de algo" },
      tree: { en: "a tall plant with a trunk and leaves", es: "árbol" },
    },
    talk: [
      {
        en: "How did Mia feel when the hat flew away? How do you know?",
        es: "¿Cómo se sintió Mia cuando el gorro voló? ¿Cómo lo sabe?",
      },
      {
        en: "What would you do if the wind took your hat?",
        es: "¿Qué haría usted si el viento se llevara su gorro?",
      },
    ],
  },
  {
    id: "read-soup-day",
    band: "K-3",
    minutes: 3,
    title: { en: "Soup Day", es: "Día de sopa" },
    lines: [
      { en: "Today we make soup with Grandma.", es: "Hoy hacemos sopa con la abuela." },
      {
        en: "I wash the carrots. Grandma cuts the onion.",
        es: "Yo lavo las zanahorias. La abuela corta la cebolla.",
      },
      {
        en: "The pot is hot, so I stand back.",
        es: "La olla está caliente, así que me quedo atrás.",
      },
      {
        en: "We stir and wait, and the kitchen smells good.",
        es: "Revolvemos y esperamos, y la cocina huele rico.",
      },
      {
        en: "Grandma says soup tastes best when we share it.",
        es: "La abuela dice que la sopa sabe mejor cuando la compartimos.",
      },
    ],
    words: {
      wash: { en: "to clean with water", es: "lavar" },
      pot: { en: "a big pan for cooking", es: "olla" },
      stir: { en: "to move food around with a spoon", es: "revolver" },
      share: { en: "to give some to others", es: "compartir" },
    },
    talk: [
      {
        en: "What do you cook together at home? Tell the steps.",
        es: "¿Qué cocinan juntos en casa? Cuente los pasos.",
      },
      {
        en: "Why did the child stand back from the pot?",
        es: "¿Por qué el niño se quedó atrás de la olla?",
      },
    ],
  },
  {
    id: "read-new-student",
    band: "4-5",
    minutes: 5,
    title: { en: "The New Student", es: "La estudiante nueva" },
    lines: [
      {
        en: "On Monday, a new student named Amina joined our class.",
        es: "El lunes, una estudiante nueva llamada Amina llegó a nuestra clase.",
      },
      {
        en: "She spoke three languages, but English was still new to her.",
        es: "Ella hablaba tres idiomas, pero el inglés todavía era nuevo para ella.",
      },
      {
        en: "At lunch, I showed her how to read the menu with pictures.",
        es: "En el almuerzo, le mostré cómo leer el menú con dibujos.",
      },
      {
        en: "In math, Amina solved the puzzle faster than anyone.",
        es: "En matemáticas, Amina resolvió el rompecabezas más rápido que nadie.",
      },
      {
        en: "By Friday, we were teaching each other words in our languages.",
        es: "Para el viernes, nos estábamos enseñando palabras en nuestros idiomas.",
      },
    ],
    words: {
      joined: { en: "became part of a group", es: "se unió, llegó a ser parte de un grupo" },
      languages: { en: "ways people speak, like Spanish or English", es: "idiomas" },
      menu: { en: "a list of food you can choose", es: "menú" },
      solved: { en: "found the answer", es: "resolvió" },
    },
    talk: [
      {
        en: "Amina was new to English but strong in math. What are you strong in?",
        es: "Amina era nueva en inglés pero fuerte en matemáticas. ¿En qué es fuerte usted?",
      },
      {
        en: "How can a class help a new student feel welcome?",
        es: "¿Cómo puede una clase ayudar a un estudiante nuevo a sentirse bienvenido?",
      },
    ],
  },
  {
    id: "read-garden-plan",
    band: "4-5",
    minutes: 5,
    title: { en: "The Balcony Garden", es: "El jardín del balcón" },
    lines: [
      {
        en: "Our apartment has no yard, but it has a small balcony.",
        es: "Nuestro apartamento no tiene patio, pero tiene un balcón pequeño.",
      },
      {
        en: "We planted tomatoes in old buckets and cilantro in a box.",
        es: "Sembramos tomates en cubetas viejas y cilantro en una caja.",
      },
      {
        en: "Every morning I checked the soil to see if it was dry.",
        es: "Cada mañana revisaba la tierra para ver si estaba seca.",
      },
      {
        en: "After six weeks, the first green tomato appeared.",
        es: "Después de seis semanas, apareció el primer tomate verde.",
      },
      {
        en: "My mom said a garden teaches patience, one day at a time.",
        es: "Mi mamá dijo que un jardín enseña paciencia, un día a la vez.",
      },
    ],
    words: {
      balcony: { en: "a small outside space on the side of a building", es: "balcón" },
      planted: { en: "put seeds or plants in the ground", es: "sembramos, plantamos" },
      soil: { en: "dirt where plants grow", es: "tierra" },
      patience: { en: "waiting calmly", es: "paciencia" },
    },
    talk: [
      {
        en: "Why did the family use buckets and a box?",
        es: "¿Por qué la familia usó cubetas y una caja?",
      },
      {
        en: "What is something that takes patience in our family?",
        es: "¿Qué cosa requiere paciencia en nuestra familia?",
      },
    ],
  },
  {
    id: "read-bus-delay",
    band: "6-8",
    minutes: 5,
    title: { en: "The Bus That Did Not Come", es: "El autobús que no llegó" },
    lines: [
      {
        en: "At 7:40, the bus stop was crowded, but the bus was nowhere in sight.",
        es: "A las 7:40, la parada estaba llena de gente, pero el autobús no se veía por ningún lado.",
      },
      {
        en: "Luis checked the school app and found a message about a delay.",
        es: "Luis revisó la aplicación de la escuela y encontró un mensaje sobre un retraso.",
      },
      {
        en: "He translated it for his little sister and called their dad.",
        es: "Se lo tradujo a su hermanita y llamó a su papá.",
      },
      {
        en: "Instead of panicking, they made a plan to walk with a neighbor.",
        es: "En vez de asustarse, hicieron un plan para caminar con un vecino.",
      },
      {
        en: "They arrived late, but the office had already been told.",
        es: "Llegaron tarde, pero la oficina ya sabía.",
      },
    ],
    words: {
      crowded: { en: "full of people", es: "lleno de gente" },
      delay: { en: "when something happens later than planned", es: "retraso" },
      translated: { en: "changed words into another language", es: "tradujo" },
      panicking: {
        en: "feeling very scared and not thinking clearly",
        es: "asustarse mucho, entrar en pánico",
      },
    },
    talk: [
      {
        en: "What did Luis do first, next and last? Why did that order work?",
        es: "¿Qué hizo Luis primero, después y al final? ¿Por qué funcionó ese orden?",
      },
      {
        en: "What is our family's plan if the bus is late?",
        es: "¿Cuál es el plan de nuestra familia si el autobús llega tarde?",
      },
    ],
  },
  {
    id: "read-two-maps",
    band: "6-8",
    minutes: 5,
    title: { en: "Two Maps", es: "Dos mapas" },
    lines: [
      {
        en: "For a project, Ana had to draw a map of a place that mattered to her.",
        es: "Para un proyecto, Ana tenía que dibujar un mapa de un lugar importante para ella.",
      },
      {
        en: "She could not decide between her grandmother's town and her new city.",
        es: "No podía decidir entre el pueblo de su abuela y su nueva ciudad.",
      },
      {
        en: "So she drew both, side by side, with a road connecting them.",
        es: "Así que dibujó los dos, uno al lado del otro, con un camino que los unía.",
      },
      {
        en: "She labeled the streets in English and the memories in Spanish.",
        es: "Escribió los nombres de las calles en inglés y los recuerdos en español.",
      },
      {
        en: "Her teacher said the road was the most interesting part of the project.",
        es: "Su maestra dijo que el camino era la parte más interesante del proyecto.",
      },
    ],
    words: {
      project: { en: "a big school assignment", es: "proyecto" },
      decide: { en: "to choose", es: "decidir" },
      connecting: { en: "joining two things", es: "que une, que conecta" },
      memories: { en: "things you remember", es: "recuerdos" },
    },
    talk: [
      {
        en: "Why do you think the teacher liked the road most?",
        es: "¿Por qué cree que a la maestra le gustó más el camino?",
      },
      {
        en: "If you drew two maps of places in your life, which would you choose?",
        es: "Si dibujara dos mapas de lugares de su vida, ¿cuáles escogería?",
      },
    ],
  },
];

export const STORY_BANDS = ["K-3", "4-5", "6-8"];
export const STORY_IDS = new Set(STORIES.map((s) => s.id));
/** Split a line into words with their trailing punctuation kept apart (for tap and highlight). */
export const wordsOf = (line) => line.split(/\s+/).filter(Boolean);
/** The glossary key for a written word: lower case, letters only. */
export const keyOf = (word) => word.toLowerCase().replace(/[^a-z']/g, "");

/**
 * How much of a line the reader said: share of the line's words heard, in order-free matching.
 * Returns { heard:Set<number>, score:0..1 }. Gentle by design: any word heard counts, extra words cost nothing.
 */
export function compareReading(line, said = "") {
  const want = wordsOf(line).map(keyOf);
  const got = new Set(
    said
      .toLowerCase()
      .split(/[^a-z']+/)
      .filter(Boolean),
  );
  const heard = new Set();
  want.forEach((w, i) => {
    if (w && got.has(w)) heard.add(i);
  });
  const real = want.filter(Boolean).length || 1;
  return { heard, score: heard.size / real };
}
