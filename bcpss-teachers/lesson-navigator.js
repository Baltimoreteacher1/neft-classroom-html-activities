// Compact, accessible search for lesson companions within the active unit.
// Call renderLessonNavigator again when lessons or the selected id changes.
let nextSearchId = 0;

function normalized(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
}

function lessonLanguageFocus(lesson) {
  const objective = lesson?.language_objective || {};
  const fn = lesson?.function || objective.function || "";
  const klu = lesson?.klu || objective.klu || "";
  return [fn, klu].filter(Boolean).join(" · ");
}

function create(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function lessonMatches(lesson, query) {
  const term = normalized(query);
  if (!term) return true;
  const numeric = term.match(/^(?:lesson\s*)?(\d+)$/);
  if (numeric) return Number(lesson.sequence) === Number(numeric[1]);
  const text = normalized([
    `lesson ${lesson.sequence}`,
    lesson.sequence,
    lesson.title,
    lessonLanguageFocus(lesson),
    ...(Array.isArray(lesson.essential_vocabulary) ? lesson.essential_vocabulary : []),
    ...(Array.isArray(lesson.vocabulary) ? lesson.vocabulary : []),
  ].join(" "));
  return term.split(/\s+/).every((part) => text.includes(part));
}

/**
 * Render a collapsed-by-default lesson finder.
 * @param {HTMLElement|null} container
 * @param {{lessons?: Array<Record<string, unknown>>, selectedId?: string, onSelect?: (lessonId: string) => void}} options
 */
export function renderLessonNavigator(container, { lessons = [], selectedId = "", onSelect = () => {} } = {}) {
  if (!container) return;
  const ordered = [...lessons].sort((a, b) => Number(a.sequence) - Number(b.sequence));
  const details = create("details", "bh-lesson-search");
  const summary = create("summary", "bh-lesson-search__summary", "Find a lesson");
  const body = create("div", "bh-lesson-search__body");

  details.append(summary);
  if (!ordered.length) {
    body.append(create("p", "bh-lesson-search__empty", "No lesson records are available for this unit yet."));
    details.append(body);
    container.replaceChildren(details);
    return;
  }

  const id = `bhLessonSearch${++nextSearchId}`;
  const label = create("label", "bh-lesson-search__label", "Search by lesson number, title, language function, or KLU");
  label.htmlFor = id;
  const input = create("input", "bh-lesson-search__input");
  input.id = id;
  input.type = "search";
  input.autocomplete = "off";
  input.placeholder = "For example: lesson 3, compare, or Explain";
  input.setAttribute("aria-controls", `${id}Results`);
  const status = create("p", "bh-lesson-search__status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const list = create("ol", "bh-lesson-search__list");
  list.id = `${id}Results`;
  body.append(label, input, status, list);
  details.append(body);

  const renderResults = () => {
    const results = ordered.filter((lesson) => lessonMatches(lesson, input.value));
    list.replaceChildren();
    status.textContent = `${results.length} of ${ordered.length} lesson${ordered.length === 1 ? "" : "s"}`;
    if (!results.length) {
      list.append(create("li", "bh-lesson-search__empty", "No lessons match that search. Try another number, title, or language focus."));
      return;
    }
    for (const lesson of results) {
      const item = create("li");
      const button = create("button", "bh-lesson-search__result");
      button.type = "button";
      button.dataset.lessonId = String(lesson.id || "");
      button.setAttribute("aria-pressed", lesson.id === selectedId ? "true" : "false");
      const number = create("span", "bh-lesson-search__number", `Lesson ${lesson.sequence}`);
      const title = create("span", "bh-lesson-search__title", String(lesson.title || `Lesson ${lesson.sequence}`));
      const focus = lessonLanguageFocus(lesson);
      button.append(number, title);
      if (focus) button.append(create("span", "bh-lesson-search__meta", focus));
      item.append(button);
      list.append(item);
    }
  };

  input.addEventListener("input", renderResults);
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lesson-id]");
    const lessonId = button?.dataset.lessonId;
    if (!lessonId || !ordered.some((lesson) => lesson.id === lessonId)) return;
    details.open = false;
    onSelect(lessonId);
  });
  renderResults();
  container.replaceChildren(details);
}
