// PLC Data Prep: the "which column is which" step shown after scores are pasted or uploaded.
import { esc } from "./plc-render.js";

const options = (headers, selected, noneLabel) =>
  [`<option value="-1"${selected < 0 ? " selected" : ""}>${esc(noneLabel)}</option>`]
    .concat(headers.map((h, i) => `<option value="${i}"${i === selected ? " selected" : ""}>${esc(h || `Column ${i + 1}`)}</option>`))
    .join("");

const select = (id, label, headers, selected, none) =>
  `<label class="tt-label" for="${id}">${label}<select class="tt-field" id="${id}" data-map="${id}">${options(headers, selected, none)}</select></label>`;

/** Form for choosing columns, a short preview, and the match report against the class list. */
export function mappingHtml(parsed, mapping, built, rosterCount) {
  const { headers, data } = parsed;
  const items = headers
    .map((h, i) => ({ h, i }))
    .filter(({ i }) => ![mapping.name, mapping.name2, mapping.score, mapping.wida, mapping.lang].includes(i))
    .map(
      ({ h, i }) =>
        `<label class="plc-check"><input type="checkbox" data-map-item="${i}"${mapping.items.includes(i) ? " checked" : ""}> ${esc(h || `Column ${i + 1}`)}</label>`,
    )
    .join("");
  const preview = data
    .slice(0, 4)
    .map((r) => `<tr>${headers.map((_, c) => `<td>${esc(r[c])}</td>`).join("")}</tr>`)
    .join("");
  const match = rosterCount
    ? `<p class="tt-note">${built.matched} of ${built.students.length} names matched My class (${rosterCount} students).${
        built.unmatched.length ? ` Not found: ${esc(built.unmatched.slice(0, 6).join(", "))}${built.unmatched.length > 6 ? ` and ${built.unmatched.length - 6} more` : ""}. They are still counted. A WIDA level or home language comes from your file when it has those columns.` : ""
      }</p>`
    : `<p class="tt-note">Add your class in Class &amp; tools (bottom right) and names will be matched to it, which brings in WIDA levels and home languages.</p>`;
  return `<h3>Check the columns</h3>
    <p class="tt-note">${esc(parsed.hasHeader ? "The first row looks like column names." : "No header row found, so the first column is read as the name and the second as the score.")} Change anything that looks wrong.</p>
    <div class="plc-maprow">
      ${select("mapName", "Student name", headers, mapping.name, "Not found")}
      ${select("mapName2", "Last name (only if the name is split in two)", headers, mapping.name2, "None")}
      ${select("mapScore", "Total score", headers, mapping.score, mapping.items.length ? "None: add up the items" : "None")}
      ${select("mapWida", "WIDA level", headers, mapping.wida, "None: use My class")}
      ${select("mapLang", "Home language", headers, mapping.lang, "None: use My class")}
    </div>
    ${items ? `<fieldset class="plc-items"><legend>Item columns (one per question)</legend>${items}</fieldset>` : ""}
    <div class="plc-scroll"><table class="tt-table plc-preview"><caption class="tt-note">First rows of your data</caption><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${preview}</tbody></table></div>
    <p><b>${built.students.length}</b> students${built.items.length ? `, <b>${built.items.length}</b> items` : ""}, out of <b>${built.max || "?"}</b> points${built.skipped ? `. ${built.skipped} blank or summary rows skipped` : ""}.</p>
    ${match}
    <div class="tt-row"><button type="button" class="tt-btn is-primary" data-act="apply"${built.students.length ? "" : " disabled"}>Use these scores</button>
      <button type="button" class="tt-btn" data-act="cancelMap">Cancel</button></div>`;
}

/** Reads the form back into a mapping object. */
export function readMapping(root) {
  const v = (id) => Number(root.querySelector(`#${id}`).value);
  return {
    name: v("mapName"),
    name2: v("mapName2"),
    score: v("mapScore"),
    wida: v("mapWida"),
    lang: v("mapLang"),
    items: [...root.querySelectorAll("[data-map-item]:checked")].map((c) => Number(c.dataset.mapItem)),
  };
}
