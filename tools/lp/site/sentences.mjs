// One sentence splitter for passages, shared by the page renderer, the
// content gate and the evidence data (`"p.s"` refs point into its output).
// Titles like "Mr. Osei" and "Ms. Rahman" are not sentence ends.
export const SENTENCE_SPLIT = /(?<!\b(?:Mr|Mrs|Ms|Dr|St)\.)(?<=[.!?])\s+(?=[A-Z"“])/;

export const splitSentences = (text) => String(text).split(SENTENCE_SPLIT);
