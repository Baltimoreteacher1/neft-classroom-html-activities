// Printable organizer pages from organizer data (tools/lp/data/strategies/activities/*.json, `organizers`).
// Pure string output so the build (static activity pages) and the browser (resource generator) share one renderer.
// No DOM, no storage, no network.

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

/** Blank labels a student page carries, per language. */
export const SHEET_LABELS = {
  en: { name: "Name", date: "Date" },
  es: { name: "Nombre", date: "Fecha" },
};

function section(s) {
  const head = s.heading ? `<h3>${esc(s.heading)}</h3>` : "";
  switch (s.kind) {
    case "lines":
      return `${head}<div class="ss-lines">${'<span class="ss-line"></span>'.repeat(s.lines)}</div>`;
    case "frames":
      return `${head}<ul class="ss-frames">${s.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    case "boxes":
      return `${head}<div class="ss-boxes">${s.items.map((x) => `<div class="ss-box"><p>${esc(x)}</p></div>`).join("")}</div>`;
    case "checklist":
      return `${head}<ul class="ss-check">${s.items.map((x) => `<li><span class="ss-tick" aria-hidden="true"></span>${esc(x)}</li>`).join("")}</ul>`;
    case "steps":
      return `${head}<ol class="ss-steps">${s.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`;
    case "table":
      return `${head}<table class="ss-table"><thead><tr>${s.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${`<tr>${s.columns.map(() => "<td></td>").join("")}</tr>`.repeat(s.rows)}</tbody></table>`;
    default:
      return "";
  }
}

/**
 * One printable student page. lang is "en" or "es"; `topic` (optional) adds a teacher-entered topic line.
 * The Spanish page carries lang="es" so screen readers and print engines use Spanish.
 */
export function organizerHtml(org, lang = "en", { topic = "", draftNote = "" } = {}) {
  const c = org.content[lang] || org.content.en;
  const l = SHEET_LABELS[lang] || SHEET_LABELS.en;
  return `<article class="ss-sheet" lang="${lang}">
<header class="ss-sheet-head"><h2>${esc(c.title)}</h2><p class="ss-sheet-meta"><span>${l.name}: ____________________</span><span>${l.date}: __________</span></p>${topic ? `<p class="ss-sheet-topic">${esc(topic)}</p>` : ""}</header>
<ol class="ss-sheet-dirs">${c.instructions.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
${c.sections.map(section).join("\n")}
${draftNote ? `<p class="ss-sheet-draft">${esc(draftNote)}</p>` : ""}
</article>`;
}

/** Plain-text version (copy to clipboard, paste into a document). */
export function organizerText(org, lang = "en") {
  const c = org.content[lang] || org.content.en;
  const out = [c.title, "", ...c.instructions.map((x, i) => `${i + 1}. ${x}`), ""];
  for (const s of c.sections) {
    if (s.heading) out.push(s.heading);
    if (s.kind === "lines")
      out.push(...Array(s.lines).fill("________________________________________"));
    else if (s.kind === "table")
      out.push(
        s.columns.join(" | "),
        ...Array(s.rows).fill(s.columns.map(() => "____").join(" | ")),
      );
    else if (s.kind === "checklist") out.push(...s.items.map((x) => `[ ] ${x}`));
    else if (s.kind === "steps") out.push(...s.items.map((x, i) => `${i + 1}. ${x}`));
    else out.push(...s.items.map((x) => `- ${x}`));
    out.push("");
  }
  return out.join("\n");
}
