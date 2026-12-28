// Grammar, K to 8. /grammar and /grammar/grade-<k|1..8> are the hub, /grammar/grade-<n>/<lesson> the lesson player,
// /grammar/grade-<n>/review a mixed review. The earlier check-in lives at /grammar/check-in and its packs at
// /grammar/<1..7>. Code: src/grammar/. Lessons: content/grammar/program/. Saved work: src/grammar/store.js.
import { loadGrammarProgram } from "../content.js";
import * as checkin from "../grammar/checkin.js";
import { filterHub, hubHTML, selectHubFilter } from "../grammar/hub.js";
import {
  lessonPageHTML,
  mountLesson,
  onLessonChange,
  onLessonClick,
  onLessonInput,
  unmountLesson,
} from "../grammar/lesson.js";
import { GRADES, gradeForBand, gradeOfSlug } from "../grammar/model.js";
import { printKey, printScope } from "../grammar/print.js";
import { loadProgram, rememberGrade } from "../grammar/store.js";
import { normalizeBand } from "../bands.js";
import { i18nFor } from "../i18n.js";
import { BASE, ensureStylesheet } from "../util.js";

let mode = "hub"; // hub | lesson | checkin
let grade = null;
let currentI = null;

const isCheckin = (id) => id === "check-in" || /^[1-7]$/.test(id || "");
const withLessons = async (g) => ({ ...g, lessons: (await loadGrammarProgram(g.file)).grades[g.key] });

export async function render(ctx) {
  const { id = "", sub = "", grades = "" } = ctx.route || {};
  if (isCheckin(id)) {
    mode = "checkin";
    return checkin.render(ctx);
  }
  await ensureStylesheet("grammar-activities.css");
  await ensureStylesheet("grammar-visual.css");
  await ensureStylesheet("grammar-program.css");
  const I = i18nFor(ctx);
  currentI = I;
  const named = gradeOfSlug(id);
  // The header's grade switch keeps the path and changes ?grades=. On the hub that choice wins over the path.
  const moved = named && !sub && grades && normalizeBand(grades) !== named.band;
  const pick = named && !moved ? named : gradeForBand(ctx.band, loadProgram().grade);
  if (moved) history.replaceState(history.state, "", `${BASE}/grammar/grade-${pick.id}${location.search}`);
  grade = await withLessons(pick);
  rememberGrade(grade.id);
  const lesson = grade.lessons.find((l) => l.id === sub);
  if (lesson || sub === "review") {
    mode = "lesson";
    const title = lesson ? I.S(lesson.t[0], lesson.t[1]) : I.S("Mixed review", "Repaso mixto");
    return {
      title: `${title} · ${I.S(grade.name[0], grade.name[1])} · ${I.S("Grammar", "Gramática")}`,
      html: lessonPageHTML(I, grade, lesson || null, lesson ? "lesson" : "review"),
    };
  }
  mode = "hub";
  return {
    title: `${I.S("Grammar", "Gramática")} · ${I.S(grade.name[0], grade.name[1])}`,
    html: hubHTML(I, grade, loadProgram()),
  };
}

export function mount(root, ctx) {
  if (mode === "lesson") mountLesson(root, ctx);
  else if (mode === "hub") filterHub(root, i18nFor(ctx));
}
export const unmount = () => unmountLesson();
export function onChange(e, ctx) {
  if (mode === "checkin") checkin.onChange(e, ctx);
  else if (mode === "lesson") onLessonChange(e);
}
export function onInput(e) {
  if (mode === "checkin") checkin.onInput(e);
  else if (mode === "lesson") onLessonInput(e);
  else if (mode === "hub" && e.target.matches("[data-gp-search]")) filterHub(e.target.closest(".gp-hub"), currentI);
}
export function onClick(e, ctx) {
  if (mode === "checkin") return checkin.onClick(e, ctx);
  if (mode === "lesson") return onLessonClick(e);
  const filter = e.target.closest("[data-gp-filter]");
  if (filter) return (selectHubFilter(filter, currentI), true);
  if (e.target.closest("[data-gp-key]")) return (printKey(grade, grade.lessons), true);
  if (e.target.closest("[data-gp-scope]")) {
    Promise.all(GRADES.map(withLessons)).then((all) => printScope(Object.fromEntries(all.map((g) => [g.key, g.lessons]))));
    return true;
  }
  return false;
}
