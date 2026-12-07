// Story Explorer (Book Studio interactive illustrations): the contract, the checks, the shadow model and the
// three shipped books (texts word for word from their in-repo sources, art only from the repo).
//   node tools/book-explore.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const M = await import(new URL("src/book/explore/model.js", LAB));
const { EXPLORE_BOOKS, PROPS, exploreBookById } = await import(
  new URL("src/book/explore/books.js", LAB)
);
const { ART } = await import(new URL("src/book/art.js", LAB));
const artKeys = new Set(ART.map((a) => a.key));
const propKeys = new Set(Object.keys(PROPS));
const opts = { artKeys, propKeys };
const clone = (x) => JSON.parse(JSON.stringify(x));
const norm = (s) => String(s).replace(/\s+/g, " ").trim();

test("the three shipped books pass the contract, one per band", () => {
  for (const b of EXPLORE_BOOKS) assert.deepEqual(M.validateExploreBook(b, opts), [], b.id);
  assert.deepEqual(EXPLORE_BOOKS.map((b) => b.band).sort(), ["3-5", "6-8", "k-2"]);
});

test("book text is the in-repo source text, word for word", () => {
  const lib = JSON.parse(
    fs.readFileSync(new URL("content/reading-path/library/texts.json", LAB), "utf8"),
  );
  const decodables = fs.readFileSync(new URL("src/reading-path/decodables.js", LAB), "utf8");
  for (const b of EXPLORE_BOOKS) {
    assert.ok(
      fs.existsSync(new URL(`../${b.source.file}`, import.meta.url)),
      `${b.id} source file`,
    );
    if (b.source.kind === "fluency-library") {
      const item = lib.items.find((i) => i.id === b.source.id);
      assert.equal(norm(b.pages.map((p) => p.text.en).join(" ")), norm(item.text.en), `${b.id} en`);
      assert.equal(norm(b.pages.map((p) => p.text.es).join(" ")), norm(item.text.es), `${b.id} es`);
    } else {
      const block = decodables.slice(decodables.indexOf(`id: "${b.source.id}"`));
      const texts = [...block.matchAll(/text: "([^"]+)"/g)]
        .map((m) => m[1])
        .slice(0, b.pages.length);
      assert.deepEqual(
        b.pages.map((p) => p.text.en),
        texts,
        `${b.id} decodable pages`,
      );
    }
  }
});

test("art: built-in Book Studio art or props whose origin is honest", () => {
  const decodables = fs.readFileSync(new URL("src/reading-path/decodables.js", LAB), "utf8");
  for (const [id, p] of Object.entries(PROPS)) {
    assert.ok(["decodable:sam-red-hat", "original-shapes"].includes(p.origin), id);
    if (p.origin.startsWith("decodable:"))
      assert.ok(decodables.includes(p.svg), `${id} is copied verbatim`);
    assert.doesNotMatch(p.svg, /<script|on\w+=|href=|<image|url\(/i, `${id} is plain shapes`);
  }
  for (const b of EXPLORE_BOOKS)
    for (const p of b.pages)
      if (p.scene?.bg) assert.ok(artKeys.has(p.scene.bg), `${b.id} ${p.id} bg`);
});

test("key moments only: at most two per page and some pages left plain", () => {
  for (const b of EXPLORE_BOOKS) {
    const counts = b.pages.map((p) => (p.interactions || []).length);
    assert.ok(Math.max(...counts) <= M.MAX_PER_PAGE, b.id);
    assert.ok(
      counts.some((n) => n === 0),
      `${b.id} has plain pages`,
    );
  }
});

test("validator refuses broken books (each fixture names its problem)", () => {
  const base = exploreBookById("extra-chair");
  const cases = [
    ["band", (b) => (b.band = "9-12")],
    ["title", (b) => (b.title = { en: "X" })],
    ["source", (b) => delete b.source],
    ["unknown art", (b) => (b.actors.ana.art = "char-nobody")],
    ["unknown prop", (b) => (b.actors.bag.prop = "spaceship")],
    ["exactly one of art or prop", (b) => (b.actors.bag.art = "obj-book")],
    ["at least 4 pages", (b) => (b.pages = b.pages.slice(0, 3))],
    ["text needs en and es", (b) => (b.pages[1].text.es = "")],
    [
      "key moments",
      (b) =>
        b.pages[2].interactions.push({
          id: "extra",
          kind: "action",
          actor: "chair",
          motion: "glow",
          label: { en: "a", es: "a" },
          say: { en: "a", es: "a" },
        }),
    ],
    [
      "leave some pages",
      (b) =>
        b.pages.forEach(
          (p, i) =>
            (p.interactions = p.interactions?.length
              ? p.interactions
              : [
                  {
                    id: `v${i}`,
                    kind: "explore",
                    prompt: { en: "a", es: "a" },
                    spots: (p.scene.actors.slice(0, 2).length === 2
                      ? p.scene.actors.slice(0, 2)
                      : [p.scene.actors[0], p.scene.actors[0]]
                    ).map((a) => ({ actor: a, say: { en: "x", es: "x" } })),
                  },
                ]),
        ),
    ],
    ["not in the page text", (b) => (b.pages[2].interactions[0].word = "jumped")],
    ["acts on an actor in this scene", (b) => (b.pages[2].interactions[0].actor = "map")],
    ["motion one of", (b) => (b.pages[2].interactions[0].motion = "explode")],
    ["sentence frame", (b) => delete b.activities[0].frame],
    ["evidence names pages", (b) => (b.activities[0].evidence = ["zz"])],
    ["2 or more hints", (b) => (b.activities[0].hints = [b.activities[0].hints[0]])],
    ["2 or more cause", (b) => (b.activities[1].pairs = b.activities[1].pairs.slice(0, 1))],
    ["3 or more items", (b) => (b.activities[2].items = b.activities[2].items.slice(0, 2))],
    ["item ids must be unique", (b) => (b.activities[2].items[1].id = b.activities[2].items[0].id)],
    ["unknown kind", (b) => (b.activities[0].kind = "quiz")],
    [
      "belongs on a page",
      (b) => b.activities.push({ ...clone(b.pages[2].interactions[0]), id: "moved-vocab" }),
    ],
    ["ids must be unique", (b) => (b.activities[1].id = b.activities[0].id)],
  ];
  for (const [needle, mutate] of cases) {
    const b = clone(base);
    mutate(b);
    const errs = M.validateExploreBook(b, opts);
    assert.ok(
      errs.some((e) => e.includes(needle)),
      `"${needle}" not reported: ${errs.join(" | ")}`,
    );
  }
  const shadow = clone(exploreBookById("shadow-moves"));
  shadow.activities[1].model = "magnets";
  assert.ok(M.validateExploreBook(shadow, opts).some((e) => e.includes('model must be "shadow"')));
});

test("checkOrder, moveItem and shuffleIds", () => {
  assert.deepEqual(M.checkOrder(["a", "b", "c"], ["a", "b", "c"]), {
    solved: true,
    inPlace: 3,
    total: 3,
    firstWrong: -1,
  });
  assert.equal(M.checkOrder(["a", "b", "c"], ["b", "a", "c"]).inPlace, 1);
  assert.throws(() => M.checkOrder(["a"], ["a", "b"]));
  assert.deepEqual(M.moveItem(["a", "b", "c"], "c", -1), ["a", "c", "b"]);
  assert.deepEqual(M.moveItem(["a", "b", "c"], "a", -1), ["a", "b", "c"]);
  for (let seed = 0; seed < 300; seed++) {
    const ids = ["a", "b", "c", "d"];
    const s = M.shuffleIds(ids, seed);
    assert.deepEqual([...s].sort(), ids);
    assert.notDeepEqual(s, ids, `seed ${seed} returned the solved order`);
  }
});

test("checkLinks and checkEvidence", () => {
  const pairs = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(M.checkLinks(pairs, { a: "a", b: "b", c: "c" }), {
    solved: true,
    right: 3,
    linked: 3,
    total: 3,
  });
  assert.equal(M.checkLinks(pairs, { a: "b", b: "a", c: "c" }).right, 1);
  assert.equal(M.checkLinks(pairs, {}).linked, 0);
  const why = exploreBookById("extra-chair").activities[0];
  assert.equal(M.checkEvidence(why, "c4"), true);
  assert.equal(M.checkEvidence(why, "c5"), false);
});

test("hint ladder climbs, stays on the last hint and never names an answer", () => {
  for (const b of EXPLORE_BOOKS)
    for (const it of b.activities) {
      assert.equal(M.hintFor(it, 0), null);
      assert.equal(M.hintFor(it, 1), it.hints[0]);
      assert.equal(M.hintFor(it, 99), it.hints.at(-1));
      const answers = [
        ...(it.items || []).map((x) => x.text.en),
        ...(it.pairs || []).map((p) => `${p.cause.en} ${p.effect.en}`),
        ...(it.evidence || []).map((id) => b.pages.find((p) => p.id === id).text.en),
      ];
      for (const h of it.hints)
        for (const a of answers) assert.ok(!h.en.includes(a), `${b.id} ${it.id} hint gives "${a}"`);
    }
});

test("checkFrame describes what is there", () => {
  assert.equal(M.checkFrame("").code, "empty");
  assert.equal(M.checkFrame("Ana moved it.").code, "short");
  assert.equal(
    M.checkFrame("Ana moved her bag off the chair today.", { min: 5 }).code,
    "no-reason",
  );
  assert.equal(
    M.checkFrame("Ana moved her bag because she is kind to people.", {
      textWords: ["chair", "open"],
    }).code,
    "no-text-word",
  );
  assert.equal(
    M.checkFrame("Ana moved her bag because the chairs were full.", { textWords: ["chairs"] }).code,
    "ok",
  );
  assert.equal(
    M.checkFrame("Ana quitó su bolsa porque las sillas estaban ocupadas.", {
      textWords: ["sillas"],
    }).code,
    "ok",
  );
  assert.equal(
    M.checkFrame("The classroom has a long table and a new student.", { reason: false, min: 6 })
      .code,
    "ok",
  );
});

test("shadow model: similar triangles put the shadow opposite the light", () => {
  const { LAMP_H, CUP_H, CUP_X } = M.SHADOW;
  for (let lx = 0; lx <= 100; lx++) {
    const s = M.shadowFor(lx);
    // independent recomputation: the line from (lx, LAMP_H) through (CUP_X, CUP_H) meets y = 0 at x
    const slope = (CUP_H - LAMP_H) / (CUP_X - lx || 1e-9);
    const x = CUP_X === lx ? CUP_X : lx - LAMP_H / slope;
    assert.ok(Math.abs(s.tip - x) < 0.06, `lx ${lx}: ${s.tip} vs ${x}`);
    if (s.side === "left") assert.ok(lx > CUP_X);
    if (s.side === "right") assert.ok(lx < CUP_X);
  }
  assert.equal(M.shadowFor(50).side, "under");
  assert.ok(M.shadowFor(0).length > M.shadowFor(30).length, "lower angle, longer shadow");
  const lab = exploreBookById("shadow-moves").activities.find((a) => a.kind === "concept");
  for (const q of lab.questions)
    assert.equal(M.checkShadow(q.light, M.shadowFor(q.light).side), true);
  assert.equal(M.checkShadow(12, "left"), false);
});

test("Book Studio routes /book-studio/explore and links it from the shelf", () => {
  const view = fs.readFileSync(new URL("src/views/book-studio.js", LAB), "utf8");
  assert.match(view, /sub === "explore"/);
  assert.match(view, /book-studio\/explore"/);
  assert.ok(
    view.indexOf('sub === "explore") {') < view.indexOf("db.available()"),
    "explore opens without IndexedDB",
  );
});
