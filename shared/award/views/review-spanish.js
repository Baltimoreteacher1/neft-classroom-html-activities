// Bilingual Educator Spanish Review Screen (/access-practice-lab/review-spanish)
// Lists every Spanish string tagged `needs_review` across AWARD_STRINGS and SKILL_GRAPH,
// lets a bilingual educator filter, mark strings reviewed locally, add notes, and export JSON.
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { AWARD_STRINGS, getSpanishReviewState, markSpanishReviewed } from "../i18n-registry.js";
import { SKILL_GRAPH } from "../skill-graph.js";
import { ensureAwardStyles } from "../theme.js";

function collectReviewItems() {
  const items = [];
  for (const [key, entry] of Object.entries(AWARD_STRINGS)) {
    items.push({
      key,
      area: entry.area || "ui",
      en: entry.en,
      es: entry.es,
      needs_review: Boolean(entry.needs_review),
    });
  }
  for (const node of SKILL_GRAPH) {
    items.push({
      key: `skill.${node.id}`,
      area: `skill:${node.standard}`,
      en: node.canDoEn,
      es: node.canDoEs,
      needs_review: Boolean(node.needs_review),
    });
  }
  return items;
}

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const allItems = collectReviewItems();
  const reviews = getSpanishReviewState();
  const filter = ctx.route?.tab || "pending";

  const filtered = allItems.filter((item) => {
    const rev = reviews[item.key];
    if (filter === "approved") return Boolean(rev?.approved);
    if (filter === "pending") return item.needs_review && !rev?.approved;
    return true;
  });

  const approvedCount = allItems.filter((i) => reviews[i.key]?.approved).length;
  const pendingCount = allItems.filter((i) => i.needs_review && !reviews[i.key]?.approved).length;

  const rowsHtml = filtered
    .slice(0, 100)
    .map((item) => {
      const rev = reviews[item.key];
      const badge = rev?.approved
        ? `<span class="aw-pill">Reviewed (${esc(rev.reviewedAt)})</span>`
        : `<span class="aw-pill" style="background:var(--aw-accent-soft);color:var(--aw-accent)">needs_review</span>`;
      return `
        <article class="aw-card" data-review-key="${esc(item.key)}">
          <div style="display:flex;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;align-items:center">
            <code>${esc(item.key)}</code>
            ${badge}
          </div>
          <div class="aw-bridge-cols">
            <div><strong>English</strong><p>${esc(item.en)}</p></div>
            <div lang="es"><strong>Español</strong><p>${esc(item.es)}</p></div>
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
            <input type="text" class="aw-input" style="max-width:340px" data-review-note="${esc(item.key)}" placeholder="Optional educator note / Nota opcional" value="${esc(rev?.note || "")}" aria-label="Note for ${esc(item.key)}">
            <button type="button" class="aw-btn aw-btn-primary" data-approve-key="${esc(item.key)}">${rev?.approved ? "Update note" : "Mark reviewed"}</button>
          </div>
        </article>`;
    })
    .join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Spanish Review", "Revisión de español") },
      ])}
      <h1>${T("Bilingual Educator Spanish Review", "Revisión de español para educadores bilingües")}</h1>
      <p class="aw-notice">
        ${T(
          "Every new Spanish string is tagged needs_review until a bilingual educator verifies it for clear, neutral Latin American Spanish.",
          "Cada texto nuevo en español está marcado para revisión hasta que un educador bilingüe confirme un español claro y neutro de América Latina.",
        )}
      </p>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem">
        <a class="aw-btn ${filter === "pending" ? "aw-btn-primary" : ""}" href="${BASE}/review-spanish?tab=pending">Needs review (${pendingCount})</a>
        <a class="aw-btn ${filter === "approved" ? "aw-btn-primary" : ""}" href="${BASE}/review-spanish?tab=approved">Approved (${approvedCount})</a>
        <a class="aw-btn ${filter === "all" ? "aw-btn-primary" : ""}" href="${BASE}/review-spanish?tab=all">All (${allItems.length})</a>
        <button type="button" class="aw-btn" id="aw-export-reviews">Export review JSON</button>
      </div>
      <div id="aw-review-list">${raw(rowsHtml || "<p>No items match this filter.</p>")}</div>
    </div>
  `;
}

export function mount(root, ctx) {
  root.querySelectorAll("[data-approve-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-approve-key");
      const note = root.querySelector(`[data-review-note="${CSS.escape(key)}"]`)?.value || "";
      markSpanishReviewed(key, { approved: true, note });
      ctx.rerender();
    });
  });
  root.querySelector("#aw-export-reviews")?.addEventListener("click", () => {
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), reviews: getSpanishReviewState() },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "thelanguagepage-spanish-reviews.json";
    a.click();
  });
}
