// Words for the Idea Architect panel, in English and Spanish (usted, like Language Lens). Inline rather than in the
// page dictionary so the same panel works on the Language Page practice sets and inside the Practice Lab.
// Every line describes the draft; none scores it. {n} {m} are counts, {q} is the student's own words.

export const ARCH_TEXT = {
  eyebrow: { en: "Idea Architect", es: "Arquitecto de ideas" },
  lede: {
    en: "Every sentence you write becomes part of the build. See-through parts are places you could add more. It changes as you write. No score.",
    es: "Cada oración que escribe se convierte en parte de la construcción. Las partes transparentes son lugares donde podría agregar más. Cambia mientras escribe. Sin nota.",
  },
  "title.bridge": {
    en: "Your argument, built as a bridge",
    es: "Su argumento, construido como un puente",
  },
  "title.tower": {
    en: "Your information, built as a tower",
    es: "Su información, construida como una torre",
  },
  "title.gears": {
    en: "Your explanation, built as a machine",
    es: "Su explicación, construida como una máquina",
  },
  "title.trail": {
    en: "Your story, built as a trail",
    es: "Su historia, construida como un sendero",
  },
  empty: {
    en: "Start writing in the box above. Your first sentence starts the build.",
    es: "Empiece a escribir en el cuadro de arriba. Su primera oración empieza la construcción.",
  },
  open3d: { en: "Build it in 3D", es: "Construirlo en 3D" },
  hide3d: { en: "Hide the 3D view", es: "Ocultar la vista 3D" },
  loading: { en: "Building the 3D view…", es: "Preparando la vista 3D…" },
  no3d: {
    en: "This device cannot show the 3D view. The list below shows every part of your build.",
    es: "Este dispositivo no puede mostrar la vista 3D. La lista de abajo muestra cada parte de su construcción.",
  },
  lowdata: {
    en: "Low-data mode is on, so the 3D view waits for you. It downloads about 300 KB once.",
    es: "El modo de pocos datos está activado, así que la vista 3D espera. Descarga unos 300 KB una vez.",
  },
  keys: {
    en: "Drag, or use the arrow keys, to turn it. + and − zoom. Home resets.",
    es: "Arrastre, o use las flechas, para girarlo. + y − acercan. Inicio lo restablece.",
  },
  tour: { en: "Tour my build", es: "Recorrer mi construcción" },
  tourNext: { en: "Next part", es: "Siguiente parte" },
  tourStop: { en: "End the tour", es: "Terminar el recorrido" },
  tourRead: { en: "Read each part aloud", es: "Leer cada parte en voz alta" },
  tourEmpty: {
    en: "Write a sentence first, then take the tour.",
    es: "Primero escriba una oración y luego haga el recorrido.",
  },
  tourDone: {
    en: "That is your whole build. Does each part help your writing do its job?",
    es: "Esa es toda su construcción. ¿Cada parte ayuda a que su escritura cumpla su propósito?",
  },
  tourStep: { en: "Part {n} of {m}", es: "Parte {n} de {m}" },
  reset: { en: "Reset the view", es: "Restablecer la vista" },
  blueprint: { en: "Blueprint: what your writing has", es: "Plano: lo que tiene su escritura" },
  since: { en: "Since your last change:", es: "Desde su último cambio:" },
  picked: { en: "You picked sentence {n}:", es: "Eligió la oración {n}:" },
  label3d: {
    en: "3D model of your writing as a {layout}. The blueprint list below describes every part.",
    es: "Modelo 3D de su escritura como {layout}. La lista del plano de abajo describe cada parte.",
  },
  "layout.bridge": { en: "bridge", es: "puente" },
  "layout.tower": { en: "tower", es: "torre" },
  "layout.gears": { en: "machine", es: "máquina" },
  "layout.trail": { en: "trail", es: "sendero" },

  /* ---------- blueprint lines: part.<layout>.<id>.<state> ---------- */
  "bridge.claim.built": { en: "Claim tower: “{q}”", es: "Torre de la opinión: «{q}»" },
  "bridge.claim.ghost": {
    en: "Claim tower: not yet. It stands when you say what you think: I think ___ / We should ___.",
    es: "Torre de la opinión: todavía no. Se levanta cuando dice lo que piensa: I think ___ / We should ___.",
  },
  "bridge.pillars.built": {
    en: "{n} pillars hold up the bridge: sentences with a reason or an example.",
    es: "{n} pilares sostienen el puente: oraciones con una razón o un ejemplo.",
  },
  "bridge.pillars.ghost": {
    en: "Pillars: not yet. A sentence with because, so or for example becomes a pillar.",
    es: "Pilares: todavía no. Una oración con because, so o for example se convierte en un pilar.",
  },
  "bridge.stones.built": {
    en: "{n} of them are stone: they use a number or data.",
    es: "{n} de ellos son de piedra: usan un número o datos.",
  },
  "bridge.stones.ghost": {
    en: "Stone pillars: not yet. A number from the task makes a pillar of stone.",
    es: "Pilares de piedra: todavía no. Un número de la tarea convierte un pilar en piedra.",
  },
  "bridge.planks.built": {
    en: "{n} planks sag a little: they tell more, but do not say why.",
    es: "{n} tablas se hunden un poco: dicen más, pero no dicen por qué.",
  },
  "bridge.wind.built": {
    en: "The other side: you name it and answer it ({n}). The amber cable holds the bridge steady.",
    es: "El otro lado: lo nombra y lo responde ({n}). El cable ámbar mantiene firme el puente.",
  },
  "bridge.wind.open": {
    en: "The other side: you name it, but no sentence answers it yet. Try However, ___.",
    es: "El otro lado: lo nombra, pero ninguna oración lo responde todavía. Pruebe However, ___.",
  },
  "bridge.wind.ghost": {
    en: "The other side: not yet. Strong arguments name it and answer it: Some people think ___. However, ___.",
    es: "El otro lado: todavía no. Los argumentos fuertes lo nombran y lo responden: Some people think ___. However, ___.",
  },
  "bridge.close.built": { en: "Closing tower: “{q}”", es: "Torre del cierre: «{q}»" },
  "bridge.close.ghost": {
    en: "Closing tower: not yet. It stands when you end with For these reasons, ___.",
    es: "Torre del cierre: todavía no. Se levanta cuando termina con For these reasons, ___.",
  },

  "tower.base.built": { en: "Foundation (your topic): “{q}”", es: "Base (su tema): «{q}»" },
  "tower.base.ghost": {
    en: "Foundation: your first sentence names the topic.",
    es: "Base: su primera oración nombra el tema.",
  },
  "tower.floors.built": {
    en: "{n} floors of details. Amber windows are words from this task.",
    es: "{n} pisos de detalles. Las ventanas ámbar son palabras de esta tarea.",
  },
  "tower.floors.ghost": {
    en: "Floors: not yet. Each sentence with a detail adds a floor.",
    es: "Pisos: todavía no. Cada oración con un detalle agrega un piso.",
  },
  "tower.balconies.built": {
    en: "{n} balconies: examples (for example, such as).",
    es: "{n} balcones: ejemplos (for example, such as).",
  },
  "tower.roof.built": { en: "Roof (your closing): “{q}”", es: "Techo (su cierre): «{q}»" },
  "tower.roof.ghost": {
    en: "Roof: not yet. A last sentence that sums up the topic puts the roof on.",
    es: "Techo: todavía no. Una última oración que resume el tema pone el techo.",
  },

  "gears.gears.built": {
    en: "{n} gears, one for each sentence.",
    es: "{n} engranajes, uno por cada oración.",
  },
  "gears.gears.ghost": {
    en: "Gears: your first sentence makes the first gear.",
    es: "Engranajes: su primera oración hace el primer engranaje.",
  },
  "gears.links.built": {
    en: "Every gear is linked by a word like because, so or then, so the whole machine turns.",
    es: "Cada engranaje está unido por una palabra como because, so o then, así que toda la máquina gira.",
  },
  "gears.links.open": {
    en: "{n} of {m} gears are linked by words like because, so or then. A gear with no link stands still.",
    es: "{n} de {m} engranajes están unidos por palabras como because, so o then. Un engranaje sin unión no se mueve.",
  },
  "gears.links.ghost": {
    en: "Links: not yet. Join a step to the one before it with because, so or then, and the gears turn.",
    es: "Uniones: todavía no. Una un paso con el anterior usando because, so o then, y los engranajes giran.",
  },
  "gears.steps.built": {
    en: "{n} gears show the order (first, next, then…).",
    es: "{n} engranajes muestran el orden (first, next, then…).",
  },
  "gears.lamp.built": {
    en: "The lamp is lit: your explanation links its steps.",
    es: "La lámpara está encendida: su explicación une sus pasos.",
  },
  "gears.lamp.open": {
    en: "The lamp glows a little. Link more steps to light it.",
    es: "La lámpara brilla un poco. Una más pasos para encenderla.",
  },
  "gears.lamp.ghost": {
    en: "The lamp is off until your steps are linked.",
    es: "La lámpara está apagada hasta que sus pasos estén unidos.",
  },

  "trail.stones.built": {
    en: "{n} stepping stones, one for each sentence.",
    es: "{n} piedras del camino, una por cada oración.",
  },
  "trail.stones.ghost": {
    en: "Stepping stones: your first sentence is the first stone.",
    es: "Piedras del camino: su primera oración es la primera piedra.",
  },
  "trail.signs.built": {
    en: "{n} signposts show the order: first, next, then, finally…",
    es: "{n} letreros muestran el orden: first, next, then, finally…",
  },
  "trail.signs.open": {
    en: "1 signpost so far. Another order word (next, then, after that) adds one.",
    es: "1 letrero por ahora. Otra palabra de orden (next, then, after that) agrega uno.",
  },
  "trail.signs.ghost": {
    en: "Signposts: not yet. Words like first, next and then put up signposts.",
    es: "Letreros: todavía no. Palabras como first, next y then ponen letreros.",
  },
  "trail.lanterns.built": {
    en: "{n} lanterns: sentences that tell a feeling.",
    es: "{n} faroles: oraciones que cuentan un sentimiento.",
  },
  "trail.home.built": {
    en: "The house is lit. Your ending: “{q}”",
    es: "La casa está iluminada. Su final: «{q}»",
  },
  "trail.home.ghost": {
    en: "The house is dark. An ending lights it: Finally, ___ / In the end, ___ / I felt ___.",
    es: "La casa está oscura. Un final la ilumina: Finally, ___ / In the end, ___ / I felt ___.",
  },

  /* ---------- short names for "since your last change" ---------- */
  "n.claim": { en: "claim tower", es: "torre de la opinión" },
  "n.pillars": { en: "pillar", es: "pilar" },
  "n.stones": { en: "stone pillar", es: "pilar de piedra" },
  "n.planks": { en: "plank", es: "tabla" },
  "n.wind": { en: "the other side", es: "el otro lado" },
  "n.close": { en: "closing tower", es: "torre del cierre" },
  "n.base": { en: "foundation", es: "base" },
  "n.floors": { en: "floor", es: "piso" },
  "n.balconies": { en: "balcony", es: "balcón" },
  "n.roof": { en: "roof", es: "techo" },
  "n.gears": { en: "gear", es: "engranaje" },
  "n.links": { en: "link", es: "unión" },
  "n.steps": { en: "numbered gear", es: "engranaje numerado" },
  "n.lamp": { en: "lamp", es: "lámpara" },
  "n.stones.trail": { en: "stepping stone", es: "piedra del camino" },
  "n.signs": { en: "signpost", es: "letrero" },
  "n.lanterns": { en: "lantern", es: "farol" },
  "n.home": { en: "lit house", es: "casa iluminada" },
  "n.terms": { en: "task word", es: "palabra de la tarea" },
};

/** One string in language l, with {n} {m} {q} {layout} filled in. */
export function archText(key, l = "en", vars = {}) {
  const e = ARCH_TEXT[key];
  const s = e ? e[l] || e.en : key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
