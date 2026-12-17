import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LESSONS, REVIEWS } from "./missions.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const manifest = JSON.parse(readFileSync(join(root, "data/curriculum-manifest.json"), "utf8"));

export function buildCatalog(source = manifest, lessons = LESSONS, reviews = REVIEWS) {
  const byId = new Map(source.lessons.map((lesson) => [lesson.id, lesson]));
  const units = new Map(source.units.map((unit) => [unit.number, unit]));
  const out = lessons.map((mission) => {
    const lesson = byId.get(mission.id);
    if (!lesson) throw new Error(`missing lesson ${mission.id}`);
    return {
      ...mission,
      unit: lesson.unit,
      lesson: lesson.lesson,
      standard: lesson.standard || "",
      curriculumTitle: lesson.title,
      objective: lesson.bigIdea,
      url: `/curriculum/axiom-legends/unit-${lesson.unit}/lesson-${mission.id}/`,
      lessonUrl: `/lessons/${mission.id}/`,
      preview: `/curriculum/axiom-legends/previews/${mission.id}.svg`,
    };
  });
  for (const review of reviews) {
    const unit = units.get(review.unit);
    out.push({
      ...review,
      standard: "review",
      curriculumTitle: {
        en: `Unit ${review.unit} review`,
        es: `Repaso de la unidad ${review.unit}`,
      },
      objective: unit.bigIdea,
      url: `/curriculum/axiom-legends/unit-${review.unit}/review/`,
      lessonUrl: `/curriculum/units/#unit-${review.unit}`,
      preview: `/curriculum/axiom-legends/previews/${review.id}.svg`,
    });
  }
  return out;
}
