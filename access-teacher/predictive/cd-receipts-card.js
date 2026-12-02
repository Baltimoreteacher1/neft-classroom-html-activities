// The "Bring in completion codes" card on the Class data import page. The teacher pastes the codes students got at the
// end of a shared set (one per line), checks what was read, then adds it. Everything stays on this device.
import { SETS_KEY, setsMap } from "../../shared/assign-receipt/set-store.js";
import { registryFromIndex } from "../../shared/assign-receipt/set.js";
import { mergeReceipts, parseReceiptText } from "./cd-receipts.js";
import { sampleReceiptText } from "./cd-receipts-sample.js";
import { MAX_ROWS } from "./cd-store.js";
import { h } from "./dom.js";

const INDEX_URL = "/access-practice-lab/content/index.json";
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const state = (ws) => (ws.sub.cdr ||= { text: "", className: "", result: null, registry: undefined, error: "" });
const focusLater = (id) => document.getElementById(id)?.focus();

/** The lab's activity registry, fetched once. null when it cannot be read (codes still import, with neutral names). */
function loadRegistry(ws) {
  const m = state(ws);
  if (m.registry !== undefined) return;
  m.registry = null;
  fetch(INDEX_URL)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((index) => {
      m.registry = registryFromIndex(index);
      ws.rerender();
    })
    .catch(() => {});
}

function read(ws) {
  const m = state(ws);
  if (!m.text.trim()) {
    m.error = "Paste the codes first, one per line.";
    ws.announce(m.error);
    return ws.rerender();
  }
  m.error = "";
  const ctx = { registry: m.registry, sets: setsMap(localStorage) };
  const parsed = parseReceiptText(m.text, ctx);
  m.result = { parsed, merged: mergeReceipts(ws.cd.sample ? { rows: [], extraRows: [], fields: ws.cd.fields } : ws.cd, parsed, { registry: m.registry, className: m.className.trim() }) };
  const { merged } = m.result;
  ws.announce(`Read ${plural(parsed.receipts.length, "code", "codes")}. ${plural(parsed.bad.length, "line needs", "lines need")} a look.`);
  ws.rerender();
  focusLater("cd-codes-result-h");
}

function add(ws) {
  const m = state(ws);
  const { merged } = m.result;
  if (merged.rows.length > MAX_ROWS) {
    m.error = `Class data keeps up to ${MAX_ROWS.toLocaleString()} rows, so nothing was added. Clear older data or split the class.`;
    ws.announce(m.error);
    return ws.rerender();
  }
  const empty = ws.cd.sample || !Object.values(ws.cd.fields).some(Boolean);
  const fields = { student: "Student Name", score: "Score (%)", standard: "Standard", assessment: "Assessment", className: "Class/Period" };
  const patch = Object.fromEntries(Object.entries(fields).filter(([k]) => empty || !ws.cd.fields[k]));
  const supp = merged.extraRows;
  ws.cdSet({
    rows: merged.rows,
    extraRows: supp,
    sample: false,
    fields: patch,
    ...(ws.cd.sample ? { advanced: { corrField: "Completion (%)" } } : {}),
  });
  m.result = null;
  m.text = "";
  ws.announce(`Added ${plural(merged.added, "code", "codes")} for ${plural(merged.students, "student", "students")}. Open Class overview to see the results.`);
}

const badList = (bad) =>
  bad.length
    ? h(
        "div",
        { class: "cd-codes-bad", role: "status" },
        h("p", {}, `${plural(bad.length, "line was", "lines were")} not added:`),
        h("ul", {}, ...bad.slice(0, 20).map((b) => h("li", {}, `Line ${b.line}: ${b.message}`))),
        bad.length > 20 ? h("p", { class: "cd-hint" }, `And ${bad.length - 20} more.`) : null,
      )
    : null;

function resultBlock(ws) {
  const m = state(ws);
  if (!m.result) return null;
  const { parsed, merged } = m.result;
  const total = parsed.receipts.length;
  const notes = [];
  if (parsed.duplicates) notes.push(`${plural(parsed.duplicates, "repeated code was", "repeated codes were")} counted once.`);
  if (parsed.replaced) notes.push(`${plural(parsed.replaced, "code was", "codes were")} replaced by a more complete code for the same student and set.`);
  if (merged.unknownSets.length) notes.push(`${plural(merged.unknownSets.length, "set is", "sets are")} not known here (${merged.unknownSets.join(", ")}). Results are named by set code. Paste the set link above the codes to name the activities.`);
  if (merged.unscored) notes.push(`${plural(merged.unscored, "finished activity has", "finished activities have")} no result band, so it counts toward completion only.`);
  return h(
    "div",
    { class: "cd-codes-result", "data-cd-codes-result": "" },
    h("h4", { id: "cd-codes-result-h", tabindex: "-1" }, `${plural(total, "valid code", "valid codes")} read`),
    h("p", {}, merged.added ? `${plural(merged.added, "code adds", "codes add")} results for ${plural(merged.students, "student", "students")}. ${total - merged.added ? `${plural(total - merged.added, "was", "were")} already in Class data.` : ""}` : "Nothing new to add. Every valid code is already in Class data."),
    ...notes.map((n) => h("p", { class: "cd-hint" }, n)),
    badList(parsed.bad),
    h(
      "div",
      { class: "cd-actions" },
      h("button", { type: "button", class: "btn btn-primary", id: "cd-codes-add", disabled: !merged.added, on: { click: () => add(ws) } }, merged.added ? `Add ${plural(merged.added, "code", "codes")} to Class data` : "Nothing to add"),
      h("button", { type: "button", class: "btn", on: { click: () => ((m.result = null), ws.rerender(), focusLater("cd-codes")) } }, "Cancel"),
    ),
  );
}

export function receiptsCard(ws) {
  const m = state(ws);
  loadRegistry(ws);
  const area = h("textarea", { id: "cd-codes", rows: 6, spellcheck: "false", autocomplete: "off", placeholder: "One code per line, for example 7K2M-9QXA-4F8R", "aria-describedby": "cd-codes-hint" }, m.text);
  area.addEventListener("input", () => (m.text = area.value));
  const cls = h("input", { type: "text", id: "cd-codes-class", maxlength: "40", value: m.className, autocomplete: "off" });
  cls.addEventListener("input", () => (m.className = cls.value));
  return h(
    "section",
    { class: "pi-card cd-card", "aria-labelledby": "cd-codes-h", "data-cd-card": "cd-codes" },
    h("h3", { id: "cd-codes-h", tabindex: "-1" }, "Bring in completion codes"),
    h(
      "p",
      { class: "cd-hint", id: "cd-codes-hint" },
      "For a set you shared from Plan & assign: paste the codes students got, one per line. You can paste the set link above them so the activities are named. Each code says which activities a student finished and a rough result for each. A code is a typo-checked receipt, not tamper-proof, and holds no name. Students who typed the number you gave them show as Tag 07; others show as Code and four characters.",
    ),
    m.error ? h("p", { class: "pi-error", role: "alert" }, m.error) : null,
    h("div", { class: "pi-field" }, h("label", { for: "cd-codes" }, "Completion codes"), area),
    h("div", { class: "pi-field" }, h("label", { for: "cd-codes-class" }, "Class or period (optional)"), cls),
    h(
      "div",
      { class: "cd-actions" },
      h("button", { type: "button", class: "btn", id: "cd-codes-read", on: { click: () => read(ws) } }, "Read the codes"),
      h("button", { type: "button", class: "btn", id: "cd-codes-sample", disabled: !m.registry, on: { click: () => ((m.text = sampleReceiptText(m.registry)), (m.result = null), ws.rerender(), focusLater("cd-codes")) } }, "Try a sample batch"),
    ),
    h("p", { class: "cd-hint" }, "Result bands become planning values so the charts can show them: Getting started 45, Almost there 68, Strong 88. They are not percent scores, and an unfinished or unscored activity has no score. Sets built on this device are remembered here."),
    resultBlock(ws),
  );
}
