// What a week-plan item is called and where it opens, for pages that list plans but do not edit them.
import { L, loadIndex } from "./ui.js";
import { loadCatalog } from "./ws.js";

/** Resolves to find(kind, ref) -> {t, u, min} or undefined. A list that cannot load leaves its items unnamed. */
export async function loadTitles() {
  const [cat, strat, packs] = await Promise.allSettled([
    loadCatalog(),
    loadIndex(),
    fetch("/lp/assets/strategies/packs.json").then((r) => (r.ok ? r.json() : [])),
  ]);
  const rows = new Map();
  for (const r of cat.value || []) rows.set(r.id, { t: r.t, u: r.u, min: r.min });
  for (const r of strat.value || [])
    rows.set(`strategy:${r.slug}`, {
      t: r.title?.en || r.t?.en || r.slug,
      u: `/strategies/${r.slug}/`,
    });
  for (const r of packs.value || [])
    rows.set(`pack:${r.id}`, { t: L(r.t || r.title), u: `/strategies/packs/${r.id}/` });
  return (kind, ref) =>
    rows.get(kind === "pack" ? `pack:${ref}` : ref) || rows.get(`strategy:${ref}`);
}
