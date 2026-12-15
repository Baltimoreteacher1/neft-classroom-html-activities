// One catalog behind "Find an activity", the curriculum map and the lesson editor: lp/assets/strategies/catalog.json.
// Rows come from the site's own records. A field a record does not state stays null; nothing is guessed from a title.
//   {id, k, u, t, es?, g:[min,max], dom:[Listening|...], subj, klu, pl, min, fmt:[screen|project|print], rev, kw}
import fs from "node:fs";
import path from "node:path";
import { CURATOR_ACTIVITIES } from "../../../access-practice-lab/src/art-museum/curator-catalog.js";

const CAP = (s) => s[0].toUpperCase() + s.slice(1);
const CLUSTER_GRADES = { "grades-2-3": [2, 3], "grades-4-5": [4, 5], "grades-6-8": [6, 8] };
// The lab names its middle bank 3–5. The front door names 4–5. Both stay as they are: a row carries real grades.
const BAND_GRADES = { K: [0, 0], 1: [1, 1], "2-3": [2, 3], "3-5": [3, 5], "6-8": [6, 8] };
const AREA = {
  math: "math",
  science: "science",
  "social studies": "social-studies",
  "english language arts": "ela",
  ela: "ela",
  "language arts": "ela",
};
const area = (s) => AREA[String(s || "").toLowerCase()] || null;
const LEVEL = { A: "pictures", B: "frames", C: "independent" };

export function buildCatalog(data, root) {
  const rows = [];
  for (const s of data.practice) {
    const g = CLUSTER_GRADES[s.cluster];
    if (!g) continue;
    rows.push({
      id: `set:${s.id}`,
      k: "set",
      u: `/practice/${s.cluster}/${s.domain}/${s.slug}/`,
      t: s.title,
      g,
      dom: [CAP(s.domain)],
      subj: area(s.contentArea),
      klu: s.klu || null,
      pl: null,
      min: s.minutes || null,
      fmt: ["screen", "project", "print"],
      rev: "site",
      kw: s.summary || "",
    });
  }
  const index = JSON.parse(
    fs.readFileSync(path.join(root, "access-practice-lab/content/index.json"), "utf8"),
  );
  for (const [band, b] of Object.entries(index.bands))
    for (const [dom, d] of Object.entries(b.domains)) {
      if (dom === "Model-Test") continue; // test rehearsal is its own choice, never a suggestion for a lesson
      for (const [level, l] of Object.entries(d.levels))
        for (const [id, title, , skill, min] of l.activities)
          rows.push({
            id: `lab:${id}`,
            k: "lab",
            u: `/access-practice-lab/play?${new URLSearchParams({ ids: id, grades: band })}`,
            t: title,
            g: BAND_GRADES[band],
            dom: [dom],
            subj: null,
            klu: null,
            pl: LEVEL[level] || null,
            min: min || null,
            fmt: ["screen"],
            rev: "site",
            kw: skill || "",
          });
    }
  // The museum's curator challenge: the same stable ids the lab and the Teacher Hub use.
  for (const a of CURATOR_ACTIVITIES) {
    const grades = a.bands.flatMap((b) => BAND_GRADES[b]);
    rows.push({
      id: a.id,
      k: "art",
      u: a.learnerHref(""),
      t: a.title.en,
      es: a.title.es,
      g: [Math.min(...grades), Math.max(...grades)],
      dom: a.domains,
      subj: null,
      klu: null,
      pl: null,
      min: a.minutes,
      fmt: ["screen", "project"],
      rev: "site",
      kw: "art museum describe an artwork curator label revise",
    });
  }
  for (const u of data.units)
    rows.push({
      id: `unit:${u.id}`,
      k: "unit",
      u: `/content/${u.area}/grade-${u.grade}/${u.slug}/`,
      t: u.title,
      g: [u.grade, u.grade],
      dom: [],
      subj: u.area,
      klu: u.klu || null,
      pl: null,
      min: null,
      fmt: ["screen", "project", "print"],
      rev: "site",
      kw: [u.summary, u.standard?.code].filter(Boolean).join(" "),
    });
  return rows;
}
