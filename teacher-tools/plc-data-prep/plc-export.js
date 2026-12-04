// PLC Data Prep: shareable outputs. CSV of every student, a plain-text meeting summary, file download and clipboard.
import { FIELDS } from "./plc-protocol.js";
import { BAND_LABEL, r0, r1, shown } from "./plc-score.js";

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvRow = (cells) => cells.map(csvCell).join(",");

export const fileSlug = (name) =>
  String(name || "assessment")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "assessment";

/** Summary block, a blank line, then one row per student with band, WIDA level, home language and item scores. */
export function toCsv(a, an, mode = "names") {
  const out = [
    csvRow([`PLC Data Prep: ${a.name || "Assessment"}`]),
    csvRow(["Standard", a.standard || ""]),
    csvRow(["Date", a.date || ""]),
    csvRow(["Max points", a.max || ""]),
    csvRow(["Cut scores % (Exceeds / Proficient / Approaching)", `${an.cuts.ex} / ${an.cuts.pr} / ${an.cuts.ap}`]),
    csvRow(["Students scored", an.count]),
    csvRow(["Class average %", r1(an.avgPct)]),
    csvRow(["Median %", r1(an.median)]),
    csvRow(["Proficient or above", `${an.atProf} (${r0(an.atProfPct)}%)`]),
    "",
    csvRow(["Student", "WIDA level", "Home language", "Score", "Max", "Percent", "Band", ...(a.items || []).map((i) => i.label)]),
  ];
  const byName = new Map(an.scored.map((s) => [s.st, s]));
  for (const st of a.students) {
    const s = byName.get(st);
    out.push(
      csvRow([
        shown(st.name, mode),
        st.wida || "",
        st.lang || "",
        s ? s.score : "",
        a.max || "",
        s ? r1(s.pct) : "",
        s ? BAND_LABEL[s.band] : "unscored",
        ...(a.items || []).map((i) => st.items?.[i.key] ?? ""),
      ]),
    );
  }
  return out.join("\n");
}

/** Plain text for an email or chat message: numbers first, then the protocol the team wrote. */
export function toSummaryText(a, an) {
  const head = [a.name || "Assessment", a.standard && `Standard: ${a.standard}`, a.date && `Date: ${a.date}`].filter(Boolean);
  const lines = [
    head.join(" | "),
    `${an.count} students scored. Average ${r0(an.avgPct)}% (${r1(an.avgPts)} of ${an.max}). Median ${r0(an.median)}%. Proficient or above: ${an.atProf} (${r0(an.atProfPct)}%).`,
    `Bands: ${["ex", "pr", "ap", "be"].map((k) => `${BAND_LABEL[k]} ${an.bands[k].length}`).join(", ")}.`,
  ];
  if (an.wida.length) lines.push(`By WIDA level: ${an.wida.map((g) => `${g.key}: ${r0(g.avgPct)}% (n=${g.n})`).join(", ")}.`);
  for (const f of FIELDS) {
    const text = String(a[f.key] || "").trim();
    if (text && !/^[-\s]*$/.test(text)) lines.push("", f.label.toUpperCase(), text);
  }
  return lines.join("\n");
}

export function downloadFile(filename, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

/** Resolves true when the text reached the clipboard. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = Object.assign(document.createElement("textarea"), { value: text });
    box.style.cssText = "position:fixed;opacity:0";
    document.body.append(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    box.remove();
    return ok;
  }
}
