/* The ONE sample class table for Session 2: the count slide, the counts slide and the handout all read it.
   S01 to S08, no names, nothing real. Q1 answer 9, Q2 answer $5. The same mistakes are written out in the
   s2-test paste box in activities.js; change both together. */
(function () {
  const CLASS_HEAD = ["Student", "Q1", "Q2", "Mistake"];
  const CLASS_ROWS = [
    ["S01", "9", "$5", "None"],
    ["S02", "7", "$8", "Added instead of multiplying"],
    ["S03", "9", "$5", "None"],
    ["S04", "4", "$5", "Flipped the ratio"],
    ["S05", "9", "-", "Skipped Q2"],
    ["S06", "7", "$5", "Added instead of multiplying"],
    ["S07", "4", "$20", "Flipped the ratio"],
    ["S08", "9", "$5", "None"],
  ];
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  /* the mock spreadsheet window */
  const sheet = () =>
    `<div class="sh dc-label"><div class="sh-bar"><b>Class table</b><span>Made-up · no names</span></div>` +
    `<table class="sh-t"><thead><tr>${CLASS_HEAD.map((c, i) => `<th${i === 1 || i === 2 ? ' class="c"' : ""}>${esc(c)}</th>`).join("")}</tr></thead><tbody>` +
    CLASS_ROWS.map(
      (r) =>
        `<tr>${r.map((c, i) => `<td${i === 1 || i === 2 ? ' class="c"' : ""}>${esc(c)}</td>`).join("")}</tr>`,
    ).join("") +
    `</tbody></table></div>`;
  window.S2DATA = { head: CLASS_HEAD, rows: CLASS_ROWS, sheet };
})();
