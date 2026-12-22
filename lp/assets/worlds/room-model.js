// Listening Room: the people in a listening set's conversation, placed in a small 3D room, and what the student has
// heard each of them say. Pure (no DOM, storage or network) so the rules are tested in node.
//
// Key Language Use: the conversation's own (Narrate, Inform, Explain, Argue). What the room adds is a listening
// strategy: keep track of WHO said each thing. The room never shows the words of a line, only line numbers, so it
// cannot answer a question for the student; replaying a speaker's lines is the same re-listening the line dots allow.

/** One centerpiece per kind of conversation, chosen from the set's setting and title (first match wins). */
export const PROPS = [
  { id: "plant", re: /\bplant|seed|bean|grow|garden|food web|willow/i },
  { id: "chart", re: /\bchart|graph|survey|vote/i },
  { id: "book", re: /\bstory|book|reads? .*aloud|poem|folktale|tale\b/i },
  { id: "town", re: /\btown council|council|decision|neighborhood|debate/i },
  { id: "magnet", re: /\bmagnet|circuit|bulb|battery/i },
  { id: "recycle", re: /\brecycl|trash|school job|clean/i },
  { id: "prices", re: /\bprice|unit rate|cost|supply|store/i },
  { id: "maps", re: /\bmaps?\b|history|trade route|oasis|mail carrier|letter/i },
  { id: "stations", re: /\bstations?\b|playground|field day/i },
  { id: "cups", re: /\bheat|cup|temperature|insulat|ice/i },
];

export function propFor(setting = "", title = "") {
  const hay = `${setting} ${title}`;
  return PROPS.find((p) => p.re.test(hay))?.id || "board";
}

/**
 * Where everyone stands: adults at the board side, students on an arc facing the middle, in cast order.
 * Returns [{ n, name, role, x, z, face }] in world units; `face` is the angle each person looks toward the centre.
 */
export function seats(cast) {
  const people = cast.length ? cast : [];
  const k = people.length;
  return people.map((c, i) => {
    const t = k > 1 ? i / (k - 1) : 0.5;
    const a = (-0.55 + t * 1.1) * Math.PI * 0.62;
    const r = c.role === "adult" ? 3.1 : 3.4;
    const x = Math.sin(a) * r;
    const z = 0.6 + Math.cos(a) * r * 0.55;
    return { n: c.n, name: c.name, role: c.role, x, z, face: Math.atan2(-x, -(z - 0.4)) };
  });
}

/** Each speaker's line indices (0-based), in order: { castN: [i, ...] }. */
export function linesBy(lines, cast) {
  const out = Object.fromEntries(cast.map((c) => [c.n, []]));
  lines.forEach((l, i) => {
    const who = cast.find((c) => c.name === l.speaker);
    if (who) out[who.n].push(i);
  });
  return out;
}

/** The line numbers (1-based) the student has heard each speaker say, from the set of heard line indices. */
export function heardBy(heard, lines, cast) {
  const all = linesBy(lines, cast);
  return Object.fromEntries(
    Object.entries(all).map(([n, idx]) => [n, idx.filter((i) => heard.has(i)).map((i) => i + 1)]),
  );
}

/** The room for a set: { prop, seats, linesBy }. */
export function roomModel({ script = [], cast = [], setting = "", title = "" }) {
  return { prop: propFor(setting, title), seats: seats(cast), linesBy: linesBy(script, cast) };
}
