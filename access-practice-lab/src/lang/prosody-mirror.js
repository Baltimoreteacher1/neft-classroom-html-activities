// Intonation Mirror panel for the Speaking Studio (src/views/speak.js).
// The real mirror lives in src/intonation/: on-device YIN pitch tracking, authored guide contours, shape-based
// observations. This panel picks a practice sentence (the task's own model sentence when it is one of the authored
// sentences, otherwise the Academic set) and lets the learner step through the set. Audio stays on the device.
//
// Exports keep the signatures speak.js uses: prosodyMirrorHTML(ctx, modelSentence) and onProsodyMirrorClick(e, ctx).
import { i18nFor } from "../i18n.js";
import { loadedSets, loadSets } from "../intonation/data.js";
import { disposeSession, mirrorHTML, onMirrorClick, registerSentences } from "../intonation/mirror.js";
import { BASE, ensureStylesheet, html, rawText } from "../util.js";

const HOST_KEY = "im-speak";
let step = 0; // which Academic sentence the panel shows
let lastCtx = null;

function choose(data, modelSentence) {
  const all = (data.sets || []).flatMap((s) => s.sentences);
  registerSentences(all);
  const norm = (t) =>
    String(t || "")
      .toLowerCase()
      .replace(/[^a-z ]/g, "")
      .trim();
  const exact = all.find((s) => norm(s.text) === norm(modelSentence));
  if (exact) return { sentence: exact, list: [exact] };
  const academic = (data.sets || []).find((s) => s.id === "academic")?.sentences || all;
  return {
    sentence: academic[((step % academic.length) + academic.length) % academic.length],
    list: academic,
  };
}

function bodyHTML(ctx, modelSentence) {
  const I = i18nFor(ctx);
  const data = loadedSets();
  if (!data)
    return html`<p class="fine" data-pm-loading>
      ${I.T("Loading practice sentences…", "Cargando oraciones de práctica…")}
    </p>`;
  const { sentence, list } = choose(data, modelSentence);
  return html`${mirrorHTML(I, sentence, HOST_KEY)}
    <div class="im-panel-foot">
      ${list.length > 1 ? html`<button type="button" class="btn ghost small" data-pm-next>${I.T("Another sentence", "Otra oración")}</button>` : ""}
      <a class="btn ghost small" href="${BASE}/intonation-mirror"
        >${I.T("More intonation practice", "Más práctica de entonación")}</a
      >
    </div>`;
}

// The studio inserts its markup after several more awaits, so the slot may not be on the page yet when the
// sentences arrive: look for it on each frame for up to ~3 seconds.
function whenSlot(fn, tries = 180) {
  const slot = typeof document === "undefined" ? null : document.querySelector("[data-pm-slot]");
  if (slot) return fn(slot);
  if (tries > 0 && typeof requestAnimationFrame === "function") requestAnimationFrame(() => whenSlot(fn, tries - 1));
}

export function prosodyMirrorHTML(ctx, modelSentence = "") {
  lastCtx = { ctx, modelSentence };
  const I = i18nFor(ctx);
  void ensureStylesheet("src/intonation/intonation.css");
  if (!loadedSets())
    loadSets()
      .then(() => whenSlot((slot) => {
        // Fill the panel in place once the sentences arrive (no full re-render of the studio).
        if (lastCtx && slot.querySelector("[data-pm-loading]")) slot.innerHTML = rawText(bodyHTML(lastCtx.ctx, lastCtx.modelSentence));
      }))
      .catch(() =>
        whenSlot((slot) => {
          slot.textContent = I.S("The practice sentences could not load.", "Las oraciones de práctica no se pudieron cargar.");
        }),
      );
  return html`<section class="panel no-print im-panel" aria-labelledby="pmTitle">
    <div class="im-panel-head">
      <div>
        <p class="eyebrow">${I.T("Intonation Mirror", "Espejo de entonación")}</p>
        <h2 id="pmTitle">${I.T("See the shape of your voice", "Mira la forma de tu voz")}</h2>
      </div>
      <span class="im-privacy"
        >${I.T("Audio stays on your device.", "El audio se queda en tu dispositivo.")}</span
      >
    </div>
    <div data-pm-slot>${bodyHTML(ctx, modelSentence)}</div>
  </section>`;
}

export async function onProsodyMirrorClick(e, ctx) {
  if (e.target.closest?.("[data-pm-next]")) {
    disposeSession();
    step += 1;
    const slot = document.querySelector("[data-pm-slot]");
    if (slot && lastCtx) {
      slot.innerHTML = rawText(bodyHTML(ctx, lastCtx.modelSentence));
      slot.querySelector("[data-pm-next]")?.focus();
    }
    return true;
  }
  return onMirrorClick(e, i18nFor(ctx));
}
