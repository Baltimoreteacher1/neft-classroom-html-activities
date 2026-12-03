// Vocabulary popups for content and practice pages. The page lists its own words in #lp-words (built by
// tools/lp/site/words.mjs); every whole-word occurrence outside quiz items becomes a button that opens the shared
// picture + simple-definition popup (shared/bcpss/word-popup.js).
import { $, readJson } from "./lib.js";

export async function start() {
  const entries = readJson("lp-words");
  const main = $("#main");
  if (!entries?.length || !main) return;
  const { attachWordPopups } = await import("/shared/bcpss/word-popup.js");
  attachWordPopups(main, entries, { observe: false });
}
