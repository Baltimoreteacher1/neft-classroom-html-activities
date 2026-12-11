// Practice Lab surfaces for the site search. The lab's own registries (sitemap destinations, home cards, studios) are
// the one list of what exists there, so the front-layer index is derived from them, not retyped. Each entry carries the
// Spanish title and text (x) so a Spanish query finds it, plus the extra words search-aliases.json gives that URL (kw).

import { HOME_CARDS } from "../../../access-practice-lab/src/home-registry.js";
import { DESTINATIONS } from "../../../access-practice-lab/src/sitemap.js";
import { STUDIO_APP_PAGES } from "../../../access-practice-lab/src/studio-app.js";
import { STUDIOS } from "../../../access-practice-lab/src/studios.js";
import { BASE } from "../../../access-practice-lab/src/util.js";

const labUrl = (href) => (href.startsWith("/") ? href : `${BASE}/${href}`);
const pair = (v) => (Array.isArray(v) ? v : [v, v]);

function labEntries() {
  const out = new Map();
  const add = (u, title, text) => {
    if (!u || out.has(u)) return;
    const [t, d] = [title[0], text[0] || ""];
    out.set(u, { k: "lab", t, u, d, x: `${title[1]}. ${text[1] || ""}`.trim() });
  };
  for (const x of DESTINATIONS) {
    if (x.kind === "progress" || x.id === "search") continue; // personal, per-device pages
    add(labUrl(x.href), pair(x.title), pair(x.text));
  }
  for (const c of HOME_CARDS)
    if (c.group !== "start") add(labUrl(c.href), pair(c.title), pair(c.text));
  for (const p of STUDIO_APP_PAGES) add(p.path, pair(p.title), pair(p.text));
  for (const s of STUDIOS)
    add(`/wida-access/${s.slug}/`, [s.title, s.titleEs], [s.blurb, s.blurbEs]);
  return [...out.values()];
}

/** The front-layer entries plus every lab surface not already in them, with the aliases file's per-URL words. */
export function completeSearchIndex(entries, aliases) {
  const seen = new Set(entries.map((e) => e.u));
  const all = [...entries, ...labEntries().filter((e) => !seen.has(e.u))];
  const extra = aliases.surfaces || {};
  for (const [u, words] of Object.entries(extra)) {
    const e = all.find((x) => x.u === u);
    if (!e) throw new Error(`search-aliases.json surfaces: no page at ${u}`);
    e.kw = words.join(" ");
  }
  return all;
}
