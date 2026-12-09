// Home "Try it now": hear a short English sentence, tap the matching picture, then say it with me.
// No microphone, no recording, nothing saved (the home page does not ask for the mic). Text comes from #lp-tryit.
import { $, readJson, speech, uiLang } from "./lib.js";

const ICON = (name) =>
  `<svg aria-hidden="true" focusable="false" width="44" height="44"><use href="/lp/assets/icons.svg#i-${name}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function start() {
  const data = readJson("lp-tryit");
  const root = $("#tryit");
  const stage = $("[data-tryit-stage]", root);
  const live = $("[data-tryit-live]", root);
  if (!data || !stage) return;
  const L = () => (uiLang() === "es" ? "es" : "en");
  const t = (k) => data.ui[k][L()] || data.ui[k].en;
  let n = Math.floor(Math.random() * data.items.length);
  let step = "pick";
  let said = false;
  const say = (text) => (speech.supported ? speech.speak(text, { lang: "en-US" }) : false);
  const announce = (msg) => {
    live.textContent = "";
    requestAnimationFrame(() => {
      live.textContent = msg;
    });
  };

  function draw() {
    const item = data.items[n];
    $("[data-tryit-title]", root).textContent = t("title");
    $("[data-tryit-lede]", root).textContent = t("lede");
    const gloss = L() === "es" ? `<p class="tryit-gloss" lang="es">${esc(item.es)}</p>` : "";
    const sentence = `<p class="tryit-line"><span class="tryit-luma" aria-hidden="true">Luma</span><span lang="en">${esc(item.text)}</span></p>${gloss}`;
    const hear = `<button type="button" class="btn" data-hear>${t(step === "pick" ? "hear" : "again")}</button>`;
    const nosound = speech.supported ? "" : `<p class="tryit-small">${t("nospeech")}</p>`;
    if (step === "pick") {
      stage.innerHTML = `${sentence}<div class="tryit-actions">${hear}</div>${nosound}
<div class="tryit-choices" role="group" aria-label="${esc(t("title"))}">${item.choices
        .map(
          ([icon, en, es]) =>
            `<button type="button" class="tryit-choice" data-pick="${icon}">${ICON(icon)}<span lang="${L()}">${esc(L() === "es" ? es : en)}</span></button>`,
        )
        .join("")}</div><p class="tryit-small">${t("note")}</p>`;
    } else if (step === "say") {
      stage.innerHTML = `<div class="tryit-win"><span class="tryit-burst" aria-hidden="true"></span><p><strong>${t("good")} ${esc(L() === "es" ? item.choices.find((c) => c[0] === item.answer)[2] : item.choices.find((c) => c[0] === item.answer)[1])}.</strong></p></div>
<h3>${t("sayTitle")}</h3>${sentence}<p class="tryit-small">${t("sayHelp")}</p>
<div class="tryit-actions">${hear}<button type="button" class="btn btn-primary" data-said>${t("said")}</button></div>${nosound}`;
    } else {
      stage.innerHTML = `<div class="tryit-win"><span class="tryit-burst tryit-burst--big" aria-hidden="true"></span><p><strong>${t("great")}</strong></p></div>
<div class="tryit-actions"><a class="btn btn-primary" href="/practice/">${t("next")}</a><button type="button" class="btn" data-other>${t("other")}</button></div>`;
    }
  }

  stage.addEventListener("click", (e) => {
    const item = data.items[n];
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-hear")) say(item.text);
    else if (b.dataset.pick) {
      if (b.dataset.pick === item.answer) {
        step = "say";
        draw();
        announce(t("good"));
        $("h3", stage)?.focus?.();
        $("[data-hear]", stage)?.focus();
      } else {
        b.setAttribute("aria-disabled", "true");
        b.classList.add("is-miss");
        announce(t("retry"));
        say(item.text);
      }
    } else if (b.hasAttribute("data-said")) {
      said = true;
      step = "done";
      draw();
      announce(t("great"));
      $("a.btn", stage)?.focus();
    } else if (b.hasAttribute("data-other")) {
      n = (n + 1 + Math.floor(Math.random() * (data.items.length - 1))) % data.items.length;
      step = "pick";
      said = false;
      draw();
      $("[data-hear]", stage)?.focus();
    }
  });
  document.addEventListener("lp:lang", draw);
  draw();
  void said;
}
