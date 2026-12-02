// Level engine public API (contract: docs/integration/foundation.md). Pure ES modules: node and browsers.
export { analyzeText, protectedSpans, MAX_TEXT_CHARS } from "./analyze.js";
export { assertLevel, estimateLevel, LEVEL_BOUNDS, LEVELS, levelFit, NOTICE, reasonsFor, RULES_VERSION } from "./fit.js";
export { simplify } from "./simplify.js";
