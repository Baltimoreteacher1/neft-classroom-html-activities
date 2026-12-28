/** Short form for a comic panel: backdrop, caption, actors, speech, and anything extra. */
export const panel = (bg, cap, actors, say, extra = {}) => ({ bg, cap, actors, say, ...extra });
export const story = (...panels) => ({ kind: "story", panels });
export const game = (title, ask, levels, win, extra = {}) => ({ kind: "game", title, ask, levels, win, ...extra });
export const choice = (flag, title, ask, options) => ({ kind: "choice", flag, title, ask, options });
