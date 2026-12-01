// Standards coverage section for the Year map (string renderer). Data: data/bcpss-standards-coverage.json, written by
// tools/content/standards-coverage-report.mjs from the seed and the repo's CCSS-M list. Math only: no code list exists
// for the other subjects, so none is shown or invented. "Listed" is not "taught well": it only says a unit names the code.
import { esc } from "./pathways-util.js";

const unitNo = (id) => (String(id).match(/-u(\d+)$/) || [])[1] || id;

// One deep link per standard code into /math/fluency-lab/ (same site, K-8 math practice, math/fluency-lab/problem-bank.js
// and the grade strand-skills files). Copied verbatim from each skill's own `standard` field there; a code that maps to
// more than one skill there keeps only the first (one representative link per row is enough). Not every row has a
// Fluency Lab match yet, and this never claims one it doesn't have.
const FLUENCY_BY_CODE = {
  "K.NOS.A.2": "grade=K&skill=count-forward",
  "K.NOS.B.6": "grade=K&skill=count-cardinality",
  "K.NOS.B.8": "grade=K&skill=subitize",
  "K.NOS.C.10": "grade=K&skill=compare-20",
  "K.NOS.D.11": "grade=K&skill=compose-10",
  "K.AT.A.1": "grade=K&skill=add-sub-5",
  "K.AT.A.2": "grade=K&skill=story-add-sub-10",
  "K.AT.B.3": "grade=K&skill=patterns",
  "1.NBT.A.1": "grade=1&skill=count-patterns",
  "1.NBT.B.2": "grade=1&skill=tens-ones",
  "1.NBT.B.3": "grade=1&skill=compare-100",
  "1.OA.C.6": "grade=1&skill=add-10",
  "1.OA.B.4": "grade=1&skill=make-10",
  "1.OA.D.8": "grade=1&skill=missing-addend",
  "1.MD.B.3": "grade=1&skill=time",
  "1.GR.A.2": "grade=1&skill=measure-length",
  "2.OA.B.2": "grade=2&skill=facts-20",
  "2.NBT.A.1": "grade=2&skill=place-1000",
  "2.NBT.A.4": "grade=2&skill=compare-1000",
  "2.NBT.A.2": "grade=2&skill=skip-count",
  "2.NBT.B.5": "grade=2&skill=add-100",
  "2.NBT.B.7": "grade=2&skill=add-1000",
  "2.OA.C.3": "grade=2&skill=even-odd",
  "2.MD.C.8": "grade=2&skill=coins",
  "2.DS.A.1": "grade=2&skill=interpret-data",
  "3.OA.C.7": "grade=3&skill=mul-0-5",
  "3.NBT.A.3": "grade=3&skill=mul-10-12",
  "3.NBT.A.2": "grade=3&skill=add-sub-1000",
  "3.NBT.A.1": "grade=3&skill=round",
  "3.NF.A.3": "grade=3&skill=fraction-equivalence",
  "3.MD.C.7": "grade=3&skill=area",
  "3.MD.D.8": "grade=3&skill=perimeter",
  "3.GR.A.2": "grade=3&skill=elapsed-time",
  "4.NBT.A.1": "grade=4&skill=place-million",
  "4.NBT.A.3": "grade=4&skill=round-large",
  "4.NBT.B.4": "grade=4&skill=add-large",
  "4.NBT.B.5": "grade=4&skill=multiply-1digit",
  "4.NBT.B.6": "grade=4&skill=division",
  "4.OA.B.4": "grade=4&skill=factors",
  "4.NF.A.1": "grade=4&skill=fraction-equiv",
  "4.NF.A.2": "grade=4&skill=fraction-compare",
  "4.GR.A.1": "grade=4&skill=unit-conversion",
  "5.NBT.B.5": "grade=5&skill=multiply-whole",
  "5.NBT.B.6": "grade=5&skill=divide-whole",
  "5.NBT.A.3": "grade=5&skill=decimal-place",
  "5.NBT.B.7": "grade=5&skill=decimal-add",
  "5.NF.A.1": "grade=5&skill=fraction-add",
  "5.NF.B.4": "grade=5&skill=fraction-mul",
  "5.NOS.D.16": "grade=5&skill=unit-fraction-division",
  "5.MD.C.5": "grade=5&skill=volume",
  "6.NS.B.4": "grade=6&skill=gcf",
  "6.NS.A.1": "grade=6&skill=divide-fractions",
  "6.NS.B.3": "grade=6&skill=decimal-ops",
  "6.RP.A.1": "grade=6&skill=ratios",
  "6.RP.A.2": "grade=6&skill=unit-rates",
  "6.RP.A.3": "grade=6&skill=percent",
  "6.EE.A.2": "grade=6&skill=evaluate",
  "6.EE.B.7": "grade=6&skill=one-step",
  "6.NS.C.7": "grade=6&skill=integers",
  "6.GR.A.1": "grade=6&skill=triangle-area",
  "6.G.A.1": "grade=6&skill=triangle-area",
  "6.NS.B.2": "grade=6&skill=multi-digit-division",
  "6.EE.A.3": "grade=6&skill=equivalent-expressions",
  "6.EE.B.8": "grade=6&skill=write-inequalities",
  "6.SP.B.4": "grade=6&skill=data-displays",
  "6.SP.B.5": "grade=6&skill=center-spread",
  "6.G.A.4": "grade=6&skill=surface-area-nets",
  "6.G.A.2": "grade=6&skill=volume-fractional",
  "7.NS.A.1": "grade=7&skill=integer-add",
  "7.NS.A.2": "grade=7&skill=integer-mul",
  "7.NS.A.3": "grade=7&skill=fraction-ops",
  "7.RP.A.1": "grade=7&skill=unit-rate",
  "7.RP.A.2": "grade=7&skill=proportions",
  "7.RP.A.3": "grade=7&skill=percent-change",
  "7.GR.A.1": "grade=7&skill=scale-drawing",
  "7.EE.B.4": "grade=7&skill=equations",
  "7.G.B.4": "grade=7&skill=circle-area",
  "7.SP.C.7": "grade=7&skill=probability",
  "8.EE.A.1": "grade=8&skill=exponents",
  "8.EE.A.3": "grade=8&skill=powers-ten",
  "8.NS.A.2": "grade=8&skill=square-roots",
  "8.EE.C.7": "grade=8&skill=linear-equations",
  "8.EE.B.6": "grade=8&skill=slope",
  "8.F.A.1": "grade=8&skill=functions",
  "8.EE.C.8": "grade=8&skill=systems",
  "8.GR.A.1": "grade=8&skill=angle-relations",
  "8.G.B.7": "grade=8&skill=pythagorean",
  "8.SP.A.1": "grade=8&skill=association",
  "8.G.A.3": "grade=8&skill=transformations",
};
const fluencyLink = (r) => FLUENCY_BY_CODE[r.code] || FLUENCY_BY_CODE[r.mccrs2025] || null;

const codeRow = (r, withUnits) => {
  const fl = fluencyLink(r);
  return `<li><code>${esc(r.code)}</code>${r.mccrs2025 ? ` <span class="pw-muted">(MD 2025: ${esc(r.mccrs2025)})</span>` : ""}${
    withUnits && r.units.length
      ? ` <span class="pw-muted">Unit ${esc(r.units.map(unitNo).join(", "))}</span>`
      : ""
  }${fl ? ` <a class="pw-fluency-link" href="/math/fluency-lab/lab.html?${fl}">Practice in the Math Fluency Lab</a>` : ""}</li>`;
};

/** HTML for one grade, or "" when the report has no such grade. */
export function renderCoverage(report, grade) {
  const g = report?.grades?.find((x) => x.grade === grade);
  if (!g) return "";
  return `<section class="pw-coverage" aria-labelledby="pwCovH" data-coverage-grade="${esc(g.grade)}">
    <h3 id="pwCovH">Standards coverage (Math, CCSS)</h3>
    <p class="pw-small"><strong>${g.in_studio_count} of ${g.reference_count}</strong> Grade ${esc(g.grade)} math standards are listed by a Studio unit; <strong>${g.not_in_studio_count}</strong> are not. Listing a standard does not mean it is fully taught. Draft: the unit assignments have not been reviewed.</p>
    <details><summary>In the Studio (${g.in_studio_count})</summary><ul class="pw-codes">${g.in_studio.map((r) => codeRow(r, true)).join("")}</ul></details>
    <details><summary>Not in the Studio (${g.not_in_studio_count})</summary><ul class="pw-codes">${g.not_in_studio.map((r) => codeRow(r, false)).join("")}</ul></details>
  </section>`;
}
