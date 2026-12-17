// Lantern Harbor: the pure rules. No DOM, no WebGL, no sound: every outcome the student sees is decided here from
// the words of the call and the harbor data, so the 3D scene, the flat view and the tests all agree.
//
// A harbor is a list of things { id, kind, color, size, place, mark }. A call is an ordered list of words
// [{ cat, val }]. A thing fits a call when it has every feature the call names. The call is sent to Pip's crane:
//   exactly the wish fits  -> "deliver"   (a lantern lights)
//   several things fit     -> "many"      (Pip asks for more words; costs a spark only at Stretch)
//   one other thing fits   -> "wrong"     (the wrong cargo is lifted and dropped; costs a spark)
//   nothing fits           -> "none"      (no cost)

export const CATS = ["size", "color", "kind", "mark", "place"]; // English order inside a call
export const SPARKS = 3;
export const CALLS_PER_NIGHT = 4;
export const NIGHTS = 3;

/** Word tiles. [en, es] pairs; Spanish is an unreviewed draft. */
export const WORDS = {
  size: { big: ["big", "grande"], small: ["small", "pequeño"] },
  color: { red: ["red", "rojo"], blue: ["blue", "azul"], yellow: ["yellow", "amarillo"], green: ["green", "verde"] },
  kind: { boat: ["boat", "barco"], fish: ["fish", "pez"], duck: ["duck", "pato"], ball: ["ball", "pelota"], star: ["star", "estrella"] },
  mark: { flag: ["with a flag", "con una bandera"], stripes: ["with stripes", "con rayas"] },
  place: {
    dock: ["on the dock", "en el muelle"],
    water: ["in the water", "en el agua"],
    bridge: ["under the bridge", "debajo del puente"],
    rock: ["next to the rock", "al lado de la roca"],
    rocks: ["between the rocks", "entre las rocas"],
  },
};
export const CAT_NAME = {
  size: ["size word", "palabra de tamaño"],
  color: ["color word", "palabra de color"],
  kind: ["thing word", "palabra de cosa"],
  mark: ["“with” word", "palabra con “con”"],
  place: ["place word", "palabra de lugar"],
};
// What a hint may say about a category without naming the missing word.
export const CAT_HINT = {
  size: ["Some of them are big and some are small.", "Algunos son grandes y otros son pequeños."],
  color: ["They are not all the same color.", "No todos son del mismo color."],
  kind: ["They are different kinds of things.", "Son cosas de distintos tipos."],
  mark: ["Look closely: some have something extra on them.", "Mira bien: algunos tienen algo más encima."],
  place: ["They are in different places in the harbor.", "Están en distintos lugares del puerto."],
};

/** Each band: which word groups it uses, how many things, and which features each night's wishes need. */
export const BANDS = {
  K: {
    cats: ["color", "kind"],
    kinds: ["boat", "fish", "duck", "ball"],
    colors: ["red", "blue", "yellow", "green"],
    sizes: ["big"],
    places: ["water"],
    marks: [],
    count: [4, 4, 5],
    needs: [["color"], ["kind"], ["color", "kind"]],
  },
  1: {
    cats: ["size", "color", "kind", "place"],
    kinds: ["boat", "fish", "duck", "ball", "star"],
    colors: ["red", "blue", "yellow", "green"],
    sizes: ["big", "small"],
    places: ["dock", "water", "bridge"],
    marks: [],
    count: [5, 6, 6],
    needs: [["color", "kind"], ["size", "kind"], ["kind", "place"]],
  },
  "2-3": {
    cats: ["size", "color", "kind", "mark", "place"],
    kinds: ["boat", "fish", "duck", "ball", "star"],
    colors: ["red", "blue", "yellow", "green"],
    sizes: ["big", "small"],
    places: ["dock", "bridge", "rock", "rocks"],
    marks: ["flag", "stripes", ""],
    count: [6, 7, 7],
    needs: [["size", "color", "kind"], ["color", "kind", "place"], ["size", "kind", "mark"]],
  },
  // Grades 3-5 and 6-8 get the same harbor with more look-alikes, so a call needs three or four exact words.
  "3-5": {
    cats: ["size", "color", "kind", "mark", "place"],
    kinds: ["boat", "fish", "duck", "ball", "star"],
    colors: ["red", "blue", "yellow", "green"],
    sizes: ["big", "small"],
    places: ["dock", "water", "bridge", "rock", "rocks"],
    marks: ["flag", "stripes", ""],
    count: [7, 8, 8],
    needs: [["size", "color", "kind"], ["color", "kind", "mark"], ["size", "color", "kind", "place"]],
  },
  "6-8": {
    cats: ["size", "color", "kind", "mark", "place"],
    kinds: ["boat", "fish", "duck", "ball", "star"],
    colors: ["red", "blue", "yellow", "green"],
    sizes: ["big", "small"],
    places: ["dock", "water", "bridge", "rock", "rocks"],
    marks: ["flag", "stripes", ""],
    count: [8, 9, 9],
    needs: [["size", "color", "kind", "place"], ["color", "kind", "mark", "place"], ["size", "color", "kind", "mark"]],
  },
};
export const bandOf = (band) => (BANDS[band] ? band : "K");

// ── seeded randomness (same algorithm as engine.js rng, kept here so the rules stay import-free) ─────────────────
export function rand(seed) {
  let t = (Math.floor(seed) || 1) >>> 0;
  const next = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.pick = (list) => list[next.int(list.length)];
  return next;
}

const valuesOf = (cfg, cat) =>
  ({ size: cfg.sizes, color: cfg.colors, kind: cfg.kinds, mark: cfg.marks, place: cfg.places })[cat];
export const PLACE_ROOM = { water: 6, dock: 4, bridge: 4, rock: 4, rocks: 4 };
const sameThing = (a, b) => CATS.every((c) => (a[c] || "") === (b[c] || ""));

/** Does thing `t` have every feature the call names? */
export function fits(t, words) {
  return words.every((w) => (t[w.cat] || "") === w.val);
}
export const matches = (harbor, words) => harbor.filter((t) => fits(t, words));

/** Feature groups that tell the wish apart from everything else, smallest first. */
export function clearSets(harbor, wishId, cats) {
  const wish = harbor.find((t) => t.id === wishId);
  const usable = cats.filter((c) => wish[c]);
  const out = [];
  for (let mask = 1; mask < 1 << usable.length; mask += 1) {
    const set = usable.filter((_, i) => mask & (1 << i));
    const words = set.map((cat) => ({ cat, val: wish[cat] }));
    if (matches(harbor, words).length === 1) out.push(set);
  }
  return out.sort((a, b) => a.length - b.length);
}
export const fewestWords = (harbor, wishId, cats) => clearSets(harbor, wishId, cats)[0]?.length || 0;

/**
 * Build the harbor for one call. The wish needs every feature group in `need`: for each needed group there is a
 * look-alike that differs only there, so leaving that word out makes the call fit two things.
 */
export function makeHarbor(band, night, call, seed) {
  const cfg = BANDS[bandOf(band)];
  const need = cfg.needs[Math.min(night, cfg.needs.length - 1)];
  const count = cfg.count[Math.min(night, cfg.count.length - 1)];
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const r = rand(seed * 977 + night * 131 + call * 17 + attempt * 7919 + 1);
    const thing = () => ({
      size: r.pick(cfg.sizes),
      color: r.pick(cfg.colors),
      kind: r.pick(cfg.kinds),
      mark: cfg.marks.length ? r.pick(cfg.marks) : "",
      place: r.pick(cfg.places),
    });
    const wish = thing();
    const list = [wish];
    // one look-alike per needed group: same on every other needed group, different on this one
    for (const cat of need) {
      const other = valuesOf(cfg, cat).filter((v) => v !== wish[cat]);
      if (!other.length) continue;
      // a look-alike shares everything with the wish except this one group, so this word is the one that tells them apart
      const look = { ...wish, [cat]: r.pick(other) };
      list.push(look);
    }
    while (list.length < count) list.push(thing());
    // no two things may be identical, and no place may be crowded
    if (list.some((a, i) => list.some((b, j) => j > i && sameThing(a, b)))) continue;
    const per = {};
    list.forEach((t) => { per[t.place] = (per[t.place] || 0) + 1; });
    if (Object.entries(per).some(([p, n]) => n > (PLACE_ROOM[p] || 3))) continue;
    // shuffle, then give ids and slots
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = r.int(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    const harbor = list.map((t, i) => ({ id: `t${i}`, ...t }));
    const wishId = harbor[list.indexOf(wish)].id;
    const sets = clearSets(harbor, wishId, cfg.cats);
    if (!sets.length || sets[0].length !== need.length) continue;
    // the needed groups themselves must work as a clear call
    if (!sets.some((s) => s.length === need.length && need.every((c) => s.includes(c)))) continue;
    // place every thing: slot index within its place
    const used = {};
    harbor.forEach((t) => { t.slot = used[t.place] = (used[t.place] ?? -1) + 1; });
    return { harbor, wishId, need: [...need], fewest: sets[0].length };
  }
  throw new Error(`lantern-harbor: could not build a harbor for ${band} night ${night} call ${call}`);
}

/** Starter and Core keep one word per group, in English order. Stretch keeps the order the student chose. */
export function addWord(words, cat, val, { ordered }) {
  const has = words.findIndex((w) => w.cat === cat);
  if (ordered) {
    if (has >= 0 && words[has].val === val) return words.filter((_, i) => i !== has);
    if (has >= 0) return words.map((w, i) => (i === has ? { cat, val } : w));
    return [...words, { cat, val }];
  }
  if (has >= 0 && words[has].val === val) return words.filter((_, i) => i !== has);
  const next = words.filter((w) => w.cat !== cat).concat({ cat, val });
  return next.sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
}

/** English order: size, color, thing, then "with…" and place phrases in either order. */
export function orderProblem(words) {
  const rank = (cat) => (cat === "mark" || cat === "place" ? 3 : CATS.indexOf(cat));
  for (let i = 1; i < words.length; i += 1) {
    if (rank(words[i].cat) < rank(words[i - 1].cat)) return { before: words[i].cat, after: words[i - 1].cat };
  }
  return null;
}

/** The call as English (and Spanish draft) text. With no thing word, English says "one". */
export function callText(words, lang = "en") {
  const k = lang === "es" ? 1 : 0;
  const w = (x) => WORDS[x.cat][x.val][k];
  if (!words.length) return lang === "es" ? "…" : "…";
  if (lang === "es") {
    // Spanish draft keeps the student's word order for display only; it is a gloss, not a judged sentence.
    return words.map(w).join(" ");
  }
  const parts = words.map((x) => w(x));
  const hasKind = words.some((x) => x.cat === "kind");
  if (!hasKind) {
    const firstPhrase = words.findIndex((x) => x.cat === "mark" || x.cat === "place");
    const at = firstPhrase < 0 ? parts.length : firstPhrase;
    parts.splice(at, 0, "one");
  }
  return `the ${parts.join(" ")}`;
}

/** Plain description of a thing, for screen readers and the flat view. */
export function describe(t, lang = "en") {
  const k = lang === "es" ? 1 : 0;
  const bits = [];
  if (lang === "es") {
    bits.push(WORDS.kind[t.kind][1], WORDS.size[t.size][1], WORDS.color[t.color][1]);
    if (t.mark) bits.push(WORDS.mark[t.mark][1]);
    bits.push(WORDS.place[t.place][1]);
    return bits.join(", ");
  }
  bits.push(`${WORDS.size[t.size][k]} ${WORDS.color[t.color][k]} ${WORDS.kind[t.kind][k]}`);
  if (t.mark) bits.push(WORDS.mark[t.mark][k]);
  bits.push(WORDS.place[t.place][k]);
  return bits.join(", ");
}

/** Send a call. Pure: returns the outcome and the ids it touches. */
export function judgeCall(harbor, wishId, words) {
  const fit = matches(harbor, words);
  if (!words.length || !fit.length) return { type: "none", ids: [] };
  if (fit.length > 1) return { type: "many", ids: fit.map((t) => t.id) };
  if (fit[0].id === wishId) return { type: "deliver", ids: [wishId] };
  return { type: "wrong", ids: [fit[0].id] };
}

/** Which word group would help next (for hints). Never returns the word itself. */
export function missingGroup(harbor, wishId, words, cats) {
  const wish = harbor.find((t) => t.id === wishId);
  const wrongWord = words.find((w) => wish[w.cat] !== w.val);
  if (wrongWord) return { wrong: wrongWord.cat };
  const named = new Set(words.map((w) => w.cat));
  const left = (set) => set.filter((c) => !named.has(c)).length;
  const best = clearSets(harbor, wishId, cats).sort((a, b) => left(a) - left(b) || a.length - b.length)[0];
  return { cat: best?.find((c) => !named.has(c)) || null };
}
