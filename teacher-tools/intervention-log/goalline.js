// Intervention Log: aim line, trend line and decision rules. Pure functions over a record.
//
// The aim line runs from the baseline on the start date to the goal on the review date (8 weeks after the start
// when no review date is set). Decision rule (the common "4-point rule", adjustable per record):
//   - last N points all below the aim line  -> change the intervention
//   - last N points all above the aim line  -> raise the goal or fade support
//   - last 3 points at or above the goal    -> goal met
import { DAY, DEFAULT_RULE, fmt, num, toTime } from "./model.js";

export const DEFAULT_AIM_DAYS = 56;
const EPS = 1e-9;

/** Valid data points as {date, t, score}, oldest first. */
export function cleanPoints(rec) {
  return (rec.points || [])
    .map((p) => ({ ...p, t: toTime(p.date), score: num(p.score) }))
    .filter((p) => p.t != null && p.score != null)
    .sort((a, b) => a.t - b.t);
}

export function aimWindow(rec, pts) {
  const g = num(rec.goal);
  if (g == null) return null;
  const b = num(rec.baseline) ?? pts[0]?.score;
  const t0 = toTime(rec.startDate) ?? pts[0]?.t;
  if (b == null || t0 == null) return null;
  const review = toTime(rec.reviewDate);
  const assumedEnd = review == null || review <= t0;
  const t1 = assumedEnd ? t0 + DEFAULT_AIM_DAYS * DAY : review;
  return { b, g, t0, t1, up: g >= b, assumedEnd };
}

export function aimAt(win, t) {
  const frac = Math.min(1, Math.max(0, (t - win.t0) / (win.t1 - win.t0)));
  return win.b + (win.g - win.b) * frac;
}

/** Least-squares line through the points; needs 3 or more points on at least 2 different days. */
export function linearTrend(pts) {
  if (pts.length < 3) return null;
  const origin = pts[0].t;
  const xs = pts.map((p) => (p.t - origin) / DAY);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = pts.reduce((a, p) => a + p.score, 0) / pts.length;
  let sxx = 0;
  let sxy = 0;
  xs.forEach((x, i) => {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (pts[i].score - my);
  });
  if (sxx < EPS) return null;
  const perDay = sxy / sxx;
  const intercept = my - perDay * mx;
  return { perDay, perWeek: perDay * 7, at: (t) => intercept + perDay * ((t - origin) / DAY) };
}

function decide(rec, pts, win, trend) {
  const n = pts.length;
  const rule = rec.rule || DEFAULT_RULE;
  if (!win) {
    return { code: "setup", label: "Set a goal", detail: "Add a goal to draw the aim line." };
  }
  if (!n) return { code: "collect", label: "No data yet", detail: "Add the first score." };
  const dir = win.up ? 1 : -1;
  const tail = (k) => pts.slice(-k);
  if (n >= 3 && tail(3).every((p) => dir * (p.score - win.g) >= -EPS)) {
    return {
      code: "met",
      label: "Goal met",
      detail:
        "The last 3 scores are at or above the goal. Consider ending the support or raising the goal.",
    };
  }
  if (n < rule) {
    const need = rule - n;
    return {
      code: "collect",
      label: `Collecting data (${n} of ${rule})`,
      detail: `Add ${need} more score${need === 1 ? "" : "s"} before the decision rule applies.`,
    };
  }
  if (tail(rule).every((p) => p.below)) {
    return {
      code: "change",
      label: "Change the intervention",
      detail: `The last ${rule} scores are below the aim line. Change the group size, minutes, materials or approach.`,
    };
  }
  if (tail(rule).every((p) => dir * (p.score - p.aim) > EPS)) {
    return {
      code: "raise",
      label: "Raise the goal",
      detail: `The last ${rule} scores are above the aim line. Raise the goal or begin to fade support.`,
    };
  }
  const aimPerWeek = ((win.g - win.b) / ((win.t1 - win.t0) / DAY)) * 7;
  if (n >= rule + 2 && trend && dir * trend.perWeek < dir * aimPerWeek - EPS) {
    return {
      code: "watch",
      label: "Watch",
      detail:
        "The trend line is flatter than the aim line. If the next scores fall below the aim line, change the intervention.",
    };
  }
  return {
    code: "continue",
    label: "On track",
    detail: "Keep the intervention going and keep collecting scores.",
  };
}

function describe(rec, pts, win, trend) {
  const unit = rec.unit ? ` ${rec.unit}` : "";
  const parts = [];
  if (win) {
    const end = win.assumedEnd
      ? "8 weeks after the start (no review date is set)"
      : "the review date";
    parts.push(`Aim line: from ${fmt(win.b)} at the start to ${fmt(win.g)}${unit} at ${end}.`);
  }
  if (!pts.length) parts.push("No scores yet.");
  else {
    const last = pts[pts.length - 1];
    let line = `${pts.length} score${pts.length === 1 ? "" : "s"}, ${pts[0].date} to ${last.date}. Latest: ${fmt(last.score)}${unit}`;
    if (last.aim != null) line += `; the aim line is at ${fmt(last.aim)} on that date`;
    parts.push(`${line}.`);
    if (win)
      parts.push(
        `${pts.filter((p) => p.below).length} of ${pts.length} scores are below the aim line.`,
      );
  }
  if (trend) {
    const dir = trend.perWeek > 0 ? "up" : trend.perWeek < 0 ? "down" : "flat";
    let line = `Trend line: ${dir} ${fmt(Math.abs(trend.perWeek))}${unit} per week`;
    if (win) {
      const aimPerWeek = ((win.g - win.b) / ((win.t1 - win.t0) / DAY)) * 7;
      line += `; the aim line needs ${fmt(aimPerWeek)} per week`;
    }
    parts.push(`${line}.`);
  }
  return parts.join(" ");
}

/** Everything the card, chart, table and summary need for one record. */
export function analyze(rec) {
  const raw = cleanPoints(rec);
  const win = aimWindow(rec, raw);
  const pts = raw.map((p) => {
    const aim = win ? aimAt(win, p.t) : null;
    const below = aim != null && (win.up ? p.score < aim - EPS : p.score > aim + EPS);
    return { ...p, aim, below };
  });
  const trend = linearTrend(pts);
  const decision = decide(rec, pts, win, trend);
  return { pts, win, trend, decision, summary: describe(rec, pts, win, trend) };
}
