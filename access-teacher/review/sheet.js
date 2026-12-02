// Offline review: download a CSV of the Spanish for ticked blocks, and read back the CSV a bilingual colleague filled in.
// The file is validated row by row in the browser (shared/lp-review/offline.mjs); only the resulting decisions, one per
// block, go to the server, which checks each against the block's current hash and a human reviewer again.
import { h } from "/bcpss-teachers/studio/core/dom.js";
import { api, explain } from "/bcpss-teachers/studio/views/review/api.js";
import { LP_REVIEW_BLOCKS } from "/shared/lp-review/registry.generated.js";
import { parseTable } from "/shared/lp-review/csv-table.mjs";
import { exportSheet, validateSheet } from "/shared/lp-review/offline.mjs";
import { say } from "./common.js";

const loadPack = async (id) => {
  const entry = LP_REVIEW_BLOCKS.find((e) => e.id === id);
  if (!entry) return null;
  const res = await fetch(entry.pack).catch(() => null);
  return res?.ok ? res.json() : null;
};

function download(text, file) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = h("a", { href: url, download: file });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sheetPanel({ picked, items, reload }) {
  const note = h("p", { class: "rv-hint", role: "status" });
  const out = h("div", {});
  const tell = (text) => say((note.textContent = text));
  const exportBtn = h("button", { class: "btn", type: "button" }, "Download CSV for ticked blocks");
  exportBtn.addEventListener("click", async () => {
    const ids = [...picked].filter((id) => items.some((i) => i.id === id));
    if (!ids.length) return tell("Tick at least one block first.");
    const packs = (await Promise.all(ids.map(loadPack))).filter(Boolean);
    if (packs.length !== ids.length) return tell("A block could not be loaded. Reload the page and try again.");
    download(exportSheet(packs), `lp-spanish-review-${new Date().toISOString().slice(0, 10)}.csv`);
    tell(`Downloaded ${packs.reduce((n, p) => n + p.pairs.length, 0)} lines from ${packs.length} block${packs.length === 1 ? "" : "s"}.`);
  });
  const file = h("input", { id: "rv-sheet", type: "file", accept: ".csv,text/csv" });
  const human = h("input", { id: "rv-sheet-human", type: "checkbox" });
  const check = h("button", { class: "btn", type: "button" }, "Check the file");
  check.addEventListener("click", async () => {
    if (!file.files[0]) return tell("Choose a CSV file first.");
    if (!human.checked) return tell("Tick the box to confirm a person did this review.");
    const text = await file.files[0].text();
    let ids;
    try {
      ids = [...new Set(parseTable(text).map((r) => r.block_id))];
    } catch {
      ids = [];
    }
    const packs = new Map();
    for (const id of ids) {
      const pack = await loadPack(id);
      if (pack) packs.set(id, pack);
    }
    const result = validateSheet(text, LP_REVIEW_BLOCKS, packs);
    out.replaceChildren(preview(result, reload, tell));
    tell(`${result.decisions.length} block${result.decisions.length === 1 ? "" : "s"} ready, ${result.problems.length} problem${result.problems.length === 1 ? "" : "s"}.`);
  });
  return h(
    "section",
    { class: "rv-panel", "aria-labelledby": "rv-sheet-h" },
    h("h2", { id: "rv-sheet-h" }, "Review offline with a CSV"),
    h("p", { class: "rv-hint" }, 'Tick blocks, download the sheet, and send it to a bilingual colleague. They mark every row "ok" or "fix", put corrections in suggested_spanish, and type their name and role on every row. Bring the file back here to record their decisions.'),
    h("div", { class: "rv-row" }, exportBtn),
    h("div", { class: "rv-field" }, h("label", { for: "rv-sheet" }, "Reviewed sheet (CSV)"), file),
    h("div", { class: "rv-check" }, human, h("label", { for: "rv-sheet-human" }, "A person read these rows and typed their own name in the file. No model filled it in.")),
    h("div", { class: "rv-row" }, check),
    note,
    out,
  );
}

function preview({ decisions, problems, blocks }, reload, tell) {
  const parts = [];
  if (problems.length)
    parts.push(h("div", { class: "rv-error", role: "alert" }, h("h3", {}, "Fix these before they can be recorded"), h("ul", { class: "rv-problems" }, problems.slice(0, 40).map((p) => h("li", {}, `${p.block || "file"}${p.line ? `, line ${p.line}` : ""}: ${p.message}`))), problems.length > 40 ? h("p", {}, `${problems.length - 40} more.`) : null));
  if (decisions.length) {
    const post = h("button", { class: "btn btn-primary", type: "button" }, `Record ${decisions.length} decision${decisions.length === 1 ? "" : "s"}`);
    post.addEventListener("click", async () => {
      const res = await api("/api/review/lp/import", { method: "POST", body: { decisions } });
      if (!res.ok) return tell(explain(res));
      tell(`Recorded ${res.data.count} events; ${res.data.skipped} already up to date.`);
      reload();
    });
    parts.push(h("ul", {}, decisions.map((d) => h("li", {}, `${d.blockId}: ${d.state === "reviewed" ? "approved" : "needs changes"} by ${d.reviewer.name} (${d.reviewer.role}), ${blocks.find((b) => b.id === d.blockId)?.rows} rows`))), post);
  }
  return h("div", {}, parts);
}
