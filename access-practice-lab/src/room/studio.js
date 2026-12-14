// Pure rules for the skill-room "studio" layer (src/views/room.js): the three-step path for today, the Four
// Studios compass, the skill-map constellation and the progress-ring celebration. No DOM and no storage, so
// tools/access-room-studio.test.mjs can check every rule in node.
//
// Rules this file keeps:
//  * Real data only. Steps point at activities that exist in the room's (grade-focused) list; nothing here
//    invents progress, and a finished activity is never called mastered.
//  * Exactly three steps at most (Warm up, Main, Stretch), so the room never opens with a wall of choices.
//  * Key Language Uses (Narrate, Inform, Explain, Argue) are named as practice, never as a level or score.
//  * The celebration memory lives in this module for this visit only: no new storage key, nothing leaves the tab.

/** The studios in Four-Domain Quest order. */
export const STUDIO_ORDER = ["Listening", "Speaking", "Reading", "Writing"];

/** Bands with a Context Lab and a Four-Domain Quest (src/views/domain-lab.js, src/views/four-domains.js). */
export const CONTEXT_BANDS = ["3-5", "6-8"];

/** One short line per hop: why the studio you are visiting connects to the one you are in. [en, es]. */
export const CONNECTIONS = {
  Listening: {
    Speaking: [
      "Words you hear today become words you say.",
      "Las palabras que escuchas hoy se vuelven palabras que dices.",
    ],
    Reading: [
      "Catch the main idea by ear, then find it on the page.",
      "Capta la idea principal al escuchar y luego búscala en la página.",
    ],
    Writing: [
      "Notes from listening turn into your own sentences.",
      "Tus notas al escuchar se convierten en tus propias oraciones.",
    ],
  },
  Speaking: {
    Listening: [
      "Good talk starts with careful listening.",
      "Una buena conversación empieza al escuchar con atención.",
    ],
    Reading: [
      "Read to find ideas worth talking about.",
      "Lee para encontrar ideas de las que vale la pena hablar.",
    ],
    Writing: ["Say it first, then write it down.", "Primero dilo y luego escríbelo."],
  },
  Reading: {
    Listening: [
      "Hear the same school words out loud.",
      "Escucha en voz alta las mismas palabras de la escuela.",
    ],
    Speaking: ["Explain what you read to a partner.", "Explícale a un compañero lo que leíste."],
    Writing: [
      "Evidence you find becomes evidence you write.",
      "La evidencia que encuentras se vuelve evidencia que escribes.",
    ],
  },
  Writing: {
    Listening: [
      "Listen for sentence patterns you can use.",
      "Escucha patrones de oraciones que puedes usar.",
    ],
    Speaking: [
      "Try your ideas out loud before you write.",
      "Prueba tus ideas en voz alta antes de escribir.",
    ],
    Reading: [
      "Read like a writer: notice how sentences are built.",
      "Lee como escritor: fíjate en cómo se construyen las oraciones.",
    ],
  },
};

/** Minutes in an activity's time label ("5 min", "6-8 min"); unknown sorts last. */
export function minutesOf(time) {
  const m = /(\d+)/.exec(String(time ?? ""));
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

/**
 * The warm-up: the shortest activity that is not done and is not the main one (first in teaching order on a tie).
 * When every other activity is done, a short finished one comes back as a review.
 */
export function pickWarmUp(list, isDone, mainId) {
  const main = list.find((a) => a?.id === mainId);
  // Two activities can share a title; the warm-up should never look like the main step.
  const others = list.filter((a) => a && a.id !== mainId && a.title !== main?.title);
  if (!others.length) return null;
  const shortest = (items) =>
    items.reduce((best, a) => (minutesOf(a.time) < minutesOf(best.time) ? a : best), items[0]);
  const open = others.filter((a) => !isDone(a.id));
  if (open.length) return { activity: shortest(open), review: false };
  return { activity: shortest(others), review: true };
}

/**
 * Today's path: [warm, main, stretch], each { kind, activity?, href?, done, review }.
 * `stretch` is a link the view builds (Context Lab) or null; without it the next open activity stretches instead.
 */
export function pathToday({ list, isDone, main, stretch = null }) {
  if (!main) return [];
  const steps = [];
  const warm = pickWarmUp(list, isDone, main.id);
  if (warm)
    steps.push({
      kind: "warm",
      activity: warm.activity,
      done: isDone(warm.activity.id),
      review: warm.review,
    });
  steps.push({ kind: "main", activity: main, done: isDone(main.id), review: false });
  if (stretch) steps.push({ kind: "stretch", href: stretch, done: false, review: false });
  else {
    const used = new Set(steps.map((s) => s.activity.id));
    const more = list.find((a) => !used.has(a.id) && !isDone(a.id));
    if (more) steps.push({ kind: "stretch", activity: more, done: false, review: false });
  }
  return steps.slice(0, 3);
}

/** The compass: one tile per studio that exists in this band, in quest order, the current one marked. */
export function compassTiles(current, available) {
  const has = new Set(available);
  return STUDIO_ORDER.filter((d) => has.has(d)).map((domain) => ({
    domain,
    current: domain === current,
    why: domain === current ? null : CONNECTIONS[current]?.[domain] || null,
  }));
}

/**
 * Skill-map stars for the strands: progress 0..1 and a state ("open", "started", "full").
 * Points zig-zag along a gentle path inside a viewBox `width` x `height`.
 */
export function constellation(strands, { height = 64, gap = 44, pad = 18 } = {}) {
  const n = strands.length;
  const width = Math.max(pad * 2 + gap * Math.max(n - 1, 1), 120);
  const step = n > 1 ? (width - pad * 2) / (n - 1) : 0;
  // A repeating rise-and-fall so neighbours never sit on one line.
  const lift = [0.62, 0.28, 0.5, 0.18, 0.7, 0.36, 0.56, 0.24];
  const stars = strands.map((s, i) => {
    const total = Math.max(0, s.total || 0);
    const done = Math.min(Math.max(0, s.done || 0), total);
    const progress = total ? done / total : 0;
    return {
      x: Math.round((n > 1 ? pad + step * i : width / 2) * 10) / 10,
      y: Math.round(height * lift[i % lift.length] * 10) / 10,
      progress,
      state: progress >= 1 ? "full" : progress > 0 ? "started" : "open",
    };
  });
  return {
    width,
    height,
    stars,
    lit: stars.filter((s) => s.state !== "open").length,
    full: stars.filter((s) => s.state === "full").length,
  };
}

/**
 * Ring memory for this visit. Returns how many more activities are done than when this room was last drawn in
 * this tab (0 on the first visit, when nothing went up, or after progress was cleared).
 */
export function ringAdvance(memory, key, done) {
  const before = memory.get(key);
  memory.set(key, done);
  return typeof before === "number" && done > before ? done - before : 0;
}
