// Inequality Invasion — every word the student reads, English and Spanish (tú register).

export const STRINGS = {
  en: {
    stream: "Side stream",
    mission: "THE GARDEN WANTS",
    release: "Release",
    garden: "Lantern garden",
    atMost: "Glimmers carrying at most {k}",
    moreThan: "Glimmers carrying more than {k}",
    atLeast: "Glimmers carrying at least {k}",
    between: "Glimmers carrying from {lo} to {hi}, both included",
    lanterns: "Glimmers that can light more than 2 whole lanterns and fewer than 8",
    solveMission: "Glimmers whose number x makes {p} true",
    // objectives
    objSet: "{m}: only those may reach the garden. Set the gate, then release the wave.",
    objSolve: "The gate dial only takes x and one number. Solve {p} first, then set the gate.",
    objBetween: "{m}. Two gates in a row: a glimmer must pass BOTH.",
    objRunning: "Watch the glimmers at the gate.",
    objNext: "The garden is lit. On to the next gate.",
    objExit: "Every garden is lit. Head for the exit.",
    // use prompts
    useGate: "Gate {n}",
    useLever: "Release lever",
    whatNext: "the next gate",
    // consoles
    gateTitle: "Gate {n}",
    gateNote: "A glimmer passes this gate when its number x makes the rule true.",
    gateSym: "Symbol",
    gateK: "Number",
    gateSet: "Set the rule",
    leverTitle: "Release the wave",
    leverNote: "Your gates: {rules}. The wave carries {wave}.",
    leverGo: "Release",
    predict: "Before you release: will the glimmer carrying {v} reach the garden?",
    yes: "Yes",
    no: "No",
    less: "One fewer",
    more: "One more",
    // outcomes
    sorted: "Every glimmer went the right way. The garden lights up.",
    missorted: "Not every glimmer is where it belongs. You set {rules}. Test the edge: which numbers right at it, and right beside it, belong?",
    missortedStep:
      "Not every glimmer is where it belongs. You set {rules}. Check the glimmer carrying {v}: does it make the garden's words true? Does it pass your gates?",
    // story
    hello:
      "Lantern Valley. The glimmers are gentle; your gates only guide them. Some carry decimals. Set a rule, then release the wave.",
    helloSolve:
      "These gardens describe their glimmers with a longer inequality. The gate needs x on its own.",
    helloBetween: "Some gardens want a range. One gate cannot hold a range: you have two.",
    boundary:
      "Look at the glimmer carrying exactly the boundary number. Does your rule include it?",
    // reasoning
    explainBoundary: "Why did the glimmer carrying the boundary number matter?",
    frameB1: "The rule includes",
    frameB2: "An open circle means",
    explainSolve: "How did you turn the garden's inequality into the gate's rule?",
    frameS1: "First I",
    frameS2: "Then x",
  },
  es: {
    stream: "Arroyo lateral",
    mission: "EL JARDÍN QUIERE",
    release: "Soltar",
    garden: "Jardín de faroles",
    atMost: "Destellos que llevan como máximo {k}",
    moreThan: "Destellos que llevan más de {k}",
    atLeast: "Destellos que llevan como mínimo {k}",
    between: "Destellos que llevan de {lo} a {hi}, los dos incluidos",
    lanterns: "Destellos que pueden encender más de 2 faroles enteros y menos de 8",
    solveMission: "Destellos cuyo número x hace verdadera {p}",
    objSet:
      "{m}: solo esos pueden llegar al jardín. Ajusta la puerta y luego suelta la ola.",
    objSolve:
      "La perilla de la puerta solo acepta x y un número. Primero resuelve {p} y luego ajusta la puerta.",
    objBetween: "{m}. Dos puertas seguidas: un destello debe pasar LAS DOS.",
    objRunning: "Mira los destellos en la puerta.",
    objNext: "El jardín está encendido. Sigue a la próxima puerta.",
    objExit: "Todos los jardines están encendidos. Ve a la salida.",
    useGate: "Puerta {n}",
    useLever: "Palanca para soltar",
    whatNext: "la próxima puerta",
    gateTitle: "Puerta {n}",
    gateNote: "Un destello pasa esta puerta cuando su número x hace verdadera la regla.",
    gateSym: "Símbolo",
    gateK: "Número",
    gateSet: "Poner la regla",
    leverTitle: "Soltar la ola",
    leverNote: "Tus puertas: {rules}. La ola lleva {wave}.",
    leverGo: "Soltar",
    predict: "Antes de soltar: ¿llegará al jardín el destello que lleva {v}?",
    yes: "Sí",
    no: "No",
    less: "Uno menos",
    more: "Uno más",
    sorted: "Todos los destellos fueron por el camino correcto. El jardín se ilumina.",
    missorted: "No todos los destellos están donde deben. Pusiste {rules}. Prueba el límite: ¿qué números justo en él, y justo a su lado, deben entrar?",
    missortedStep:
      "No todos los destellos están donde deben. Pusiste {rules}. Revisa el destello que lleva {v}: ¿cumple lo que pide el jardín? ¿Pasa tus puertas?",
    hello:
      "El Valle de los Faroles. Los destellos son tranquilos; tus puertas solo los guían. Algunos llevan decimales. Pon una regla y suelta la ola.",
    helloSolve:
      "Estos jardines describen sus destellos con una desigualdad más larga. La puerta necesita x sola.",
    helloBetween:
      "Algunos jardines quieren un intervalo. Una sola puerta no puede marcar un intervalo: tienes dos.",
    boundary: "Mira el destello que lleva justo el número del límite. ¿Tu regla lo incluye?",
    explainBoundary: "¿Por qué importó el destello que llevaba el número del límite?",
    frameB1: "La regla incluye",
    frameB2: "Un círculo abierto significa",
    explainSolve: "¿Cómo convertiste la desigualdad del jardín en la regla de la puerta?",
    frameS1: "Primero",
    frameS2: "Después x",
  },
};
