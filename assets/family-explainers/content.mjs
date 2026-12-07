// Family explainers: the words. Phone-first, optional, no account. English + Spanish (families: ustedes).
// `site` decides where each one is published: "ewl" = eduwonderlab.com Family Math Studio
// (/curriculum/family-connections/explainers/), "lp" = thelanguagepage.com families area
// (/access-guide/families/language-at-home/). A step's `try` names a widget in ./player.js; the math comes from
// ./models.mjs. New Spanish: reviewStatus "needs-review".
const t = (en, es) => ({ en, es });

export const UI = {
  optional: t(
    "Optional. This is not homework. No account, nothing to install, and nothing you do here leaves this phone.",
    "Opcional. Esto no es tarea. No necesitan cuenta ni instalar nada, y nada de lo que hagan aquí sale de este teléfono.",
  ),
  back: t("Back", "Atrás"),
  next: t("Next", "Siguiente"),
  done: t("Done", "Listo"),
  step: t("Step {n} of {total}", "Paso {n} de {total}"),
  check: t("Check", "Revisar"),
  newProblem: t("New problem", "Otro problema"),
  hint: t("Hint", "Pista"),
  yourAnswer: t("Your answer", "Su respuesta"),
  right: t("Yes, that works.", "Sí, así es."),
  low: t("Not yet. That is too small.", "Todavía no. Es muy poco."),
  high: t("Not yet. That is too big.", "Todavía no. Es demasiado."),
  empty: t("Type a number first.", "Primero escriban un número."),
  language: t("Language", "Idioma"),
  both: t("Both", "Los dos"),
  contents: t("Pick one", "Elijan uno"),
  start: t("Start", "Empezar"),
};

export const EXPLAINERS = [
  {
    id: "ratio-table",
    site: "ewl",
    title: t("How a ratio table works", "Cómo funciona una tabla de razones"),
    lede: t("A ratio table keeps a recipe the same, even when you make more.", "Una tabla de razones mantiene igual una receta, aunque hagan más."),
    steps: [
      {
        say: t("Rice needs 2 cups of rice for every 3 cups of water. That pair, 2 and 3, is a ratio.", "El arroz lleva 2 tazas de arroz por cada 3 tazas de agua. Ese par, 2 y 3, es una razón."),
      },
      {
        say: t("To make more, multiply BOTH numbers by the same number. Tap a button to add a row.", "Para hacer más, multipliquen LOS DOS números por el mismo número. Toquen un botón para agregar una fila."),
        try: { kind: "ratio-scale", a: 2, b: 3, labelA: t("cups of rice", "tazas de arroz"), labelB: t("cups of water", "tazas de agua") },
      },
      {
        say: t("Adding the same number to both does NOT keep the recipe. Tap both buttons and compare.", "Sumar el mismo número a los dos NO mantiene la receta. Toquen los dos botones y comparen."),
        try: { kind: "ratio-add", a: 2, b: 3, n: 2 },
      },
      {
        say: t("Your turn. Find the missing number in the new row.", "Les toca. Encuentren el número que falta en la fila nueva."),
        try: {
          kind: "ratio-missing",
          hints: [
            t("Look at the first column. What did 2 get multiplied by?", "Miren la primera columna. ¿Por cuánto se multiplicó el primer número?"),
            t("Multiply the other number by that same number.", "Multipliquen el otro número por ese mismo número."),
          ],
        },
      },
      { say: t("Ask your child: how do you know the new row tastes the same?", "Pregúntenle a su hijo o hija: ¿cómo sabes que la fila nueva sabe igual?") },
    ],
  },
  {
    id: "equivalent-fractions",
    site: "ewl",
    title: t("Why equivalent fractions are the same amount", "Por qué las fracciones equivalentes son la misma cantidad"),
    lede: t("Cutting a pizza into more slices does not make more pizza.", "Cortar una pizza en más rebanadas no hace más pizza."),
    steps: [
      { say: t("This bar shows 1/2. One of two equal pieces is shaded.", "Esta barra muestra 1/2. Una de dos partes iguales está sombreada.") },
      {
        say: t("Now cut every piece into smaller equal pieces. Watch the shaded part. It stays the same size.", "Ahora corten cada parte en partes iguales más pequeñas. Miren la parte sombreada. Se queda del mismo tamaño."),
        try: { kind: "fraction-split", n: 1, d: 2 },
      },
      {
        say: t("The top and bottom numbers both grew by the same factor. The amount did not change.", "El número de arriba y el de abajo crecieron por el mismo factor. La cantidad no cambió."),
      },
      {
        say: t("Your turn. Do these two fractions name the same amount?", "Les toca. ¿Estas dos fracciones son la misma cantidad?"),
        try: {
          kind: "fraction-check",
          hints: [
            t("Was the top number multiplied by the same number as the bottom?", "¿Se multiplicó el número de arriba por el mismo número que el de abajo?"),
            t("Adding the same number to top and bottom changes the amount.", "Sumar el mismo número arriba y abajo cambia la cantidad."),
          ],
        },
      },
    ],
  },
  {
    id: "variable",
    site: "ewl",
    title: t("What a variable means", "Qué significa una variable"),
    lede: t("A letter like n is a box that holds a number.", "Una letra como n es una caja que guarda un número."),
    steps: [
      { say: t("A rule says: take n, times 3, then add 2. We write it 3n + 2.", "Una regla dice: tomen n, por 3, y luego sumen 2. Se escribe 3n + 2.") },
      {
        say: t("Put a number in the box. Tap a number for n and see what the rule gives.", "Pongan un número en la caja. Toquen un número para n y vean qué da la regla."),
        try: { kind: "variable-machine", m: 3, b: 2 },
      },
      { say: t("n can change. The rule stays the same. That is why it is called a variable.", "n puede cambiar. La regla se queda igual. Por eso se llama variable.") },
      {
        say: t("Your turn. Use the rule with the number in the box.", "Les toca. Usen la regla con el número de la caja."),
        try: {
          kind: "variable-try",
          hints: [
            t("Multiply first: the number in the box times the first number.", "Primero multipliquen: el número de la caja por el primer número."),
            t("Then add the last number.", "Luego sumen el último número."),
          ],
        },
      },
    ],
  },
  {
    id: "balance",
    site: "ewl",
    title: t("Why both sides of an equation stay balanced", "Por qué los dos lados de una ecuación se quedan en equilibrio"),
    lede: t("The equal sign works like a balance scale.", "El signo igual funciona como una balanza."),
    steps: [
      { say: t("x + 3 = 8 means a mystery bag and 3 blocks weigh the same as 8 blocks.", "x + 3 = 8 quiere decir que una bolsa misteriosa y 3 bloques pesan lo mismo que 8 bloques.") },
      {
        say: t("Try a move. Watch whether the scale stays level.", "Prueben un movimiento. Miren si la balanza se queda nivelada."),
        try: { kind: "balance-moves", left: 3, right: 8 },
      },
      { say: t("Whatever you do to one side, do to the other side. Then it stays fair.", "Lo que hagan a un lado, háganlo al otro lado. Así se queda justo.") },
      {
        say: t("Your turn. What is in the mystery bag?", "Les toca. ¿Qué hay en la bolsa misteriosa?"),
        try: {
          kind: "balance-try",
          hints: [
            t("Take the same number of blocks off both sides.", "Quiten el mismo número de bloques de los dos lados."),
            t("When the bag is alone on one side, count the other side.", "Cuando la bolsa esté sola de un lado, cuenten el otro lado."),
          ],
        },
      },
    ],
  },
  {
    id: "regrouping",
    site: "ewl",
    title: t("Place value: regrouping when you add", "Valor posicional: reagrupar al sumar"),
    lede: t("Ten ones make one ten. That trade is all regrouping is.", "Diez unidades forman una decena. Reagrupar es solo ese cambio."),
    steps: [
      { say: t("We add 47 + 28. Start with the ones: 7 + 8.", "Sumamos 47 + 28. Empiecen con las unidades: 7 + 8.") },
      {
        say: t("Tap through each column. When the ones reach 10 or more, trade 10 ones for 1 ten.", "Toquen cada columna. Cuando las unidades llegan a 10 o más, cambien 10 unidades por 1 decena."),
        try: { kind: "regroup-walk", a: 47, b: 28 },
      },
      { say: t("The small 1 above the tens is the ten you traded. It is worth 10, not 1.", "El 1 pequeño arriba de las decenas es la decena que cambiaron. Vale 10, no 1.") },
      {
        say: t("Your turn. Add these two numbers.", "Les toca. Sumen estos dos números."),
        try: {
          kind: "regroup-try",
          hints: [
            t("Add the ones first. Is it 10 or more?", "Sumen primero las unidades. ¿Son 10 o más?"),
            t("Trade 10 ones for 1 ten, then add the tens with that extra ten.", "Cambien 10 unidades por 1 decena y luego sumen las decenas con esa decena extra."),
          ],
        },
      },
    ],
  },
  {
    id: "home-language",
    site: "lp",
    title: t("Language practice routines at home", "Rutinas para practicar idiomas en casa"),
    lede: t("Five minutes a day, in any language, builds strong readers.", "Cinco minutos al día, en cualquier idioma, forman buenos lectores."),
    steps: [
      { say: t("Your home language helps English. Ideas learned in one language carry over to the other.", "Su idioma de casa ayuda al inglés. Las ideas que se aprenden en un idioma pasan al otro.") },
      { say: t("Short and often beats long and rare. Pick a time you already share every day.", "Poco y seguido es mejor que mucho y de vez en cuando. Elijan un momento que ya comparten cada día.") },
      {
        say: t("Pick a time. We will show a five-minute routine for it.", "Elijan un momento. Les mostramos una rutina de cinco minutos."),
        try: {
          kind: "routine-pick",
          options: [
            {
              id: "ride",
              label: t("In the car or on the bus", "En el carro o en el autobús"),
              steps: [
                t("Name five things you see, in any language.", "Nombren cinco cosas que ven, en cualquier idioma."),
                t("Ask: what do you think will happen today?", "Pregunten: ¿qué crees que va a pasar hoy?"),
                t("Listen to the whole answer before you speak.", "Escuchen toda la respuesta antes de hablar."),
              ],
            },
            {
              id: "meal",
              label: t("At dinner", "En la cena"),
              steps: [
                t("Each person tells one thing from the day.", "Cada persona cuenta una cosa del día."),
                t("Ask a why question: why was that fun or hard?", "Hagan una pregunta de por qué: ¿por qué fue divertido o difícil?"),
                t("Teach each other one new word.", "Enséñense una palabra nueva."),
              ],
            },
            {
              id: "bed",
              label: t("At bedtime", "A la hora de dormir"),
              steps: [
                t("Read together, or tell a family story.", "Lean juntos o cuenten una historia de la familia."),
                t("Stop once and ask: what will happen next?", "Paren una vez y pregunten: ¿qué va a pasar después?"),
                t("Your child retells the story in three sentences.", "Su hijo o hija vuelve a contar la historia en tres oraciones."),
              ],
            },
            {
              id: "store",
              label: t("At the store", "En la tienda"),
              steps: [
                t("Your child reads the list aloud.", "Su hijo o hija lee la lista en voz alta."),
                t("Find three words on signs or labels.", "Busquen tres palabras en letreros o etiquetas."),
                t("Talk about prices: which is more, which is less?", "Hablen de los precios: ¿cuál cuesta más, cuál menos?"),
              ],
            },
          ],
        },
      },
      { say: t("Praise the effort, not the accent. Mistakes mean your child is trying.", "Feliciten el esfuerzo, no el acento. Los errores quieren decir que su hijo o hija lo está intentando.") },
    ],
  },
  {
    id: "four-skills",
    site: "lp",
    title: t("How speaking, listening, reading and writing help each other", "Cómo se ayudan hablar, escuchar, leer y escribir"),
    lede: t("The four skills grow together, like the legs of a table.", "Las cuatro habilidades crecen juntas, como las patas de una mesa."),
    steps: [
      { say: t("Listening gives words. Speaking tries them out. Reading shows them again. Writing makes them stick.", "Escuchar da palabras. Hablar las prueba. Leer las muestra otra vez. Escribir hace que se queden.") },
      {
        say: t("Tap each skill to see how it helps the next one.", "Toquen cada habilidad para ver cómo ayuda a la siguiente."),
        try: {
          kind: "skill-cycle",
          skills: [
            { id: "listening", label: t("Listening", "Escuchar"), gives: t("Hearing a story gives new words and the sound of sentences. That helps speaking.", "Escuchar un cuento da palabras nuevas y el sonido de las oraciones. Eso ayuda a hablar.") },
            { id: "speaking", label: t("Speaking", "Hablar"), gives: t("Saying ideas out loud puts them in order. That helps reading.", "Decir las ideas en voz alta las pone en orden. Eso ayuda a leer.") },
            { id: "reading", label: t("Reading", "Leer"), gives: t("Reading shows how words are spelled and how sentences are built. That helps writing.", "Leer muestra cómo se escriben las palabras y cómo se forman las oraciones. Eso ayuda a escribir.") },
            { id: "writing", label: t("Writing", "Escribir"), gives: t("Writing makes you choose words with care. Then you listen for them everywhere.", "Escribir hace escoger las palabras con cuidado. Luego se escuchan en todas partes.") },
          ],
        },
      },
      {
        say: t("Which skill does each activity use most? Tap one answer.", "¿Qué habilidad usa más cada actividad? Toquen una respuesta."),
        try: {
          kind: "skill-sort",
          items: [
            { text: t("Your child tells you about the school day.", "Su hijo o hija les cuenta sobre el día en la escuela."), skill: "speaking" },
            { text: t("You read a recipe aloud while your child follows it.", "Ustedes leen una receta en voz alta y su hijo o hija la sigue."), skill: "listening" },
            { text: t("Your child reads a sign at the store.", "Su hijo o hija lee un letrero en la tienda."), skill: "reading" },
            { text: t("Your child writes the shopping list.", "Su hijo o hija escribe la lista de compras."), skill: "writing" },
          ],
          hints: [
            t("Who is making the words: the child or someone else?", "¿Quién produce las palabras: el niño o la niña, u otra persona?"),
            t("Are the words heard, said, seen or written?", "¿Las palabras se escuchan, se dicen, se ven o se escriben?"),
          ],
        },
      },
      { say: t("One activity can use all four: talk about a story, read it, then write one sentence about it.", "Una actividad puede usar las cuatro: hablen de un cuento, léanlo y luego escriban una oración sobre él.") },
    ],
  },
];

export const explainersFor = (site) => EXPLAINERS.filter((x) => x.site === site);
export const reviewStatus = "needs-review";
