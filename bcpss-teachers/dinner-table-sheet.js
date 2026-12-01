// BCPSS Teacher Studio — Dinner-Table Prompts, printable family sheet. Visual language matches the
// established BCPSS printable pattern in this same feature area (vocab-practice.js's printable card
// sheet): system-ui, teal/slate ink, a single `@page` for one Letter page, legible in grayscale. The
// generic Family Math Studio design system (assets/design/family/) is a different, unrelated product
// (math homework pages) and is explicitly "not yet wired" anywhere — this does not use it.
function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
}

/**
 * One printable page: the unit's 3 dinner-table prompts, English and Spanish side by side, one
 * question per row — nothing invented, every line is the unit's own authored talk prompt.
 */
export function renderDinnerTableSheet(unit, items) {
  const safeItems = Array.isArray(items) ? items.filter((i) => i?.en && i?.es) : [];
  const title =
    `Dinner-Table Prompts — Unit ${unit?.unit_number ?? ""}: ${unit?.unit_title ?? ""}`.trim();

  const rowsHtml = safeItems
    .map(
      (item, i) => `
        <li class="dt-row">
          <span class="dt-num" aria-hidden="true">${i + 1}</span>
          <div class="dt-pair">
            <p class="dt-en">${esc(item.en)}</p>
            <p class="dt-es">${esc(item.es)}</p>
          </div>
        </li>
      `,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <style>
    @page { margin: 0.6in; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 12pt;
      line-height: 1.45;
    }
    .dt-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 2px solid #0f766e;
      padding-bottom: 0.1in;
      margin-bottom: 0.2in;
    }
    .dt-header h1 { margin: 0; font-size: 15pt; color: #0f172a; }
    .dt-meta { font-size: 9pt; color: #475569; }
    .dt-intro {
      margin: 0 0 0.25in;
      font-size: 10.5pt;
      color: #334155;
    }
    .dt-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.22in; }
    .dt-row { display: flex; gap: 0.18in; align-items: flex-start; break-inside: avoid; }
    .dt-num {
      flex: 0 0 auto;
      width: 0.32in;
      height: 0.32in;
      border-radius: 999px;
      background: #0f766e;
      color: #ffffff;
      font-weight: 700;
      font-size: 11pt;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .dt-pair { display: grid; gap: 0.04in; }
    .dt-en { margin: 0; font-size: 12.5pt; color: #0f172a; }
    .dt-es { margin: 0; font-size: 11pt; color: #0f766e; font-style: italic; }
    .dt-footer {
      margin-top: 0.3in;
      padding-top: 0.1in;
      border-top: 1px solid #cbd5e1;
      font-size: 8.5pt;
      color: #475569;
    }
  </style>
</head>
<body>
  <header class="dt-header">
    <h1>${esc(title)}</h1>
    <span class="dt-meta">Grade ${esc(unit?.grade ?? "")} · ${esc(unit?.subject ?? "")}</span>
  </header>
  <p class="dt-intro">Three short questions to ask tonight — in any order, in whichever language is easiest. Each one takes about two minutes.</p>
  <ol class="dt-list">${rowsHtml}</ol>
  <footer class="dt-footer">From the unit's own lesson companions. Answer in English, Spanish, or both — any language is fine.</footer>
</body>
</html>`;
}

/** Opens the sheet in a new tab and triggers print, matching vocab-practice.js's print flow. */
export function openDinnerTableSheet(unit, items) {
  const html = renderDinnerTableSheet(unit, items);
  if (typeof window === "undefined") return html;
  try {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank", "noopener");
    if (win) {
      win.addEventListener("load", () => {
        try {
          win.print();
        } catch {
          // Print dialog blocked or unavailable
        }
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      });
      return html;
    }
    URL.revokeObjectURL(url);
  } catch {
    // Fallback below
  }
  const win = window.open("", "_blank");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }
  return html;
}
