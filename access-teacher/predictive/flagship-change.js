// Reliable Change Radar model. For each student and domain it asks one question: is the change between two
// comparable scale scores larger than measurement error? Pure and deterministic; no DOM, storage or network.
// The pairing, comparability rules, SE_diff and RCI come from stat-growth.js (comparableChange), so one
// definition exists. Proficiency levels are refused there; this file never reads a level.
import { normalInv } from "../../access-practice-lab/src/predict/stats.js";
import { median } from "./lab-stats.js";
import { recordsOf } from "./records.js";
import { DOMAINS } from "./rules.js";
import { comparableChange, growthPoint } from "./stat-growth.js";
import { finite } from "./stat-core.js";

export const ALPHA = 0.05;
export const SPANS = Object.freeze({
  span: "From their first comparable score to the latest",
  last: "Latest score against the one before it",
});

/** Two-sided critical z. Strict mode splits alpha across `k` domains (Bonferroni). */
export const zFor = (strict, k = DOMAINS.length) => normalInv(1 - ALPHA / (strict ? k : 1) / 2);

/** Wilson score interval for a share. Returns null when n is 0. */
export function wilson(x, n, z = normalInv(0.975)) {
  if (!n) return null;
  const p = x / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return { p, lo: Math.max(0, c - half), hi: Math.min(1, c + half) };
}

const yearOf = (pt) => pt.administrationDate?.slice(0, 4) || pt.academicYear;

/**
 * The comparable pair for one student and domain. Anchors on the newest score that has a comparable earlier
 * partner, so a student whose newest result sits on a different scale is still read honestly: the cell says
 * which scores it used and why newer ones were left out.
 */
export function pairFor(student, domain, { span = "span", z = 1.96 } = {}) {
  const pts = recordsOf(student)
    .map((r) => growthPoint(r, domain))
    .filter((p) => finite(p.scale));
  if (pts.length < 2) return { status: "unavailable", reason: "Fewer than two reported scale scores." };
  let firstWhy = null;
  for (let i = pts.length - 1; i >= 1; i--) {
    const order = span === "last" ? [i - 1] : Array.from({ length: i }, (_, j) => j);
    for (const j of order) {
      const c = comparableChange(pts[j], pts[i], { z });
      if (!c.ok) {
        firstWhy ||= c.reason;
        continue;
      }
      return { c, skippedNewer: pts.length - 1 - i, last: pts[pts.length - 1] };
    }
  }
  return { status: "unavailable", reason: firstWhy || "No two scores are comparable." };
}

function checkFlags(cell, otherUps) {
  const out = [];
  const bad = [cell.from, cell.to].some((v) => v < 100 || v > 600);
  if (bad) out.push("A score is outside the 100 to 600 range. Check it against the score report.");
  if (cell.status === "down" && otherUps >= 3)
    out.push("This score fell while the other domains rose. Check the entry against the report before acting on it.");
  return out;
}

/** One cell per student and domain. */
export function radar(students, { span = "span", strict = false, domains = DOMAINS } = {}) {
  const z = zFor(strict, domains.length);
  const rows = students.map((st) => {
    const cells = {};
    for (const d of domains) {
      const p = pairFor(st, d, { span, z });
      if (!p.c) {
        cells[d] = { domain: d, status: "unavailable", reason: p.reason };
        continue;
      }
      const c = p.c;
      const status =
        c.rci == null ? "untested" : c.verdictCode === "within-measurement-error" ? "noise" : c.change > 0 ? "up" : "down";
      cells[d] = {
        domain: d,
        status,
        change: c.change,
        from: c.from.scale,
        to: c.to.scale,
        fromDate: c.from.date,
        toDate: c.to.date,
        months: c.months,
        band: c.measurementErrorBand95,
        seDiff: c.seDiff,
        rci: c.rci,
        note: p.skippedNewer ? "The newest score is on a different scale and was left out." : null,
      };
    }
    const ups = Object.values(cells).filter((x) => x.status === "up").length;
    for (const d of domains) {
      const cell = cells[d];
      cell.check = cell.change == null ? [] : checkFlags(cell, ups);
    }
    return { id: st.id, name: st.name, cells };
  });
  return { z, strict, span, domains, rows, summary: summarize(rows, domains, z, strict) };
}

function summarize(rows, domains, z, strict) {
  const alpha = strict ? ALPHA / domains.length : ALPHA;
  const byDomain = {};
  let tested = 0;
  for (const d of domains) {
    const cells = rows.map((r) => r.cells[d]);
    const count = (s) => cells.filter((c) => c.status === s).length;
    const t = count("up") + count("noise") + count("down");
    tested += t;
    const diffs = cells.filter((c) => c.seDiff).map((c) => c.seDiff);
    byDomain[d] = {
      up: count("up"),
      noise: count("noise"),
      down: count("down"),
      untested: count("untested"),
      unavailable: count("unavailable"),
      tested: t,
      share: wilson(count("up"), t),
      mdc: diffs.length ? z * median(diffs) : null,
      medianChange: median(cells.filter((c) => finite(c.change)).map((c) => c.change)),
      chanceFlags: t * alpha,
      flagged: cells.reduce((n, c) => n + (c.check?.length ? 1 : 0), 0),
    };
  }
  return {
    byDomain,
    tested,
    chanceFlags: tested * alpha,
    /** Student-and-domain cells a teacher should re-read before acting. */
    checks: rows.flatMap((r) =>
      domains.flatMap((d) => (r.cells[d].check || []).map((msg) => ({ id: r.id, name: r.name, domain: d, msg }))),
    ),
  };
}

export const STATUS_TEXT = Object.freeze({
  up: "Grew beyond noise",
  noise: "Within noise",
  down: "Fell beyond noise",
  untested: "No SEM reported",
  unavailable: "Not comparable",
});
