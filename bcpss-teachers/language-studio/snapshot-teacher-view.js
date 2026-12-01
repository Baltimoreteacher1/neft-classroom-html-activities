// Language Snapshot — teacher paste view (Feature 8). Same paste/add/clear pattern as the WIDA
// studio's evidence.js view (studio/views/wida/evidence.js), simplified: Language Snapshot codes
// are self-describing tag strings (listening-rung:*, frame-needed:*, misconception:*,
// function-produced:*), so no catalog/title lookup is needed to summarize them - a plain tag
// frequency tally is the real, honest scope here, not a cut corner.
import {
  addClassEvidence,
  classEvidence,
  clearClassEvidence,
  decodeCode,
} from "../studio/core/evidence.js";
import { h } from "../studio/core/dom.js";

const SNAPSHOT_ENG = "language-snapshot";
const CLASS_KEY = "bcpss-language-snapshot";

function tally(attempts) {
  const counts = new Map();
  for (const att of attempts) {
    if (att.eng !== SNAPSHOT_ENG) continue;
    for (const item of att.items || []) {
      for (const tag of item.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

function paintSummary(box, attempts) {
  box.replaceChildren();
  const snapshotAttempts = attempts.filter((a) => a.eng === SNAPSHOT_ENG);
  if (!snapshotAttempts.length) {
    box.append(h("p", { class: "st-hint" }, "No snapshot codes yet. Paste codes above."));
    return;
  }
  const rows = tally(snapshotAttempts);
  box.append(
    h(
      "p",
      { class: "st-hint", role: "status" },
      `${snapshotAttempts.length} snapshot code(s) counted.`,
    ),
    h(
      "ul",
      { class: "st-snapshot-tally" },
      ...rows.map(([tag, n]) => h("li", null, h("b", null, tag), ` — ${n}`)),
    ),
  );
}

/** Render the paste-and-view panel into `host`. Local-only; nothing here ever leaves the device. */
export function renderSnapshotPanel(host) {
  const ta = h("textarea", {
    rows: "4",
    placeholder: "Paste one evidence code per line",
    spellcheck: "false",
    autocomplete: "off",
  });
  const note = h("p", { class: "st-hint", role: "status", "aria-live": "polite" });
  const box = h("div", { "aria-live": "polite" });
  const paint = () => paintSummary(box, classEvidence(CLASS_KEY));

  const add = h("button", { type: "button", class: "st-btn st-btn--sm" }, "Add codes");
  add.addEventListener("click", () => {
    const codes = ta.value.split(/\s+/).filter(Boolean);
    let ok = 0;
    let bad = "";
    for (const code of codes) {
      try {
        addClassEvidence(CLASS_KEY, code);
        ok += 1;
      } catch (e) {
        bad ||= /evidence code/.test(e.message)
          ? e.message
          : "A code could not be read. Copy it again.";
      }
    }
    if (!codes.length) bad = "Paste at least one code first.";
    if (!bad) ta.value = "";
    note.textContent = `${ok} code(s) added.${bad ? ` ${bad}` : ""}`;
    paint();
  });
  const clear = h("button", { type: "button", class: "st-btn st-btn--sm" }, "Clear codes");
  clear.addEventListener("click", () => {
    clearClassEvidence(CLASS_KEY);
    note.textContent = "Snapshot codes cleared.";
    paint();
  });

  host.replaceChildren(
    h(
      "p",
      { class: "st-hint" },
      "Students tap Share with my teacher on the unit page and copy a code. Codes carry no name and nothing is ever uploaded.",
    ),
    h("div", { class: "st-field" }, h("label", null, "Evidence codes"), ta),
    h("div", { class: "st-row" }, add, clear),
    note,
    box,
  );
  paint();
}

export { decodeCode };
