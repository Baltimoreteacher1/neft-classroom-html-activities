// A short, adult-readable version of the Calder Bay investigation for K–3.
// It keeps evidence, a choice, and a spoken or typed explanation in the shared simulation engine.
export const EARLY_ID = "city-that-stopped-talking-early";
const pair = (en, es) => [en, es];

export function buildEarly(band) {
  const kindergarten = band === "K";
  const secondThird = band === "2-3";
  const say = kindergarten
    ? pair("Tell a grown-up what the notes show. Say at least two words, or ask them to type your words.", "Dile a un adulto qué muestran las notas. Di por lo menos dos palabras o pídele que escriba tus palabras.")
    : secondThird
      ? pair("Explain your choice using a clue from the square. Say or type at least five words.", "Explica tu elección con una pista de la plaza. Di o escribe por lo menos cinco palabras.")
      : pair("Tell what happened and name one clue. Say or type at least three words.", "Cuenta qué pasó y nombra una pista. Di o escribe por lo menos tres palabras.");
  return {
    schema: "lp-sim/1",
    id: `${EARLY_ID}-${band.toLowerCase()}`,
    version: 1,
    band: "all",
    subject: "science and society",
    title: pair("The City That Stopped Talking", "La ciudad que dejó de hablar"),
    summary: pair("Messages are not reaching people in Calder Bay. Look for clues, choose how to help, and explain your idea.", "Los mensajes no llegan a la gente de Calder Bay. Busca pistas, elige cómo ayudar y explica tu idea."),
    keyUses: ["Inform", "Explain"],
    standards: ["ELD-SI.K-3.Inform"],
    objective: "explain-with-evidence",
    objectives: {
      language: pair("I can tell what I noticed and use a clue to explain my choice.", "Puedo contar lo que observé y usar una pista para explicar mi elección."),
      content: pair("I can use a city announcement and neighbors' notes to choose how to share news.", "Puedo usar un anuncio de la ciudad y las notas de los vecinos para elegir cómo compartir noticias."),
    },
    vocabulary: [
      { term: "clue", meaning: pair("something you notice that helps you understand", "algo que observas y que te ayuda a entender") },
      { term: "message", meaning: pair("words sent to another person", "palabras enviadas a otra persona") },
    ],
    acts: [
      { id: "look", title: pair("Look", "Observa"), goal: kindergarten ? pair("With a grown-up, look at the loudspeaker and the public board.", "Con un adulto, mira el altavoz y el tablero público.") : pair("Look at the loudspeaker and the public board.", "Mira el altavoz y el tablero público."), done: { all: [{ has: "announcement" }, { has: "board" }] } },
      { id: "choose", title: pair("Choose", "Elige"), goal: pair("Choose a way for neighbors to share news. Mark a clue.", "Elige cómo compartir noticias entre vecinos. Marca una pista."), done: { done: "help-city" } },
      { id: "tell", title: pair("Tell why", "Di por qué"), goal: say, done: { done: "tell-why" } },
    ],
    start: "square",
    map: [{ scene: "square", x: 50, y: 50 }],
    scenes: [{
      id: "square",
      art: "square",
      title: pair("City Square", "Plaza de la Ciudad"),
      description: pair("The city loudspeaker says phone messages are not arriving. Neighbors put notes on the board.", "El altavoz de la ciudad dice que los mensajes de teléfono no llegan. Los vecinos ponen notas en el tablero."),
      hotspots: [
        { id: "announcement", x: 14, y: 30, label: pair("Loudspeaker: read the announcement", "Altavoz: lee el anuncio"), opens: { evidence: "announcement" } },
        { id: "board", x: 48, y: 43, label: pair("Board: read the notes", "Tablero: lee las notas"), opens: { evidence: "board" } },
        { id: "guide", x: 28, y: 74, label: pair("Ask Imani what happened", "Pregunta a Imani qué pasó"), opens: { character: "guide" } },
        { id: "choice", x: 76, y: 54, label: pair("Choose how to help", "Elige cómo ayudar"), opens: { task: "help-city" } },
        { id: "tell", x: 70, y: 78, label: pair("Tell why you chose it", "Di por qué lo elegiste"), opens: { task: "tell-why" } },
      ],
    }],
    characters: [{
      id: "guide",
      name: "Imani Okafor",
      scene: "square",
      role: pair("City helper", "Ayudante de la ciudad"),
      style: pair("Calm and clear.", "Tranquila y clara."),
      greeting: pair("Can you help our neighbors share news?", "¿Puedes ayudar a nuestros vecinos a compartir noticias?"),
      fallback: pair("Look at the loudspeaker and the notes. What do you notice?", "Mira el altavoz y las notas. ¿Qué observas?"),
      topics: [{
        id: "what-happened",
        ask: pair("What happened?", "¿Qué pasó?"),
        keywords: ["what", "happened", "message", "que", "paso", "mensaje"],
        answer: pair("The city says phone messages are not arriving. People can still talk face to face.", "La ciudad dice que los mensajes de teléfono no llegan. La gente todavía puede hablar cara a cara."),
      }],
    }],
    evidence: [
      { id: "announcement", kind: "object", title: pair("City loudspeaker announcement", "Anuncio por el altavoz de la ciudad"), body: pair("The city says phone messages are sent, but neighbors are not getting them.", "La ciudad dice que los mensajes de teléfono se envían, pero los vecinos no los reciben."), supports: ["delivery"], strength: "strong" },
      { id: "board", kind: "document", title: pair("Notes from neighbors", "Notas de los vecinos"), body: pair("Neighbors wrote notes on the board because their messages did not arrive.", "Los vecinos escribieron notas en el tablero porque sus mensajes no llegaron."), supports: ["delivery"], strength: "strong" },
    ],
    explanations: [{ id: "delivery", label: pair("Messages were sent but did not arrive.", "Los mensajes se enviaron pero no llegaron.") }],
    tasks: [
      {
        id: "help-city", type: "decide", scene: "square", keyUse: "Inform", domain: "Reading",
        requires: { all: [{ has: "announcement" }, { has: "board" }] },
        prompt: pair("How can neighbors share news while messages are not arriving? Choose one idea and mark a clue.", "¿Cómo pueden los vecinos compartir noticias mientras no llegan los mensajes? Elige una idea y marca una pista."),
        options: [
          { id: "use-board", label: pair("Put a note on the public board and talk in person.", "Poner una nota en el tablero público y hablar en persona."), explanation: "delivery" },
          { id: "wait-phone", label: pair("Keep sending phone messages and wait for a reply.", "Seguir enviando mensajes de teléfono y esperar una respuesta."), explanation: "delivery" },
        ],
      },
      {
        id: "tell-why", type: "speak", scene: "square", keyUse: "Explain", domain: "Speaking",
        requires: { done: "help-city" }, minWords: kindergarten ? 2 : secondThird ? 5 : 3,
        prompt: say,
        frames: [pair("I chose ___ because ___.", "Elegí ___ porque ___."), pair("The clue is ___.", "La pista es ___.")],
        bank: ["message", "loudspeaker", "board", "neighbor", "clue"],
      },
    ],
    outcomes: [
      { id: "neighbors-share", when: { chose: ["help-city", "use-board"] }, title: pair("News reaches the neighbors", "Las noticias llegan a los vecinos"), text: pair("People put notes on the board and check on neighbors in person. The city keeps sharing news while the phone system is fixed.", "La gente pone notas en el tablero y visita a los vecinos en persona. La ciudad sigue compartiendo noticias mientras reparan el sistema de teléfonos.") },
      { id: "try-again", title: pair("The neighbors are still waiting", "Los vecinos siguen esperando"), text: pair("The announcement says messages still are not arriving. People can try the public board and talk face to face.", "El anuncio dice que los mensajes todavía no llegan. La gente puede usar el tablero público y hablar cara a cara.") },
    ],
  };
}
