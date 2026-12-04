// Class Dashboard: text and CSV that leave the page. Pure functions.
const cell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** A check-in list to paste into an email or notes. */
export function flagsText(o, className) {
  if (!o.flagged.length) return `Check-in list, ${className}, ${o.today}\nNobody is flagged.`;
  return [
    `Check-in list, ${className}, ${o.today}`,
    ...o.flagged.map((s) => `- ${s.name}${s.wida ? ` (WIDA ${s.wida})` : ""}: ${s.flags.map((f) => f.text).join("; ")}`),
  ].join("\n");
}

/** One row per student: each assignment's score, the average, missing count and talk counts. */
export function gridCsv(o) {
  const head = ["Student", "WIDA level", "Home language", ...o.assignments.map((a) => `${a.label} (out of ${a.max})`), "Average %", "Missing", `Talk counts, last 14 days`];
  const rows = o.students.map((s) => {
    const byId = new Map(s.entries.map((e) => [e.a.id, e.v]));
    return [s.name, s.wida || "", s.lang, ...o.assignments.map((a) => byId.get(a.id) ?? ""), s.avgPct === null ? "" : Math.round(s.avgPct * 10) / 10, s.missing.length, s.talkRecent];
  });
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

export const fileSlug = (name) =>
  String(name || "class")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "class";
