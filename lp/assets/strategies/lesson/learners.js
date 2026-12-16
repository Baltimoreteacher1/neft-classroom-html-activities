// Sample learners: invented students who walk a lesson by the same rules real students meet, so a teacher can see both
// branches before class. They are scripts, not predictions about anyone. Each one answers from the student copy plus the
// teacher's own arrangement; nothing here ships to students.
import { evaluate, next } from "./engine.js";
import { parseNumber, round } from "./ratio.js";
import { sampleResponse } from "./remix.js";

export const LEARNERS = ["adds", "multiplies", "revises"];
const MAX_STEPS = 24;

function respond(who, scene, lesson, full, tries) {
  const base = lesson.world.base;
  const adds = who === "adds" || (who === "revises" && tries === 0);
  const teacher = full.scenes.find((s) => s.id === scene.id);
  const name = (p) => p.name.en;
  switch (scene.kind) {
    case "predict":
      return { choice: (adds ? scene.choices[0] : scene.choices.at(-1))?.id };
    case "model": {
      const right = Array.from({ length: scene.find }, (_, i) => base.map((n) => round(n * (i + 2))));
      return { pairs: adds ? [[base[0] + 1, base[1] + 1], [base[0] + 2, base[1] + 2], ...(tries ? right : [])] : right };
    }
    case "claim":
      return { text: adds ? "I add 2 to both. It tastes the same." : "I multiply both by 3. It is the same ratio." };
    case "groups":
      return { choice: adds && !tries ? scene.choices.find((c) => c.id !== teacher.answer)?.id : teacher.answer || scene.choices[0]?.id };
    case "sort": {
      const bins = scene.bins.map((b) => b.id);
      const where = Object.fromEntries(teacher.cards.map((c) => [c.id, c.bin || bins[0]]));
      if (adds && !tries && bins.length > 1) where[teacher.cards[0].id] = bins.find((b) => b !== teacher.cards[0].bin);
      return { where };
    }
    case "sequence": {
      const order = teacher.cards.map((c) => c.id);
      return { order: adds && !tries ? [order[1], order[0], ...order.slice(2)] : order };
    }
    case "explain":
      return adds
        ? { first: "I added two to both cups.", second: `For every ${base?.[0] ?? "one"} there are ${base?.[1] ?? "some"}, so the groups stay equal.` }
        : { first: "I multiplied both parts by three.", second: "I multiplied both parts by three because the groups stay equal." };
    case "apply": {
      if (scene.open) return { text: "The same idea works here because the pattern stays equal." };
      const [p, q] = scene.world.base;
      const give = parseNumber(scene.give);
      const right = scene.ask === "b" ? (give * q) / p : (give * p) / q;
      const plus = scene.ask === "b" ? give + (q - p) : give + (p - q);
      return { value: String(round(adds && !tries && plus > 0 && plus !== right ? plus : right)) };
    }
    case "remix":
      return sampleResponse(scene.remix, who);
    default:
      return { seen: true };
  }
}

/** Walk the lesson as one sample learner. Returns steps [{id, tries, signal, said}] and whether they reached the end. */
export function walk(who, student, full) {
  const steps = [];
  let at = student.scenes[0]?.id || "end";
  for (let n = 0; at !== "end" && n < MAX_STEPS; n++) {
    const scene = student.scenes.find((s) => s.id === at);
    let tries = 0;
    let first = null;
    let out;
    let said;
    do {
      said = respond(who, scene, student, full, tries);
      out = evaluate(student, scene, said);
      first ??= { signal: out.signal, said };
      tries++;
          // This learner watches the model disagree with their sentence, then changes the sentence.
    } while ((!out.done || (who === "revises" && scene.kind === "claim" && tries < 2)) && tries < 3);
    steps.push({ id: at, tries, done: out.done, signal: out.signal, first: first.signal, said: first.said });
    if (!out.done) return { who, steps, finished: false, stuck: at };
    at = next(student, at, out.signal, { tries });
  }
  return { who, steps, finished: at === "end", stuck: at === "end" ? "" : at };
}
/** Scenes no sample learner reaches: usually a branch that leads nowhere or a scene left out by mistake. */
export function unreached(student, full) {
  const met = new Set(LEARNERS.flatMap((w) => walk(w, student, full).steps.map((s) => s.id)));
  return student.scenes.filter((s) => !met.has(s.id)).map((s) => s.id);
}
