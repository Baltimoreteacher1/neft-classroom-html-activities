// Three levels for the Family Guide, shared with every activity on the site (shared/activity-tools/level.js). The unit,
// the words and the questions stay the same; the level changes how much help comes with them. Also mounts My tools, so
// a child can draw, keep words, write notes or record while the family talks.
import { createActivityTools } from "../../shared/activity-tools/activity-tools.js";
import { levelPickerHTML, readLevel } from "../../shared/activity-tools/level.js";
import { bi } from "./family-util.js";

export const familyLevel = () => readLevel() || "l3_4";
const p = (en, es) => ({ en, es });

const HOW = {
  l1_2: {
    words: p("Start with these words. Say each one, then point to something that matches.", "Empiecen con estas palabras. Digan cada una y luego señalen algo que corresponda."),
    talk: p("One word, a drawing or pointing is a good answer.", "Una palabra, un dibujo o señalar es una buena respuesta."),
    try: p("Do each step first while your child watches. Then do it together.", "Haga primero cada paso mientras su hijo o hija mira. Luego háganlo juntos."),
  },
  l3_4: {
    words: p("Pick three words. Use each one in a sentence.", "Elijan tres palabras. Usen cada una en una oración."),
    talk: p("Ask for a full sentence with a reason.", "Pida una oración completa con una razón."),
    try: p("Read the steps together. Let your child do them and tell you about each one.", "Lean los pasos juntos. Deje que su hijo o hija los haga y le cuente cada uno."),
  },
  l5_6: {
    words: p("Cover the meanings. Explain each word, then check.", "Tapen los significados. Expliquen cada palabra y luego revisen."),
    talk: p("Ask for two reasons. Then ask, “What would someone else say?”", "Pida dos razones. Luego pregunte: «¿Qué diría otra persona?»"),
    try: p("Let your child lead and teach you the steps.", "Deje que su hijo o hija dirija y le enseñe los pasos."),
  },
};
const FRAMES = {
  l1_2: [p("I see ___.", "Veo ___."), p("It is ___.", "Es ___.")],
  l3_4: [p("I think ___ because ___.", "Creo que ___ porque ___.")],
  l5_6: [],
};

export const levelHtml = () =>
  `<div class="fb-level no-print">${levelPickerHTML(familyLevel(), (en, es) => bi(p(en, es)))}</div>`;

/** The one line at the top of a section that says how to do it at this level, with its sentence starters. */
export function howHtml(section) {
  const level = familyLevel();
  const frames = section === "talk" ? FRAMES[level] : [];
  return `<div class="fb-how"><p>${bi(HOW[level][section])}</p>${
    frames.length ? `<ul>${frames.map((f) => `<li>${bi(f, { blanks: true })}</li>`).join("")}</ul>` : ""
  }</div>`;
}

/** How many words are open at first. The rest stay one tap away. */
export const wordsShown = () => (familyLevel() === "l1_2" ? 4 : Number.POSITIVE_INFINITY);
export const moreWordsHtml = (n, html) =>
  `<details class="fb-more-words"><summary>${bi(p(`Show ${n} more words`, `Mostrar ${n} palabras más`))}</summary>${html}</details>`;

let tools = null;
export function mountFamilyTools(root, guide, view) {
  tools?.dispose();
  const level = familyLevel();
  const es = view === "es";
  tools = createActivityTools({
    key: `ewl:family:bcpss:tools:${guide.unit.id}`,
    words: guide.vocab.map((w) => ({ term: w.term, def: w.def?.en, es: w.es, icon: w.icon })),
    frames: FRAMES[level].map((f) => f.en),
    level,
    domain: "Speaking",
    home: true,
    t: (en, sp) => (es ? sp : en),
  });
  const slot = root.querySelector("[data-family-tools]");
  if (slot) slot.append(tools.bar);
}
export const toolsSlotHtml = () => `<div data-family-tools data-nsr-ignore></div>`;
