// Mission feedback: the words a learner reads after "Check my answer" / "Check my evidence". Pure (no DOM, no storage) so
// the rules are testable in node. Feedback names the learner's own choice, says what to look at, and after two misses on
// an evidence task shows the supporting statements instead of leaving the learner to guess. Nothing here is a score.

// Coaching after a first miss, keyed by the distractor type authored on each wrong option: [English, Español].
export const COACH = {
  unsupported: [
    "The text does not say that. Find the sentence that proves an answer.",
    "El texto no dice eso. Busca la oración que prueba una respuesta.",
  ],
  opposite: [
    "The text says the opposite. Read it again. Does it go up or down, more or less?",
    "El texto dice lo contrario. Léelo otra vez. ¿Sube o baja, es más o menos?",
  ],
  "true-not-asked": [
    "That may be true, but it does not answer this question. Read the question word again.",
    "Eso puede ser cierto, pero no responde esta pregunta. Lee otra vez la palabra de la pregunta.",
  ],
  overgeneralized: [
    "The text does not say that much. Look out for words like all, always and never.",
    "El texto no dice tanto. Cuidado con palabras como all, always y never.",
  ],
  "detail-trap": [
    "That is in the text, but the question asks about something else.",
    "Eso está en el texto, pero la pregunta pide otra cosa.",
  ],
  partial: [
    "That is only part of the answer. What else does the text say?",
    "Eso es solo una parte de la respuesta. ¿Qué más dice el texto?",
  ],
};

/** Evidence tasks reveal their supporting statements after this many checks (two retries). */
export const EVIDENCE_REVEAL_AT = 3;

const quote = (t) => `“${t}”`;
const plural = (n, one, many) => (n === 1 ? one : many);

/**
 * What to show after a multiple-choice check. `tries` already counts this check.
 * @returns {{ ok: boolean, done: boolean, msg: string }}
 */
export function questionFeedback(task, pickId, tries, I) {
  const ok = pickId === task.answer;
  const picked = task.options.find((o) => o.id === pickId);
  if (ok) return { ok, done: true, msg: task.explain };
  if (tries >= 2) {
    const right = task.options.find((o) => o.id === task.answer).text;
    return {
      ok,
      done: true,
      msg: I.S(
        `The answer is ${quote(right)}. ${task.explain}`,
        `La respuesta es ${quote(right)}. ${task.explain}`,
      ),
    };
  }
  const coach = COACH[picked?.distractor];
  const you = picked
    ? I.S(`You chose ${quote(picked.text)}. `, `Elegiste ${quote(picked.text)}. `)
    : "";
  return {
    ok,
    done: false,
    msg:
      you +
      (coach
        ? I.S(...coach)
        : I.S(
            "That does not match the text. Read it again. Look for the sentence that answers the question.",
            "Eso no coincide con el texto. Léelo otra vez. Busca la oración que responde la pregunta.",
          )),
  };
}

/**
 * What to show after an evidence check. Names the chosen statements that do not support the idea (never the ones the
 * learner left out), says how many are still missing, and reveals the supporting statements after EVIDENCE_REVEAL_AT.
 * @returns {{ ok: boolean, done: boolean, revealed: boolean, msg: string }}
 */
export function evidenceFeedback(task, picks, tries, I) {
  const want = task.pool.filter((x) => x.supports);
  const got = new Set(picks || []);
  const wrong = task.pool.filter((x) => got.has(x.id) && !x.supports);
  const missed = want.filter((x) => !got.has(x.id));
  const why = task.explain ? ` ${task.explain}` : "";
  const onBoard = I.S(
    "They are on your evidence board.",
    "Están en tu tablero de evidencia.",
  );
  if (!wrong.length && !missed.length)
    return {
      ok: true,
      done: true,
      revealed: false,
      msg: `${I.S("Those statements support the idea.", "Esas afirmaciones apoyan la idea.")}${why} ${onBoard}`,
    };
  if (tries >= EVIDENCE_REVEAL_AT)
    return {
      ok: false,
      done: true,
      revealed: true,
      msg: I.S(
        `These statements support the idea: ${want.map((x) => quote(x.text)).join("; ")}.${why} They are on your evidence board.`,
        `Estas afirmaciones apoyan la idea: ${want.map((x) => quote(x.text)).join("; ")}.${why} Están en tu tablero de evidencia.`,
      ),
    };
  const parts = [];
  if (wrong.length) {
    const first = quote(wrong[0].text);
    const more = wrong.length - 1;
    parts.push(
      I.S(
        `Look again at ${first}${more ? ` and ${more} more` : ""}: ${plural(wrong.length, "it does", "they do")} not answer the question.`,
        `Mira otra vez ${first}${more ? ` y ${more} más` : ""}: no ${plural(wrong.length, "responde", "responden")} la pregunta.`,
      ),
    );
  }
  if (missed.length)
    parts.push(
      I.S(
        `You are missing ${missed.length} supporting ${plural(missed.length, "statement", "statements")}. Reread the source for details that answer the question.`,
        `Te ${plural(missed.length, "falta 1 afirmación", `faltan ${missed.length} afirmaciones`)} de apoyo. Vuelve a leer la fuente para encontrar detalles que respondan la pregunta.`,
      ),
    );
  if (tries === EVIDENCE_REVEAL_AT - 1)
    parts.push(
      I.S(
        "Check one more time. If you are still not sure, we will show you the right sentences.",
        "Revisa una vez más. Si todavía tienes dudas, te mostraremos las oraciones correctas.",
      ),
    );
  return { ok: false, done: false, revealed: false, msg: parts.join(" ") };
}
