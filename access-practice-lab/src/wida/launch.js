// Teacher-built practice links: ?mode=coach&tier=A&ra=1&es=1 on any /wida-test/<cluster>/<domain> URL.
// Pure helpers, so Node tests and the Teacher Hub's link builder share one parser.
export const LAUNCH_MODES = ["test", "coach", "quick"];
export const LAUNCH_TIERS = ["preA", "A", "BC"];
export const LAUNCH_CLUSTERS = ["K", "1", "2-3", "4-5", "6-8"];
export const LAUNCH_TARGETS = [
  "listening",
  "reading",
  "speaking",
  "writing",
  "report",
  "booklet",
  "kinder",
];

const on = (v) => v === "1" || v === "true";

/**
 * Read the launch settings from a query string. Unknown or missing values stay empty, so a link
 * without settings never overrides what the student already chose on the device.
 */
export function readLaunch(search = "") {
  const q = new URLSearchParams(search);
  const mode = q.get("mode") || "";
  const tier = q.get("tier") || "";
  return {
    mode: LAUNCH_MODES.includes(mode) ? mode : "",
    tier: LAUNCH_TIERS.includes(tier) ? tier : "",
    ra: on(q.get("ra")),
    es: on(q.get("es")),
  };
}

/** Path and query for one practice link. Returns "" for a cluster or target this app does not ship. */
export function launchHref(cluster, target = "", options = {}) {
  const c = String(cluster || "");
  if (!LAUNCH_CLUSTERS.includes(c)) return "";
  const t = target && LAUNCH_TARGETS.includes(target) ? target : "";
  if (c === "K" && t && t !== "kinder" && t !== "report") return "";
  const path = `/access-practice-lab/wida-test/${c}${t ? `/${t}` : ""}`;
  const p = new URLSearchParams();
  if (LAUNCH_MODES.includes(options.mode)) p.set("mode", options.mode);
  if (LAUNCH_TIERS.includes(options.tier)) p.set("tier", options.tier);
  if (options.ra) p.set("ra", "1");
  if (options.es) p.set("es", "1");
  const query = p.toString();
  return query ? `${path}?${query}` : path;
}
