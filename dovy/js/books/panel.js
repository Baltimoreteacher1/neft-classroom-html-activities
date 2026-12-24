/** Short form for a comic panel: backdrop, caption, actors, speech, and anything extra. */
export const panel = (bg, cap, actors, say, extra = {}) => ({ bg, cap, actors, say, ...extra });
export const story = (...panels) => ({ kind: "story", panels });
