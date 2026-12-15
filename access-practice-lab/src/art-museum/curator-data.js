// The Artwork You Can't See: authored evidence for each artwork. This is the pattern a teacher-supplied artwork will
// follow later (validateCuratorWork in curator-model.js checks it):
//   details  things in the picture, each with a neutral spatial description that carries the same evidence the picture
//            does (place, size, what covers what) without naming the answer;
//   pairs    for "x|y", how well each relation word fits "x is ___ y": clear, open (fair, but the listener could
//            picture it two ways) or no. `overlap` says one covers part of the other.
//   facts    documented facts, ideas people can disagree about, and what nobody can tell from the picture.
// Positions are percentages of the artwork. Spanish is a draft for native-speaker review.
const p = (en, es) => ({ en, es });
/** A noun phrase with the grammar the sentence builder needs: pl = plural, f = feminine in Spanish. */
const np = (en, es, pl = false, f = false) => ({ en, es, pl, f });
const rel = (behind, front, beside, above, below, overlap = false) => ({ behind, front, beside, above, below, overlap });
const C = "clear";
const O = "open";
const N = "no";

export const CURATOR_WORKS = Object.freeze({
  "hokusai-wave": {
    id: "hokusai-wave",
    image: "hokusai-wave",
    frame: p("The picture is wider than it is tall.", "La imagen es más ancha que alta."),
    questions: [
      p("What looks small beside the wave?", "¿Qué se ve pequeño al lado de la ola?"),
      p("What is behind the boats?", "¿Qué hay detrás de las barcas?"),
    ],
    details: [
      {
        id: "wave", np: np("the wave", "la ola", false, true), glyph: "wave", mass: 10, at: ["left", "middle"],
        pos: [33, 32], box: [0, 6, 62, 70], words: "wave|waves|water|sea|ola|olas|mar",
        say: p("A wall of dark blue water. It starts at the left edge and rises almost to the top of the picture. It fills more than half of the width. The top bends over to the right.", "Una pared de agua azul oscuro. Empieza en el borde izquierdo y sube casi hasta arriba. Ocupa más de la mitad del ancho. La parte de arriba se dobla hacia la derecha."),
        look: p("It curls over like a hook.", "Se dobla como un gancho."), lookShort: p("curls over like a hook", "se dobla como un gancho"),
      },
      {
        id: "mountain", np: np("the mountain", "la montaña", false, true), glyph: "mountain", mass: 2, at: ["middle", "right"],
        pos: [63.5, 69], box: [50, 55, 34, 26], words: "mountain|mountains|fuji|mount|volcano|montaña|monte|volcan",
        say: p("A cone shape with a white top. It sits low in the picture, a little to the right of the middle. It is about one eighth of the width of the picture. One end of a boat covers part of its lower edge.", "Una forma de cono con la punta blanca. Está en la parte baja, un poco a la derecha del centro. Mide como una octava parte del ancho de la imagen. La punta de una barca cubre parte de su borde de abajo."),
        look: p("It has snow on top.", "Tiene nieve en la punta."), lookShort: p("has snow on top", "tiene nieve en la punta"),
      },
      {
        id: "boats", np: np("the boats", "las barcas", true, true), glyph: "boats", mass: 5, at: ["left", "middle", "right"],
        pos: [52, 89], box: [38, 72, 48, 27], words: "boat|boats|ship|ships|barca|barcas|barco|barcos|bote",
        say: p("Three open boats, each about one third of the width of the picture. One is at the left, under the bend of the wave. One is at the bottom, near the middle. One is at the right, and its end crosses over the white-topped cone. Water hides parts of all three.", "Tres barcas abiertas, cada una como un tercio del ancho de la imagen. Una está a la izquierda, bajo la curva de la ola. Una está abajo, cerca del centro. Una está a la derecha y su punta pasa por encima del cono de punta blanca. El agua tapa partes de las tres."),
        look: p("They are long and thin, with ends that point up.", "Son largas y delgadas, con las puntas hacia arriba."), lookShort: p("are long and thin", "son largas y delgadas"),
      },
      {
        id: "people", np: np("the people", "las personas", true, true), glyph: "people", mass: 1, at: ["left", "middle", "right"],
        pos: [83, 62], box: [66, 50, 32, 30], words: "people|person|men|man|rowers|rower|fishermen|persona|personas|gente|remeros",
        say: p("Rows of small round heads along the boats. Each head is tiny, smaller than one hook of white water. The bodies bend forward, and the sides of the boats hide the lower half.", "Filas de cabezas redondas y pequeñas a lo largo de las barcas. Cada cabeza es diminuta, más pequeña que un gancho de agua blanca. Los cuerpos se inclinan hacia adelante y los lados de las barcas tapan la mitad de abajo."),
        look: p("They bend forward in a row.", "Se inclinan hacia adelante en fila."), lookShort: p("bend forward in a row", "se inclinan en fila"),
      },
      {
        id: "foam", np: np("the white foam", "la espuma blanca", false, true), glyph: "foam", mass: 4, at: ["middle", "left"],
        pos: [54, 34], box: [40, 14, 22, 33], words: "foam|spray|splash|claws|espuma",
        say: p("Many small white hooks along the edge of the tall water. They start near the top and reach right and down, toward the middle of the picture. Small white dots fall below them.", "Muchos ganchos blancos pequeños en el borde del agua alta. Empiezan cerca de arriba y van hacia la derecha y hacia abajo, hacia el centro. Debajo caen puntos blancos."),
        look: p("It ends in many small hooks.", "Termina en muchos ganchos pequeños."), lookShort: p("ends in small hooks", "termina en ganchos pequeños"),
      },
    ],
    pairs: {
      "mountain|boats": rel(C, N, O, O, N, true),
      "mountain|wave": rel(C, N, O, N, C),
      "mountain|people": rel(C, N, O, O, O),
      "mountain|foam": rel(C, N, O, N, C),
      "boats|wave": rel(O, O, O, N, C, true),
      "boats|people": rel(O, O, N, N, C, true),
      "boats|foam": rel(O, O, O, N, C),
      "wave|people": rel(O, O, O, C, N),
      "wave|foam": rel(O, O, N, N, C, true),
      "people|foam": rel(O, O, N, N, C),
    },
    facts: {
      known: [
        p("Katsushika Hokusai, an artist in Japan, designed this woodblock print in about 1831.", "Katsushika Hokusai, un artista de Japón, diseñó este grabado en madera hacia 1831."),
        p("It belongs to a set called Thirty-six Views of Mount Fuji. The mountain in this print is Mount Fuji.", "Es parte de una serie llamada Treinta y seis vistas del monte Fuji. La montaña de este grabado es el monte Fuji."),
      ],
      ideas: [
        p("Some people see claws in the foam. Other people see fingers or branches.", "Algunas personas ven garras en la espuma. Otras ven dedos o ramas."),
        p("Some people feel danger. Other people feel calm, because the mountain is still.", "Algunas personas sienten peligro. Otras sienten calma, porque la montaña está quieta."),
      ],
      unknown: [
        p("The print does not show what happens next to the people in the boats.", "El grabado no muestra qué les pasa después a las personas de las barcas."),
        p("The picture cannot tell us what Hokusai felt when he made it.", "La imagen no puede decirnos qué sintió Hokusai al hacerla."),
      ],
    },
    seconds: ["bruegel-hunters", "homer-whip", "monet-bridge", "velasco-valley", "vangogh-starry"],
  },

  "homer-whip": {
    id: "homer-whip",
    image: "homer-whip",
    frame: p("The picture is wider than it is tall.", "La imagen es más ancha que alta."),
    questions: [
      p("What is closest to us?", "¿Qué está más cerca de nosotros?"),
      p("What is behind the boys?", "¿Qué hay detrás de los niños?"),
    ],
    details: [
      {
        id: "boys", np: np("the boys", "los niños", true), glyph: "boys", mass: 8, at: ["left", "middle", "right"],
        pos: [46, 60], box: [8, 28, 92, 54], words: "boy|boys|kids|children|niño|niños",
        say: p("A line of boys across the middle of the picture, from the left side to the right edge. They are about half as tall as the picture. The boys in the line hold hands. At the left, one boy is on his hands and knees.", "Una fila de niños cruza el centro de la imagen, desde la izquierda hasta el borde derecho. Miden como la mitad de la altura de la imagen. Los niños de la fila se dan la mano. A la izquierda, un niño está a gatas."),
        look: p("They hold hands and run in a line.", "Se dan la mano y corren en fila."), lookShort: p("hold hands in a line", "se dan la mano en fila"),
      },
      {
        id: "school", np: np("the red building", "el edificio rojo"), glyph: "school", mass: 6, at: ["right", "middle"],
        pos: [75, 36], box: [48, 17, 36, 34], words: "school|schoolhouse|building|house|escuela|edificio|casa",
        say: p("A low red building with a gray roof. It is right of the middle, above the center line. It is about one third of the width of the picture. An arm and a hat of two boys cover parts of its lower wall.", "Un edificio rojo y bajo con techo gris. Está a la derecha del centro, en la mitad de arriba. Mide como un tercio del ancho de la imagen. El brazo y el sombrero de dos niños cubren partes de la pared de abajo."),
        look: p("It has one chimney and a dark door.", "Tiene una chimenea y una puerta oscura."), lookShort: p("has a chimney and a door", "tiene chimenea y puerta"),
      },
      {
        id: "trees", np: np("the trees", "los árboles", true), glyph: "trees", mass: 7, at: ["left", "middle", "right"],
        pos: [90, 24], box: [66, 10, 34, 42], words: "tree|trees|forest|woods|arbol|arboles|bosque",
        say: p("A dark green band across the picture. It is thin at the left and tall at the right. The roof of the red building covers part of it.", "Una franja verde oscuro que cruza la imagen. Es delgada a la izquierda y alta a la derecha. El techo del edificio rojo cubre parte de ella."),
        look: p("They make a thick, dark row.", "Forman una fila espesa y oscura."), lookShort: p("make a thick, dark row", "forman una fila espesa"),
      },
      {
        id: "flowers", np: np("the flowers", "las flores", true, true), glyph: "flowers", mass: 2, at: ["left", "middle"],
        pos: [24, 88], box: [0, 70, 46, 30], words: "flower|flowers|flor|flores",
        say: p("Small spots of white, yellow and orange on thin stems. They are along the bottom edge, mostly at the left. Nothing covers them.", "Puntos pequeños blancos, amarillos y naranjas en tallos delgados. Están en el borde de abajo, sobre todo a la izquierda. Nada los cubre."),
        look: p("They are small, on thin stems.", "Son pequeñas, con tallos delgados."), lookShort: p("are small, on thin stems", "son pequeñas, con tallos delgados"),
      },
    ],
    pairs: {
      "boys|school": rel(N, C, O, N, O, true),
      "boys|trees": rel(N, C, N, N, O, true),
      "boys|flowers": rel(C, N, O, O, N),
      "school|trees": rel(N, C, O, N, O, true),
      "school|flowers": rel(C, N, N, O, N),
      "trees|flowers": rel(C, N, N, O, N),
    },
    facts: {
      known: [p("Winslow Homer painted this with oil paint on canvas in 1872, in the United States.", "Winslow Homer pintó esta obra con óleo sobre lienzo en 1872, en Estados Unidos.")],
      ideas: [p("Some people see a happy game. Other people notice the boy on the ground and worry.", "Algunas personas ven un juego alegre. Otras se fijan en el niño del suelo y se preocupan.")],
      unknown: [p("The painting does not tell us the names of the boys.", "La pintura no nos dice los nombres de los niños.")],
    },
    seconds: [],
  },

  "k-farm": {
    id: "k-farm",
    frame: p("The picture is wider than it is tall.", "La imagen es más ancha que alta."),
    questions: [p("What is beside the barn?", "¿Qué hay al lado del granero?"), p("What is above the cow?", "¿Qué hay arriba de la vaca?")],
    details: [
      {
        id: "barn", np: np("the barn", "el granero"), glyph: "barn", mass: 8, at: ["left"],
        pos: [29, 50], box: [8, 26, 42, 46], words: "barn|house|granero|casa",
        say: p("A red building. It is on the left. It has a pointed roof.", "Un edificio rojo. Está a la izquierda. Tiene un techo con punta."),
        look: p("It has a big white door.", "Tiene una puerta blanca grande."), lookShort: p("has a big door", "tiene una puerta grande"),
      },
      {
        id: "cow", np: np("the cow", "la vaca", false, true), glyph: "cow", mass: 4, at: ["right", "middle"],
        pos: [67, 67], box: [52, 54, 32, 28], words: "cow|animal|vaca",
        say: p("An animal with four legs. It stands on the grass, on the right. There is grass between it and the red building.", "Un animal de cuatro patas. Está sobre el pasto, a la derecha. Hay pasto entre el animal y el edificio rojo."),
        look: p("It has black spots.", "Tiene manchas negras."), lookShort: p("has black spots", "tiene manchas negras"),
      },
      {
        id: "sun", np: np("the sun", "el sol"), glyph: "sun", mass: 3.5, at: ["right"],
        pos: [82, 20], box: [66, 0, 34, 40], words: "sun|sol",
        say: p("A yellow circle. It is high in the sky, on the right.", "Un círculo amarillo. Está alto en el cielo, a la derecha."),
        look: p("It has lines all around it.", "Tiene rayos alrededor."), lookShort: p("has lines around it", "tiene rayos alrededor"),
      },
      {
        id: "flowers", np: np("the flowers", "las flores", true, true), glyph: "flowers", mass: 1, at: ["left", "middle", "right"],
        pos: [48, 89], box: [20, 80, 60, 20], words: "flower|flowers|flor|flores",
        say: p("Ten small circles on green lines. They go all the way across the bottom.", "Diez círculos pequeños en líneas verdes. Cruzan toda la parte de abajo."),
        look: p("They stand in a long row.", "Están en una fila larga."), lookShort: p("stand in a long row", "están en una fila larga"),
      },
    ],
    pairs: {
      "barn|cow": rel(O, N, C, O, N),
      "barn|sun": rel(N, O, O, N, C),
      "barn|flowers": rel(C, N, N, C, N),
      "cow|sun": rel(N, O, N, N, C),
      "cow|flowers": rel(C, N, N, C, N),
      "sun|flowers": rel(O, N, N, C, N),
    },
    facts: {
      known: [p("This picture was drawn for this museum.", "Esta imagen se dibujó para este museo.")],
      ideas: [p("Is it a hot day? What do you think?", "¿Es un día caluroso? ¿Qué piensas?")],
      unknown: [p("The picture does not tell us the cow's name.", "La imagen no nos dice el nombre de la vaca.")],
    },
    seconds: ["g1-garden", "k-mosaic", "k-collage"],
  },

  "g1-winter": {
    id: "g1-winter",
    frame: p("The picture is wider than it is tall.", "La imagen es más ancha que alta."),
    questions: [p("What is below the houses?", "¿Qué hay debajo de las casas?"), p("What is above the houses?", "¿Qué hay arriba de las casas?")],
    details: [
      {
        id: "houses", np: np("the houses", "las casas", true, true), glyph: "houses", mass: 8, at: ["left", "middle", "right"],
        pos: [46, 46], box: [12, 28, 84, 32], words: "house|houses|home|casa|casas",
        say: p("Four small buildings with white roofs. They stand in a row across the middle.", "Cuatro edificios pequeños con techos blancos. Están en fila en el medio."),
        look: p("They have snow on the roofs.", "Tienen nieve en los techos."), lookShort: p("have snow on the roofs", "tienen nieve en los techos"),
      },
      {
        id: "moon", np: np("the moon", "la luna", false, true), glyph: "moon", mass: 4, at: ["left"],
        pos: [17, 18], box: [4, 4, 34, 30], words: "moon|luna",
        say: p("A pale circle. It is high in the dark sky, on the left.", "Un círculo pálido. Está alto en el cielo oscuro, a la izquierda."),
        look: p("It is round and full.", "Es redonda y llena."), lookShort: p("is round and full", "es redonda y llena"),
      },
      {
        id: "children", np: np("the children", "los niños", true), glyph: "skaters", mass: 3, at: ["middle", "left", "right"],
        pos: [52, 74], box: [30, 62, 42, 26], words: "child|children|kids|skaters|people|niño|niños",
        say: p("Three small people on a blue oval. The blue oval is at the bottom, in the middle.", "Tres personas pequeñas en un óvalo azul. El óvalo azul está abajo, en el centro."),
        look: p("They skate with their legs apart.", "Patinan con las piernas abiertas."), lookShort: p("skate with legs apart", "patinan con piernas abiertas"),
      },
      {
        id: "smoke", np: np("the smoke", "el humo"), glyph: "smoke", mass: 2, at: ["left", "middle", "right"],
        pos: [76, 26], box: [64, 18, 34, 24], words: "smoke|humo",
        say: p("Gray circles over each white roof. They go up into the dark sky.", "Círculos grises sobre cada techo blanco. Suben al cielo oscuro."),
        look: p("It goes up in round puffs.", "Sube en bolitas redondas."), lookShort: p("goes up in puffs", "sube en bolitas"),
      },
    ],
    pairs: {
      "houses|moon": rel(N, O, O, N, C),
      "houses|children": rel(C, N, N, C, N),
      "houses|smoke": rel(N, O, N, N, C),
      "moon|children": rel(O, N, N, C, N),
      "moon|smoke": rel(O, N, C, O, N),
      "children|smoke": rel(N, O, N, N, C),
    },
    facts: {
      known: [p("This picture was drawn for this museum.", "Esta imagen se dibujó para este museo.")],
      ideas: [p("Is it a quiet night or a noisy night? What do you think?", "¿Es una noche tranquila o ruidosa? ¿Qué piensas?")],
      unknown: [p("The picture does not tell us who lives in the houses.", "La imagen no nos dice quién vive en las casas.")],
    },
    seconds: [],
  },
});

/** Second works for the two-work exhibit: neutral evidence lines a learner can use. `both` is for K and Grade 1. */
export const SECONDS = Object.freeze({
  "bruegel-hunters": { image: true, evidence: [p("Hunters and dogs walk on a snowy hill. They look big and close.", "Cazadores y perros caminan por una colina nevada. Se ven grandes y cerca."), p("Far below, tiny people skate on frozen ponds.", "Muy abajo, personas diminutas patinan en estanques helados.")] },
  "homer-whip": { image: true, evidence: [p("A line of boys holds hands and runs across a field.", "Una fila de niños se da la mano y corre por un campo."), p("A red building stands behind them.", "Detrás de ellos hay un edificio rojo.")] },
  "monet-bridge": { image: true, evidence: [p("A curved bridge crosses above a quiet pond.", "Un puente curvo cruza por encima de un estanque tranquilo."), p("Flat leaves and small flowers cover the water.", "Hojas planas y flores pequeñas cubren el agua.")] },
  "velasco-valley": { image: true, evidence: [p("Dry hills and green bushes are close to us.", "Cerca de nosotros hay colinas secas y arbustos verdes."), p("Small mountains with snow are far away, near the sky.", "A lo lejos, cerca del cielo, hay montañas pequeñas con nieve.")] },
  "vangogh-starry": { image: true, evidence: [p("The sky is full of lines that curl and turn.", "El cielo está lleno de líneas que se enroscan y giran."), p("A small village sits below the big sky.", "Un pueblo pequeño está debajo del cielo enorme.")] },
  "g1-garden": { evidence: [p("Flowers grow around blue water.", "Hay flores alrededor del agua azul.")], both: [{ id: "flowers", ...p("flowers", "flores") }, { id: "grass", ...p("something green", "algo verde") }] },
  "k-mosaic": { evidence: [p("A green turtle is in blue water.", "Una tortuga verde está en agua azul.")], both: [{ id: "animal", ...p("an animal", "un animal") }, { id: "green", ...p("something green", "algo verde") }] },
  "k-collage": { evidence: [p("A red star is inside a white circle.", "Una estrella roja está dentro de un círculo blanco.")], both: [{ id: "circle", ...p("a circle", "un círculo") }, { id: "red", ...p("something red", "algo rojo") }] },
});

/** Who the Grades 6-8 label is for. The tip is the visitor's own advice; every choice is a fair one. */
export const AUDIENCES = Object.freeze([
  { id: "listener", ...p("A visitor who listens to the label", "Una persona que escucha la etiqueta"), tip: p("Start with the biggest thing. Then move in one direction, so I can follow you.", "Empieza con lo más grande. Luego avanza en una sola dirección para que pueda seguirte.") },
  { id: "family", ...p("A family with young children", "Una familia con niños pequeños"), tip: p("Use short sentences. Say one thing at a time, and leave them a question.", "Usa oraciones cortas. Di una cosa a la vez y déjales una pregunta.") },
  { id: "sailor", ...p("A visitor who works on the water", "Una persona que trabaja en el agua"), tip: p("Name the parts exactly. Tell them which way each thing leans or points.", "Nombra las partes con exactitud. Di hacia dónde se inclina o apunta cada cosa.") },
]);
