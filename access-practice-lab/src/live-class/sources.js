// Where a teacher's live questions come from: a skill room, a shared set, a studio game, or a draft from another page.
import { findActivity, loadDomain, loadIndex, ordered } from "../content.js";
import { BASE } from "../util.js";
import { registryFromIndex, setQuery, validateSet } from "../../../shared/assign-receipt/set.js";
import { itemFromActivity, LIVE_GAMES, LIVE_LIMITS } from "./items.js";

export async function itemsOfRoom(band, domain, level) {
  const data = await loadDomain(band, domain);
  return ordered(data.levels[level])
    .map((a) => itemFromActivity(a, { domain, level, band }))
    .filter(Boolean);
}

export async function itemsOfIds(ids) {
  const found = await Promise.all(ids.slice(0, LIVE_LIMITS.items).map((id) => findActivity(id).catch(() => null)));
  return found.filter((f) => f?.activity).map((f) => itemFromActivity(f.activity, { domain: f.domain, level: f.level, band: f.band })).filter(Boolean);
}

export async function itemsOfGame(id, band) {
  const r = await fetch(`${BASE}/content/games/${id}.json`, { cache: "no-cache" });
  return r.ok ? LIVE_GAMES[id].items(await r.json(), band).filter(Boolean) : [];
}

/**
 * Practice for the questions a class found hard: up to four activities of the same skill room that were not asked, as
 * one set link (grades 3-8), or the question's own room for younger grades and games.
 */
export async function nextPractice(rows, items) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const asked = new Set(items.map((i) => i.id));
  const hard = rows.filter((r) => r.percent !== undefined && r.percent < 70).sort((a, b) => a.percent - b.percent);
  const index = await loadIndex().catch(() => null);
  const registry = index ? registryFromIndex(index) : new Map();
  const out = [];
  const seen = new Set();
  for (const row of hard) {
    const item = byId.get(row.id);
    const key = `${item.band}|${item.domain}|${item.level}|${item.skill}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const words = new Set(item.skill.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
    const near = [...registry.values()]
      .filter((a) => a.band === item.band && a.domain === item.domain && a.level === item.level && !asked.has(a.id))
      .map((a) => ({ a, hit: a.skill.toLowerCase().split(/\W+/).filter((w) => words.has(w)).length }))
      .filter((x) => x.hit)
      .sort((x, y) => y.hit - x.hit)
      .slice(0, 4)
      .map((x) => x.a.id);
    const set = near.length > 1 ? validateSet({ ids: near, label: "" }, registry) : { ok: false };
    out.push({ skill: item.skill, count: set.ok ? near.length : 1, href: set.ok ? `${BASE}/set?${setQuery(set)}` : item.href });
    if (out.length === 4) break;
  }
  return out.filter((x) => x.href);
}
