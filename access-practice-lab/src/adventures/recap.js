// Adventure Worlds — "Your path": the mission ending retells what THIS student did, scene by scene, from the saved
// answers the engine already keeps (no new data). The closing line is chosen from how they worked: whether they
// explored before deciding, set weak evidence aside, or changed an answer when the evidence pushed back. It never
// scores the student and never claims a proficiency level.

import { esc } from "../util.js";
import { scenesOf } from "./engine.js";

const S = (I, en, es) => esc(I.S(en, es));

/** A summary of the student's path through one mission (pure; Node tests use it directly). */
export function pathSummary(mission, band, entry) {
  const scenes = scenesOf(mission, band);
  const visited = new Set([...(entry.trail || []), entry.scene]);
  const out = {
    inspected: 0,
    objects: 0,
    kept: 0,
    setAside: 0,
    revisedChoices: 0,
    firstTry: 0,
    wrote: 0,
    words: 0,
    steps: [],
  };
  scenes.forEach((s, i) => {
    const a = entry.answers?.[i] || {};
    if (!visited.has(i) && !Object.keys(a).length) return;
    if (s.kind === "clues") {
      out.objects += s.clues.length;
      out.inspected += (a.seen || []).length;
      out.kept += (a.picked || []).length;
      out.setAside += (a.aside || []).length;
      out.steps.push({
        kind: "clues",
        kept: (a.picked || []).length,
        aside: (a.aside || []).length,
        seen: (a.seen || []).length,
        of: s.clues.length,
      });
    } else if (s.kind === "choice" && a.ok) {
      const wrong = (a.wrong || []).length;
      if (wrong) out.revisedChoices++;
      else out.firstTry++;
      out.steps.push({ kind: "choice", wrong, text: s.options?.[a.chosen]?.text?.en || "" });
    } else if (s.kind === "respond" && a.text) {
      const words = String(a.text).trim().split(/\s+/).filter(Boolean).length;
      out.wrote++;
      out.words += words;
      out.steps.push({ kind: "respond", words });
    }
  });
  return out;
}

/** The closing line, chosen from how the student worked (each path has its own honest ending). */
export function closingLine(I, sum) {
  if (sum.revisedChoices > 0 && sum.setAside > 0)
    return I.S(
      "You changed your thinking when the evidence pushed back, and you set weak clues aside. That is how real investigators work.",
      "Cambiaste de idea cuando la evidencia lo pidió y descartaste pistas débiles. Así trabajan los investigadores de verdad.",
    );
  if (sum.revisedChoices > 0)
    return I.S(
      "You tried, checked the evidence, and tried again. Your final answer is backed by what you found.",
      "Probaste, revisaste la evidencia y volviste a intentar. Tu respuesta final se apoya en lo que encontraste.",
    );
  if (sum.objects && sum.inspected >= sum.objects)
    return I.S(
      "You looked at everything before you decided. Nothing in the scene got past you.",
      "Miraste todo antes de decidir. Nada de la escena se te escapó.",
    );
  if (sum.setAside > 0)
    return I.S(
      "You kept the strong clues and set the weak ones aside. Your report stands on solid evidence.",
      "Te quedaste con las pistas fuertes y descartaste las débiles. Tu informe se apoya en evidencia sólida.",
    );
  return I.S(
    "You followed the evidence from the first clue to your final explanation.",
    "Seguiste la evidencia desde la primera pista hasta tu explicación final.",
  );
}

/** Markup for the "Your path" ending (a string, placed on the mission-complete screen). */
export function pathRecapHTML(I, mission, band, entry) {
  const sum = pathSummary(mission, band, entry);
  if (!sum.steps.length) return "";
  const step = (st) => {
    if (st.kind === "clues")
      return `<li class="adv-recap-step is-clues"><span class="adv-recap-dot" aria-hidden="true">🔎</span><span>${S(
        I,
        `Explored the scene: inspected ${st.seen} of ${st.of} objects, pinned ${st.kept} clue${st.kept === 1 ? "" : "s"}${st.aside ? `, set ${st.aside} aside` : ""}.`,
        `Exploraste la escena: inspeccionaste ${st.seen} de ${st.of} objetos, fijaste ${st.kept} pista${st.kept === 1 ? "" : "s"}${st.aside ? `, descartaste ${st.aside}` : ""}.`,
      )}</span></li>`;
    if (st.kind === "choice")
      return `<li class="adv-recap-step is-choice"><span class="adv-recap-dot" aria-hidden="true">${st.wrong ? "↺" : "✓"}</span><span>${
        st.wrong
          ? S(
              I,
              `Changed your answer after ${st.wrong} try${st.wrong === 1 ? "" : "s"}, then chose:`,
              `Cambiaste tu respuesta después de ${st.wrong} intento${st.wrong === 1 ? "" : "s"} y elegiste:`,
            )
          : S(I, "Chose on the first try:", "Elegiste al primer intento:")
      } <q lang="en">${esc(st.text)}</q></span></li>`;
    return `<li class="adv-recap-step is-respond"><span class="adv-recap-dot" aria-hidden="true">✎</span><span>${S(I, `Wrote your explanation (${st.words} words).`, `Escribiste tu explicación (${st.words} palabras).`)}</span></li>`;
  };
  return `<section class="adv-recap" aria-labelledby="advRecapH">
    <h3 id="advRecapH">${S(I, "Your path through this mission", "Tu camino en esta misión")}</h3>
    <ol class="adv-recap-list">${sum.steps.map(step).join("")}</ol>
    <p class="adv-recap-close">${esc(closingLine(I, sum))}</p>
  </section>`;
}
