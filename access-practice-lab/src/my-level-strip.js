// "My level" and My tools for every student activity that does not build them in: games, missions, labs, the museum.
// The shell calls mountLevelStrip after each view draws. A page that already offers its own three levels keeps them and
// gets only the tools; a page that already has My tools gets nothing. The strip never redraws the view, so choosing a
// level cannot lose work in progress: it opens, leaves or folds the page's own help sections.
import { createActivityTools } from "../../shared/activity-tools/activity-tools.js";
import { applyHelp, levelPickerHTML, readLevel, saveLevel } from "../../shared/activity-tools/level.js";
import { loadGlossary } from "./content.js";
import { PREFIX } from "./store.js";
import { ensureTermPictures, termPicture } from "./term-pictures.js";
import { announce, ensureStylesheet, esc, toHtml } from "./util.js";

/** Student practice views. Tests and check-ins (test, wida-test, assess, class-quiz) stay exactly as they are. */
export const LEVEL_VIEWS = new Set(
  `future-language learn reality exhibition journey scaffold stories ladder grammar puzzles packs listen-for-clue
  missions conversation construction evidence task-packs partner voice arena mentor sentences wordlab reader scenarios
  pairs scenes city quest math-literacy newsroom detective worlds vocabulary flashcards games science-of-reading
  language-studios warmup language-labs communication adventures curiosity museum art-museum daily-discovery
  language-games simulations time-machine demand teach-back claim-check lens pathways talk-table vocab-sets learn-cycle
  talk-characters language-museum twr-labs units lingua`.split(/\s+/),
);
// Word meanings are the question here, so the Words tool would give the answers away.
const ASKS_MEANINGS = new Set(["wordlab", "flashcards", "vocab-sets", "games", "puzzles", "language-games", "vocabulary"]);
const ANSWERS = "textarea, input[type=text], input[type=radio], canvas, [draggable=true], button[aria-pressed], button[data-say]";
const OWN_LEVELS = "[data-my-level], [data-sk-level], .sk-level, [data-ex-support], [data-reality-tier], [data-am-tier], .tier-picker .tier, [data-mode], [data-stage], [data-g-pick], [data-g-support], [data-jr-support], [data-sl-support], [data-ct-support], [data-mk-level], [data-me-level], [data-ld-level], [data-mle-level], [data-craft-level], button[data-action=level]";
const HELP = /\b(help|starters?|frames?|word bank|key words|ayuda|marcos?|banco de palabras|palabras clave)\b/i;
const NOT_HELP = /teacher|grown|famil|answer|how (it|this)|docente|maestr|respuesta|about help/i;

// Sentence starters that fit any activity. Each level gets its own, in My tools (Notes and Say it).
const FRAMES = {
  l1_2: ["I see ___.", "I hear ___.", "It is ___."],
  l3_4: ["I think ___ because ___.", "First ___, then ___."],
  l5_6: ["The evidence shows ___, so ___.", "Although ___, ___."],
};

// School and grammar words turn up on every page, so they say nothing about this one.
const GENERIC = new Set(
  `about after again also answer appear argue ask because before best board book both cause change character check choose
  class clue compare complete describe detail different directions discuss do not each effect evidence example explain
  find first finish help hear how idea infer last learn listen main idea more most next other page partner picture point
  practice question read reason repeat same save say second sentence show speak step stop story student support talk
  teacher tell text then think through title topic true try turn under understand when where which word work write
  support full level start review model choice order match listen tool note goal language english spanish`.split(/\s+/),
);
// A picture has to be right at a glance: only naming words, and none with a second common meaning.
const TWO_MEANINGS = new Set(
  `sign frame place power table volume base key product solution label bank bar current degree factor field figure force
  ground light mass matter mean order party plot point pole problem range rate record right root row ruler scale set
  space spring square state story tense train unit wave line pattern model draft cell`.split(/\s+/),
);
export const isThing = (w) => /^(an?|the|one|some|people|animals|plants)\b/i.test(w.def || "") && !TWO_MEANINGS.has(w.term.toLowerCase());
/** The words this page is about: used at least twice, most used first. Never filler words. */
export function pageTopicWords(terms, text) {
  const plain = (x) => ` ${x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const hay = plain(text);
  return terms
    .filter((w) => w.term.length > 3 && !w.term.toLowerCase().split(" ").every((x) => GENERIC.has(x)))
    .map((w) => ({ w, n: (hay.match(new RegExp(` ${plain(w.term).trim()}s?(?= )`, "g")) || []).length }))
    .filter((x) => x.n > 1)
    .sort((a, b) => b.n - a.n)
    .slice(0, 10)
    .map((x) => x.w);
}

let live = null;
function drop() {
  live?.tools?.dispose();
  live = null;
}

function build(root, strip, I, route, memory) {
  const level = readLevel() || "l3_4";
  const id = [route.view, route.id].filter(Boolean).join(":");
  live?.tools?.dispose();
  const shell = live?.strip === strip ? live.shell : null;
  live = { strip, shell, key: `${id}|${I.mode}`, tools: null, memory };
  const pageWords = root.textContent;
  const ready = ASKS_MEANINGS.has(route.view) ? Promise.resolve(null) : Promise.all([loadGlossary(), ensureTermPictures()]).then(([g]) => g);
  const mine = live;
  ready.catch(() => null).then((glossary) => {
    if (live !== mine || !strip.isConnected) return;
    const words = pageTopicWords(glossary?.terms || [], pageWords);
    mine.tools = createActivityTools({
      key: `${PREFIX}:tools:${id}`,
      words: words.map((w) => ({ term: w.term, def: w.def, es: w.es, icon: termPicture(w.term)?.emoji || "" })),
      frames: FRAMES[level],
      level,
      domain: "",
      t: (en, es) => I.S(en, es),
      announce,
    });
    strip.append(mine.tools.bar);
    const pictured = words.filter((w) => isThing(w) && termPicture(w.term)?.emoji).slice(0, 5);
    if (level === "l1_2" && pictured.length > 1)
      strip.insertAdjacentHTML("beforeend", `<ul class="at-pics" aria-label="${I.S("Words on this page", "Palabras de esta página")}">${pictured.map((w) => `<li><span aria-hidden="true">${termPicture(w.term).emoji}</span><b lang="en">${esc(w.term)}</b></li>`).join("")}</ul>`);
  });
}

function help(root, strip, I, memory) {
  for (const d of root.querySelectorAll("details")) {
    const name = d.querySelector("summary")?.textContent || "";
    if (!strip.contains(d) && HELP.test(name) && !NOT_HELP.test(name)) d.dataset.levelHelp = "";
  }
  applyHelp(root, readLevel() || "l3_4", { folds: "details[data-level-help]", memory, t: (en, es) => toHtml(I.T(en, es)) });
}

export function mountLevelStrip(root, I, route) {
  // The grammar hub lists lessons; help and tools belong on the lesson itself.
  if (route.view === "grammar" && !route.sub && !/^(check-in|[1-7])$/.test(route.id || "")) return drop();
  const isActivity = LEVEL_VIEWS.has(route.view) && (route.id || root.querySelector(ANSWERS));
  // A page that only lists activities says so, and the strip waits for the activity itself.
  if (!isActivity || root.querySelector("[data-my-tools], [data-no-level-strip]")) return drop();
  // A page with its own bar names the place for the strip; everywhere else it goes first.
  const home = root.querySelector("[data-level-strip-slot]") || root;
  void ensureStylesheet("../shared/activity-tools/activity-tools.css");
  const key = `${[route.view, route.id].filter(Boolean).join(":")}|${I.mode}`;
  // The view redrew itself: put the same strip back, with any open panel, drawing or recording untouched.
  if (live?.key === key) {
    home.prepend(live.shell || live.strip);
    return help(root, live.strip, I, live.memory);
  }
  const strip = document.createElement("div");
  strip.className = "my-level-strip no-print";
  strip.dataset.nsrIgnore = "";
  const picker = () => levelPickerHTML(readLevel() || "l3_4", (en, es) => toHtml(I.T(en, es)));
  const own = root.querySelectorAll(OWN_LEVELS).length >= 3;
  const memory = {};
  if (!own) strip.innerHTML = picker();
  strip.addEventListener("click", (e) => {
    const level = e.target.closest("[data-my-level]")?.dataset.myLevel;
    if (!level) return;
    e.stopPropagation();
    saveLevel(level);
    strip.innerHTML = picker();
    strip.querySelector(`[data-my-level="${level}"]`)?.focus();
    for (const k of Object.keys(memory)) delete memory[k];
    build(root, strip, I, route, memory);
    help(root, strip, I, memory);
  });
  let shell = null;
  if (["games", "language-games"].includes(route.view) && route.id) {
    shell = document.createElement("details");
    shell.className = "game-tools-disclosure no-print";
    const summary = document.createElement("summary");
    summary.textContent = I.S("My level and tools", "Mi nivel y herramientas");
    shell.append(summary, strip);
    home.prepend(shell);
  } else home.prepend(strip);
  build(root, strip, I, route, memory);
  if (shell && live) live.shell = shell;
  if (!own) help(root, strip, I, memory);
}
