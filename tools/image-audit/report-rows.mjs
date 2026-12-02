/**
 * report-rows.mjs: snapshot -> CSV rows, shared by build-report.mjs and
 * tools/validate-image-alt-audit.mjs so the committed CSV can be re-derived offline.
 *
 * A snapshot is the committed docs/aws-credits/image-audit-2026-12-02.findings.json: per unique
 * image, the inventory facts the rules need (paths, size, every page <img> with its alt) and the
 * raw Rekognition answers (text lines, moderation labels, labels).
 */
import { altState, classifyImage } from "./classify.mjs";

export const CSV_COLUMNS = [
  "path",
  "same_content_paths",
  "sha256_12",
  "width",
  "height",
  "reachability",
  "page_count",
  "pages",
  "current_alt",
  "findings",
  "moderation_labels",
  "visible_text",
  "text_min_confidence",
  "label_keywords",
  "proposed_action",
];

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows) =>
  `${[CSV_COLUMNS.join(","), ...rows.map((r) => CSV_COLUMNS.map((c) => csvCell(r[c])).join(","))].join("\n")}\n`;

const altText = (a) =>
  altState(a) === "missing" ? "(no alt attribute)" : a === "" ? '(alt="")' : a;

export function rowFor(img) {
  const finding = { text: img.text, moderation: img.moderation, labels: img.labels };
  const c = classifyImage(img, finding.text ? finding : null);
  const pages = [...new Set((img.refs || []).map((r) => r.page))];
  const alts = [...new Set((img.refs || []).map((r) => altText(r.alt)))];
  return {
    path: img.paths[0],
    same_content_paths: img.paths.slice(1).join(" | "),
    sha256_12: img.hash.slice(0, 12),
    width: img.width ?? "",
    height: img.height ?? "",
    reachability: pages.length
      ? "page <img> or lesson config"
      : img.codeRefs?.length
        ? `named in ${img.codeRefs[0]}`
        : "no reference found",
    page_count: pages.length,
    pages: pages.join(" | "),
    current_alt: alts.join(" || "),
    findings: c.codes.join("; "),
    moderation_labels: c.moderation
      .map((m) => `${m.parent ? `${m.parent}>` : ""}${m.n}@${Math.round(m.c)}`)
      .join("; "),
    visible_text: c.visible,
    text_min_confidence: c.textMinConf ? c.textMinConf.toFixed(1) : "",
    label_keywords: c.keywords.join(", "),
    proposed_action: c.action,
  };
}

/** Rows in repo order (the order the inventory recorded them). */
export const rowsFromSnapshot = (snap) => snap.images.map(rowFor);

export function countBy(rows, key = "proposed_action") {
  const m = {};
  for (const r of rows) m[r[key]] = (m[r[key]] || 0) + 1;
  return m;
}
