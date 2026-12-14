// Entry points that pages call. Both load lazily; neither runs when the lesson has no matching template.
import { buildScene, sceneForLesson } from "./scenes.mjs";

const BASE = "/assets/casefile";
export const ensureCaseFileCss = () => {
  if (document.querySelector("link[data-casefile-css]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `${BASE}/casefile.css`;
  link.dataset.casefileCss = "1";
  document.head.appendChild(link);
};
const mount = async (host, scene, opts) => {
  ensureCaseFileCss();
  const { mountCaseFile } = await import("./stage.js");
  return mountCaseFile(host, scene, { audioBase: `${BASE}/audio`, ...opts });
};

// Family Practice (lessons/<id>/homework): one animated card under the hero. No menu, no extra control beyond Watch.
export function bootFamilyCaseFile(doc = document, path = location.pathname) {
  const id = path.split("/")[2];
  const scene = sceneForLesson(id);
  if (!scene || doc.querySelector("[data-cf-family]")) return null;
  // The generated page reserves room for the card (a [data-cf-slot] in the hero) so it does not push the page down
  // when it arrives; older pages without one get the card inserted as before.
  const slot = doc.querySelector("[data-cf-slot]");
  const anchor =
    doc.querySelector(".fm-hero__more") || doc.querySelector("#hw_start_button")?.parentElement;
  if (!slot && !anchor) return null;
  const host = slot || doc.createElement("section");
  host.dataset.cfFamily = id;
  host.setAttribute(
    "aria-label",
    doc.documentElement.lang === "es" ? "Explicación animada" : "Animated explanation",
  );
  if (!slot) anchor.after(host);
  return mount(host, scene, { predict: true });
}

// Practice and labs ask for an explainer by dispatching `casefile:explain` after their own struggle rule fires
// (for example two wrong tries). detail: { template, params?, host? }. The page keeps its answer, score and retry.
export function bootCaseFileEvents(doc = document) {
  doc.addEventListener("casefile:explain", (e) => {
    const { template, params, host } = e.detail || {};
    let scene;
    try {
      scene = buildScene(template, params);
    } catch {
      return;
    }
    const target = host || doc.querySelector("[data-casefile-slot]");
    if (!target || target.querySelector(".cf-card")) return;
    mount(target, scene, { predict: false });
  });
}

// Labs and practice: after MISS_LIMIT wrong tries on one item, offer the lesson's explainer under the feedback line.
// The page keeps the answer, the score and the retry; this adds a card the student may open.
export const MISS_LIMIT = 2;
export function explainAfterMisses({ lessonIds = [], attempts = 0, anchor, doc = document }) {
  if (attempts < MISS_LIMIT || !anchor || doc.querySelector("[data-cf-miss]")) return null;
  const scene = lessonIds.map((id) => sceneForLesson(id)).find(Boolean);
  if (!scene) return null;
  const host = doc.createElement("section");
  host.dataset.cfMiss = scene.id;
  host.setAttribute(
    "aria-label",
    doc.documentElement.lang === "es" ? "Explicación animada" : "Animated explanation",
  );
  anchor.after(host);
  return mount(host, scene, { predict: false });
}
