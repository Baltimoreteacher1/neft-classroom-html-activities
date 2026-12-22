// Authored tier for a word a built lesson introduces on its own (one that is not one of the unit's word cards and not in a
// hand-written lesson). Tiers follow Beck and McKeown: 1 = an everyday word a K-2 child knows, 2 = a high-utility word that
// works across subjects, 3 = a word that belongs to one subject. Each tier was judged word by word, not copied from the
// vocab-tier verifier's rubric. resolveWord() reads this first, then the shared term bank, then starts at tier 3.
// Shape: unit id -> tier -> words. A word is listed only when the bank tier (or the tier-3 default) is wrong for that unit.
export const LESSON_WORD_TIERS = {
  "g1-ela-u1": {
    1: ["both", "idea", "storyteller", "try"],
    2: ["imagine"],
  },
  "g1-ela-u2": {
    1: ["fact", "tool"],
    2: ["scientist"],
  },
  "g1-ela-u3": {
    1: ["friend", "lonely", "rise"],
    2: ["solution"],
  },
  "g1-ela-u4": {
    1: ["order"],
  },
  "g1-math-u2": {
    1: ["between", "missing"],
    2: ["object"],
  },
  "g1-sci-u1": {
    1: ["ruler"],
  },
  "g1-sci-u2": {
    1: ["follow", "leaf"],
  },
  "g1-ss-u3": {
    1: ["faster"],
  },
  "g2-ela-u1": {
    1: ["forever", "own", "ready", "store", "together"],
    2: ["conclusion", "impact", "repeat"],
  },
  "g2-ela-u2": {
    2: ["detail", "railroad", "similar"],
  },
  "g2-ela-u3": {
    1: ["empty", "thought"],
    2: ["separate", "support"],
  },
  "g2-ela-u4": {
    2: ["connect", "grain", "skill"],
  },
  "g2-math-u1": {
    1: ["next"],
    2: ["thousand"],
  },
  "g2-math-u2": {
    1: ["both", "fact", "order", "step", "than"],
  },
  "g2-math-u3": {
    1: ["both"],
  },
  "g2-math-u6": {
    1: ["draw"],
    2: ["pattern"],
  },
  "g2-sci-u1": {
    2: ["data"],
  },
  "g2-sci-u3": {
    1: ["river"],
  },
  "g2-ss-u1": {
    2: ["solution"],
  },
  "g2-ss-u2": {
    2: ["movement"],
  },
  "g2-ss-u3": {
    2: ["symbol"],
  },
  "g3-ela-u1": {
    2: ["evidence"],
  },
  "g3-ela-u2": {
    1: ["important", "wings"],
    2: ["center", "conclusion", "sample", "surface"],
  },
  "g3-ela-u3": {
    2: ["force", "generation", "solution"],
  },
  "g3-ela-u4": {
    2: ["connect", "define", "plain", "practice", "unfair"],
  },
  "g3-math-u1": {
    1: ["each"],
  },
  "g3-math-u2": {
    1: ["nothing"],
  },
  "g3-math-u5": {
    1: ["order"],
  },
  "g3-sci-u1": {
    2: ["direction", "gap"],
  },
  "g3-sci-u2": {
    1: ["learn"],
  },
  "g3-sci-u3": {
    2: ["ancient", "warn"],
  },
  "g3-sci-u4": {
    2: ["average", "predict"],
  },
  "g3-ss-u1": {
    1: ["right"],
    2: ["opinion"],
  },
  "g3-ss-u2": {
    2: ["population"],
  },
  "g3-ss-u3": {
    2: ["conclusion"],
  },
  "g3-ss-u4": {
    2: ["decision", "limited"],
  },
  "g4-ela-u1": {
    1: ["fact"],
    2: ["quote", "source"],
  },
  "g4-ela-u2": {
    2: ["constant", "plot"],
  },
  "g4-ela-u3": {
    2: ["capture"],
  },
  "g4-ela-u4": {
    2: ["disappear", "generation", "link", "summary"],
  },
  "g4-math-u1": {
    1: ["step"],
  },
  "g4-math-u2": {
    1: ["step"],
  },
  "g4-math-u5": {
    2: ["table"],
  },
  "g4-sci-u1": {
    1: ["switch"],
    2: ["direction"],
  },
  "g4-sci-u2": {
    1: ["dark", "eye"],
  },
  "g4-ss-u1": {
    2: ["pollution"],
  },
  "g4-ss-u2": {
    2: ["detail"],
  },
  "g4-ss-u3": {
    2: ["banner"],
  },
  "g4-ss-u4": {
    2: ["price"],
  },
  "g5-ela-u1": {
    2: ["equal", "evidence", "promise", "property", "resource"],
  },
  "g5-ela-u2": {
    2: ["argue"],
  },
  "g5-ela-u3": {
    1: ["twin", "worry"],
  },
  "g5-math-u1": {
    2: ["data", "stack"],
  },
  "g5-math-u3": {
    1: ["about"],
    2: ["shift"],
  },
  "g5-math-u6": {
    1: ["twice"],
  },
  "g5-sci-u1": {
    2: ["separate"],
  },
  "g5-sci-u2": {
    1: ["leaf"],
    2: ["source"],
  },
  "g5-sci-u3": {
    2: ["filter"],
  },
  "g6-ela-u1": {
    2: ["similar"],
  },
  "g6-ela-u2": {
    2: ["detail", "original"],
  },
  "g6-ela-u3": {
    1: ["page"],
  },
  "g6-ela-u4": {
    2: ["connect", "ordinary"],
  },
  "g6-math-u6": {
    1: ["order"],
  },
  "g6-sci-u1": {
    2: ["filter", "temperature"],
  },
  "g6-sci-u2": {
    2: ["random", "surface"],
  },
  "g6-ss-u1": {
    2: ["similar"],
  },
  "g6-ss-u3": {
    2: ["risk"],
  },
  "g7-ela-u1": {
    2: ["worth"],
  },
  "g7-ela-u2": {
    2: ["affect"],
  },
  "g7-ela-u3": {
    2: ["image", "symbol"],
  },
  "g7-ela-u4": {
    2: ["context", "resist", "voice"],
  },
  "g7-sci-u4": {
    2: ["temperature"],
  },
  "g7-ss-u1": {
    2: ["pollution"],
  },
  "g7-ss-u3": {
    2: ["network", "resist"],
  },
  "g8-ela-u1": {
    2: ["region"],
  },
  "g8-ela-u2": {
    2: ["generation"],
  },
  "g8-ela-u4": {
    2: ["risk"],
  },
  "g8-sci-u1": {
    2: ["position"],
  },
  "g8-sci-u2": {
    2: ["sample"],
  },
  "g8-ss-u3": {
    2: ["balance"],
  },
  "gk-ela-u1": {
    1: ["bounce", "city", "learn", "move", "rain"],
  },
  "gk-ela-u2": {
    1: ["alone", "end", "help", "lost", "real", "story", "when", "where"],
  },
  "gk-ela-u3": {
    1: ["classroom", "fact", "life", "wash"],
    2: ["neighborhood"],
  },
  "gk-ela-u4": {
    1: ["favorite", "quiet", "river", "year"],
  },
  "gk-math-u6": {
    1: ["above", "below"],
  },
  "gk-sci-u1": {
    1: ["hot"],
  },
  "gk-sci-u2": {
    1: ["line", "slide"],
    2: ["plan"],
  },
  "gk-sci-u3": {
    1: ["food", "home", "tree"],
  },
  "gk-ss-u1": {
    2: ["service"],
  },
  "gk-ss-u2": {
    1: ["city", "place", "river"],
  },
  "gk-ss-u3": {
    1: ["fast", "train"],
  },
  "gk-ss-u4": {
    1: ["make", "tool"],
  },
};
