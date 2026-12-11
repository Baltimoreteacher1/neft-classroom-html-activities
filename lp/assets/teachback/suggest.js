// "Suggest a better translation": one button per section (not per span) for the elements marked data-suggest-es="<set id>" (set ids:
// tools/lp/data/spanish-review.json). A tap copies a short note (page path, set id, the Spanish shown, an empty
// "Better translation:" line) for the family to paste into a message to the school. No server, no form, nothing sent,
// nothing stored. The site has no public contact address yet (docs/language-page/human-required.md H-26), so there is no
// mailto: link; add one here only when an address is chosen.
// The page path never includes the query or the #fragment: a postcard's fragment stays on the device.
import { $$, toast, tr } from "../lib.js";

const SET_ID = /^[a-z][a-z0-9-]{1,40}$/;
const MAX = 600;

/** The Spanish an element shows: itself when it is lang="es", else its lang="es" parts, else data-suggest-text. */
export function spanishOf(el) {
  const clean = (s) =>
    String(s || "")
      .replace(/\s+/g, " ")
      .trim();
  if (el.lang === "es") return clean(el.textContent).slice(0, MAX);
  const parts = [...el.querySelectorAll('[lang="es"]')]
    .map((n) => clean(n.textContent))
    .filter(Boolean);
  return (parts.length ? parts.join(" / ") : clean(el.dataset.suggestText)).slice(0, MAX);
}

/** The note the family copies. Labels follow the interface language; the content is the page's own text only. */
export function suggestionText({ path, setId, spanish }, label = (k, en) => en) {
  return [
    label("sr.mail.head", "Translation suggestion for The Language Page"),
    `${label("sr.mail.page", "Page")}: ${path}`,
    `${label("sr.mail.set", "Text set")}: ${setId}`,
    `${label("sr.mail.current", "Current Spanish")}: ${spanish}`,
    `${label("sr.mail.better", "Better translation")}: `,
  ].join("\n");
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** The block that gets one button for all its marked Spanish: the nearest section-like ancestor, never an inline element. */
const scopeOf = (el) =>
  el.closest("[data-suggest-scope], section, article, .panel, main") || document.body;

function attach(el) {
  const setId = el.dataset.suggestEs;
  if (!SET_ID.test(setId || "")) return;
  const scope = scopeOf(el);
  const done = new Set((scope.dataset.suggestReady || "").split(" ").filter(Boolean));
  if (done.has(setId)) return;
  done.add(setId);
  scope.dataset.suggestReady = [...done].join(" ");
  const marked = () => $$(`[data-suggest-es="${setId}"]`, scope).filter((n) => scopeOf(n) === scope);
  const wrap = document.createElement("div");
  wrap.className = "suggest-es";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn secondary";
  btn.setAttribute("data-i18n", "sr.suggest");
  btn.textContent = tr("sr.suggest", "Suggest a better translation");
  const fallback = document.createElement("div");
  fallback.hidden = true;
  const help = document.createElement("p");
  help.className = "muted";
  help.setAttribute("data-i18n", "sr.copyHelp");
  help.textContent = tr("sr.copyHelp", "If copying did not work, select this text and copy it:");
  const box = document.createElement("textarea");
  box.readOnly = true;
  box.rows = 5;
  box.setAttribute("aria-label", tr("sr.suggest", "Suggest a better translation"));
  fallback.append(help, box);
  wrap.append(btn, fallback);
  scope.append(wrap);
  btn.addEventListener("click", async () => {
    const spanish = marked()
      .map(spanishOf)
      .filter(Boolean)
      .join(" / ")
      .slice(0, MAX);
    const text = suggestionText({ path: location.pathname, setId, spanish }, tr);
    box.value = text;
    // The text stays visible after a tap, so it can be copied by hand when the clipboard is blocked.
    fallback.hidden = false;
    if (await copy(text))
      toast(tr("sr.copied", "Copied. Paste it into a message to your child's teacher or school."));
    else {
      box.focus();
      box.select();
    }
  });
}

export function initSuggest(root = document) {
  for (const el of $$("[data-suggest-es]", root)) attach(el);
}

if (typeof document !== "undefined") {
  initSuggest();
  // Pages that render Spanish after load (the postcard view) can ask for buttons on the new parts.
  document.addEventListener("lp:suggest-es", (e) =>
    initSuggest(e.target instanceof Element ? e.target : document),
  );
  document.addEventListener("lp:lang", () => {
    for (const b of $$(".suggest-es [data-i18n]"))
      b.textContent = tr(b.getAttribute("data-i18n"), b.textContent);
  });
}
