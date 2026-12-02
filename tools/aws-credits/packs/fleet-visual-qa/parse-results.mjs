/**
 * Pack: fleet-visual-qa. Ranks what the vision model saw, together with the browser's own measurements.
 *
 * Output (outDir):
 *   fleet-defects.csv        ranked, one row per defect, with the screenshot path to open
 *   fleet-page-summary.csv   one row per page with defects (counts, worst severity, both viewports)
 *   fleet-qa-all.jsonl       every page's parsed reply
 * Defects from the browser (horizontal overflow, broken images, failed load) are listed with origin
 * "dom_probe" and are measurements; model defects carry origin "ai_triage" and need a person to confirm
 * by opening the screenshot. Nothing here changes a page.
 */

import { writeCsv, writeJsonl, writeOut } from "../lib/io.mjs";
import { extractJson } from "../lib/json-reply.mjs";

export const TYPES = [
  "cut_off_text",
  "overlap",
  "low_contrast",
  "broken_image",
  "empty_state",
  "layout",
];
const TYPE_WEIGHT = {
  empty_state: 12,
  cut_off_text: 10,
  broken_image: 10,
  overlap: 8,
  low_contrast: 6,
  layout: 5,
};
const VIEWPORTS = ["390", "1280"];

export function readReply(text) {
  const j = text ? extractJson(text) : null;
  if (!j || typeof j !== "object") return null;
  const defects = (Array.isArray(j.defects) ? j.defects : [])
    .filter((d) => d && TYPES.includes(d.type) && VIEWPORTS.includes(String(d.viewport)))
    .map((d) => ({
      viewport: String(d.viewport),
      type: d.type,
      severity: Math.max(1, Math.min(3, Number(d.severity) || 1)),
      where: String(d.where ?? "").slice(0, 100),
      what: String(d.what ?? "").slice(0, 200),
    }));
  return { defects, ok: j.page_looks_ok !== false && defects.length === 0 };
}

/** Defects the browser measured itself. */
export function domDefects(shots) {
  const out = [];
  for (const vp of VIEWPORTS) {
    const s = shots?.[vp];
    if (!s) continue;
    if (!s.ok)
      out.push({
        viewport: vp,
        type: "empty_state",
        severity: 3,
        where: "whole page",
        what: `page failed to load: ${s.error}`,
      });
    else {
      if (s.overflowX)
        out.push({
          viewport: vp,
          type: "layout",
          severity: 2,
          where: "page width",
          what: "horizontal scrolling: content is wider than the screen",
        });
      if (s.brokenImages?.length)
        out.push({
          viewport: vp,
          type: "broken_image",
          severity: 3,
          where: s.brokenImages[0],
          what: `${s.brokenImages.length} image(s) failed to load`,
        });
      if (s.textLength === 0)
        out.push({
          viewport: vp,
          type: "empty_state",
          severity: 2,
          where: "whole page",
          what: "no visible text",
        });
    }
  }
  return out;
}

const priority = (d, both) =>
  Math.round(
    d.severity * 20 + (TYPE_WEIGHT[d.type] ?? 5) + (both ? 8 : 0) + (d.viewport === "390" ? 2 : 0),
  );

export async function parseResults({ results, requests, outDir }) {
  const byId = new Map(results.map((r) => [r.id, r]));
  const rows = [];
  const pages = [];
  const all = [];
  let unparsed = 0;
  for (const req of requests) {
    const { file, url, shots } = req.meta;
    const reply = readReply(byId.get(req.id)?.text);
    if (!reply) unparsed += 1;
    const model = (reply?.defects ?? []).map((d) => ({ ...d, origin: "ai_triage" }));
    const dom = domDefects(shots).map((d) => ({ ...d, origin: "dom_probe" }));
    const defects = [...dom, ...model];
    all.push({ id: req.id, url, parsed: Boolean(reply), defects });
    const types = new Set(defects.map((d) => d.type));
    for (const d of defects) {
      const both = defects.some((e) => e !== d && e.type === d.type && e.viewport !== d.viewport);
      rows.push({
        priority: priority(d, both),
        page: url,
        viewport: d.viewport,
        type: d.type,
        severity: d.severity,
        where: d.where,
        what: d.what,
        screenshot: shots?.[d.viewport]?.file ?? "",
        other_viewport_screenshot: shots?.[d.viewport === "390" ? "1280" : "390"]?.file ?? "",
        source_file: file,
        origin: d.origin,
        review_state: "unreviewed",
      });
    }
    if (defects.length)
      pages.push({
        page: url,
        defects: defects.length,
        worst_severity: Math.max(...defects.map((d) => d.severity)),
        types: [...types].join(" "),
        viewports: [...new Set(defects.map((d) => d.viewport))].join(" "),
        source_file: file,
        screenshot_390: shots?.["390"]?.file ?? "",
        screenshot_1280: shots?.["1280"]?.file ?? "",
      });
  }
  rows.sort((a, b) => b.priority - a.priority || (a.page < b.page ? -1 : 1));
  rows.forEach((r, i) => {
    r.rank = i + 1;
  });
  pages.sort(
    (a, b) =>
      b.worst_severity - a.worst_severity || b.defects - a.defects || (a.page < b.page ? -1 : 1),
  );
  pages.forEach((r, i) => {
    r.rank = i + 1;
  });
  const byType = {};
  for (const r of rows) byType[r.type] = (byType[r.type] || 0) + 1;
  const summary = {
    pages: requests.length,
    pagesWithDefects: pages.length,
    defects: rows.length,
    byType,
    unparsedReplies: unparsed,
    domProbeDefects: rows.filter((r) => r.origin === "dom_probe").length,
  };
  const files = [
    writeCsv(
      outDir,
      "fleet-defects.csv",
      [
        "rank",
        "priority",
        "page",
        "viewport",
        "type",
        "severity",
        "where",
        "what",
        "screenshot",
        "other_viewport_screenshot",
        "source_file",
        "origin",
        "review_state",
      ],
      rows,
    ),
    writeCsv(
      outDir,
      "fleet-page-summary.csv",
      [
        "rank",
        "page",
        "defects",
        "worst_severity",
        "types",
        "viewports",
        "source_file",
        "screenshot_390",
        "screenshot_1280",
      ],
      pages,
    ),
    writeJsonl(outDir, "fleet-qa-all.jsonl", all),
  ];
  files.push(writeOut(outDir, "summary.json", `${JSON.stringify(summary, null, 2)}\n`));
  return { ...summary, files };
}
