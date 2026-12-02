// Home-language toggle: "English only" plus every home language whose bridge feature is on (content/languages.json).
// Adding a language is a data change; nothing here names one. Choosing a language shows the home-language line
// beside the English line. It never replaces the English the learner is practicing.
import { esc, html, raw, toHtml } from "../../util.js";
import { languagesWith } from "../../level/languages.js";

/**
 * renderHomeLanguageToggleHTML({ I, value: "" | code, languages?, feature? })
 * `languages` defaults to every language with the `feature` (default "bridge") on.
 */
export function renderHomeLanguageToggleHTML({ I, value = "", languages, feature = "bridge" } = {}) {
  const list = languages ?? languagesWith(feature);
  const options = [{ code: "", label: I.S("English only", "Solo inglés"), lang: null, dir: "ltr" }, ...list.map((l) => ({ code: l.code, label: l.nativeName, lang: l.code, dir: l.dir }))];
  const buttons = options
    .map(
      (o) =>
        `<button type="button" class="lp-home-lang__btn" data-lang="${esc(o.code)}" aria-pressed="${o.code === value}"${o.lang ? ` lang="${esc(o.lang)}" dir="${esc(o.dir)}"` : ""}>${esc(o.label)}</button>`,
    )
    .join("");
  return toHtml(
    html`<div class="lp-home-lang" role="group" aria-label="${I.S("Home language help", "Ayuda en el idioma de casa")}">${raw(buttons)}</div>`,
  );
}

/** wireHomeLanguageToggle(root, { onChange(code) }) -> { destroy, set(code) }. Arrow keys move between options. */
export function wireHomeLanguageToggle(root, { onChange } = {}) {
  const buttons = () => [...root.querySelectorAll(".lp-home-lang__btn")];
  const set = (code) => {
    for (const b of buttons()) b.setAttribute("aria-pressed", String(b.dataset.lang === code));
  };
  const click = (e) => {
    const b = e.target.closest?.(".lp-home-lang__btn");
    if (!b || !root.contains(b)) return;
    set(b.dataset.lang);
    onChange?.(b.dataset.lang);
  };
  const key = (e) => {
    const all = buttons();
    const i = all.indexOf(e.target);
    if (i < 0 || !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    all[(i + step + all.length) % all.length].focus();
  };
  root.addEventListener("click", click);
  root.addEventListener("keydown", key);
  return {
    set,
    destroy() {
      root.removeEventListener("click", click);
      root.removeEventListener("keydown", key);
    },
  };
}
