// Ready-made teaching moves. Each template turns facts (a ratio, some steps, some sentences) into scenes; build.js finds
// the facts in a source. Templates write questions and feedback. They never invent a fact about the subject: where the
// source is silent the scene carries a flag and a blank for the teacher.
import { round, same } from "./ratio.js";

const b = (en, es) => ({ en, es });
const sceneId = (n, role) => `s${n}-${role}`;

/** A bigger "given" amount that a student cannot reach by doubling, and that is not the recipe itself. */
function giveFor(base) {
  const k = [4, 5, 7].find((n) => base[0] * n <= 60) || 3;
  return String(round(base[0] * k));
}
/** A different recipe for the transfer problem, chosen so it never equals the one just taught. */
const ELSEWHERE = [
  { look: "paint", a: { name: b("yellow paint", "pintura amarilla"), unit: b("cups", "tazas") }, b: { name: b("blue paint", "pintura azul"), unit: b("cups", "tazas") }, base: [3, 4], whole: b("green paint", "pintura verde"), sense: b("color", "color") },
  { look: "counts", a: { name: b("red beads", "cuentas rojas"), unit: b("", "") }, b: { name: b("white beads", "cuentas blancas"), unit: b("", "") }, base: [2, 5], whole: b("a bracelet", "una pulsera"), sense: b("pattern", "patrón") },
];
export const otherWorld = (base, at = 0) => {
  const fit = ELSEWHERE.filter((w) => !same(w.base, base));
  return { kind: "ratio", ...fit[at % fit.length] };
};
const amount = (w, p) => `${w.base[p === "a" ? 0 : 1]} ${[w[p].unit.en, w[p].name.en].filter(Boolean).join(" of ")}`;
const amountEs = (w, p) => `${w.base[p === "a" ? 0 : 1]} ${[w[p].unit.es, w[p].name.es || w[p].name.en].filter(Boolean).join(" de ")}`;

export function ratioScenes(world, at = {}) {
  const [p, q] = world.base;
  const add = p === q ? 1 : Math.min(p, 3) === 1 ? 2 : Math.min(p, 3);
  const full = (x, lang, of) => [x.unit?.[lang] || x.unit?.en, x.name[lang] || x.name.en].filter(Boolean).join(of);
  const [A, B] = [full(world.a, "en", " of "), full(world.b, "en", " of ")];
  const [es1, es2] = [full(world.a, "es", " de "), full(world.b, "es", " de ")];
  const other = otherWorld(world.base, 0);
  const stretch = otherWorld(world.base, 1);
  const frames = [
    b(`For every ${p} ${A}, there are ${q} ${B}.`, `Por cada ${p} ${es1}, hay ${q} ${es2}.`),
    b("I multiply both parts by ___ because ___.", "Multiplico las dos partes por ___ porque ___."),
    b("The ratio stays the same because ___.", "La razón queda igual porque ___."),
  ];
  return {
    words: [
      { term: "ratio", definition: "a comparison of two amounts", es: "razón" },
      { term: "equivalent", definition: "equal in value, even if the numbers look different", es: "equivalente" },
      { term: "for every", definition: "words that say how two amounts go together", es: "por cada" },
      { term: "multiply", definition: "to make equal groups", es: "multiplicar" },
    ],
    misconception: "Adding the same amount to both parts keeps the ratio the same.",
    scenes: [
      {
        id: sceneId(1, "predict"), role: "predict", kind: "predict", minutes: 3, title: b("What do you think?", "¿Qué piensas?"),
        prompt: b(`The recipe uses ${amount(world, "a")} and ${amount(world, "b")}. A student wants to make more. Will their idea keep it the same?`, `La receta usa ${amountEs(world, "a")} y ${amountEs(world, "b")}. Un estudiante quiere hacer más. ¿Su idea la deja igual?`),
        claim: `“Just add ${add} to both.”`,
        choices: [
          { id: "yes", text: b("Yes, it stays the same", "Sí, queda igual") },
          { id: "unsure", text: b("I am not sure yet", "Todavía no estoy seguro o segura") },
          { id: "no", text: b("No, it changes", "No, cambia") },
        ],
        teacher: { purpose: "Students commit to an idea before they test it.", evidence: "Who expects adding to keep the ratio.", notes: "Take a class count. Do not settle it yet: the model will.", source: at.misconception || at.ratio },
      },
      {
        id: sceneId(2, "model"), role: "model", kind: "model", minutes: 7, find: 3, title: b("Make more", "Haz más"),
        prompt: b("Change the numbers in the sentence. Find three bigger mixes that match the recipe.", "Cambia los números de la oración. Busca tres mezclas más grandes que sean como la receta."),
        hint: b("Watch the thread. What did you do to both numbers the last time it stood straight?", "Mira el hilo. ¿Qué les hiciste a los dos números la última vez que quedó derecho?"),
        teacher: { purpose: "Students find equivalent ratios by changing the model.", evidence: "Which mixes they keep, and whether they added or used equal groups.", notes: "Ask: what is the same in every row that matches?", source: at.ratio || at.table },
      },
      {
        id: sceneId(3, "claim"), role: "claim", kind: "claim", minutes: 6, title: b("Say it, then see it", "Dilo y míralo"),
        prompt: b("Tell how to make more and keep it the same. The model will do exactly what your words say.", "Di cómo hacer más y que quede igual. El modelo hará exactamente lo que digan tus palabras."),
        hint: b("Use an action and a number. Then look at the left-over pieces.", "Usa una acción y un número. Después mira las piezas que sobran."),
        frames: [b("To make more, I ___ both parts by ___.", "Para hacer más, ___ las dos partes por ___."), b("The mix stays the same because ___.", "La mezcla queda igual porque ___.")],
        route: { add: sceneId(4, "groups"), multiply: sceneId(5, "stretch"), noticed: sceneId(4, "groups"), other: sceneId(4, "groups"), next: sceneId(6, "explain") },
        teacher: { purpose: "Students put their reasoning into words and test the words.", evidence: "The action in their sentence: adding the same amount, or multiplying both parts.", notes: "A sentence that adds leads to the equal-groups comparison. A sentence that multiplies leads to a new mix. Both come back to the same explanation.", source: at.explain || at.ratio },
      },
      {
        id: sceneId(4, "groups"), role: "groups", side: true, kind: "groups", minutes: 5, add, title: b("Two ways to make more", "Dos maneras de hacer más"),
        prompt: b("Move the slider. Compare the two ways. What stays the same when you add a whole recipe each time?", "Mueve el control. Compara las dos maneras. ¿Qué queda igual cuando agregas una receta completa cada vez?"),
        hint: b("Count the left-over pieces on each side.", "Cuenta las piezas que sobran en cada lado."),
        choices: [
          { id: "total", text: b("The total number of pieces", "El número total de piezas") },
          { id: "groups", text: b(`Every group has ${p} ${A} and ${q} ${B}`, `Cada grupo tiene ${p} ${es1} y ${q} ${es2}`) },
          { id: "bigger", text: b("Both numbers get bigger", "Los dos números crecen") },
        ],
        answer: "groups", route: { next: sceneId(6, "explain") },
        teacher: { purpose: "Students who added compare it with equal groups.", evidence: "Whether they name the equal group as what stays the same.", notes: "Ask the student to say the group aloud: for every ___ there are ___.", source: at.misconception || null },
      },
      {
        id: sceneId(5, "stretch"), role: "stretch", side: true, kind: "apply", minutes: 5, title: b("Try a new mix", "Prueba otra mezcla"), world: stretch, give: giveFor(stretch.base), ask: "b",
        prompt: b(`To make ${stretch.whole.en}, use ${amount(stretch, "a")} for every ${amount(stretch, "b")}. How many ${stretch.b.name.en} go with ${giveFor(stretch.base)} ${stretch.a.name.en}?`, `Para hacer ${stretch.whole.es}, usa ${amountEs(stretch, "a")} por cada ${amountEs(stretch, "b")}. ¿Cuántas ${stretch.b.name.es} van con ${giveFor(stretch.base)} ${stretch.a.name.es}?`),
        hint: b("How many equal groups did you make?", "¿Cuántos grupos iguales hiciste?"), route: { next: sceneId(6, "explain") },
        teacher: { purpose: "Students who multiplied use the idea in a new place.", evidence: "Whether equal groups transfer to new numbers.", source: null },
      },
      {
        id: sceneId(6, "explain"), role: "explain", kind: "explain", acts: true, minutes: 8, title: b("Explain it so someone else can do it", "Explícalo para que otra persona pueda hacerlo"),
        prompt: b("A friend thinks adding the same number always works. Explain how to make more and keep the ratio the same.", "Un amigo cree que siempre funciona sumar el mismo número. Explica cómo hacer más y dejar la razón igual."),
        hint: b("Say what you did to both parts. Then say why it works.", "Di qué les hiciste a las dos partes. Después di por qué funciona."), frames,
        checks: [b("I say what to do to both parts.", "Digo qué hacer con las dos partes."), b("I use the numbers from the recipe.", "Uso los números de la receta."), b("I say why, with because.", "Digo por qué, con «porque».")],
        example: b(`Multiply both parts by the same number because every group still has ${p} ${A} and ${q} ${B}.`, `Multiplica las dos partes por el mismo número porque cada grupo todavía tiene ${p} ${es1} y ${q} ${es2}.`),
        teacher: { purpose: "Students explain, check their own words, then improve them.", evidence: "What they added in the second version.", notes: "Speaking counts. A student can say both versions to a partner.", source: at.explain || null },
      },
      {
        id: sceneId(7, "transfer"), role: "transfer", kind: "apply", minutes: 5, title: b("Use it somewhere new", "Úsalo en otra situación"), world: at.exit || other, give: at.exitGive || giveFor(other.base), ask: at.exitAsk || "b",
        prompt: at.exitPrompt || b(`To make ${other.whole.en}, mix ${amount(other, "a")} with every ${amount(other, "b")}. How many cups of ${other.b.name.en} go with ${giveFor(other.base)} cups of ${other.a.name.en}?`, `Para hacer ${other.whole.es}, mezcla ${amountEs(other, "a")} con cada ${amountEs(other, "b")}. ¿Cuántas tazas de ${other.b.name.es} van con ${giveFor(other.base)} tazas de ${other.a.name.es}?`),
        hint: b("What is one whole group here?", "¿Cuál es un grupo completo aquí?"),
        teacher: { purpose: "Students solve a new problem on their own.", evidence: "A correct amount reached by equal groups, without help.", source: at.exitSource || null },
      },
    ],
  };
}

const YOURS = (what, es) => b(`[Teacher: ${what}]`, `[Docente: ${es}]`);
const explainScene = (n, goal, source, checks) => ({
  id: sceneId(n, "explain"), role: "explain", kind: "explain", minutes: 8, title: b("Explain it, then make it better", "Explícalo y mejóralo"),
  prompt: goal,
  hint: b("Say one thing you found. Then add because.", "Di una cosa que encontraste. Después agrega porque."),
  frames: [b("I noticed that ___.", "Noté que ___."), b("This shows ___ because ___.", "Esto muestra ___ porque ___."), b("First, ___. Then, ___.", "Primero, ___. Después, ___.")],
  checks: checks || [b("I answer the question.", "Respondo la pregunta."), b("I use something from the text or pictures.", "Uso algo del texto o de los dibujos."), b("I say why, with because.", "Digo por qué, con «porque».")],
  teacher: { purpose: "Students explain with evidence, check their words, then improve them.", evidence: "The reason they give and what they add in the second version.", source },
});
const transferOpen = (n, source) => ({
  id: sceneId(n, "transfer"), role: "transfer", kind: "apply", open: true, minutes: 5, title: b("Use the idea somewhere new", "Usa la idea en otra situación"),
  prompt: YOURS("write a new example for students to explain with the same idea", "escriba un ejemplo nuevo para explicar con la misma idea"),
  frames: [b("This is like ___ because ___.", "Esto se parece a ___ porque ___.")],
  teacher: { purpose: "Students use the idea in an example they have not seen.", evidence: "Whether they carry the reason over.", flags: ["needsExample"], source },
});

/** Put steps in order, then tell the story. steps: [{text, source}] */
export function sequenceScenes({ passage, listen, steps, question, source, art }) {
  return {
    misconception: "",
    scenes: [
      { id: sceneId(1, "read"), role: "read", kind: "read", listen: listen === true, minutes: 4, title: listen ? b("Listen first", "Primero escucha") : b("Read first", "Primero lee"), prompt: listen ? b("Listen. What happens?", "Escucha. ¿Qué pasa?") : b("Read. What happens?", "Lee. ¿Qué pasa?"), passage, teacher: { purpose: "Students take in the source.", evidence: "None: this step is not checked.", source } },
      { id: sceneId(2, "model"), role: "model", kind: "sequence", minutes: 6, title: b("Put the story in order", "Ordena la historia"), prompt: b("Move the cards. Then play your story and watch what happens.", "Mueve las tarjetas. Después mira tu historia y fíjate en lo que pasa."), hint: b("What was true at the very beginning?", "¿Cómo era todo al principio?"), cards: steps.map((s, i) => ({ id: `c${i + 1}`, text: s.text, ...(art ? { state: i } : {}) })), teacher: { purpose: "Students build the order and check it by playing it.", evidence: "Whether the order fits the source on the first play.", source } },
      explainScene(3, question || b("Tell what happened, in order, and why.", "Cuenta qué pasó, en orden, y por qué."), source),
      transferOpen(4, source),
    ],
  };
}

/** Read, choose evidence, explain. facts: [{text, source}]. Unsorted cards are the teacher's to settle. */
export function evidenceScenes({ passage, facts, question, source }) {
  return {
    misconception: "",
    scenes: [
      { id: sceneId(1, "read"), role: "read", kind: "read", minutes: 5, title: b("Read and look for proof", "Lee y busca pruebas"), prompt: question, passage, teacher: { purpose: "Students read with a question in mind.", evidence: "None: this step is not checked.", source } },
      { id: sceneId(2, "model"), role: "model", kind: "sort", minutes: 6, title: b("Which facts help?", "¿Qué datos ayudan?"), prompt: b("Put each fact in a group. Be ready to say why.", "Pon cada dato en un grupo. Prepárate para decir por qué."), bins: [{ id: "helps", name: b("Helps answer the question", "Ayuda a responder la pregunta") }, { id: "extra", name: b("True, but does not help here", "Es verdad, pero no ayuda aquí") }], cards: facts.map((f, i) => ({ id: `c${i + 1}`, text: f.text, bin: "" })), teacher: { purpose: "Students choose evidence and defend the choice.", evidence: "Which facts they pick. Sort the cards yourself to have them checked.", source } },
      explainScene(3, question, source),
      transferOpen(4, source),
    ],
  };
}
