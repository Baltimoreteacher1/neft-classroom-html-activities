// Intervention Log: optional import of flagged students from Intervention Radar.
// The /api route is not mounted on thelanguagepage.com. On thelanguagepage.com the page hides the button and says so.
// The request only reads; nothing from this tool is sent to the server.
import { normalizeRecord, sameName, uid as makeUid, isoDate } from "./model.js";

export const RADAR_KEY = "neft.teacher.key"; // a secret: never registered for backup
export const RADAR_URL = "/api/progress/struggles";

export const isLanguagePage = (host = globalThis.location?.hostname || "") =>
  /(^|\.)thelanguagepage\.com$/.test(host);

/** The first array in a parsed response (the API wraps its rows in an object). */
export function firstArray(obj) {
  if (Array.isArray(obj)) return obj;
  if (!obj || typeof obj !== "object") return [];
  return Object.values(obj).find(Array.isArray) || [];
}

/** Groups radar rows by student name: how many signals, of which kinds, on which standards. */
export function aggregateRadar(rows) {
  const by = new Map();
  for (const row of rows) {
    const name = row?.studentName ? String(row.studentName).trim() : "";
    if (!name) continue;
    const k = name.toLowerCase();
    if (!by.has(k)) by.set(k, { name, total: 0, tally: {}, standards: new Set() });
    const agg = by.get(k);
    agg.total += 1;
    const label = row.signal ? String(row.signal) : "signal";
    agg.tally[label] = (agg.tally[label] || 0) + 1;
    if (row.standard) agg.standards.add(String(row.standard).trim());
  }
  return [...by.values()];
}

export function radarConcern(agg) {
  const parts = Object.entries(agg.tally).map(([label, n]) => `${n} ${label}`);
  let text = `Radar: ${agg.total} signal${agg.total === 1 ? "" : "s"}`;
  if (parts.length) text += ` (${parts.join(", ")})`;
  if (agg.standards.size) text += ` · standards: ${[...agg.standards].join(", ")}`;
  return text;
}

/** New records for students not already Active or Monitoring in the log. */
export function planSeed(aggs, existing, { today = isoDate(), uid = makeUid } = {}) {
  const open = existing.filter((r) => ["Active", "Monitoring"].includes(r.status));
  const fresh = [];
  let skipped = 0;
  for (const agg of aggs) {
    if (open.some((r) => sameName(r.student, agg.name))) {
      skipped += 1;
      continue;
    }
    fresh.push(
      normalizeRecord({
        id: uid(),
        student: agg.name,
        tier: "Tier 2",
        area: "Other",
        concern: radarConcern(agg),
        unit: "% correct",
        startDate: today,
        status: "Monitoring",
        notes: "Added from Intervention Radar. Review, then set the baseline, goal and support.",
      }),
    );
  }
  return { fresh, skipped };
}

/** Reads the Radar list. Returns { rows } or { error } with a message a teacher can act on. */
export async function fetchStruggles(key) {
  try {
    const res = await fetch(RADAR_URL, { headers: { "x-teacher-key": key } });
    if (res.status === 401) return { error: "Teacher key was rejected. Try again.", badKey: true };
    if (res.status === 503) return { error: "Radar is not set up on this site." };
    if (!res.ok) return { error: `Could not reach Intervention Radar (status ${res.status}).` };
    return { rows: firstArray(await res.json()) };
  } catch {
    return { error: "Could not reach Intervention Radar. Check your connection and try again." };
  }
}
