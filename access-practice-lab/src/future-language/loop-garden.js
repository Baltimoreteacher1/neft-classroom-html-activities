// Garden mission for Kindergarten and Grade 1 on the listen-loop engine (loop-engine.js). Pepita needs sun for her seed:
// the child picks a picture clue, then the words for the spot and the way in, and the garden does what the words say.
// A second listener, Mateo, rolls in on wheels with a different need, and the child tries a more precise message.
// No typing and no microphone are needed; every choice is a picture with a word. Spanish is a draft and needs review
// by a native speaker.
// biome-ignore-all format: one line per text pair keeps the English and the Spanish side by side.

const t = (en, es) => ({ en, es });
const paid = (id) => [id, "==", 1];
const keep = ["decision", "==", "defend"];
const change = ["decision", "==", "revise"];
const sun = {
  any: [
    ["claim", "==", "c-sun"],
    {
      all: [
        ["claim", "==", "c-ramp"],
        ["first.claim", "==", "c-sun"],
      ],
    },
  ],
};

export const GARDEN = Object.freeze({
  schema: 1,
  id: "garden-directions",
  missionIds: ["wk-sunny-garden", "w1-school-garden"],
  revision: "1.0.0",
  minutes: 4,
  need: {
    pepita: t(
      "My sunflower seed needs the sun to grow. Where do I plant it? And how do my friends walk to it?",
      "Mi semilla de girasol necesita sol para crecer. ¿Dónde la planto? ¿Y cómo llegan mis amigos?",
    ),
    mateo: t(
      "I use a wheelchair. I want to water the sunflower too. My wheels cannot go up steps. Can I get there?",
      "Uso silla de ruedas. Yo también quiero regar el girasol. Mis ruedas no suben escalones. ¿Puedo llegar?",
    ),
  },
  scene: t(
    "Tell the garden where to plant the seed and how friends get there. The garden does what your words say.",
    "Dile al jardín dónde plantar la semilla y cómo llegan los amigos. El jardín hace lo que dicen tus palabras.",
  ),
  update: t(
    "Mateo is here, and he needs something different. Try a new message for Mateo.",
    "Llegó Mateo y necesita algo distinto. Prueba un mensaje nuevo para Mateo.",
  ),
  reflect: t(
    "Which picture helped you tell the garden what to do?",
    "¿Qué dibujo te ayudó a decirle al jardín qué hacer?",
  ),
  budget: {
    units: 1,
    unitValue: 0,
    levers: [
      {
        id: "grass",
        pic: "grass",
        label: t("Just grass", "Solo pasto"),
        detail: t("No path", "Sin camino"),
      },
      {
        id: "steps",
        pic: "steps",
        label: t("Steps", "Escalones"),
        detail: t("Three high steps", "Tres escalones altos"),
      },
      {
        id: "ramp",
        pic: "ramp",
        label: t("A ramp", "Una rampa"),
        detail: t("A smooth slope", "Una pendiente lisa"),
      },
    ],
  },
  derived: [{ id: "insun", when: sun }],
  features: [
    {
      id: "seed",
      label: t("The seed", "La semilla"),
      states: [
        {
          id: "sun",
          when: ["insun", "==", true],
          text: t("The seed is in the sun. It grows tall.", "La semilla está al sol. Crece alta."),
        },
        {
          id: "shade",
          when: ["claim", "!=", ""],
          text: t(
            "The seed is in the shade. It stays small.",
            "La semilla está en la sombra. Se queda chica.",
          ),
        },
        { id: "start", text: t("The seed is in its packet.", "La semilla está en su sobre.") },
      ],
    },
    {
      id: "way",
      label: t("The way in", "El camino"),
      states: [
        {
          id: "ramp",
          when: paid("ramp"),
          text: t("There is a smooth ramp.", "Hay una rampa lisa."),
        },
        {
          id: "steps",
          when: paid("steps"),
          text: t("There are three high steps.", "Hay tres escalones altos."),
        },
        { id: "start", text: t("There is only grass.", "Solo hay pasto.") },
      ],
    },
    {
      id: "friend",
      label: t("The visitor", "La visita"),
      states: [
        {
          id: "rolls",
          when: { all: [["listener", "==", "mateo"], paid("ramp")] },
          text: t(
            "Mateo rolls up the ramp to the garden.",
            "Mateo sube por la rampa hasta el jardín.",
          ),
        },
        {
          id: "stuck",
          when: ["listener", "==", "mateo"],
          text: t(
            "Mateo stops. His wheels cannot get to the garden.",
            "Mateo se detiene. Sus ruedas no pueden llegar al jardín.",
          ),
        },
        {
          id: "pepita",
          when: ["claim", "!=", ""],
          text: t(
            "Pepita plants the seed where you said.",
            "Pepita planta la semilla donde dijiste.",
          ),
        },
        {
          id: "start",
          text: t("Pepita is waiting for your words.", "Pepita espera tus palabras."),
        },
      ],
    },
  ],
  claims: [
    {
      id: "c-sun",
      pic: "sun",
      text: t("Plant it in the sun.", "Plántala al sol."),
      echo: t("You said: plant it in the sun.", "Dijiste: plántala al sol."),
    },
    {
      id: "c-shade",
      pic: "shade",
      text: t("Plant it in the shade.", "Plántala en la sombra."),
      echo: t("You said: plant it in the shade.", "Dijiste: plántala en la sombra."),
    },
    {
      id: "c-ramp",
      round: 2,
      pic: "ramp",
      funded: paid("ramp"),
      text: t("Make a ramp so wheels can roll in.", "Haz una rampa para que entren las ruedas."),
      echo: t("You said: make a ramp.", "Dijiste: haz una rampa."),
    },
  ],
  facts: [
    {
      id: "f-sun",
      pic: "sun",
      supports: ["c-sun"],
      text: t(
        "The sun shines on the corner by the fence.",
        "El sol brilla en la esquina junto a la cerca.",
      ),
    },
    {
      id: "f-shade",
      pic: "shade",
      supports: ["c-shade"],
      text: t(
        "A big tree makes shade by the shed.",
        "Un árbol grande da sombra junto a la caseta.",
      ),
    },
    {
      id: "f-bee",
      pic: "bee",
      supports: [],
      text: t("A butterfly sits on the fence.", "Una mariposa está en la cerca."),
    },
  ],
  newFacts: [
    {
      id: "n-wheels",
      pic: "wheels",
      supports: ["c-ramp"],
      text: t(
        "Wheels roll on a ramp. Wheels stop at steps.",
        "Las ruedas ruedan en una rampa. Se detienen en los escalones.",
      ),
    },
    {
      id: "n-grow",
      pic: "sun",
      supports: ["c-sun", "c-shade"],
      text: t("The sunflower grows tall in the sun.", "El girasol crece alto al sol."),
    },
    {
      id: "n-bee",
      pic: "bee",
      supports: [],
      text: t("A butterfly sits on the fence.", "Una mariposa está en la cerca."),
    },
  ],
  whys: [
    {
      id: "rv-roll",
      decision: "revise",
      when: paid("ramp"),
      text: t("So Mateo can roll in.", "Para que Mateo pueda entrar."),
    },
    {
      id: "rv-all",
      decision: "revise",
      when: paid("ramp"),
      text: t("So everyone can get there.", "Para que todos puedan llegar."),
    },
    {
      id: "df-sun",
      decision: "defend",
      when: sun,
      text: t("The seed needs the sun most.", "La semilla necesita sol más que nada."),
    },
    {
      id: "df-try",
      decision: "defend",
      when: ["claim", "!=", ""],
      text: t("I want to try it first.", "Quiero probarlo primero."),
    },
  ],
  listeners: [
    { id: "pepita", name: "Pepita", role: t("Garden helper", "Ayudante del jardín") },
    { id: "mateo", name: "Mateo", role: t("Garden friend", "Amigo del jardín") },
  ],
  secondListener: "mateo",
  holds: {
    fact: t(
      "That picture is true, but it does not show your words. Pick a picture that does.",
      "Ese dibujo es verdadero, pero no muestra tus palabras. Elige un dibujo que sí.",
    ),
    budget: t(
      "Your words say ramp, so pick the ramp for the way in.",
      "Tus palabras dicen rampa, así que elige la rampa para el camino.",
    ),
    why: t(
      "That reason does not go with your message. Pick another one.",
      "Esa razón no va con tu mensaje. Elige otra.",
    ),
    same: t(
      "This is the same message. Change one picture, or keep it and say why.",
      "Es el mismo mensaje. Cambia un dibujo o mantenlo y di por qué.",
    ),
    open: t(
      "You are keeping your message, so it stays the same.",
      "Mantienes tu mensaje, así que queda igual.",
    ),
  },
  branches: [
    {
      id: "g1-sun-ramp",
      round: 1,
      listener: "pepita",
      feature: "seed",
      when: { all: [["claim", "==", "c-sun"], paid("ramp")] },
      heard: t(
        "The seed is in the sun, and there is a ramp.",
        "La semilla está al sol y hay una rampa.",
      ),
      ask: t(
        "A new friend is coming. Is the way in good for him?",
        "Viene un amigo nuevo. ¿El camino sirve para él?",
      ),
      because: t("You picked the sun and a ramp.", "Elegiste el sol y una rampa."),
    },
    {
      id: "g1-sun-steps",
      round: 1,
      listener: "pepita",
      feature: "seed",
      when: { all: [["claim", "==", "c-sun"], paid("steps")] },
      heard: t(
        "The seed is in the sun, and there are steps.",
        "La semilla está al sol y hay escalones.",
      ),
      ask: t(
        "A friend with wheels is coming. Can he go up steps?",
        "Viene un amigo con ruedas. ¿Puede subir escalones?",
      ),
      because: t("You picked the sun and steps.", "Elegiste el sol y escalones."),
    },
    {
      id: "g1-sun-grass",
      round: 1,
      listener: "pepita",
      feature: "seed",
      when: ["claim", "==", "c-sun"],
      heard: t(
        "The seed is in the sun. There is only grass.",
        "La semilla está al sol. Solo hay pasto.",
      ),
      ask: t("How will my friends get to it?", "¿Cómo llegarán mis amigos?"),
      because: t("You picked the sun and no path.", "Elegiste el sol y ningún camino."),
    },
    {
      id: "g1-shade",
      round: 1,
      listener: "pepita",
      feature: "seed",
      when: ["claim", "==", "c-shade"],
      heard: t("The seed is in the shade.", "La semilla está en la sombra."),
      ask: t(
        "Will it grow tall here? What does a seed need?",
        "¿Crecerá alta aquí? ¿Qué necesita una semilla?",
      ),
      because: t(
        "You picked the shade, and the sunflower needs the sun.",
        "Elegiste la sombra y el girasol necesita sol.",
      ),
    },
    {
      id: "g2-kept-ramp",
      round: 2,
      listener: "mateo",
      feature: "friend",
      when: { all: [keep, paid("ramp")] },
      heard: t(
        "You kept your message. Mateo rolls up the ramp.",
        "Mantuviste tu mensaje. Mateo sube por la rampa.",
      ),
      ask: t("What did the ramp do for Mateo?", "¿Qué hizo la rampa por Mateo?"),
      because: t("Your first message already had a ramp.", "Tu primer mensaje ya tenía una rampa."),
    },
    {
      id: "g2-kept-blocked",
      round: 2,
      listener: "mateo",
      feature: "friend",
      when: keep,
      heard: t(
        "You kept your message. Mateo cannot get to the garden.",
        "Mantuviste tu mensaje. Mateo no puede llegar al jardín.",
      ),
      ask: t(
        "What could you add so Mateo can come?",
        "¿Qué podrías agregar para que Mateo pueda venir?",
      ),
      because: t(
        "Your message has no ramp, and Mateo needs one.",
        "Tu mensaje no tiene rampa y Mateo la necesita.",
      ),
    },
    {
      id: "g2-ramp",
      round: 2,
      listener: "mateo",
      feature: "friend",
      when: { all: [change, paid("ramp"), ["insun", "==", true]] },
      heard: t(
        "You added a ramp. Mateo rolls up to the sunny garden.",
        "Agregaste una rampa. Mateo sube hasta el jardín soleado.",
      ),
      ask: t(
        "Which picture told you what Mateo needs?",
        "¿Qué dibujo te dijo lo que necesita Mateo?",
      ),
      because: t(
        "A ramp was added, and the seed is still in the sun.",
        "Se agregó una rampa y la semilla sigue al sol.",
      ),
    },
    {
      id: "g2-ramp-shade",
      round: 2,
      listener: "mateo",
      feature: "seed",
      when: { all: [change, paid("ramp")] },
      heard: t(
        "You added a ramp. Mateo rolls in, but the seed is in the shade.",
        "Agregaste una rampa. Mateo entra, pero la semilla está en la sombra.",
      ),
      ask: t(
        "Where could the seed go so it gets sun?",
        "¿Dónde podría ir la semilla para tener sol?",
      ),
      because: t(
        "The ramp is there, and the seed is not in the sun.",
        "La rampa está, y la semilla no está al sol.",
      ),
    },
  ],
});
