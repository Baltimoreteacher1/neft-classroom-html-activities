// Moonlight Bakery: the pure rules. No DOM, no WebGL, no sound: every outcome the student sees is decided here from
// the time words of the plan and the recipe's dependency graph, so the 3D bakery, the flat view and the tests agree.
//
// A recipe is a small dependency graph: each step lists the steps it needs done before it. A plan is the list of
// sentences the student told Mabel, in the order told: [{ step, word }]. The time words decide what Mabel does when:
//   "First,"            the start of the night's work (exactly one)
//   "Next," "Then," "After that,"   one after the other, in the order they were told
//   "Last," "Finally,"  the end (exactly one)
//   "Meanwhile,"        at the same time as the sentence told just before it (grades 3-5 and 6-8)
//   "While the oven heats up,"  at the same time as the recipe's parallel step (grades 3-5 and 6-8)
// That gives "slots": what Mabel does first, second, ... (a slot may hold two steps done at the same time).
//   a confusing plan (no time word, two "first"s, no "last", steps left on the counter) -> "confused": Mabel asks, no cost
//   a step done before something it needs                                             -> "broken":  an oven lamp dims
//   every step after everything it needs                                              -> "bake":    the order goes on the shelf
// A plan is right exactly when its slots are a topological order of the recipe graph. Effects never decide this.

export const LAMPS = 3;
export const ORDERS_PER_NIGHT = 4;
export const NIGHTS = 3;
export const BAKER = "Mabel";

/** Time words: [en, es]. Spanish is an unreviewed draft. */
export const TIME = {
  first: { kind: "start", t: ["First,", "Primero,"] },
  next: { kind: "mid", t: ["Next,", "Después,"] },
  then: { kind: "mid", t: ["Then,", "Luego,"] },
  afterthat: { kind: "mid", t: ["After that,", "Después de eso,"] },
  last: { kind: "end", t: ["Last,", "Por último,"] },
  finally: { kind: "end", t: ["Finally,", "Finalmente,"] },
  meanwhile: { kind: "with", t: ["Meanwhile,", "Mientras tanto,"] },
  while: { kind: "par", t: null }, // the words come from the recipe ("While the oven heats up,")
};
export const TIME_ORDER = ["first", "next", "then", "afterthat", "meanwhile", "while", "last", "finally"];

// Step pictures and where Mabel does them (shared by the flat view and the 3D scene).
export const PICS = ["mix", "shape", "roll", "cut", "fill", "twist", "top", "spread", "wash", "heat", "bake", "cool", "shelf", "flip", "pour"];
export const STATION = {
  mix: "bowl", wash: "bowl", pour: "counter", shape: "counter", roll: "counter", cut: "counter", fill: "counter",
  twist: "counter", top: "counter", spread: "counter", flip: "oven", heat: "oven", bake: "oven", cool: "shelf", shelf: "shelf",
};

// A step: id, [en, es] imperative, past (she ___), -ing form, picture, needs.
const st = (id, en, es, past, ing, pic, needs = []) => ({ id, t: [en, es], past, ing, pic, needs });
const OVEN = ["While the oven heats up,", "Mientras el horno se calienta,"];
const OVEN_PAST = "While the oven heated up,";
const PAN = ["While the pan heats up,", "Mientras la sartén se calienta,"];
const PAN_PAST = "While the pan heated up,";
const heatOven = () => st("heat", "heat the oven", "calienta el horno", "heated the oven", "heating the oven", "heat");

/** Recipes per band. `par` is the step that can happen at the same time as others; `whileT` is its clause. */
export const RECIPES = {
  K: [
    { id: "bread", item: "bread", name: ["bread", "pan"], steps: [st("mix", "mix the dough", "mezcla la masa", "mixed the dough", "mixing the dough", "mix"), st("shape", "shape the bread", "forma el pan", "shaped the bread", "shaping the bread", "shape", ["mix"]), st("bake", "bake the bread", "hornea el pan", "baked the bread", "baking the bread", "bake", ["shape"])] },
    { id: "muffins", item: "muffins", name: ["muffins", "magdalenas"], steps: [st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("fill", "fill the cups", "llena los moldes", "filled the cups", "filling the cups", "fill", ["mix"]), st("bake", "bake the muffins", "hornea las magdalenas", "baked the muffins", "baking the muffins", "bake", ["fill"])] },
    { id: "cookies", item: "cookies", name: ["cookies", "galletas"], steps: [st("roll", "roll the dough", "estira la masa", "rolled the dough", "rolling the dough", "roll"), st("cut", "cut the shapes", "corta las figuras", "cut the shapes", "cutting the shapes", "cut", ["roll"]), st("bake", "bake the cookies", "hornea las galletas", "baked the cookies", "baking the cookies", "bake", ["cut"])] },
    { id: "pie", item: "pie", name: ["pie", "pastel"], steps: [st("crust", "make the crust", "haz la base", "made the crust", "making the crust", "roll"), st("fill", "add the apples", "pon las manzanas", "added the apples", "adding the apples", "fill", ["crust"]), st("bake", "bake the pie", "hornea el pastel", "baked the pie", "baking the pie", "bake", ["fill"])] },
    { id: "pretzels", item: "pretzels", name: ["pretzels", "pretzels"], steps: [st("rope", "roll a long rope", "haz una cuerda larga", "rolled a long rope", "rolling a long rope", "roll"), st("twist", "twist the pretzel", "tuerce el pretzel", "twisted the pretzel", "twisting the pretzel", "twist", ["rope"]), st("bake", "bake the pretzel", "hornea el pretzel", "baked the pretzel", "baking the pretzel", "bake", ["twist"])] },
    { id: "rolls", item: "rolls", name: ["rolls", "panecillos"], steps: [st("mix", "mix the dough", "mezcla la masa", "mixed the dough", "mixing the dough", "mix"), st("balls", "make little balls", "haz bolitas", "made little balls", "making little balls", "shape", ["mix"]), st("bake", "bake the rolls", "hornea los panecillos", "baked the rolls", "baking the rolls", "bake", ["balls"])] },
  ],
  1: [
    { id: "bread", item: "bread", name: ["bread", "pan"], steps: [st("mix", "mix the flour and water", "mezcla la harina y el agua", "mixed the flour and water", "mixing the flour and water", "mix"), st("shape", "shape the dough", "forma la masa", "shaped the dough", "shaping the dough", "shape", ["mix"]), st("bake", "bake it in the oven", "hornéalo", "baked it in the oven", "baking it", "bake", ["shape"]), st("shelf", "put it on the shelf", "ponlo en el estante", "put it on the shelf", "putting it on the shelf", "shelf", ["bake"])] },
    { id: "muffins", item: "muffins", name: ["muffins", "magdalenas"], steps: [st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("fill", "fill the cups", "llena los moldes", "filled the cups", "filling the cups", "fill", ["mix"]), st("bake", "bake the muffins", "hornea las magdalenas", "baked the muffins", "baking the muffins", "bake", ["fill"]), st("shelf", "put them on the shelf", "ponlas en el estante", "put them on the shelf", "putting them on the shelf", "shelf", ["bake"])] },
    { id: "cookies", item: "cookies", name: ["cookies", "galletas"], steps: [st("roll", "roll the dough", "estira la masa", "rolled the dough", "rolling the dough", "roll"), st("cut", "cut the shapes", "corta las figuras", "cut the shapes", "cutting the shapes", "cut", ["roll"]), st("bake", "bake the cookies", "hornea las galletas", "baked the cookies", "baking the cookies", "bake", ["cut"]), st("top", "add the sprinkles", "pon las chispitas", "added the sprinkles", "adding the sprinkles", "top", ["bake"])] },
    { id: "pie", item: "pie", name: ["pie", "pastel"], steps: [st("crust", "make the crust", "haz la base", "made the crust", "making the crust", "roll"), st("fill", "add the apples", "pon las manzanas", "added the apples", "adding the apples", "fill", ["crust"]), st("cover", "cover the top", "tapa el pastel", "covered the top", "covering the top", "top", ["fill"]), st("bake", "bake the pie", "hornea el pastel", "baked the pie", "baking the pie", "bake", ["cover"])] },
    { id: "pretzels", item: "pretzels", name: ["pretzels", "pretzels"], steps: [st("rope", "roll a long rope", "haz una cuerda larga", "rolled a long rope", "rolling a long rope", "roll"), st("twist", "twist it into a knot", "tuércelo en un nudo", "twisted it into a knot", "twisting it into a knot", "twist", ["rope"]), st("salt", "sprinkle the salt", "echa la sal", "sprinkled the salt", "sprinkling the salt", "top", ["twist"]), st("bake", "bake the pretzel", "hornea el pretzel", "baked the pretzel", "baking the pretzel", "bake", ["salt"])] },
    { id: "cinnamon", item: "rolls", name: ["cinnamon rolls", "rollos de canela"], steps: [st("flat", "roll out the dough", "estira la masa", "rolled out the dough", "rolling out the dough", "roll"), st("spread", "spread the cinnamon", "unta la canela", "spread the cinnamon", "spreading the cinnamon", "spread", ["flat"]), st("up", "roll it up", "enróllala", "rolled it up", "rolling it up", "twist", ["spread"]), st("bake", "bake the rolls", "hornea los rollos", "baked the rolls", "baking the rolls", "bake", ["up"])] },
  ],
  "2-3": [
    { id: "bread", item: "bread", name: ["bread", "pan"], steps: [st("mix", "mix the flour and water", "mezcla la harina y el agua", "mixed the flour and water", "mixing the flour and water", "mix"), st("knead", "knead the dough", "amasa la masa", "kneaded the dough", "kneading the dough", "shape", ["mix"]), st("shape", "shape the loaf", "forma la barra", "shaped the loaf", "shaping the loaf", "shape", ["knead"]), st("bake", "bake the loaf", "hornea la barra", "baked the loaf", "baking the loaf", "bake", ["shape"]), st("shelf", "put it on the shelf", "ponla en el estante", "put it on the shelf", "putting it on the shelf", "shelf", ["bake"])] },
    // Washing the berries and mixing the batter can happen in either order: more than one right plan.
    { id: "berry", item: "muffins", name: ["berry muffins", "magdalenas de moras"], steps: [st("wash", "wash the berries", "lava las moras", "washed the berries", "washing the berries", "wash"), st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("stir", "stir in the berries", "añade las moras", "stirred in the berries", "stirring in the berries", "mix", ["wash", "mix"]), st("fill", "fill the cups", "llena los moldes", "filled the cups", "filling the cups", "fill", ["stir"]), st("bake", "bake the muffins", "hornea las magdalenas", "baked the muffins", "baking the muffins", "bake", ["fill"])] },
    { id: "cookies", item: "cookies", name: ["cookies", "galletas"], steps: [st("roll", "roll the dough", "estira la masa", "rolled the dough", "rolling the dough", "roll"), st("cut", "cut the shapes", "corta las figuras", "cut the shapes", "cutting the shapes", "cut", ["roll"]), st("bake", "bake the cookies", "hornea las galletas", "baked the cookies", "baking the cookies", "bake", ["cut"]), st("top", "add the frosting", "pon el glaseado", "added the frosting", "adding the frosting", "top", ["bake"])] },
    { id: "pie", item: "pie", name: ["apple pie", "pastel de manzana"], steps: [st("slice", "slice the apples", "corta las manzanas", "sliced the apples", "slicing the apples", "cut"), st("crust", "make the crust", "haz la base", "made the crust", "making the crust", "roll"), st("fill", "fill the crust with apples", "llena la base con manzanas", "filled the crust with apples", "filling the crust with apples", "fill", ["slice", "crust"]), st("cover", "cover the top", "tapa el pastel", "covered the top", "covering the top", "top", ["fill"]), st("bake", "bake the pie", "hornea el pastel", "baked the pie", "baking the pie", "bake", ["cover"])] },
    { id: "pretzels", item: "pretzels", name: ["pretzels", "pretzels"], steps: [st("rope", "roll a long rope", "haz una cuerda larga", "rolled a long rope", "rolling a long rope", "roll"), st("twist", "twist it into a knot", "tuércelo en un nudo", "twisted it into a knot", "twisting it into a knot", "twist", ["rope"]), st("salt", "sprinkle the salt", "echa la sal", "sprinkled the salt", "sprinkling the salt", "top", ["twist"]), st("bake", "bake the pretzels", "hornea los pretzels", "baked the pretzels", "baking the pretzels", "bake", ["salt"])] },
    { id: "banana", item: "bread", name: ["banana bread", "pan de plátano"], steps: [st("mash", "mash the bananas", "aplasta los plátanos", "mashed the bananas", "mashing the bananas", "mix"), st("mix", "mix the flour and eggs", "mezcla la harina y los huevos", "mixed the flour and eggs", "mixing the flour and eggs", "mix"), st("stir", "stir them together", "revuélvelos juntos", "stirred them together", "stirring them together", "mix", ["mash", "mix"]), st("bake", "bake the bread", "hornea el pan", "baked the bread", "baking the bread", "bake", ["stir"])] },
  ],
  "3-5": [
    { id: "bread", item: "bread", name: ["bread", "pan"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("mix", "mix the flour and water", "mezcla la harina y el agua", "mixed the flour and water", "mixing the flour and water", "mix"), st("knead", "knead the dough", "amasa la masa", "kneaded the dough", "kneading the dough", "shape", ["mix"]), st("shape", "shape the loaf", "forma la barra", "shaped the loaf", "shaping the loaf", "shape", ["knead"]), heatOven(), st("bake", "bake the loaf", "hornea la barra", "baked the loaf", "baking the loaf", "bake", ["shape", "heat"])] },
    { id: "muffins", item: "muffins", name: ["muffins", "magdalenas"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("fill", "fill the cups", "llena los moldes", "filled the cups", "filling the cups", "fill", ["mix"]), heatOven(), st("bake", "bake the muffins", "hornea las magdalenas", "baked the muffins", "baking the muffins", "bake", ["fill", "heat"]), st("shelf", "put them on the shelf", "ponlas en el estante", "put them on the shelf", "putting them on the shelf", "shelf", ["bake"])] },
    { id: "cookies", item: "cookies", name: ["cookies", "galletas"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("roll", "roll the dough", "estira la masa", "rolled the dough", "rolling the dough", "roll"), st("cut", "cut the shapes", "corta las figuras", "cut the shapes", "cutting the shapes", "cut", ["roll"]), heatOven(), st("bake", "bake the cookies", "hornea las galletas", "baked the cookies", "baking the cookies", "bake", ["cut", "heat"]), st("top", "add the frosting", "pon el glaseado", "added the frosting", "adding the frosting", "top", ["bake"])] },
    { id: "pie", item: "pie", name: ["apple pie", "pastel de manzana"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("crust", "make the crust", "haz la base", "made the crust", "making the crust", "roll"), st("fill", "fill it with apples", "llénala con manzanas", "filled it with apples", "filling it with apples", "fill", ["crust"]), st("cover", "cover the top", "tapa el pastel", "covered the top", "covering the top", "top", ["fill"]), heatOven(), st("bake", "bake the pie", "hornea el pastel", "baked the pie", "baking the pie", "bake", ["cover", "heat"])] },
    { id: "pancakes", item: "pancakes", name: ["pancakes", "panqueques"], par: "heat", whileT: PAN, whilePast: PAN_PAST, steps: [st("heat", "heat the pan", "calienta la sartén", "heated the pan", "heating the pan", "heat"), st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("pour", "pour the batter in the pan", "echa la mezcla en la sartén", "poured the batter in the pan", "pouring the batter", "pour", ["mix", "heat"]), st("flip", "flip the pancake", "voltea el panqueque", "flipped the pancake", "flipping the pancake", "flip", ["pour"]), st("stack", "stack them on a plate", "apílalos en un plato", "stacked them on a plate", "stacking them on a plate", "shelf", ["flip"])] },
    { id: "pretzels", item: "pretzels", name: ["pretzels", "pretzels"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("rope", "roll a long rope", "haz una cuerda larga", "rolled a long rope", "rolling a long rope", "roll"), st("twist", "twist it into a knot", "tuércelo en un nudo", "twisted it into a knot", "twisting it into a knot", "twist", ["rope"]), heatOven(), st("salt", "sprinkle the salt", "echa la sal", "sprinkled the salt", "sprinkling the salt", "top", ["twist"]), st("bake", "bake the pretzels", "hornea los pretzels", "baked the pretzels", "baking the pretzels", "bake", ["salt", "heat"])] },
  ],
  "6-8": [
    { id: "bread", item: "bread", name: ["bread", "pan"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("mix", "mix the flour and water", "mezcla la harina y el agua", "mixed the flour and water", "mixing the flour and water", "mix"), st("knead", "knead the dough", "amasa la masa", "kneaded the dough", "kneading the dough", "shape", ["mix"]), st("shape", "shape the loaf", "forma la barra", "shaped the loaf", "shaping the loaf", "shape", ["knead"]), heatOven(), st("bake", "bake the loaf", "hornea la barra", "baked the loaf", "baking the loaf", "bake", ["shape", "heat"]), st("cool", "let it cool on the rack", "déjala enfriar en la rejilla", "let it cool on the rack", "letting it cool", "cool", ["bake"])] },
    { id: "berry", item: "muffins", name: ["berry muffins", "magdalenas de moras"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("wash", "wash the berries", "lava las moras", "washed the berries", "washing the berries", "wash"), st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("stir", "stir in the berries", "añade las moras", "stirred in the berries", "stirring in the berries", "mix", ["wash", "mix"]), st("fill", "fill the cups", "llena los moldes", "filled the cups", "filling the cups", "fill", ["stir"]), heatOven(), st("bake", "bake the muffins", "hornea las magdalenas", "baked the muffins", "baking the muffins", "bake", ["fill", "heat"])] },
    { id: "cookies", item: "cookies", name: ["cookies", "galletas"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("roll", "roll the dough", "estira la masa", "rolled the dough", "rolling the dough", "roll"), st("cut", "cut the shapes", "corta las figuras", "cut the shapes", "cutting the shapes", "cut", ["roll"]), heatOven(), st("bake", "bake the cookies", "hornea las galletas", "baked the cookies", "baking the cookies", "bake", ["cut", "heat"]), st("cool", "let them cool on the rack", "déjalas enfriar en la rejilla", "let them cool on the rack", "letting them cool", "cool", ["bake"]), st("top", "add the frosting", "pon el glaseado", "added the frosting", "adding the frosting", "top", ["cool"])] },
    { id: "pie", item: "pie", name: ["apple pie", "pastel de manzana"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("slice", "slice the apples", "corta las manzanas", "sliced the apples", "slicing the apples", "cut"), st("crust", "make the crust", "haz la base", "made the crust", "making the crust", "roll"), st("fill", "fill the crust with apples", "llena la base con manzanas", "filled the crust with apples", "filling the crust", "fill", ["slice", "crust"]), st("cover", "cover the top", "tapa el pastel", "covered the top", "covering the top", "top", ["fill"]), heatOven(), st("bake", "bake the pie", "hornea el pastel", "baked the pie", "baking the pie", "bake", ["cover", "heat"])] },
    { id: "pancakes", item: "pancakes", name: ["pancakes", "panqueques"], par: "heat", whileT: PAN, whilePast: PAN_PAST, steps: [st("heat", "heat the pan", "calienta la sartén", "heated the pan", "heating the pan", "heat"), st("mix", "mix the batter", "mezcla la mezcla", "mixed the batter", "mixing the batter", "mix"), st("pour", "pour the batter in the pan", "echa la mezcla en la sartén", "poured the batter in the pan", "pouring the batter", "pour", ["mix", "heat"]), st("flip", "flip the pancake", "voltea el panqueque", "flipped the pancake", "flipping the pancake", "flip", ["pour"]), st("stack", "stack them on a plate", "apílalos en un plato", "stacked them on a plate", "stacking them on a plate", "shelf", ["flip"]), st("top", "add the berries on top", "pon las moras encima", "added the berries on top", "adding the berries", "top", ["stack"])] },
    { id: "pretzels", item: "pretzels", name: ["pretzels", "pretzels"], par: "heat", whileT: OVEN, whilePast: OVEN_PAST, steps: [st("mix", "mix the dough", "mezcla la masa", "mixed the dough", "mixing the dough", "mix"), st("rope", "roll a long rope", "haz una cuerda larga", "rolled a long rope", "rolling a long rope", "roll", ["mix"]), st("twist", "twist it into a knot", "tuércelo en un nudo", "twisted it into a knot", "twisting it into a knot", "twist", ["rope"]), heatOven(), st("salt", "sprinkle the salt", "echa la sal", "sprinkled the salt", "sprinkling the salt", "top", ["twist"]), st("bake", "bake the pretzels", "hornea los pretzels", "baked the pretzels", "baking the pretzels", "bake", ["salt", "heat"])] },
  ],
};

/** Each band: the time words it offers, and whether the night ends with a retell. */
export const BANDS = {
  K: { words: ["first", "next", "last"], steps: 3, retell: null },
  1: { words: ["first", "next", "then", "last"], steps: 4, retell: null },
  "2-3": { words: ["first", "next", "then", "afterthat", "last", "finally"], steps: [4, 5], retell: "pick" },
  "3-5": { words: ["first", "next", "then", "afterthat", "meanwhile", "while", "last", "finally"], steps: 5, retell: "build" },
  "6-8": { words: ["first", "next", "then", "afterthat", "meanwhile", "while", "last", "finally"], steps: 6, retell: "build" },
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
const shuffled = (list, r) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = r.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export const recipeOf = (band, id) => RECIPES[bandOf(band)].find((r) => r.id === id);
export const stepOf = (recipe, id) => recipe.steps.find((s) => s.id === id);
/** The words a time tile says for this recipe. */
export function timeText(word, recipe, lang = "en") {
  const k = lang === "es" ? 1 : 0;
  if (word === "while") return recipe?.whileT ? recipe.whileT[k] : "";
  return TIME[word]?.t?.[k] || "";
}
export const wordsFor = (band, recipe) => BANDS[bandOf(band)].words.filter((w) => w !== "while" || recipe?.whileT);

/** All steps that `id` needs, directly or through other steps. */
export function needsAll(recipe, id, seen = new Set()) {
  for (const n of stepOf(recipe, id)?.needs || []) if (!seen.has(n)) { seen.add(n); needsAll(recipe, n, seen); }
  return seen;
}
/** Two steps are independent when neither needs the other: they may happen in either order or at the same time. */
export const independent = (recipe, a, b) => a !== b && !needsAll(recipe, a).has(b) && !needsAll(recipe, b).has(a);

/** The fewest slots any right plan can take (the longest chain of needs). */
export function minSlots(recipe) {
  const depth = {};
  const d = (id) => (depth[id] ??= 1 + Math.max(0, ...stepOf(recipe, id).needs.map(d)));
  return Math.max(...recipe.steps.map((s) => d(s.id)));
}

/**
 * Turn the told sentences into slots, or say why Mabel is confused. Pure.
 * Returns { slots: [[stepId, ...], ...], slotOf: { stepId: index } } or { confused: reason }.
 */
export function schedule(recipe, plan) {
  if (!plan.length) return { confused: "empty" };
  if (plan.some((p) => !p.word)) return { confused: "noword" };
  const told = new Set(plan.map((p) => p.step));
  if (told.size !== plan.length) return { confused: "twice" };
  if (recipe.steps.some((s) => !told.has(s.id))) return { confused: "counter" };
  const kind = (p) => TIME[p.word]?.kind;
  const starts = plan.filter((p) => kind(p) === "start").length;
  if (starts !== 1) return { confused: "first" };
  const ends = plan.filter((p) => kind(p) === "end").length;
  if (ends === 0) return { confused: "nolast" };
  if (ends > 1) return { confused: "twolast" };
  // the main line: first, the in-between words in the order told, last
  const line = [
    ...plan.filter((p) => kind(p) === "start"),
    ...plan.filter((p) => kind(p) === "mid"),
    ...plan.filter((p) => kind(p) === "end"),
  ];
  const slotOf = {};
  line.forEach((p, i) => { slotOf[p.step] = i; });
  // sentences that happen at the same time as another one
  const anchorOf = (i, depth = 0) => {
    const p = plan[i];
    if (slotOf[p.step] !== undefined) return slotOf[p.step];
    if (depth > plan.length) return null;
    if (kind(p) === "with") return i === 0 ? null : anchorOf(i - 1, depth + 1);
    if (kind(p) === "par") {
      if (!recipe.par || p.step === recipe.par) return null;
      const j = plan.findIndex((x) => x.step === recipe.par);
      return j < 0 ? null : anchorOf(j, depth + 1);
    }
    return null;
  };
  for (let i = 0; i < plan.length; i += 1) {
    if (slotOf[plan[i].step] !== undefined) continue;
    const at = anchorOf(i);
    if (at === null || at === undefined) return { confused: kind(plan[i]) === "par" ? "while" : "meanwhile" };
    slotOf[plan[i].step] = at;
  }
  const slots = line.map((p) => [p.step]);
  plan.forEach((p) => { if (!line.includes(p)) slots[slotOf[p.step]].push(p.step); });
  return { slots, slotOf };
}

/**
 * Judge a plan. Pure.
 *   { type: "confused", reason }                 Mabel asks; no lamp is lost
 *   { type: "broken", slots, at, slot }          step `at` happened before something it needs; a lamp dims
 *   { type: "bake", slots, smooth }              right; `smooth` = no right plan takes fewer slots
 */
export function judgePlan(recipe, plan) {
  const sc = schedule(recipe, plan);
  if (sc.confused) return { type: "confused", reason: sc.confused };
  for (let i = 0; i < sc.slots.length; i += 1) {
    for (const id of sc.slots[i]) {
      if (stepOf(recipe, id).needs.some((n) => !(sc.slotOf[n] < i))) return { type: "broken", slots: sc.slots, at: id, slot: i };
    }
  }
  return { type: "bake", slots: sc.slots, smooth: sc.slots.length === minSlots(recipe) };
}
/** Is a list of slots a topological order of the recipe graph? (the test's independent check) */
export function isTopological(recipe, slots) {
  const at = {};
  slots.forEach((slot, i) => slot.forEach((id) => { at[id] = i; }));
  return recipe.steps.every((s) => at[s.id] !== undefined && s.needs.every((n) => at[n] < at[s.id]));
}

/** One right order of the steps (needs first, recipe order to break ties). */
export function rightOrder(recipe) {
  const out = [];
  const visit = (id) => {
    if (out.includes(id)) return;
    stepOf(recipe, id).needs.forEach(visit);
    out.push(id);
  };
  recipe.steps.forEach((s) => visit(s.id));
  return out;
}
/** Time words for a plain sequence of n sentences: First, Next/Then/After that..., Last. */
export function sequenceWords(band, n) {
  const mids = BANDS[bandOf(band)].words.filter((w) => TIME[w].kind === "mid");
  const end = BANDS[bandOf(band)].words.includes("finally") && n > 4 ? "finally" : "last";
  return Array.from({ length: n }, (_, i) => (i === 0 ? "first" : i === n - 1 ? end : mids[(i - 1) % mids.length]));
}

/** A night's orders: four different recipes, each with its steps jumbled on the counter (never already in a right order). */
export function makeNight(band, night, seed) {
  const b = bandOf(band);
  const r = rand(seed * 977 + night * 131 + 1);
  const size = BANDS[b].steps;
  let pool = RECIPES[b];
  if (Array.isArray(size)) pool = pool.filter((x) => x.steps.length >= size[0] && x.steps.length <= size[1]);
  const picks = shuffled(pool, r).slice(0, ORDERS_PER_NIGHT);
  return picks.map((recipe) => {
    let counter = shuffled(recipe.steps.map((s) => s.id), r);
    for (let tries = 0; tries < 12 && isTopological(recipe, counter.map((id) => [id])); tries += 1) counter = shuffled(counter, r);
    if (isTopological(recipe, counter.map((id) => [id]))) counter = [...counter].reverse();
    return { recipe: recipe.id, counter };
  });
}

/** The plan as English (or Spanish draft) text. */
export function sentenceText(recipe, p, lang = "en") {
  const k = lang === "es" ? 1 : 0;
  const w = p.word ? timeText(p.word, recipe, lang) : lang === "es" ? "¿…?" : "…?";
  const step = stepOf(recipe, p.step)?.t[k] || "";
  return `${w} ${step}.`;
}
export const planText = (recipe, plan, lang = "en") => plan.map((p) => sentenceText(recipe, p, lang)).join(" ");

/** What would help next (for "Peek at the recipe card"): a step and what it needs. Never an order word. */
export function peek(recipe, plan) {
  const sc = schedule(recipe, plan);
  if (!sc.confused) {
    for (let i = 0; i < sc.slots.length; i += 1)
      for (const id of sc.slots[i]) {
        const missing = stepOf(recipe, id).needs.filter((n) => !(sc.slotOf[n] < i));
        if (missing.length) return { step: id, needs: stepOf(recipe, id).needs };
      }
    return { ok: true };
  }
  if (!["counter", "empty"].includes(sc.confused)) {
    // check what is already told, in told order
    const seen = new Set();
    for (const p of plan) {
      const s = stepOf(recipe, p.step);
      if (s.needs.some((n) => !seen.has(n)) && s.needs.length) return { step: s.id, needs: s.needs, words: sc.confused };
      seen.add(p.step);
    }
    return { words: sc.confused };
  }
  // a step still on the counter that needs something
  const told = new Set(plan.map((p) => p.step));
  const left = recipe.steps.filter((s) => !told.has(s.id));
  const pick = left.find((s) => s.needs.length) || left[0];
  return pick ? { step: pick.id, needs: pick.needs } : { ok: true };
}

/** The next time word a Starter student might use for the sentence at `index` of `count` (a glow, not an answer). */
export function glowWord(band, index, count, total) {
  if (index === 0) return "first";
  if (count >= total && index === count - 1) return BANDS[bandOf(band)].words.includes("finally") && total > 4 ? "finally" : "last";
  return BANDS[bandOf(band)].words.find((w) => TIME[w].kind === "mid");
}

// ── end-of-night retell ──────────────────────────────────────────────────────────────────────────────────────────
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
/** Grades 2-3: pick the past-tense sentence that says what Mabel DID. Choices are shuffled; `answer` is its index. */
export function makePick(recipe, slots, seed) {
  const r = rand(seed * 31 + 7);
  const seq = slots.map((s) => s[0]);
  const at = r.int(2) ? 0 : seq.length - 1;
  const word = at === 0 ? "First," : "Last,";
  const step = stepOf(recipe, seq[at]);
  const other = stepOf(recipe, seq[at === 0 ? seq.length - 1 : 0]);
  const choices = [
    { text: `${word} she ${step.past}.`, ok: true, why: "" },
    // "she mix" is the usual slip; when the past looks like the base ("put", "cut") the slip is "she will put" instead
    { text: step.past === step.t[0] ? `${word} she will ${step.t[0]}.` : `${word} she ${step.t[0]}.`, ok: false, why: "tense" },
    { text: `${word} she ${other.past}.`, ok: false, why: "order" },
  ];
  const order = shuffled([0, 1, 2], r);
  return { at, choices: order.map((i) => choices[i]), answer: order.indexOf(0) };
}

/**
 * Grades 3-5 and 6-8: judge one retell sentence built from tiles, against what Mabel actually did (the slots).
 *   conn "after":  "After X-ing, she Y-ed."  true when X was done in an earlier slot than Y
 *   conn "before": "Before X-ing, she Y-ed." true when Y was done in an earlier slot than X
 *   conn "while":  "While the oven heated up, she Y-ed." true when Y shared a slot with the parallel step
 */
export function judgeRetell(recipe, slots, { conn, ing, main }) {
  const at = {};
  slots.forEach((slot, i) => slot.forEach((id) => { at[id] = i; }));
  if (!conn || !main) return { ok: false, why: "parts" };
  if (conn === "while") {
    if (!recipe.par) return { ok: false, why: "parts" };
    if (main === recipe.par) return { ok: false, why: "same" };
    return at[main] === at[recipe.par] ? { ok: true } : { ok: false, why: "order" };
  }
  if (!ing) return { ok: false, why: "parts" };
  if (ing === main) return { ok: false, why: "same" };
  if (at[ing] === at[main]) return { ok: false, why: "order" };
  const ok = conn === "after" ? at[ing] < at[main] : at[main] < at[ing];
  return ok ? { ok: true } : { ok: false, why: "order" };
}
export function retellText(recipe, { conn, ing, main }) {
  const m = stepOf(recipe, main);
  if (!m) return "";
  if (conn === "while") return `${recipe.whilePast} she ${m.past}.`;
  const i = stepOf(recipe, ing);
  if (!i) return `… she ${m.past}.`;
  return `${cap(conn)} ${i.ing}, she ${m.past}.`;
}
/** A retell is complete with two true sentences that use two different connectors. */
export const RETELL_NEEDS = 2;
export const retellDone = (lines) => lines.length >= RETELL_NEEDS && new Set(lines.map((l) => l.conn)).size >= 2;
/** Two true sentences with different connectors for these slots (the test's proof that a retell is always possible). */
export function sampleRetell(recipe, slots) {
  const seq = slots.flat();
  const at = {};
  slots.forEach((slot, i) => slot.forEach((id) => { at[id] = i; }));
  const a = seq.find((x) => slots.length > 1 && at[x] === 0);
  const b = seq.find((x) => at[x] === slots.length - 1);
  return [{ conn: "after", ing: a, main: b }, { conn: "before", ing: b, main: a }];
}
