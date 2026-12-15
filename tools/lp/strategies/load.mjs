// Reads every Strategy Studio source file and the Language Quest missions it links to. Node only (build + validator).
import fs from "node:fs";
import path from "node:path";

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

/**
 * Language Quest missions (Practice Lab app, access-practice-lab/content/quest/missions) and the front layer's
 * Language Missions (tools/lp/data/missions), in one shape: {id, title{en,es}, href, grades{min,max}, domains, keyUses}.
 */
export function loadMissions(root) {
  const out = [];
  const qdir = path.join(root, "access-practice-lab/content/quest/missions");
  for (const f of fs
    .readdirSync(qdir)
    .filter((x) => x.endsWith(".json"))
    .sort()) {
    const m = readJson(path.join(qdir, f));
    const band = m.band === "3-5" ? { min: 3, max: 5 } : { min: 6, max: 8 };
    out.push({
      id: m.id,
      kind: "quest",
      title: m.title,
      href: `/access-practice-lab/quest/mission/${m.id}?grades=${m.band}`,
      grades: band,
      domains: m.domains || [],
      keyUses: m.keyUses || [],
    });
  }
  const ldir = path.join(root, "tools/lp/data/missions");
  for (const cluster of fs.readdirSync(ldir)) {
    for (const f of fs.readdirSync(path.join(ldir, cluster)).filter((x) => x.endsWith(".json"))) {
      const m = readJson(path.join(ldir, cluster, f));
      const [min, max] = m.cluster.replace("grades-", "").split("-").map(Number);
      out.push({
        id: m.id,
        kind: "mission",
        title: m.title,
        href: `/practice/${m.cluster}/missions/${m.slug}/`,
        grades: { min, max },
        // The Community Garden mission: listen to a voicemail, speak to a teammate, write a recommendation.
        domains: ["Listening", "Speaking", "Writing"],
        keyUses: [m.klu].flat().filter(Boolean),
      });
    }
  }
  return out;
}

export function loadStrategyData(root) {
  const base = path.join(root, "tools/lp/data/strategies");
  const adir = path.join(base, "activities");
  const activities = fs.existsSync(adir)
    ? fs
        .readdirSync(adir)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .map((f) => readJson(path.join(adir, f)))
    : [];
  const opt = (f, fallback) =>
    fs.existsSync(path.join(base, f)) ? readJson(path.join(base, f)) : fallback;
  return {
    taxonomy: readJson(path.join(base, "taxonomy.json")),
    activities,
    modules: opt("modules.json", { modules: [] }).modules,
    pathways: opt("modules.json", { pathways: [] }).pathways || [],
    letters: opt("letters.json", { languages: [], templates: [] }),
    forms: opt("forms.json", { forms: [] }).forms,
    homeActivities: opt("home-activities.json", { activities: [] }).activities,
    supports: opt("supports.json", null),
    evidence: opt("evidence.json", { sources: [] }),
    missions: loadMissions(root),
  };
}
