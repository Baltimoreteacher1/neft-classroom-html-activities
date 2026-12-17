// Puts a scene on an activity page. The original page stays as it was underneath: "Show as text" brings it back, and
// if anything here fails to load the learner simply keeps the original. The original question still decides the result.
import { BASE, ensureStylesheet, html, icon, safeJson, storage, toHtml } from "../util.js";
import { hasScene } from "./registry.js";
import { loadSet } from "./sets.js";

const KEY = "accessPracticeLab:v1:scene-stage"; // { text: true } and { a: { activityId: answer } }, this device only
const read = () => safeJson(storage.get(KEY), null) || {};
const write = (value) => storage.set(KEY, JSON.stringify(value));
let scenes = null;
let open = null;

export async function loadScene(id) {
  if (!hasScene(id)) return null;
  scenes ||= fetch(`${BASE}/content/scene-stages.json`).then((r) => {
    if (!r.ok) throw new Error(`scene-stages ${r.status}`);
    return r.json();
  });
  try {
    const d = (await scenes)[id];
    return d ? { ...d, id, setArt: await loadSet(d.set) } : null;
  } catch (error) {
    scenes = null; // a dropped request may work next time
    throw error;
  }
}

/** ctx: { activity, domain, I, solo, hear, onSupport, goAnswer, alive() }. `alive` is false once the page has moved on. */
export async function mountScene(root, ctx) {
  const { activity, I } = ctx;
  const source = root.querySelector("#activity-source");
  if (!source || source.querySelector("[data-scene-slot]")) return;
  const [d, { createStage }] = await Promise.all([loadScene(activity.id), import("./stage.js"), ensureStylesheet("scene-stage.css")]);
  if (!d || !ctx.alive() || !source.isConnected || source.querySelector("[data-scene-slot]")) return;
  open?.destroy();
  open = null;

  const slot = document.createElement("div");
  slot.className = "stg-slot no-print";
  slot.dataset.sceneSlot = activity.id;
  slot.setAttribute("data-nsr-ignore", "");
  slot.innerHTML = toHtml(html`<div class="stg-bar"><h3 class="stg-title">${I.T("Act it out", "Represéntalo")}</h3><button type="button" class="btn small stg-mode" data-stg-text></button></div><section data-stg-stage aria-label="${I.S("Act it out", "Represéntalo")}"></section>`);
  const original = source.querySelector(".ss") || source.querySelector(".lab-pictures");
  if (original) original.before(slot);
  else {
    const prompt = source.querySelector(".prompt");
    prompt ? prompt.before(slot) : source.append(slot);
  }

  const stageEl = slot.querySelector("[data-stg-stage]");
  const toggle = slot.querySelector("[data-stg-text]");
  const saveAnswer = (answer) => {
    const now = read();
    write({ ...now, a: { ...(now.a || {}), [key]: answer } });
  };
  // Supported and "on my own" scenes are kept apart, so a scene made with hints never appears in an independent try.
  const key = ctx.solo ? `${activity.id}:solo` : activity.id;
  const next =
    activity.type !== "constructed"
      ? I.T("Go to the question", "Ir a la pregunta")
      : ctx.domain === "Speaking"
        ? I.T("Now say it", "Ahora dilo")
        : I.T("Now write about it", "Ahora escribe sobre esto");
  const show = (asText) => {
    toggle.innerHTML = toHtml(asText ? html`${icon("play")} ${I.T("Act it out", "Representarlo")}` : html`${icon("list")} ${I.T("Show as text", "Mostrar como texto")}`);
    slot.classList.toggle("is-text", asText);
    original?.classList.toggle("stg-covered", !asText && !d.keepPicture);
    stageEl.hidden = asText;
    open?.destroy();
    open = asText
      ? null
      : createStage(stageEl, {
          scene: d,
          set: d.setArt,
          I,
          root: BASE,
          solo: ctx.solo,
          answer: read().a?.[key],
          hear: ctx.hear,
          onAnswer: saveAnswer,
          onSupport: ctx.onSupport,
          actions: html`<button type="button" class="btn btn-primary small" data-stg-go>${next} ${icon("arrow-right")}</button>`,
        });
  };
  slot.addEventListener("click", (e) => {
    if (e.target.closest("[data-stg-text]")) {
      const asText = !slot.classList.contains("is-text");
      write({ ...read(), text: asText });
      show(asText);
      e.stopPropagation();
    } else if (e.target.closest("[data-stg-go]")) {
      e.stopPropagation();
      ctx.goAnswer();
    }
  });
  show(Boolean(read().text));
}

export function unmountScene() {
  open?.destroy();
  open = null;
}
