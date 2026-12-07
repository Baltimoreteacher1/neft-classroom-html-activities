// Shared "Hands-On Interactive Learning Lab" companion card for Math Studio
// (/math/studio/<id>/) and Practice/Challenge Studios (/math/practice-studio/<id>/
// and Unit 4 hand-built studios). Looked up from data/learning-labs.json so every
// lesson displays its exact matching Learning Lab as an optional alternative /
// "Practice More" hands-on experience.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
let cache = null;

function esc(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

/** Returns Map<lessonId, lab> from data/learning-labs.json. */
export function learningLabByLesson() {
  if (cache) return cache;
  const raw = JSON.parse(readFileSync(join(ROOT, "data/learning-labs.json"), "utf8"));
  cache = new Map();
  for (const lab of raw.labs || []) {
    for (const id of lab.lessons || []) {
      if (!cache.has(id)) cache.set(id, lab);
    }
  }
  return cache;
}

export function learningLabFor(lessonId) {
  return learningLabByLesson().get(String(lessonId || "")) || null;
}

/**
 * Companion card for Math Studio (/math/studio/<id>/): offers BOTH an inline
 * iframe launch (via existing data-ms-embed) and a direct full-page link.
 */
export function mathStudioLabCard(lab) {
  if (!lab || !lab.href) return "";
  const bi = (en, es) =>
    `<span class="t-en">${esc(en)}</span><span class="t-es" lang="es">${esc(es)}</span>`;
  return `<aside class="ms-lab-card" aria-label="${esc(`Interactive Learning Lab: ${lab.title}`)}" style="--lab-accent:${esc(lab.accent || "#0d7a74")}">
  <div class="ms-lab-card__head">
    <span class="ms-lab-card__icon" aria-hidden="true">${esc(lab.icon || "🧪")}</span>
    <div class="ms-lab-card__titles">
      <p class="ms-lab-card__eyebrow">${bi("Hands-on Learning Lab · Another way to practice", "Laboratorio interactivo · Otra forma de practicar")}</p>
      <h3 class="ms-lab-card__title">${esc(lab.title)}</h3>
    </div>
    ${lab.finale ? `<span class="ms-lab-card__finale">${bi(`Finale: ${lab.finale}`, `Misión final: ${lab.finale}`)}</span>` : ""}
  </div>
  <p class="ms-lab-card__mission">${esc(lab.mission || "")}</p>
  <div class="ms-lab-card__actions">
    <button type="button" class="ms-btn" data-ms-embed="${esc(lab.href)}">${bi("Try lab inside this page", "Probar el laboratorio aquí")}</button>
    <a class="ms-btn ms-btn--quiet" href="${esc(lab.href)}">${bi("Open full Learning Lab →", "Abrir laboratorio completo →")}</a>
  </div>
</aside>`;
}

/**
 * Companion card for Practice / Challenge Studios (/math/practice-studio/<id>/
 * and Unit 4 hand-built studios): optional hands-on alternative in Practice More.
 */
export function practiceStudioLabCard(lessonId) {
  const lab = learningLabFor(lessonId);
  if (!lab || !lab.href) return "";
  const bi = (en, es) =>
    `<span class="t-en">${esc(en)}</span><span class="t-es" lang="es">${esc(es)}</span>`;
  return `<aside class="ps-lab-card" aria-label="${esc(`Interactive Learning Lab: ${lab.title}`)}" style="--lab-accent:${esc(lab.accent || "#0d7a74")}">
  <div class="ps-lab-card__top">
    <span class="ps-lab-card__icon" aria-hidden="true">${esc(lab.icon || "🧪")}</span>
    <div class="ps-lab-card__copy">
      <p class="ps-lab-card__eyebrow">${bi("Hands-on Learning Lab · Optional alternative", "Laboratorio interactivo · Opción práctica")}</p>
      <h3 class="ps-lab-card__title">${esc(lab.title)}</h3>
      <p class="ps-lab-card__mission">${esc(lab.mission || "")}</p>
    </div>
  </div>
  <div class="ps-lab-card__foot">
    ${lab.finale ? `<span class="ps-lab-card__finale">${bi(`Finale: ${lab.finale}`, `Misión final: ${lab.finale}`)}</span>` : ""}
    <a class="ps-lab-card__btn" href="${esc(lab.href)}">${bi("Explore this Learning Lab →", "Explorar este laboratorio →")}</a>
  </div>
</aside>`;
}
