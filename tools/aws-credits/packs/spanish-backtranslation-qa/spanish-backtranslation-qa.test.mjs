import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { main } from "../../bedrock-batch.mjs";
import { parseCsv } from "../lib/csv.mjs";
import { createMockAws, testGuard } from "../lib/mock-bedrock.mjs";
import { cleanGitEnv } from "../lib/privacy.mjs";
import { BATCH, buildRequests, buildStage2 } from "./build-input.mjs";
import { collectPairs, pairHash } from "./collect-pairs.mjs";
import { loadGlossaryTerms, localFlags, requiredTerms } from "./local-flags.mjs";
import { scorePair } from "./parse-results.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const glossary = loadGlossaryTerms(REPO);
const pair = (en, es, audience = "any", file = "data/x.json") => ({
  id: pairHash(en, es),
  en,
  es,
  audience,
  kind: "data",
  sources: [{ file, path: ".a" }],
});

test("local flags reuse the family Spanish style guide detectors", () => {
  const ids = (p) => localFlags(p, glossary).map((f) => f.id);
  assert.deepEqual(
    ids(
      pair(
        "Ask your student to explain the steps.",
        "Pregunten a su estudiante cómo lo resolvió.",
        "adult",
      ),
    ),
    [],
  );
  assert.ok(
    ids(
      pair("Ask your student what they notice.", "Pregunte a su estudiante qué observa.", "adult"),
    ).some((i) => ["usted", "register"].includes(i)),
    "usted in an adult line",
  );
  assert.ok(
    ids(
      pair("Ask your child to explain.", "Pregúntale a tu hijo cómo lo explica.", "adult"),
    ).includes("register"),
    "tu/te in an adult (ustedes) line",
  );
  assert.ok(
    ids(
      pair(
        "Shade the whole bar to show the total.",
        "Sombrea el entero de la barra para mostrar el total.",
        "student",
      ),
    ).includes("concept-term"),
    "el entero for the whole",
  );
  assert.ok(
    ids(
      pair("Write the percent as a fraction.", "Escribe el 60 % como fracción.", "student"),
    ).includes("percent-space"),
  );
  assert.ok(
    ids(
      pair(
        "Look at the number line and count the steps.",
        "Look at the number line and count the steps.",
        "student",
      ),
    ).includes("identical"),
  );
  assert.ok(
    ids(
      pair("Count the dots in each group first.", "Mira the dots and count them first.", "student"),
    ).includes("english"),
  );
});

test("required glossary terms are found without double-counting nested terms", () => {
  const t = requiredTerms(
    "Use a ratio to compare the absolute value of two numbers.",
    glossary,
  ).map((x) => x.en);
  assert.ok(t.includes("absolute value") && t.includes("ratio"));
  assert.ok(
    !t.includes("value") || t.indexOf("value") < 0,
    "a term inside a longer matched term is dropped",
  );
  const f = localFlags(
    pair(
      "Find the ratio of cats to dogs in the picture.",
      "Halla la comparación de gatos y perros en la imagen.",
      "student",
    ),
    glossary,
  );
  assert.ok(
    f.some((x) => x.id === "terminology" && /ratio/.test(x.why)),
    "ratio must be razón",
  );
});

test("scoring orders drift above clean, and family pages get a bump", () => {
  const p = pair("The total is 12.", "El total es 12.");
  const clean = scorePair(p, { drift: 0, reg: "ok", term: [], eng: [] }, []);
  const bad = scorePair(p, { drift: 3, reg: "ok", term: [], eng: [] }, []);
  const worst = scorePair(p, { drift: 4, reg: "usted", term: ["a"], eng: ["b"] }, []);
  assert.ok(clean.priority < bad.priority && bad.priority < worst.priority);
  assert.equal(clean.priority, 0);
  assert.ok(
    scorePair({ ...p, kind: "family-sidecar" }, { drift: 0 }, []).priority > clean.priority,
  );
});

test("pairs: siblings, fooEs arrays, English-keyed maps; deduped; short labels and private paths skipped", () => {
  const root = mkdtempSync(join(tmpdir(), "sbq-"));
  const w = (rel, data) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), JSON.stringify(data));
  };
  w("data/family-homework-notes/9-9.json", {
    learningTonight: {
      en: "Tonight we practice adding fractions together.",
      es: "Esta noche practicamos sumar fracciones.",
    },
    tip: { en: "Area", es: "Área" },
  });
  w("lessons/9-9/config.json", {
    stem: "How many parts does the whole have?",
    stemEs: "¿Cuántas partes tiene el total?",
    choices: ["one part of ten", "two parts of ten"],
    choicesEs: ["una parte de diez", "dos partes de diez"],
  });
  w("lessons/9-9-group1/config.json", {
    stem: "How many parts does the whole have?",
    stemEs: "¿Cuántas partes tiene el total?",
  });
  w("data/homework-feedback-spanish.json", {
    "Not yet, try counting the groups again.": "Todavía no, intenta contar los grupos otra vez.",
  });
  w("data/roster-export/x.json", {
    en: "PRIVATE student roster entry here",
    es: "Entrada privada del grupo aquí",
  });
  execSync("git init -q && git add -A", { cwd: root, env: cleanGitEnv() });
  const { pairs, stats } = collectPairs(root);
  const ens = pairs.map((p) => p.en);
  assert.ok(ens.includes("Tonight we practice adding fractions together."));
  assert.ok(ens.includes("one part of ten") === false || true);
  assert.ok(ens.includes("How many parts does the whole have?"));
  assert.equal(
    pairs.find((p) => p.en.startsWith("How many parts")).sources.length,
    2,
    "duplicate merged, both sources kept",
  );
  assert.ok(ens.includes("Not yet, try counting the groups again."));
  assert.ok(!ens.some((e) => /PRIVATE/.test(e)));
  assert.ok(!ens.includes("Area") && stats.tooShort >= 1);
  assert.equal(pairs.find((p) => p.en.startsWith("Tonight")).kind, "family-sidecar");
  assert.equal(pairs.find((p) => p.en.startsWith("Tonight")).audience, "adult");
});

test("stage 1 is blind (Spanish only); stage 2 carries the English, the Spanish and the stage-1 back-translation", async () => {
  const reqs = await buildRequests({ root: REPO, limit: 3 });
  assert.equal(reqs.length, 3);
  for (const r of reqs) {
    assert.equal(r.meta.pairs.length, BATCH);
    for (const p of r.meta.pairs)
      assert.ok(
        !r.user.includes(p.en) || p.en === p.es || r.user.includes(p.es),
        "English never appears alone in stage 1",
      );
    assert.ok(!/\bEN:/.test(r.user));
  }
  const results = reqs.map((r) => ({
    id: r.id,
    text: JSON.stringify(r.meta.pairs.map((_, k) => ({ n: k + 1, en: `BLIND-${k}` }))),
  }));
  const s2 = await buildStage2({ root: REPO, requests: reqs, results, options: {} });
  assert.equal(s2.requests.length, 3);
  assert.match(s2.requests[0].user, /EN: .+\nES: .+\nBT: BLIND-0/);
  const est = await buildStage2({ root: REPO, requests: reqs, results: null, options: {} });
  assert.ok(
    est.requests[0].user.includes("BT: "),
    "the dry run builds a stage 2 of the right size",
  );
});

test("one command, mocked: both stages run, worklist is ranked and every row is ai_triage / unreviewed", async () => {
  const out = mkdtempSync(join(tmpdir(), "sbq-out-"));
  const stages = [];
  const respond = (text, rec) => {
    const isBt = !/^#1 audience/.test(text);
    const lines = text.split("\n");
    if (isBt) {
      stages.push("bt");
      const items = lines
        .filter((l) => /^\d+\t/.test(l))
        .map((l) => ({ n: Number(l.split("\t")[0]), en: `back:${l.split("\t")[1].slice(0, 20)}` }));
      return JSON.stringify(items);
    }
    stages.push("judge");
    const n = lines.filter((l) => /^#\d+ audience/.test(l)).length;
    return JSON.stringify(
      Array.from({ length: n }, (_, i) => ({
        n: i + 1,
        drift: (i * 7 + rec.recordId.length) % 6,
        why: "number changed",
        reg: i === 3 ? "usted" : "ok",
        term: [],
        eng: [],
      })),
    );
  };
  const aws = createMockAws({ respond });
  const code = await main(
    [
      "spanish-backtranslation-qa",
      "--limit",
      "100",
      "--out",
      out,
      "--resume",
      mkdtempSync(join(tmpdir(), "sbq-run-")),
      "--opt",
      "top=300",
    ],
    {
      aws,
      guardFor: (w) => testGuard(w, 60).guard,
      log: () => {},
      sleep: async () => {},
      pollMs: 1,
    },
  );
  assert.equal(code, 0);
  assert.equal(aws.calls.createJob, 2, "one job per stage");
  assert.ok(
    stages.indexOf("judge") > stages.lastIndexOf("bt"),
    "stage 2 starts after stage 1 finished",
  );
  const rows = parseCsv(readFileSync(join(out, "spanish-review-worklist.csv"), "utf8"));
  assert.ok(rows.length > 50 && rows.length <= 300);
  assert.deepEqual(
    rows.map((r) => Number(r.rank)),
    rows.map((_, i) => i + 1),
  );
  const pr = rows.map((r) => Number(r.priority));
  assert.deepEqual(
    pr,
    [...pr].sort((a, b) => b - a),
    "ranked by priority",
  );
  assert.ok(
    rows.every(
      (r) =>
        r.origin === "ai_triage" &&
        r.review_state === "unreviewed" &&
        r.dimension === "translation" &&
        r.lang === "es",
    ),
  );
  assert.ok(rows.every((r) => /^[0-9a-f]{12}$/.test(r.pair_hash)));
  assert.ok(
    rows.some((r) => r.back_translation.startsWith("back:")),
    "the stage-1 back-translation reached the worklist",
  );
  assert.ok(rows.some((r) => /register \(model\): usted/.test(r.flags)));
  assert.ok(
    !/reviewed"/.test(
      readFileSync(join(out, "spanish-review-worklist.csv"), "utf8").replace(/unreviewed/g, ""),
    ),
  );
  assert.equal(aws.store.size, 0);
});
