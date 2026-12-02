// BCPSS Teacher Studio: grade overview. One grade, every content area, one list.
// Also the single home for unit-card markup so the grade list and the subject list never drift.

export const SUBJECT_ORDER = ["ELA", "Math", "Science", "Social Studies"];
export const SUBJECT_SLUGS = {
  ELA: "ela",
  Math: "math",
  Science: "science",
  "Social Studies": "social",
};

/** Fetch every content area's units for one grade. Reports the areas that failed instead of hiding them. */
export async function fetchGradeUnits(grade, fetchJson) {
  const results = await Promise.allSettled(
    SUBJECT_ORDER.map((subject) =>
      fetchJson(
        `/api/bcpss/units?grade=${encodeURIComponent(grade)}&subject=${encodeURIComponent(subject)}`,
      ).then((data) =>
        (Array.isArray(data.units) ? data.units : []).map((u) => ({
          ...u,
          subject: u.subject || subject,
        })),
      ),
    ),
  );
  if (results.every((r) => r.status === "rejected")) throw results[0].reason;
  const units = [];
  const missing = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") units.push(...r.value);
    else missing.push(SUBJECT_ORDER[i]);
  });
  return { units, missing };
}

/** One unit card. `subject` is stamped on it so a card in the grade list can switch the content area. */
export function unitCardHtml(u, { esc, kluClass, curriculumFor, active = false }) {
  const preview = String(u.essential_question || u.unit_summary || "").trim();
  const actCount = Number(u.activity_count) > 0 ? Number(u.activity_count) : 5;
  return `
        <button
          type="button"
          class="bh-unit-card"
          data-unit-id="${esc(u.id)}"
          data-unit-subject="${esc(u.subject || "")}"
          data-klu="${esc(String(u.primary_klu || "").toLowerCase())}"
          aria-pressed="${active ? "true" : "false"}"
        >
          <div class="bh-unit-top">
            <span class="bh-unit-num">Unit <b class="bh-unit-n">${esc(u.unit_number)}</b></span>
            ${u.primary_klu ? `<span class="bh-klu-pill ${kluClass(u.primary_klu)}">${esc(u.primary_klu)}</span>` : ""}
          </div>
          <div class="bh-unit-title">${esc(u.unit_title)}</div>
          ${
            preview
              ? `<p class="bh-unit-preview">${esc(preview)}</p>`
              : `<div class="bh-unit-curric">${esc(u.curriculum_name || curriculumFor(u.grade, u.subject))}</div>`
          }
          <div class="bh-unit-footer">
            <span class="bh-unit-footer-count">${actCount} Activities</span>
            <span class="bh-unit-footer-sep" aria-hidden="true">·</span>
            <span class="fmt-pill fmt-pill-html">HTML</span>
            <span class="fmt-pill fmt-pill-pdf">PDF</span>
            <span class="fmt-pill fmt-pill-docx">DOCX</span>
          </div>
        </button>
      `;
}

/** Units grouped under one heading per content area, each group in its own subject colour. */
export function gradeOverviewHtml(units, { grade, gradeName, missing = [], ...deps }) {
  const groups = SUBJECT_ORDER.map((subject) => ({
    subject,
    items: units.filter((u) => u.subject === subject),
  })).filter((g) => g.items.length);
  const { esc, curriculumFor } = deps;
  const notice = missing.length
    ? `<p class="bh-go-notice" role="alert">Could not load ${esc(missing.join(", "))}. Reload the page to try again.</p>`
    : "";
  const body = groups
    .map(({ subject, items }) => {
      const slug = SUBJECT_SLUGS[subject];
      return `
      <section class="bh-go-group" data-subj="${slug}" aria-labelledby="bhGo-${slug}">
        <h3 id="bhGo-${slug}" class="bh-go-heading">
          <span class="bh-go-name">${esc(subject)}</span>
          <span class="bh-go-meta">${esc(curriculumFor(grade, subject))} · ${items.length} unit${items.length === 1 ? "" : "s"}</span>
        </h3>
        <div class="bh-go-grid">${items.map((u) => unitCardHtml(u, deps)).join("")}</div>
      </section>`;
    })
    .join("");
  return `
    <div class="bh-go-lead">
      <p>Every unit for <strong>${esc(gradeName)}</strong>. Pick one to open its studio.</p>
      <a class="bh-go-map" href="/bcpss-teachers/pathways/?grade=${encodeURIComponent(grade)}">Plan the whole year: ${esc(gradeName)} map</a>
    </div>
    ${notice}
    ${body}`;
}
