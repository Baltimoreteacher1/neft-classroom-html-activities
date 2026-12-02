// The four subject cards, shared by the Student Hub ("My classes"), the home page band and the family start page.
// Each card opens /subjects/<id> for the band; families land on the "Talk about it at home" questions (#home).
// Callers load subjects.css (ensureStylesheet) before showing this markup.
import { BASE, html, icon } from "../util.js";
import { SUBJECTS } from "./model.js";

/** @param {{ compact?: boolean, family?: boolean }} opts */
export function subjectCardsHTML(I, band, { compact = false, family = false } = {}) {
  const hash = family ? "#home" : "";
  return html`<ul class="sub-cards${compact ? " is-compact" : ""}" role="list">
    ${SUBJECTS.map(
      (s) =>
        html`<li class="sub-card is-${s.id}">
          <a
            href="${BASE}/subjects/${s.id}?grades=${encodeURIComponent(band)}${hash}"
            data-subject-card="${s.id}"
          >
            <span class="sub-card-name">${I.T(...s.name)}</span>
            <span class="sub-card-line"
              >${family ? I.T(s.home[0][0], s.home[0][1]) : I.T(...s.line)}</span
            >
            <span class="sub-go" aria-hidden="true">${icon("arrow-right")}</span>
          </a>
        </li>`,
    )}
  </ul>`;
}

/**
 * The home page strip under the audience doors: one quiet row (a label, four class links, "All classes"), so the
 * doors stay the main choice and teachers reach a class in one click.
 */
export function subjectBandHTML(I, band) {
  const q = `?grades=${encodeURIComponent(band)}`;
  return html`<nav class="sub-strip" aria-labelledby="subStripTitle">
    <p class="sub-strip-label" id="subStripTitle">${icon("classroom")} ${I.T("English for every class", "Inglés para cada clase")}</p>
    <ul class="sub-strip-list" role="list">
      ${SUBJECTS.map(
        (s) => html`<li><a class="sub-strip-link is-${s.id}" href="${BASE}/subjects/${s.id}${q}" data-subject-card="${s.id}"><span class="sub-dot" aria-hidden="true"></span>${I.T(...s.name)}</a></li>`,
      )}
    </ul>
    <a class="sub-strip-all" href="${BASE}/subjects${q}" data-subject-hub>${I.T("All classes", "Todas las clases")} ${icon("arrow-right")}</a>
  </nav>`;
}
