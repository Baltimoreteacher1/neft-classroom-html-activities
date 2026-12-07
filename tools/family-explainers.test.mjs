// Family explainers (assets/family-explainers/): the math models recomputed independently, the content contract
// (both languages, family Spanish register, every widget exists, optional framing) and both published pages.
//   node tools/family-explainers.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";

const ROOT = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8");
const Mo = await import(new URL("assets/family-explainers/models.mjs", ROOT));
const { EXPLAINERS, UI, explainersFor } = await import(
  new URL("assets/family-explainers/content.mjs", ROOT)
);
const { explainersSection } = await import(new URL("assets/family-explainers/render.mjs", ROOT));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

test("ratio model: scaling keeps the ratio, adding does not", () => {
  for (let a = 1; a <= 9; a++)
    for (let b = 1; b <= 9; b++)
      for (let k = 2; k <= 6; k++) {
        const r = Mo.scaleRow(a, b, k);
        assert.equal(r.a / r.b, a / b);
        assert.equal(Mo.sameRatio(a, b, r.a, r.b), true);
        if (a !== b)
          assert.equal(Mo.addVersusMultiply(a, b, k).addedSame, false, `${a}:${b} +${k}`);
      }
  for (let s = 1; s <= 300; s++) {
    const p = Mo.ratioProblem(s);
    assert.equal(p.answer, (p.given / p.a) * p.b);
    assert.notEqual(p.a, p.b);
  }
  assert.equal(Mo.compare("15", 15), "right");
  assert.equal(Mo.compare("12", 15), "low");
  assert.equal(Mo.compare("18", 15), "high");
  assert.equal(Mo.compare(" ", 15), "empty");
  assert.equal(Mo.compare("abc", 15), "empty");
});

test("fraction model: same amount means equal value after reducing", () => {
  for (let s = 1; s <= 300; s++) {
    const p = Mo.fractionProblem(s);
    const g1 = gcd(p.n, p.d);
    const g2 = gcd(p.n2, p.d2);
    const independent = p.n / g1 === p.n2 / g2 && p.d / g1 === p.d2 / g2;
    assert.equal(p.same, independent, `seed ${s}`);
  }
  const kinds = new Set(Array.from({ length: 200 }, (_, s) => Mo.fractionProblem(s + 1).same));
  assert.deepEqual([...kinds].sort(), [false, true], "both yes and no problems appear");
  assert.deepEqual(Mo.splitPieces(1, 2, 3), { n: 3, d: 6, k: 3 });
});

test("variable, balance and regrouping models", () => {
  for (let s = 1; s <= 300; s++) {
    const v = Mo.variableProblem(s);
    assert.equal(v.answer, v.m * v.n + v.b);
    const e = Mo.balanceProblem(s);
    assert.equal(e.answer + e.left, e.right);
    const g = Mo.regroupProblem(s);
    assert.ok((g.a % 10) + (g.b % 10) >= 10, "ones need regrouping");
    const cols = Mo.addColumns(g.a, g.b);
    assert.equal(cols.total, g.a + g.b);
    assert.ok(cols.regroups >= 1);
  }
  for (const [a, b] of [
    [47, 28],
    [99, 1],
    [5, 5],
    [123, 989],
    [0, 7],
  ])
    assert.equal(Mo.addColumns(a, b).total, a + b);
  const both = Mo.applyMove({ left: 3, right: 8 }, { op: "sub", amount: 3, side: "both" });
  assert.deepEqual(both, { left: 0, right: 5, balanced: true, tilt: "level", solved: true });
  const one = Mo.applyMove({ left: 3, right: 8 }, { op: "sub", amount: 3, side: "left" });
  assert.equal(one.balanced, false);
  assert.equal(one.tilt, "right");
  assert.equal(
    Mo.applyMove({ left: 3, right: 8 }, { op: "add", amount: 2, side: "both" }).balanced,
    true,
  );
  assert.equal(Mo.solveBalance({ left: 3, right: 8 }), 5);
});

const strings = (o, out = []) => {
  if (o && typeof o === "object") {
    if (typeof o.en === "string" && typeof o.es === "string") out.push(o);
    else for (const v of Object.values(o)) strings(v, out);
  }
  return out;
};

test("content: seven explainers, both languages, family Spanish register", () => {
  const ids = EXPLAINERS.map((x) => x.id);
  for (const want of [
    "ratio-table",
    "equivalent-fractions",
    "variable",
    "balance",
    "regrouping",
    "home-language",
    "four-skills",
  ])
    assert.ok(ids.includes(want), want);
  assert.equal(explainersFor("ewl").length, 5);
  assert.equal(explainersFor("lp").length, 2);
  const all = strings({ UI, EXPLAINERS });
  assert.ok(all.length >= 100, `${all.length} pairs`);
  for (const s of all) {
    assert.ok(s.en.trim() && s.es.trim(), JSON.stringify(s));
    if (/[a-z]{4}/i.test(s.en) && !/^[\d\s×:+=/n.]+$/.test(s.en))
      assert.notEqual(s.en, s.es, `copied: ${s.en}`);
    assert.doesNotMatch(s.es, /\busted(es)? (puede|debe)\b|\bvosotros\b|\bvos\b/i, s.es);
    // adult lines speak to the family as ustedes: no tú imperatives addressed to the grown-up
    assert.doesNotMatch(
      s.es,
      /\b(Toca|Mira|Escribe|Elige|Prueba|Pon|Suma|Corta|Quita|Busca|Lee)\b(?! (la|el|los|las) )/u,
      s.es,
    );
    assert.doesNotMatch(
      `${s.en} ${s.es}`,
      /\b(timer|countdown|hurry|score|points|cronómetro|puntos)\b/i,
      s.en,
    );
  }
  assert.match(UI.optional.en, /Optional/);
  assert.match(UI.optional.en, /not homework/);
  assert.match(UI.optional.en, /No account/);
});

test("every try has a widget; hints never contain a generated answer", async () => {
  const src = read("assets/family-explainers/player.js");
  for (const x of EXPLAINERS)
    for (const s of x.steps)
      if (s.try) {
        assert.ok(src.includes(`"${s.try.kind}"(el`), `widget ${s.try.kind}`);
        if (s.try.hints) assert.ok(s.try.hints.length >= 2, `${x.id} hints`);
        for (const h of s.try.hints || [])
          assert.doesNotMatch(h.en, /=\s*\d/, `${x.id} hint states a result`);
      }
  assert.doesNotMatch(
    src,
    /fetch\(|XMLHttpRequest|sendBeacon|https?:\/\//,
    "no request leaves the device",
  );
  assert.doesNotMatch(src, /setInterval|countdown/i, "no timers");
});

test("static HTML carries every step as text without JavaScript", () => {
  for (const site of ["ewl", "lp"]) {
    const html = explainersSection(site);
    for (const x of explainersFor(site))
      for (const s of x.steps)
        assert.ok(
          html.includes(
            s.say.en.replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;"),
          ),
          `${site} ${x.id}`,
        );
    assert.match(html, /lang="es"/);
  }
});

test("both pages are published, fresh and linked where families already go", () => {
  execFileSync(
    process.execPath,
    [new URL("scripts/generate-family-explainers.mjs", ROOT).pathname, "--check"],
    { stdio: "pipe" },
  );
  const ewl = read("curriculum/family-connections/explainers/index.html");
  assert.match(ewl, /\/assets\/family-explainers\/player\.js/);
  assert.match(ewl, /\/assets\/design\/family\/tokens\.css/);
  assert.match(read("curriculum/family-connections/index.html"), /href="\.\/explainers\/"/);
  const lp = read("lp/access-guide/families/language-at-home/index.html");
  assert.match(lp, /data-fx-site="lp"/);
  assert.match(lp, /\/assets\/family-explainers\/player\.js/);
  assert.match(
    read("lp/access-guide/families/index.html"),
    /\/access-guide\/families\/language-at-home\//,
  );
  assert.ok(
    JSON.parse(read("lp/routes.json")).routes.some(
      (r) => r.path === "/access-guide/families/language-at-home/",
    ),
  );
});
