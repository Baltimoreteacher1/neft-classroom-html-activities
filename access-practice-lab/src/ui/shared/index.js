// Shared UI pieces. Load the stylesheet from the consumer with ensureSharedUi(); never link it from index.html.
import { ensureStylesheet } from "../../util.js";

export { renderCaptionStripHTML, wireCaptionStrip } from "./caption-strip.js";
export { renderHomeLanguageToggleHTML, wireHomeLanguageToggle } from "./home-language-toggle.js";
export { renderLevelChipHTML, wireLevelChip } from "./level-chip.js";
export { nextState, renderRecordControlHTML, wireRecordControl } from "./record-control.js";
export { renderReviewBannerHTML, wireReviewBanner } from "./review-banner.js";

/** Resolves when the shared stylesheet has loaded (or failed, or 3 s passed). Safe to call on every render. */
export const ensureSharedUi = () => ensureStylesheet("shared-ui.css");
