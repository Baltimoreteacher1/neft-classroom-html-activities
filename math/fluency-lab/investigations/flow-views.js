// The markup of each step of an investigation. Pure: a view-model `c` in, an HTML string out. All behaviour (state,
// storage, events) lives in flow.js. Colour is never the only cue, every control is a real <button>, and each model state
// has exactly one text equivalent (the `data-model-text` paragraph) beside its decorative, aria-hidden picture.
import { esc } from "./model-kit.js";
import { U, u } from "./copy.js";
import { say } from "./engine.js";

const pressed = (on) => `aria-pressed="${on ? "true" : "false"}"`;
const L = (key, lang) => say(U[key], lang);

const REFLECT = {
  k2: [
    { en: "I pointed to the model.", es: "Señalé el modelo." },
    { en: "I told a partner what I saw.", es: "Le conté a un compañero lo que vi." },
  ],
  35: [
    { en: "I connected the picture to the numbers.", es: "Conecté el dibujo con los números." },
    { en: "I can explain why in my own words.", es: "Puedo explicar por qué con mis palabras." },
    { en: "I checked my answer a second way.", es: "Comprobé mi respuesta de otra manera." },
  ],
  78: [
    { en: "I used the right units or labels.", es: "Usé las unidades o etiquetas correctas." },
    {
      en: "I justified my conclusion with the model.",
      es: "Justifiqué mi conclusión con el modelo.",
    },
    {
      en: "I checked that my answer is reasonable.",
      es: "Comprobé que mi respuesta es razonable.",
    },
  ],
};

/** Step headings and the one-line lead under them. */
const lead = (c) =>
  ({
    predict: L("predictLead", c.lang),
    explore: L("exploreLead", c.lang),
    explain: L("explainLead", c.lang),
    ask: L("askLead", c.lang),
    transfer: L("transferLead", c.lang),
  })[c.step] ?? "";

export const stepList = (c) => {
  const keys =
    c.variant === "family"
      ? ["predict", "explore", "ask", "transfer", "finish"]
      : ["predict", "explore", "explain", "transfer", "finish"];
  const names =
    c.variant === "family"
      ? ["predict", "test", "talk", "check", "recap"]
      : ["predict", "explore", "explain", "transfer", "finish"];
  return keys.map((k, i) => ({ key: k, label: say(U.stepNames[names[i]], c.lang) }));
};

export function shell(c, body) {
  const steps = stepList(c);
  const at = steps.findIndex((s) => s.key === c.step);
  const list = steps
    .map(
      (s, i) =>
        `<li${s.key === c.step ? ' aria-current="step"' : ""} class="${i < at ? "is-done" : ""}">${esc(s.label)}</li>`,
    )
    .join("");
  const listen =
    c.listen && c.step !== "finish"
      ? `<button type="button" class="inv-btn inv-quiet" data-act="listen">🔊 ${esc(L("listen", c.lang))}</button>`
      : "";
  return `<section class="inv inv--${c.band}" data-inv data-variant="${c.variant}" data-step="${c.step}" data-nsr-ignore aria-labelledby="inv-title">
    <header class="inv-head">
      <p class="inv-kicker">${esc(L("optional", c.lang))}</p>
      <h2 id="inv-title" class="inv-title" tabindex="-1">${esc(c.title)}</h2>
      ${c.step === "intro" ? "" : `<ol class="inv-steps" aria-label="${esc(L("steps", c.lang))}">${list}</ol>`}
    </header>
    <div class="inv-body">${lead(c) ? `<p class="inv-lead">${esc(lead(c))}</p>` : ""}${body}${listen}</div>
    <p class="inv-status" role="status" aria-live="polite" data-status></p>
    <footer class="inv-foot">
      ${c.step === "finish" ? "" : `<button type="button" class="inv-btn inv-quiet" data-act="skip">${esc(L(c.variant === "family" ? "skipFamily" : "skip", c.lang))}</button>`}
      ${c.step === "intro" ? "" : `<button type="button" class="inv-btn inv-quiet" data-act="restart">${esc(L("startOver", c.lang))}</button>`}
    </footer>
  </section>`;
}

/** The model: decorative picture, ONE text equivalent, and (when `actions`) the moves. */
export function modelHtml(c, { view, actions, live }) {
  const buttons = actions
    ? `<div class="inv-actions" role="group" aria-label="${esc(L("exploreLead", c.lang))}">${view.actions
        .map(
          (a) =>
            `<button type="button" class="inv-btn" data-act="move" data-id="${esc(a.id)}">${esc(say(a.label, c.lang))}</button>`,
        )
        .join("")}</div>`
    : "";
  return `<div class="inv-model" data-model><figure class="inv-fig">${view.svg}</figure>
    <p class="inv-text" data-model-text${live ? ' role="status" aria-live="polite"' : ""}>${esc(view.text)}</p>${buttons}</div>`;
}

export function intro(c) {
  if (c.variant === "family") {
    const modes = ["together", "own"]
      .map(
        (m) =>
          `<button type="button" class="inv-btn inv-choice" data-act="mode" data-id="${m}" ${pressed(c.run.mode === m)}>${esc(L(m, c.lang))}</button>`,
      )
      .join("");
    return `<h3 class="inv-h">${esc(L("scenario", c.lang))}</h3><p class="inv-hook">${esc(c.text(c.def.family.scenario))}</p>
      <div class="inv-choices" role="group" aria-label="${esc(L("mode", c.lang))}">${modes}</div>
      <p class="inv-note">${esc(c.text(c.def.family.noMaterials))}</p>
      <button type="button" class="inv-btn inv-primary" data-act="go" data-to="predict">${esc(L("start", c.lang))}</button>`;
  }
  const scenes = c.def.settings
    .map(
      (s) =>
        `<button type="button" class="inv-btn inv-choice" data-act="setting" data-id="${esc(s.id)}" ${pressed(c.run.setting === s.id)}>${esc(say(s.label, c.lang))}</button>`,
    )
    .join("");
  return `<p class="inv-note">${esc(L("optionalNote", c.lang))}</p><p class="inv-hook">${esc(c.text(c.setting.hook))}</p>
    <div class="inv-choices" role="group" aria-label="${esc(L("chooseScene", c.lang))}">${scenes}</div>
    <button type="button" class="inv-btn inv-primary" data-act="go" data-to="predict">${esc(L("start", c.lang))}</button>`;
}

const options = (c, list, group, current) =>
  `<div class="inv-options" role="group" aria-labelledby="inv-q">${list.map((o) => `<button type="button" class="inv-btn inv-choice" data-act="${group}" data-id="${esc(o.id)}" ${pressed(current === o.id)}>${esc(o.text)}</button>`).join("")}</div>`;

export function predict(c) {
  const p = c.predictSpec;
  const opts = p.options.map((o) => ({ id: o.id, text: c.text(o.label) }));
  const talk =
    c.variant === "family" && c.run.mode === "together"
      ? `<p class="inv-talk">${esc(L("talkFirst", c.lang))}</p>`
      : "";
  return `${modelHtml(c, { view: c.viewQuiet, actions: false, live: false })}<h3 id="inv-q" class="inv-h">${esc(c.text(p.prompt))}</h3>${options(c, opts, "predict", c.run.predict?.id)}${talk}
    <button type="button" class="inv-btn inv-primary" data-act="lock">${esc(L("lockIn", c.lang))}</button>`;
}

export function explore(c) {
  const next = c.variant === "family" ? "toTalk" : "toExplain";
  return `${modelHtml(c, { view: c.view, actions: true, live: true })}
    <div class="inv-row"><button type="button" class="inv-btn" data-act="test">${esc(L("testIt", c.lang))}</button><button type="button" class="inv-btn inv-quiet" data-act="reset">${esc(L("reset", c.lang))}</button></div>
    <button type="button" class="inv-btn inv-primary" data-act="go" data-to="${c.variant === "family" ? "ask" : "explain"}">${esc(L(next, c.lang))}</button>`;
}

export function explain(c) {
  const list = c.reasonOptions.map((o) => ({ id: o.id, text: c.text(o.text) }));
  const r = c.run.reason;
  const chosen = r?.final ? c.def.explain.options.find((o) => o.id === r.final) : null;
  const fb = !chosen
    ? ""
    : chosen.correct
      ? `${L("reasonYes", c.lang)}${r.revised ? ` ${L("reasonRevised", c.lang)}` : ""}`
      : L("reasonLook", c.lang);
  const frame = c.band === "k2" ? "sayK2" : c.band === "35" ? "say35" : "say78";
  return `<h3 id="inv-q" class="inv-h">${esc(c.text(c.def.explain.prompt))}</h3>${options(c, list, "reason", r?.final)}
    <p class="inv-feedback" data-feedback>${esc(fb)}</p>
    <details class="inv-say"><summary>${esc(L("sayIt", c.lang))}</summary><p>${esc(L(frame, c.lang))}</p></details>
    <button type="button" class="inv-btn inv-primary" data-act="go" data-to="transfer" ${r?.final ? "" : 'aria-disabled="true"'}>${esc(L("next", c.lang))}</button>`;
}

export function ask(c) {
  return `<h3 class="inv-h">${esc(L("adultQ", c.lang))}</h3><p class="inv-adult">${esc(c.text(c.def.family.caregiver))}</p>
    <details class="inv-say"${c.run.mode === "own" ? "" : " open"}><summary>${esc(L("noMaterials", c.lang))}</summary><p>${esc(c.text(c.def.family.noMaterials))}</p></details>
    <button type="button" class="inv-btn inv-primary" data-act="go" data-to="transfer">${esc(L("toCheck", c.lang))}</button>`;
}

export function transfer(c) {
  const f = c.fixture;
  const t = c.run.transfer;
  const done = t.answered && (t.correct || t.contrast);
  const picture = c.pictureView
    ? `<figure class="inv-fig inv-fig--small">${c.pictureView.svg}</figure>`
    : "";
  const unit = f.unit ? `<span class="inv-unit">${esc(say(f.unit, c.lang))}</span>` : "";
  const hintBox = t.hints
    ? `<div class="inv-hintbox"><strong>${esc(L("hintLabel", c.lang))}.</strong> ${esc(c.text(c.hintText))}</div>`
    : "";
  const contrastBox = t.contrast
    ? `<div class="inv-hintbox"><strong>${esc(L("contrastLabel", c.lang))}.</strong> ${esc(c.text(f.contrast))}</div>`
    : "";
  const canContrast = !t.contrast && t.tries > 0;
  return `<h3 id="inv-q" class="inv-h">${esc(c.text(f.prompt))}</h3>${picture}
    <form class="inv-form" data-form novalidate><label class="inv-label" for="inv-answer">${esc(L("yourAnswer", c.lang))}</label>
      <div class="inv-row"><input id="inv-answer" class="inv-input" autocomplete="off" inputmode="text" ${done ? "disabled" : ""} aria-describedby="inv-q"/>${unit}
      <button class="inv-btn inv-primary" ${done ? "disabled" : ""}>${esc(L(t.tries ? "tryAgain" : "check", c.lang))}</button></div></form>
    <p class="inv-feedback" data-feedback>${esc(c.feedback || "")}</p>${hintBox}${contrastBox}
    <div class="inv-row">
      ${t.hints || done ? "" : `<button type="button" class="inv-btn" data-act="hint">${esc(L("hint", c.lang))}</button>`}
      ${canContrast && t.hints && !done ? `<button type="button" class="inv-btn" data-act="contrast">${esc(L("contrast", c.lang))}</button>` : ""}
      ${done ? `<button type="button" class="inv-btn inv-primary" data-act="go" data-to="finish">${esc(L("next", c.lang))}</button>` : ""}
    </div>`;
}

const label = (key, lang) => say(U[key], lang);
const resultOf = (c) => {
  const p = c.run.predict;
  const r = c.run.reason;
  const t = c.run.transfer;
  return {
    predict: p ? label(c.predictRight ? "rMatched" : "rDifferent", c.lang) : label("rNone", c.lang),
    reason: !r?.final
      ? label("rNone", c.lang)
      : r.revised && r.correct
        ? label("rRevised", c.lang)
        : r.correct
          ? label("rFit", c.lang)
          : label("rNotYet", c.lang),
    transfer: !t.answered
      ? label("rNone", c.lang)
      : t.correct
        ? label(t.independent ? "rSolo" : "rHelp", c.lang)
        : label("rWorked", c.lang),
  };
};

export function finishClass(c) {
  const res = resultOf(c);
  const ns = c.nextStep;
  const action = (a, key) =>
    a
      ? `<button type="button" class="inv-btn ${key === "primary" ? "inv-primary" : ""}" data-act="next-action" data-which="${key}">${esc(a.label)}</button>`
      : "";
  const reflect = (REFLECT[c.band] ?? [])
    .map(
      (r, i) =>
        `<label class="inv-check"><input type="checkbox" data-nsr-ignore name="inv-reflect-${i}"/> <span>${esc(say(r, c.lang))}</span></label>`,
    )
    .join("");
  return `<h3 class="inv-h">${esc(L("finishTitle", c.lang))}</h3>
    <ul class="inv-sum"><li>${esc(u("sumPredict", c.lang, { result: res.predict }))}</li><li>${esc(u("sumReason", c.lang, { result: res.reason }))}</li><li>${esc(u("sumTransfer", c.lang, { result: res.transfer }))}</li></ul>
    <div class="inv-next"><h3 class="inv-h">${esc(L("nextTitle", c.lang))}</h3><p>${esc(ns.reason)}</p>
      <div class="inv-row">${action(ns.primary, "primary")}${ns.alternate ? `<span class="inv-or">${esc(L("or", c.lang))}</span>${action(ns.alternate, "alternate")}` : ""}</div></div>
    <fieldset class="inv-reflect"><legend>${esc(L("reflectTitle", c.lang))}</legend>${reflect}</fieldset>
    <div class="inv-chips" role="group" aria-label="${esc(L("whatIf", c.lang))}"><span class="inv-or">${esc(L("whatIf", c.lang))}</span>
      ${c.def.settings.length > 1 ? `<button type="button" class="inv-btn inv-chip" data-act="chip-setting">${esc(L("whatIfSetting", c.lang))}</button>` : ""}
      <button type="button" class="inv-btn inv-chip" data-act="chip-numbers">${esc(L("whatIfNumbers", c.lang))}</button></div>
    <div class="inv-row"><button type="button" class="inv-btn" data-act="again">${esc(L("again", c.lang))}</button><button type="button" class="inv-btn inv-primary" data-act="exit">${esc(L("backSkill", c.lang))}</button></div>`;
}

/** The recap text: what we tried, one strategy and an off-screen idea. No answers, scores or typed words. */
export function recapText(c) {
  const f = c.def.family;
  const strategy =
    c.run.strategy != null ? c.text(f.strategies[c.run.strategy]) : label("noStrategy", c.lang);
  return [
    u("recapActivity", c.lang, { title: say(f.title, c.lang) }),
    u("recapExplored", c.lang, { scene: c.text(f.scenario) }),
    u("recapStrategy", c.lang, { strategy }),
    u("recapOffscreen", c.lang, { idea: c.text(f.offscreen) }),
    label("recapFoot", c.lang),
  ].join("\n");
}

export function finishFamily(c) {
  const f = c.def.family;
  const strat = f.strategies
    .map(
      (s, i) =>
        `<button type="button" class="inv-btn inv-choice" data-act="strategy" data-id="${i}" ${pressed(c.run.strategy === i)}>${esc(c.text(s))}</button>`,
    )
    .join("");
  const text = recapText(c);
  return `<h3 class="inv-h">${esc(L("recapTitle", c.lang))}</h3><p class="inv-note">${esc(L("recapLead", c.lang))}</p>
    <div class="inv-choices" role="group" aria-label="${esc(L("strategyLead", c.lang))}"><span class="inv-or">${esc(L("strategyLead", c.lang))}</span>${strat}</div>
    <div class="inv-recap-print" data-recap><h3 class="inv-recap-title">${esc(say(f.title, c.lang))}</h3>${text
      .split("\n")
      .slice(1)
      .map((l) => `<p>${esc(l)}</p>`)
      .join("")}</div>
    <textarea class="inv-recap-text" data-recap-text readonly rows="6" aria-label="${esc(L("recapTitle", c.lang))}">${esc(text)}</textarea>
    <div class="inv-row"><button type="button" class="inv-btn" data-act="copy">${esc(L("copy", c.lang))}</button><button type="button" class="inv-btn" data-act="print">${esc(L("print", c.lang))}</button>
      <button type="button" class="inv-btn inv-primary" data-act="exit">${esc(L("more", c.lang))}</button></div>`;
}
