// Future Language Lab: Curveball and Word Garden.
//
//   Curveball    After a first test the student may roll a twist: a visitor asks "But why?", disagrees, or something
//                unexpected happens. The student revises the same answer to meet it. The check is plain and visible:
//                the new answer must be longer and must use a linking word the first answer did not have. It gives
//                no answer and no score; it earns a stamp on the garden.
//   Word Garden  Each mission vocabulary word the student uses grows a flower (seed, sprout, bloom). The garden is
//                kept on this device only. No timers, no streaks, no ranking.
//
// Pure logic first (Node tests import it), then markup. Colors: navy, teal, amber, no purple.

import { html, raw, safeJson, storage } from "../util.js";

export const GARDEN_KEY = "accessPracticeLab:v1:flGarden";
export const MAX_STAGE = 3;

// ── Curveball ─────────────────────────────────────────────────────────────────────────────────
const t = (en, es) => ({ en, es });
const CURVES = {
  Inform: {
    targets: ["for example", "also", "another", "too"],
    twists: [
      t(
        "A visitor says: “I want one more detail!”",
        "Una visitante dice: «¡Quiero un detalle más!»",
      ),
      t(
        "A reporter asks: “Can you show me an example?”",
        "Un reportero pregunta: «¿Puedes darme un ejemplo?»",
      ),
    ],
    ask: t(
      "Add a new detail. Try “for example” or “also”.",
      "Añade un detalle nuevo. Prueba «for example» o «also».",
    ),
  },
  Explain: {
    targets: ["because", "so", "since", "that is why"],
    twists: [
      t(
        "A friend asks: “But why does that happen?”",
        "Un amigo pregunta: «¿Pero por qué pasa eso?»",
      ),
      t(
        "Your teacher asks: “What makes you say that?”",
        "Tu docente pregunta: «¿Qué te hace decir eso?»",
      ),
    ],
    ask: t("Give the reason. Try “because” or “so”.", "Da la razón. Prueba «because» o «so»."),
  },
  Argue: {
    targets: ["because", "however", "but", "for example"],
    twists: [
      t("Someone disagrees: “I do not think so!”", "Alguien no está de acuerdo: «¡Yo no lo creo!»"),
      t("A friend says: “Why should I believe you?”", "Un amigo dice: «¿Por qué debería creerte?»"),
    ],
    ask: t(
      "Make your case stronger. Try “because” or “for example”.",
      "Haz tu argumento más fuerte. Prueba «because» o «for example».",
    ),
  },
  Narrate: {
    targets: ["suddenly", "then", "but", "finally", "after"],
    twists: [
      t(
        "Plot twist: something unexpected happens!",
        "¡Giro inesperado: pasa algo que nadie esperaba!",
      ),
      t("Plot twist: a new character walks in!", "¡Giro inesperado: entra un personaje nuevo!"),
    ],
    ask: t(
      "Tell what happens next. Try “suddenly” or “then”.",
      "Cuenta qué pasa después. Prueba «suddenly» o «then».",
    ),
  },
};

const wordsOf = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .split(/[^a-z0-9']+/)
    .filter(Boolean);
const spaced = (text) => ` ${wordsOf(text).join(" ")} `;
const usedTargets = (kind, text) =>
  CURVES[kind].targets.filter((c) => spaced(text).includes(` ${c} `));

const curveKind = (mission) =>
  CURVES[mission.keyLanguageUse] ? mission.keyLanguageUse : "Explain";

/** The twist for this mission: the same mission always gets the same one, so it can be read aloud and repeated. */
export function rollCurveball(mission, roll = 0) {
  const kind = curveKind(mission);
  const c = CURVES[kind];
  const seed = [...mission.id].reduce((n, ch) => n + ch.charCodeAt(0), roll);
  return { kind, twist: c.twists[seed % c.twists.length], ask: c.ask, targets: c.targets };
}

/** Passed when the new answer is at least 4 words longer and uses a linking word the old one lacked. */
export function curveballPassed(kind, before, after) {
  const added = wordsOf(after).length - wordsOf(before).length;
  const fresh = usedTargets(kind, after).filter((w) => !usedTargets(kind, before).includes(w));
  return { passed: added >= 4 && fresh.length > 0, added, fresh };
}

export function curveballHTML(I, mission, state, draft) {
  if (!draft) return "";
  if (!state) {
    return html`<div class="fl-curve">
      <button type="button" class="fl-curve-roll" data-fl-curve-roll>
        <span aria-hidden="true">🎲</span> ${I.T("Give me a surprise", "Dame una sorpresa")}
      </button>
      <p class="fl-curve-hint">
        ${I.T("You can skip this. Something new happens. Can you add to your answer?", "Puedes saltarlo. Pasa algo nuevo. ¿Puedes agregar algo a tu respuesta?")}
      </p>
    </div>`;
  }
  const c = rollCurveball(mission, state.roll || 0);
  const result = state.result;
  return html`<div
    class="fl-curve is-open"
    role="group"
    aria-label="${I.S("A surprise", "Una sorpresa")}"
  >
    <p class="fl-curve-twist">
      <span aria-hidden="true">🎲</span> <strong>${I.T(c.twist.en, c.twist.es)}</strong>
      <button type="button" class="fl-mini-btn" data-fl-speak="${c.twist.en}">
        ${I.T("Listen", "Escuchar")}
      </button>
    </p>
    <p>${I.T(c.ask.en, c.ask.es)}</p>
    <p class="fl-curve-how">
      ${I.T("Change your answer above, then press “Test my new version”.", "Cambia tu respuesta de arriba y presiona «Probar mi nueva versión».")}
    </p>
    ${
      result
        ? result.passed
          ? html`<p class="fl-curve-result is-pass" role="status">
              <strong>${I.T("You did it! Your answer fits the surprise.", "¡Lo lograste! Tu respuesta va con la sorpresa.")}</strong>
              ${I.T(`You added ${result.added} words and used “${result.fresh[0]}”.`, `Añadiste ${result.added} palabras y usaste «${result.fresh[0]}».`)}
            </p>`
          : html`<p class="fl-curve-result" role="status">
              ${I.T("Not yet. Add more to the end of your answer, and use one of the hint words.", "Todavía no. Añade más al final de tu respuesta y usa una de las palabras de la pista.")}
            </p>`
        : ""
    }
  </div>`;
}

// ── Word Garden ───────────────────────────────────────────────────────────────────────────────
export function loadGarden(read = (k) => storage.get(k)) {
  const g = safeJson(read(GARDEN_KEY), null);
  return g && typeof g === "object" && g.words && typeof g.words === "object"
    ? { words: g.words, curveballs: Number(g.curveballs) || 0 }
    : { words: {}, curveballs: 0 };
}

export function saveGarden(garden, write = (k, v) => storage.set(k, v)) {
  try {
    write(GARDEN_KEY, JSON.stringify(garden));
    return true;
  } catch {
    return false;
  }
}

/** Vocabulary words of the mission that the text uses (the word itself or one of its listed forms). */
export function wordsUsed(mission, text) {
  const s = spaced(text);
  return (mission.vocabulary || [])
    .filter((v) =>
      [v.word, ...(v.aliases || [])].some((w) => s.includes(` ${String(w).toLowerCase()} `)),
    )
    .map((v) => v.word);
}

/** Grow one stage for each word used that has not grown yet in `seen`. Returns the new garden and what grew. */
export function growGarden(garden, used, seen = new Set()) {
  const words = { ...garden.words };
  const grown = [];
  for (const w of used) {
    if (seen.has(w)) continue;
    const from = words[w] || 0;
    const to = Math.min(MAX_STAGE, from + 1);
    words[w] = to;
    seen.add(w);
    if (to !== from) grown.push({ word: w, from, to });
  }
  return { garden: { ...garden, words }, grown };
}

const plural = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;
export const gardenSize = (garden) => Object.keys(garden.words).length;
export const bloomCount = (garden) =>
  Object.values(garden.words).filter((n) => n >= MAX_STAGE).length;

const flower = (stage) => {
  const stem = '<path d="M20 52V28" stroke="#2a7f56" stroke-width="3" stroke-linecap="round"/>';
  if (stage <= 0) return '<circle cx="20" cy="52" r="3" fill="#8a5a2b"/>';
  if (stage === 1)
    return `<circle cx="20" cy="54" r="3" fill="#8a5a2b"/>${stem.replace("M20 52V28", "M20 52V40")}<ellipse cx="14" cy="40" rx="6" ry="3.5" fill="#2a7f56"/>`;
  if (stage === 2)
    return `${stem}<ellipse cx="13" cy="38" rx="7" ry="4" fill="#2a7f56"/><circle cx="20" cy="26" r="5" fill="#1fa6a2"/>`;
  const petals = [0, 60, 120, 180, 240, 300]
    .map(
      (a) =>
        `<ellipse cx="20" cy="17" rx="4.5" ry="8" fill="#f2c15b" transform="rotate(${a} 20 26)"/>`,
    )
    .join("");
  return `${stem}<ellipse cx="13" cy="40" rx="7" ry="4" fill="#2a7f56"/>${petals}<circle cx="20" cy="26" r="5" fill="#17324d"/>`;
};

const STAGE_LABEL = [
  ["not planted", "sin plantar"],
  ["seed", "semilla"],
  ["sprout", "brote"],
  ["bloom", "flor"],
];

/** The garden for this mission's words, with a text twin per flower. `grown` words get a one-time pop. */
export function gardenHTML(I, mission, garden, grown = []) {
  const growing = new Set(grown.map((g) => g.word));
  const items = (mission.vocabulary || []).map((v) => {
    const stage = garden.words[v.word] || 0;
    const [en, es] = STAGE_LABEL[stage];
    return html`<li class="fl-bloom${growing.has(v.word) ? " is-new" : ""}" data-stage="${stage}">
      <svg viewBox="0 0 40 60" width="40" height="60" aria-hidden="true" focusable="false">
        ${raw(flower(stage))}
      </svg>
      <span class="fl-bloom-word" lang="en">${v.word}</span>
      <span class="fl-bloom-stage">${I.T(en, es)}</span>
    </li>`;
  });
  return html`<section
    class="fl-garden"
    aria-label="${I.S("My word garden", "Mi jardín de palabras")}"
  >
    <h4>${I.T("My word garden", "Mi jardín de palabras")}</h4>
    <p class="fl-garden-help">
      ${I.T("Use a mission word in your answer and its flower grows.", "Usa una palabra de la misión en tu respuesta y su flor crece.")}
    </p>
    <ul class="fl-garden-row">
      ${items}
    </ul>
    <div class="fl-garden3d" data-fl-garden3d>
      <button type="button" class="fl-curve-roll" data-fl-garden-3d><span aria-hidden="true">🌱</span> ${I.T("View my garden in 3D", "Ver mi jardín en 3D")}</button>
    </div>
    <p class="fl-garden-total" role="status">
      ${I.T(`${plural(gardenSize(garden), "word")} planted · ${bloomCount(garden)} in bloom · ${plural(garden.curveballs, "curveball")} handled`, `${plural(gardenSize(garden), "palabra")} ${gardenSize(garden) === 1 ? "plantada" : "plantadas"} · ${bloomCount(garden)} en flor · ${plural(garden.curveballs, "giro")} ${garden.curveballs === 1 ? "superado" : "superados"}`)}
      ${grown.length ? I.T(` Just grew: ${grown.map((g) => g.word).join(", ")}.`, ` Acaba de crecer: ${grown.map((g) => g.word).join(", ")}.`) : ""}
    </p>
  </section>`;
}
