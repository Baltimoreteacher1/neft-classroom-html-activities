// Future Language Lab — which of the four language domains (WIDA: Listening, Speaking, Reading, Writing)
// each mission really asks the learner to practise.
//
// The rule is evidence, not decoration: a domain is listed only when the mission's own tasks use it.
//   Reading   — clue reading / data reading before the answer
//   Writing   — the draft the learner builds and tests (every mission)
//   Listening — a character or partner model the learner listens to and answers
//   Speaking  — a spoken take (Say it) that the mission records or the partner speaks back
//
// Keeping this in one table means the hub cards, the domain filter and the teacher table can never disagree.

import { ICONS } from "../util.js";

export const DOMAINS = Object.freeze([
  { id: "listening", en: "Listening", es: "Escuchar", icon: "listening" },
  { id: "reading", en: "Reading", es: "Leer", icon: "reading" },
  { id: "speaking", en: "Speaking", es: "Hablar", icon: "speaking" },
  { id: "writing", en: "Writing", es: "Escribir", icon: "writing" },
]);

const BY_SYSTEM = Object.freeze({
  worlds: ["reading", "writing"],
  simulations: ["reading", "writing"],
  encounters: ["listening", "speaking", "writing"],
  voice: ["listening", "speaking", "writing"],
  director: ["writing", "speaking"],
  council: ["reading", "writing", "speaking"],
});

const ORDER = DOMAINS.map((d) => d.id);
const META = Object.fromEntries(DOMAINS.map((d) => [d.id, d]));

/** Domain ids the mission practises, in the fixed WIDA order. */
export function missionDomainIds(mission) {
  const ids = BY_SYSTEM[mission?.system] || ["writing"];
  const out = ORDER.filter((id) => ids.includes(id));
  // A mission that records speech also practises listening (you hear your own take back before you test it).
  if (mission?.system === "voice" && !out.includes("listening")) out.unshift("listening");
  return out;
}

export function missionDomains(mission) {
  return missionDomainIds(mission).map((id) => META[id]);
}

/** Small chip row for a mission card, e.g. "Read · Write". */
export function domainChips(mission) {
  return missionDomains(mission)
    .map(
      (d) =>
        `<span class="fl-domain-chip"><svg class="ico" aria-hidden="true" focusable="false"><use href="${ICONS}#${d.icon}"></use></svg>${d.en}</span>`,
    )
    .join("");
}

/** How many missions in a list practise each domain — used by the hub filter counts. */
export function domainCounts(missions) {
  const counts = Object.fromEntries(ORDER.map((id) => [id, 0]));
  for (const m of missions) for (const id of missionDomainIds(m)) counts[id] += 1;
  return counts;
}
