// Planning graphic organizers, one per kind of writing. Each box is a real labelled input the learner fills in.
// The organizer asks questions; it never supplies an answer. Pure data: Node tests import this.
import { purposeOf } from "../learning.js";

const B = (key, en, es, hintEn, hintEs) => ({ key, label: { en, es }, hint: { en: hintEn, es: hintEs } });

export const ORGANIZERS = {
  story: {
    id: "story",
    title: { en: "Plan my story", es: "Planifico mi cuento" },
    boxes: [
      B("first", "First", "Primero", "Who is there? Where are they? What starts the story?", "¿Quién está? ¿Dónde? ¿Qué empieza el cuento?"),
      B("then", "Then", "Luego", "What happens next?", "¿Qué pasa después?"),
      B("end", "At the end", "Al final", "How does it end? How does someone feel?", "¿Cómo termina? ¿Cómo se siente alguien?"),
    ],
  },
  steps: {
    id: "steps",
    title: { en: "Plan my steps", es: "Planifico mis pasos" },
    boxes: [
      B("first", "First", "Primero", "What is the first step?", "¿Cuál es el primer paso?"),
      B("next", "Next", "Después", "What is the next step?", "¿Cuál es el siguiente paso?"),
      B("last", "Last", "Al final", "What is the last step?", "¿Cuál es el último paso?"),
    ],
  },
  argue: {
    id: "argue",
    title: { en: "Plan my opinion", es: "Planifico mi opinión" },
    boxes: [
      B("claim", "My opinion", "Mi opinión", "What do you think?", "¿Qué piensas?"),
      B("reason", "My reason", "Mi razón", "Why do you think that? Use because.", "¿Por qué lo piensas? Usa because."),
      B("evidence", "A fact or example", "Un dato o ejemplo", "What fact, number or example helps?", "¿Qué dato, número o ejemplo ayuda?"),
    ],
  },
  cer: {
    id: "cer",
    title: { en: "Plan my claim, evidence and reasoning", es: "Planifico mi afirmación, evidencia y razonamiento" },
    boxes: [
      B("claim", "Claim", "Afirmación", "What is your answer to the question?", "¿Cuál es tu respuesta a la pregunta?"),
      B("evidence", "Evidence", "Evidencia", "Which data, number or observation supports it?", "¿Qué dato, número u observación la apoya?"),
      B("reason", "Reasoning", "Razonamiento", "Why does that evidence support your claim? Use because.", "¿Por qué esa evidencia apoya tu afirmación? Usa because."),
    ],
  },
  explain: {
    id: "explain",
    title: { en: "Plan my explanation", es: "Planifico mi explicación" },
    boxes: [
      B("what", "What happens", "Qué pasa", "What do you see or know?", "¿Qué ves o sabes?"),
      B("why", "Why it happens", "Por qué pasa", "What is the cause? Use because.", "¿Cuál es la causa? Usa because."),
      B("result", "What it shows", "Qué muestra", "What is the result or an example?", "¿Cuál es el resultado o un ejemplo?"),
    ],
  },
  compare: {
    id: "compare",
    title: { en: "Plan my comparison", es: "Planifico mi comparación" },
    boxes: [
      B("a", "Thing 1", "Cosa 1", "Name the first thing. Add one fact.", "Nombra la primera cosa. Agrega un dato."),
      B("b", "Thing 2", "Cosa 2", "Name the second thing. Add one fact.", "Nombra la segunda cosa. Agrega un dato."),
      B("alike", "Alike or different", "Parecidas o diferentes", "How are they alike? How are they different?", "¿En qué se parecen? ¿En qué se diferencian?"),
    ],
  },
  describe: {
    id: "describe",
    title: { en: "Plan my description", es: "Planifico mi descripción" },
    boxes: [
      B("what", "Who or what", "Quién o qué", "Name what you are describing.", "Nombra lo que describes."),
      B("doing", "What it does or is like", "Qué hace o cómo es", "What is it doing? What is it like?", "¿Qué hace? ¿Cómo es?"),
      B("senses", "One more detail", "Un detalle más", "What do you see, hear, feel or smell?", "¿Qué ves, oyes, sientes o hueles?"),
    ],
  },
};

/** The organizer that fits a task: how-to steps, a comparison, a story, an opinion, an explanation, or a description. */
export function organizerFor(a) {
  const text = `${a.title || ""} ${a.skill || ""}`.toLowerCase();
  if (/\bhow to\b|\bsteps?\b|procedure|directions/.test(text)) return ORGANIZERS.steps;
  if (/\bcer\b|claim and evidence|claim, evidence/.test(text)) return ORGANIZERS.cer;
  if (/compare|contrast|alike|different/.test(text)) return ORGANIZERS.compare;
  const purpose = purposeOf(a);
  if (purpose === "narrate") return ORGANIZERS.story;
  if (purpose === "argue") return ORGANIZERS.argue;
  if (purpose === "explain") return ORGANIZERS.explain;
  return ORGANIZERS.describe;
}

/** The learner's filled boxes as plain lines, in box order, skipping empty ones. */
export const organizerText = (org, values = {}) =>
  org.boxes.map((b) => String(values[b.key] || "").trim()).filter(Boolean).join("\n");
