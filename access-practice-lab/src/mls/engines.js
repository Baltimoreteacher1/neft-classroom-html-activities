// Math Literacy Studio: the fourteen instructional engines. Three modules own them (engines-a.js: reading-lab, anatomy, sentence-studio,
// translator, vocab-explorer, talk-studio; engines-b.js: listening-lab, error-detective, story-studio, modeling-workshop, concept-comics,
// transfer-lab; engines-c.js: trap-hunter, say-it). Each engine is { title, blurb, mount(el, opts) -> { destroy() } } with opts = { skill, band, level, seed, support, ctx }.
import { ENGINES as A } from "./engines-a.js";
import { ENGINES as B } from "./engines-b.js";
import { ENGINES as C } from "./engines-c.js";
export const ENGINES = { ...A, ...B, ...C };
