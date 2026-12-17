// Tidepool Twins: the pure rules. No DOM, no WebGL, no sound: every outcome the student sees is decided here from the
// word tiles of the sentence and the creatures' data, so the 3D scene, the picture view and the tests all agree.
//
// A pair (or, at grades 3-8, a trio) of sea creatures is an "item": [{ kind, size, speed, color, colorful, legs, arms,
// shell }]. The gull keeps mixing them up. The student builds a sentence from tiles; judgeSentence() parses it and
// checks it against the creatures:
//   true and it tells them apart          -> "home"  (each creature goes to its own rock pool, a pearl lights)
//   false (reversed, wrong word, "both")  -> "wave"  (a wave washes in and one of 3 shells is lost)
//   true but they are the same on it      -> "same"  (no cost: "they're both ___, tell me a difference")
//   not an English sentence yet           -> "form"  (no cost: what to fix, e.g. "fewer legs", "has … than")
// Physics and effects never decide anything.

export const SHELLS = 3;
export const PAIRS_PER_ROUND = 4;
export const ROUNDS = 3;

export const KINDS = ["crab", "snail", "starfish", "fish", "shrimp", "octopus"];
/** What a kind always has (legs and arms are real counts: a crab's ten legs include its two claws). */
export const KIND = {
  crab: { legs: 10, arms: 0, shell: true, size: [1, 4], speed: [2, 3] },
  snail: { legs: 0, arms: 0, shell: true, size: [1, 3], speed: [1, 2] },
  starfish: { legs: 0, arms: 5, shell: false, size: [2, 4], speed: [1, 2] },
  fish: { legs: 0, arms: 0, shell: false, size: [1, 4], speed: [3, 4] },
  shrimp: { legs: 10, arms: 0, shell: true, size: [1, 2], speed: [2, 4] },
  octopus: { legs: 0, arms: 8, shell: false, size: [2, 4], speed: [2, 4] },
};
export const COLORS = ["red", "orange", "yellow", "blue", "green"];
/** Numeric features a sentence can compare. colorful = how many colors the creature has (1 to 3). */
export const FEATS = ["size", "speed", "legs", "arms", "colorful"];

// ── word tiles: id -> { en, es, role, ... }. Spanish is an unreviewed draft. ─────────────────────────────────────
const t = (en, es, role, extra = {}) => ({ en, es, role, ...extra });
export const TILES = {
  crab: t("the crab", "el cangrejo", "n"),
  snail: t("the snail", "el caracol", "n"),
  starfish: t("the starfish", "la estrella de mar", "n"),
  fish: t("the fish", "el pez", "n"),
  shrimp: t("the shrimp", "el camarón", "n"),
  octopus: t("the octopus", "el pulpo", "n"),
  is: t("is", "es", "v"),
  has: t("has", "tiene", "v"),
  than: t("than", "que", "w"),
  but: t("but", "pero", "w"),
  "both-are": t("Both are", "Los dos son", "w"),
  "both-have": t("Both have", "Los dos tienen", "w"),
  whereas: t("whereas", "mientras que", "j"),
  however: t("However,", "Sin embargo,", "j"),
  "does-not": t("does not", "no", "w"),
  // comparatives
  bigger: t("bigger", "más grande", "c", { feat: "size", dir: 1, verb: "is" }),
  smaller: t("smaller", "más pequeño", "c", { feat: "size", dir: -1, verb: "is" }),
  faster: t("faster", "más rápido", "c", { feat: "speed", dir: 1, verb: "is" }),
  slower: t("slower", "más lento", "c", { feat: "speed", dir: -1, verb: "is" }),
  "more-legs": t("more legs", "más patas", "c", { feat: "legs", dir: 1, verb: "has" }),
  "fewer-legs": t("fewer legs", "menos patas", "c", { feat: "legs", dir: -1, verb: "has" }),
  "more-arms": t("more arms", "más brazos", "c", { feat: "arms", dir: 1, verb: "has" }),
  "fewer-arms": t("fewer arms", "menos brazos", "c", { feat: "arms", dir: -1, verb: "has" }),
  "more-colorful": t("more colorful", "más colorido", "c", { feat: "colorful", dir: 1, verb: "is" }),
  "less-colorful": t("less colorful", "menos colorido", "c", { feat: "colorful", dir: -1, verb: "is" }),
  // superlatives
  biggest: t("the biggest", "el más grande", "s", { feat: "size", dir: 1, verb: "is" }),
  smallest: t("the smallest", "el más pequeño", "s", { feat: "size", dir: -1, verb: "is" }),
  fastest: t("the fastest", "el más rápido", "s", { feat: "speed", dir: 1, verb: "is" }),
  slowest: t("the slowest", "el más lento", "s", { feat: "speed", dir: -1, verb: "is" }),
  "most-legs": t("the most legs", "la mayor cantidad de patas", "s", { feat: "legs", dir: 1, verb: "has" }),
  "fewest-legs": t("the fewest legs", "la menor cantidad de patas", "s", { feat: "legs", dir: -1, verb: "has" }),
  "most-arms": t("the most arms", "la mayor cantidad de brazos", "s", { feat: "arms", dir: 1, verb: "has" }),
  "fewest-arms": t("the fewest arms", "la menor cantidad de brazos", "s", { feat: "arms", dir: -1, verb: "has" }),
  "most-colorful": t("the most colorful", "el más colorido", "s", { feat: "colorful", dir: 1, verb: "is" }),
  "least-colorful": t("the least colorful", "el menos colorido", "s", { feat: "colorful", dir: -1, verb: "is" }),
  // plain describing words for whereas / however
  big: t("big", "grande", "p", { feat: "size", dir: 1 }),
  small: t("small", "pequeño", "p", { feat: "size", dir: -1 }),
  fast: t("fast", "rápido", "p", { feat: "speed", dir: 1 }),
  slow: t("slow", "lento", "p", { feat: "speed", dir: -1 }),
  // things both can share
  red: t("red", "rojos", "a", { attr: "color", both: "both-are" }),
  orange: t("orange", "anaranjados", "a", { attr: "color", both: "both-are" }),
  yellow: t("yellow", "amarillos", "a", { attr: "color", both: "both-are" }),
  blue: t("blue", "azules", "a", { attr: "color", both: "both-are" }),
  green: t("green", "verdes", "a", { attr: "color", both: "both-are" }),
  shell: t("a shell", "caparazón", "a", { attr: "shell", both: "both-have" }),
  // look-alike forms that are not English (grades 3-8): judged as "form", never as true or false
  "less-legs": t("less legs", "menos patas", "c", { feat: "legs", dir: -1, verb: "has", bad: "fewer" }),
  "less-arms": t("less arms", "menos brazos", "c", { feat: "arms", dir: -1, verb: "has", bad: "fewer" }),
  "more-big": t("more big", "más grande", "c", { feat: "size", dir: 1, verb: "is", bad: "er" }),
};
export const COMPS = Object.keys(TILES).filter((k) => TILES[k].role === "c" && !TILES[k].bad);
export const SUPS = Object.keys(TILES).filter((k) => TILES[k].role === "s");
export const PLAINS = ["big", "small", "fast", "slow"];
export const ATTRS = [...COLORS, "shell"];
export const CONJS = ["whereas", "however"];
const OPPOSITE = { big: "small", small: "big", fast: "slow", slow: "fast" };

/** Feature families, for hints and "same" feedback. A hint names the family, never the word. */
export const FAMILY = {
  size: {
    hint: ["Look at how much room each one takes up in the pool.", "Mira cuánto espacio ocupa cada uno en la poza."],
    same: ["They are the same size.", "Son del mismo tamaño."],
  },
  speed: {
    hint: ["Look at the trails behind them: how far did each one go?", "Mira los rastros detrás de ellos: ¿qué tan lejos llegó cada uno?"],
    same: ["They moved the same distance.", "Se movieron la misma distancia."],
  },
  legs: {
    hint: ["Count what each one walks on.", "Cuenta con qué camina cada uno."],
    same: ["They have the same number of legs.", "Tienen el mismo número de patas."],
  },
  arms: {
    hint: ["Count what reaches out from each body.", "Cuenta lo que sale del cuerpo de cada uno."],
    same: ["They have the same number of arms.", "Tienen el mismo número de brazos."],
  },
  colorful: {
    hint: ["Count the colors on each one.", "Cuenta los colores de cada uno."],
    same: ["They have the same number of colors.", "Tienen el mismo número de colores."],
  },
  shell: {
    hint: ["Look for something hard each one could hide inside.", "Busca algo duro donde cada uno se podría esconder."],
    same: ["They are the same on that.", "Son iguales en eso."],
  },
};

/**
 * Bands: which features they compare, how many creatures an item shows each round, and which sentence frames each
 * round offers. cmp = "A is ___er than B", both = "Both are red, but A is ___er than B", contrast = "A is big,
 * whereas B is small", shell = "A has a shell, whereas B does not", sup = "A is the ___est" (three creatures).
 */
export const BANDS = {
  K: { feats: ["size"], n: [2, 2, 2], forms: [["cmp"], ["cmp"], ["cmp"]], distract: false },
  1: { feats: ["size", "speed", "legs"], n: [2, 2, 2], forms: [["cmp"], ["cmp"], ["cmp"]], distract: false },
  "2-3": {
    feats: ["size", "speed", "legs", "colorful"],
    n: [2, 2, 2],
    forms: [["cmp"], ["cmp", "both"], ["both", "cmp"]],
    distract: false,
  },
  "3-5": {
    feats: ["size", "speed", "legs", "arms", "colorful"],
    n: [2, 2, 3],
    forms: [["cmp", "both"], ["contrast", "shell"], ["sup"]],
    distract: true,
  },
  "6-8": {
    feats: ["size", "speed", "legs", "arms", "colorful"],
    n: [2, 2, 3],
    forms: [["both", "cmp"], ["contrast", "shell", "cmp"], ["sup"]],
    distract: true,
  },
};
export const bandOf = (band) => (BANDS[band] ? band : "K");

// ── seeded randomness (same algorithm as engine.js rng, kept here so the rules stay import-free) ─────────────────
export function rand(seed) {
  let s = (Math.floor(seed) || 1) >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.pick = (list) => list[next.int(list.length)];
  return next;
}

// ── frames: the slot layout Starter and Core fill in. Stretch builds the same token lists freely. ────────────────
const verbOf = (id) => (id ? TILES[id]?.verb || null : null);
const bothOf = (id) => (id ? TILES[id]?.both || null : null);
export const FRAMES = {
  cmp: { slots: ["n", "c", "n"], build: ([a, c, b]) => [a, verbOf(c), c, "than", b] },
  both: { slots: ["a", "n", "c", "n"], build: ([x, a, c, b]) => [bothOf(x), x, "but", a, verbOf(c), c, "than", b] },
  contrast: { slots: ["n", "p", "j", "n", "p"], build: ([a, x, j, b, y]) => [a, "is", x, j, b, "is", y] },
  shell: { slots: ["n", "j", "n"], build: ([a, j, b]) => [a, "has", "shell", j, b, "does-not"] },
  sup: { slots: ["n", "s"], build: ([a, s]) => [a, verbOf(s), s] },
};
export const SLOT_ROLE = { n: "n", c: "c", s: "s", p: "p", j: "j", a: "a" };

/** Tiles a slot of this role offers, for this band and item (distractors only where the band has them). */
export function slotTiles(role, item, band, { distract = false } = {}) {
  const cfg = BANDS[bandOf(band)];
  if (role === "n") return item.creatures.map((c) => c.kind);
  if (role === "c") {
    const list = COMPS.filter((k) => cfg.feats.includes(TILES[k].feat));
    if (distract && cfg.distract) {
      list.push("more-big", "less-legs");
      if (cfg.feats.includes("arms")) list.push("less-arms");
    }
    return list;
  }
  if (role === "s") {
    const list = SUPS.filter((k) => cfg.feats.includes(TILES[k].feat));
    if (distract && cfg.distract) list.push("less-legs");
    return list;
  }
  if (role === "p") return PLAINS.filter((k) => cfg.feats.includes(TILES[k].feat));
  if (role === "j") return [...CONJS];
  if (role === "a") return [...ATTRS];
  return [];
}

/** Every tile Stretch puts in the free bank for this item. Function words included: the student places them. */
export function bankTiles(item, band) {
  const out = new Set(item.creatures.map((c) => c.kind));
  const add = (...ids) => ids.forEach((id) => out.add(id));
  for (const f of item.forms) {
    if (f === "cmp") add("is", "has", "than", ...slotTiles("c", item, band, { distract: true }));
    if (f === "both") add("both-are", "both-have", ...ATTRS, "but", "is", "has", "than", ...slotTiles("c", item, band, { distract: true }));
    if (f === "contrast") add("is", ...slotTiles("p", item, band), ...CONJS);
    if (f === "shell") add("has", "shell", ...CONJS, "does-not");
    if (f === "sup") add("is", "has", ...slotTiles("s", item, band, { distract: true }));
  }
  return [...out];
}

// ── parse and judge ──────────────────────────────────────────────────────────────────────────────────────────────
const sign = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
const role = (id) => TILES[id]?.role;

/**
 * Read a token list as one of the five sentence shapes. Returns { shape, ... } or { form: code } when it is not an
 * English sentence yet. Codes: empty, fewer, er, verb, twoNames, contrast, both, order.
 */
export function parse(tokens, item) {
  const T = tokens || [];
  if (!T.length) return { form: "empty" };
  if (T.some((id) => !id)) return { form: "empty" };
  const bad = T.find((id) => TILES[id]?.bad);
  if (bad) return { form: TILES[bad].bad, tile: bad };
  const isN = (id) => role(id) === "n" && item.creatures.some((c) => c.kind === id);
  const names = T.filter(isN);
  if (names.length >= 2 && new Set(names).size < names.length) return { form: "twoNames" };
  // A is ___er than B   /   A has more ___ than B
  const cmp = (U) => {
    if (U.length !== 5 || !isN(U[0]) || role(U[2]) !== "c" || U[3] !== "than" || !isN(U[4])) return null;
    if (U[1] !== "is" && U[1] !== "has") return null;
    if (TILES[U[2]].verb !== U[1]) return { form: "verb", want: TILES[U[2]].verb, tile: U[2] };
    return { shape: "cmp", a: U[0], c: U[2], b: U[4] };
  };
  if (T.length === 5) {
    const r = cmp(T);
    if (r) return r;
  }
  // Both are red, but A is ___er than B
  if (T.length === 8 && (T[0] === "both-are" || T[0] === "both-have") && role(T[1]) === "a" && T[2] === "but") {
    if (TILES[T[1]].both !== T[0]) return { form: "both", want: TILES[T[1]].both, tile: T[1] };
    const r = cmp(T.slice(3));
    if (r?.shape) return { ...r, shape: "both", attr: T[1] };
    if (r) return r;
  }
  // A is the ___est   /   A has the most ___
  if (T.length === 3 && isN(T[0]) && role(T[2]) === "s" && (T[1] === "is" || T[1] === "has")) {
    if (TILES[T[2]].verb !== T[1]) return { form: "verb", want: TILES[T[2]].verb, tile: T[2] };
    return { shape: "sup", a: T[0], s: T[2] };
  }
  // A is big, whereas B is small   /   A is big. However, B is small.
  if (T.length === 7 && isN(T[0]) && T[1] === "is" && role(T[2]) === "p" && role(T[3]) === "j" && isN(T[4]) && T[5] === "is" && role(T[6]) === "p") {
    if (OPPOSITE[T[2]] !== T[6]) return { form: "contrast" };
    return { shape: "contrast", a: T[0], x: T[2], j: T[3], b: T[4], y: T[6] };
  }
  // A has a shell, whereas B does not
  if (T.length === 6 && isN(T[0]) && T[1] === "has" && T[2] === "shell" && role(T[3]) === "j" && isN(T[4]) && T[5] === "does-not") {
    return { shape: "shell", a: T[0], j: T[3], b: T[4] };
  }
  return { form: "order" };
}

const get = (item, kind) => item.creatures.find((c) => c.kind === kind);
function compare(item, a, b, feat, dir) {
  const d = get(item, a)[feat] - get(item, b)[feat];
  if (d === 0) return { type: "same", feat };
  return sign(d) === dir ? { type: "home", feat } : { type: "wave", feat, why: "reversed" };
}

/** Judge a sentence (a token list) against the item. Pure. */
export function judgeSentence(item, tokens) {
  const p = parse(tokens, item);
  const r = judgeParsed(item, p);
  return p.a && r.type !== "form" && r.type !== "empty" ? { ...r, subject: p.a } : r;
}
function judgeParsed(item, p) {
  if (p.form) return { type: p.form === "empty" ? "empty" : "form", code: p.form, want: p.want, tile: p.tile };
  if (!item.forms.includes(p.shape)) return { type: "form", code: "order" };
  if (p.shape === "cmp") return { ...compare(item, p.a, p.b, TILES[p.c].feat, TILES[p.c].dir), shape: p.shape };
  if (p.shape === "both") {
    const A = get(item, p.a), B = get(item, p.b);
    const has = (c) => (TILES[p.attr].attr === "shell" ? c.shell : c.color === p.attr);
    if (!has(A) || !has(B)) return { type: "wave", feat: TILES[p.attr].attr, why: "both", shape: p.shape };
    return { ...compare(item, p.a, p.b, TILES[p.c].feat, TILES[p.c].dir), shape: p.shape };
  }
  if (p.shape === "contrast") return { ...compare(item, p.a, p.b, TILES[p.x].feat, TILES[p.x].dir), shape: p.shape };
  if (p.shape === "shell") {
    const A = get(item, p.a), B = get(item, p.b);
    if (A.shell && !B.shell) return { type: "home", feat: "shell", shape: p.shape };
    return { type: "wave", feat: "shell", why: A.shell ? "both" : "reversed", shape: p.shape };
  }
  // sup: the subject must be the one extreme creature
  const f = TILES[p.s].feat, dir = TILES[p.s].dir;
  const vals = item.creatures.map((c) => c[f]);
  const ext = dir > 0 ? Math.max(...vals) : Math.min(...vals);
  if (get(item, p.a)[f] !== ext) return { type: "wave", feat: f, why: "notMost", shape: p.shape };
  if (vals.filter((v) => v === ext).length > 1) return { type: "same", feat: f, shape: p.shape };
  return { type: "home", feat: f, shape: p.shape };
}

/** Every well-formed sentence the item's frames allow, judged. Used for hints, glows, the QA plan and the tests. */
export function candidates(item, band) {
  const out = [];
  const nouns = item.creatures.map((c) => c.kind);
  const pairs = nouns.flatMap((a) => nouns.filter((b) => b !== a).map((b) => [a, b]));
  const push = (frame, slots) => {
    const tokens = FRAMES[frame].build(slots);
    out.push({ frame, slots, tokens, ...judgeSentence(item, tokens) });
  };
  for (const frame of item.forms) {
    if (frame === "cmp") for (const [a, b] of pairs) for (const c of slotTiles("c", item, band)) push(frame, [a, c, b]);
    if (frame === "both") for (const x of ATTRS) for (const [a, b] of pairs) for (const c of slotTiles("c", item, band)) push(frame, [x, a, c, b]);
    if (frame === "contrast") for (const [a, b] of pairs) for (const x of slotTiles("p", item, band)) for (const j of CONJS) push(frame, [a, x, j, b, OPPOSITE[x]]);
    if (frame === "shell") for (const [a, b] of pairs) for (const j of CONJS) push(frame, [a, j, b]);
    if (frame === "sup") for (const a of nouns) for (const s of slotTiles("s", item, band)) push(frame, [a, s]);
  }
  return out;
}
export const winning = (item, band) => candidates(item, band).filter((c) => c.type === "home");

/** How many of the band's features tell the two creatures apart (pairs only). */
export function differences(item, band) {
  const [A, B] = item.creatures;
  return BANDS[bandOf(band)].feats.filter((f) => A[f] !== B[f]);
}

// ── build an item ────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * One item: two (or three) different kinds of creature the gull mixes up. They are made to look alike (often the
 * same color), every item has at least one true sentence that tells them apart and at least one false one, and the
 * second item of each round (from Grade 1 up) differs on exactly one feature, so choosing what to compare matters.
 */
export function makeItem(band, round, idx, seed) {
  const b = bandOf(band);
  const cfg = BANDS[b];
  const r0 = Math.min(round, cfg.n.length - 1);
  const n = cfg.n[r0];
  const forms = cfg.forms[r0];
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const r = rand(seed * 977 + round * 131 + idx * 17 + attempt * 7919 + 1);
    const kinds = [...KINDS];
    for (let i = kinds.length - 1; i > 0; i -= 1) {
      const j = r.int(i + 1);
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const inRange = ([lo, hi]) => lo + r.int(hi - lo + 1);
    const creatures = kinds.slice(0, n).map((kind) => ({
      kind,
      size: inRange(KIND[kind].size),
      speed: inRange(KIND[kind].speed),
      color: r.pick(COLORS),
      colorful: 1 + r.int(3),
      legs: KIND[kind].legs,
      arms: KIND[kind].arms,
      shell: KIND[kind].shell,
    }));
    // twins: same color most of the time (always when the round offers "Both are …")
    if (forms.includes("both") || r() < 0.65) creatures.forEach((c) => { c.color = creatures[0].color; });
    const item = { creatures, forms: [...forms], n };
    if (b === "K" && creatures[0].size === creatures[1].size) continue;
    if (n === 2 && b !== "K" && idx === 1 && differences(item, b).length !== 1) continue;
    const all = candidates(item, b);
    const wins = all.filter((c) => c.type === "home");
    if (!wins.length || !all.some((c) => c.type === "wave")) continue;
    // every offered frame should be winnable somewhere in the round; the first frame must win on every item
    if (!wins.some((c) => c.frame === forms[0])) continue;
    return { ...item, id: `r${round + 1}p${idx + 1}` };
  }
  throw new Error(`tidepool-twins: could not build an item for ${band} round ${round} pair ${idx}`);
}

// ── text ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** The sentence as English (or a word-by-word Spanish draft gloss). Empty slots show as "___". */
export function sentenceText(tokens, lang = "en") {
  const k = lang === "es" ? "es" : "en";
  if (!tokens.length) return "";
  let s = tokens.map((id) => (id ? TILES[id]?.[k] || id : "___")).join(" ");
  if (k === "en") s = s.replace(/ whereas /g, ", whereas ").replace(/ However, /g, ". However, ").replace(/ but /g, ", but ");
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!tokens.some((id) => !id) && !/[.]$/.test(s)) s += ".";
  return s;
}

/** Plain description of a creature for screen readers and the picture view. */
export function describe(c, lang = "en") {
  const es = lang === "es";
  const name = TILES[c.kind][es ? "es" : "en"].replace(/^(the|el|la) /, "");
  const sizeW = es ? ["", "muy pequeño", "pequeño", "grande", "muy grande"][c.size] : ["", "very small", "small", "big", "very big"][c.size];
  const colorW = es ? { red: "rojo", orange: "anaranjado", yellow: "amarillo", blue: "azul", green: "verde" }[c.color] : c.color;
  const bits = es
    ? [`${name} ${colorW}`, `tamaño ${c.size} de 4 (${sizeW})`, `su rastro mide ${c.speed} de 4`, `${c.colorful} ${c.colorful === 1 ? "color" : "colores"}`]
    : [`${colorW} ${name}`, `size ${c.size} of 4 (${sizeW})`, `trail ${c.speed} of 4 long`, `${c.colorful} ${c.colorful === 1 ? "color" : "colors"}`];
  if (c.legs) bits.push(es ? `${c.legs} patas` : `${c.legs} legs${c.kind === "crab" ? " (two are claws)" : ""}`);
  if (c.arms) bits.push(es ? `${c.arms} brazos` : `${c.arms} arms`);
  if (!c.legs && !c.arms) bits.push(es ? "sin patas ni brazos" : "no legs or arms");
  bits.push(c.shell ? (es ? "tiene caparazón" : "has a shell") : es ? "sin caparazón" : "no shell");
  return bits.join(", ");
}

/** Hint: which feature family to look at. Never returns a word to use. */
export function hintFor(item, band, tokens, used = 0) {
  const j = judgeSentence(item, tokens);
  if (j.type === "wave" && j.feat) return { wrong: j.feat };
  const wins = winning(item, band);
  const fams = [...new Set(wins.map((c) => c.feat))];
  return { feat: fams[used % fams.length] || null };
}

/**
 * Starter/Core glow: tiles that could finish a TRUE telling-apart sentence from what is already placed.
 * Starter: every such tile. Core: only the comparing word, and only after the names are in.
 */
export function glowTiles(item, band, frame, slots, level) {
  if (level === "C" || !FRAMES[frame]) return [];
  const shape = FRAMES[frame].slots;
  const fits = winning(item, band).filter((c) => c.frame === frame && shape.every((_, i) => !slots[i] || slots[i] === c.slots[i]));
  const open = shape.map((_, i) => i).filter((i) => !slots[i]);
  if (level === "B") {
    const namesIn = shape.every((r, i) => r !== "n" || slots[i]);
    if (!namesIn) return [];
    return [...new Set(fits.flatMap((c) => open.filter((i) => ["c", "s", "p"].includes(shape[i])).map((i) => c.slots[i])))];
  }
  return [...new Set(fits.flatMap((c) => open.map((i) => c.slots[i])))];
}

/** Starter and Core slot filling: a tile fills the first empty slot of its role; tapping a placed tile clears it. */
export function fillSlot(frame, slots, id) {
  const shape = FRAMES[frame]?.slots || [];
  const r = TILES[id]?.role;
  const next = shape.map((_, i) => slots[i] || null);
  const at = next.indexOf(id);
  if (at >= 0) { next[at] = null; return next; }
  const empty = shape.findIndex((s, i) => s === r && !next[i]);
  if (empty >= 0) { next[empty] = id; return next; }
  const last = shape.map((s, i) => (s === r ? i : -1)).filter((i) => i >= 0).pop();
  if (last !== undefined) next[last] = id;
  return next;
}
