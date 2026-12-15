// My level and My tools on every practice set page. The questions and the reading are the same for everyone; the level
// changes how much help is open. The words, pictures and sentence starters all come from the page itself, so this works
// for every set without new data. The page is complete without this script.
import { createActivityTools } from "/shared/activity-tools/activity-tools.js";
import { el } from "/shared/activity-tools/dom.js";
import { applyHelp, levelPicker, readLevel } from "/shared/activity-tools/level.js";
import { $, $$, escapeHtml, uiLang } from "./lib.js";

const DOMAINS = { listening: "Listening", reading: "Reading", speaking: "Speaking", writing: "Writing" };
const text = (root, sel) => $(sel, root)?.textContent.replace(/\s+/g, " ").trim() || "";

/** kind: the page's skill; id: the set id. */
export function mountMyLevel(app, { kind, id }) {
  document.head.append(el("link", { rel: "stylesheet", href: "/shared/activity-tools/activity-tools.css" }));
  const say = (en, es) => (uiLang() === "es" ? es : en);
  const main = app.closest("main") || document;
  const vocab = $(".lp-vocab", main);
  const words = $$(".lp-vocab-card", main).map((card) => ({
    term: text(card, ".lp-vocab-term strong"),
    def: text(card, ".lp-vocab-def"),
    es: text(card, ".lp-vocab-es"),
    icon: text(card, ".lp-vocab-pic"),
  }));
  const frames = [...new Set($$("[data-frame]", app).map((b) => b.dataset.frame))];
  for (const b of $$("[data-frame]", app)) b.closest(".field")?.setAttribute("data-level-help", "");
  const memory = {};
  let tools = null;
  const bar = el("div", { class: "lp-my-level no-print", "data-no-read": true });

  function apply(level) {
    for (const x of $$(".at-folded", main)) x.classList.remove("at-folded");
    memory.shown = false;
    memory.closed = new Set();
    applyHelp(main, level, {
      folds: "[data-practice] details:not([data-teacher], [data-teacher] *)",
      extras: ".lp-vocab, .listen-plan, .visual-icons, [data-level-help]",
      memory,
      t: (en, es) => escapeHtml(say(en, es)),
    });
    tools?.dispose();
    tools = createActivityTools({
      key: `lp:tools:${id}`,
      words: words.filter((w) => w.term),
      frames,
      level,
      domain: DOMAINS[kind],
      omit: kind === "speaking" ? ["say"] : [],
      t: say,
    });
    bar.append(tools.bar);
  }
  const start = readLevel() || "l3_4";
  bar.append(levelPicker({ value: start, onPick: apply, t: (en, es) => escapeHtml(say(en, es)) }));
  (vocab && !vocab.closest("details, [data-practice]") ? vocab : app).before(bar);
  apply(start);
}
