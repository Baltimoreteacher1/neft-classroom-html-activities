// Book Maker (/book-studio/make): the guided ideas for each grade group and the layout that turns a student's choices
// into ordinary Book Studio pages. Browser journey: walk /book-studio/make?grades=K|3-5|6-8 (see BOOK-STUDIO.md).
import assert from "node:assert/strict";
import test from "node:test";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const I = await import(new URL("src/book/maker-ideas.js", LAB));
const Lay = await import(new URL("src/book/maker-layout.js", LAB));
const M = await import(new URL("src/book/model.js", LAB));
const { ART } = await import(new URL("src/book/art.js", LAB));
const KEYS = new Set(ART.map((a) => a.key));

test("every site band maps to a grade group with its own ideas", () => {
  assert.equal(I.groupForBand("K"), "little");
  assert.equal(I.groupForBand("1"), "little");
  assert.equal(I.groupForBand("2-3"), "little");
  assert.equal(I.groupForBand("3-5"), "middle");
  assert.equal(I.groupForBand("6-8"), "upper");
  const ids = (g) => I.IDEAS[g].map((i) => i.id).join();
  assert.notEqual(ids("little"), ids("middle"));
  assert.notEqual(ids("middle"), ids("upper"));
});

test("ideas are complete, bilingual and use only art that exists", () => {
  for (const [group, list] of Object.entries(I.IDEAS)) {
    assert.ok(list.length >= 4, group);
    assert.ok(
      list.some((i) => i.id === "own"),
      `${group} has "My own idea"`,
    );
    for (const idea of list) {
      const where = `${group}/${idea.id}`;
      for (const pair of [idea.title, idea.blurb, ...idea.titles])
        assert.ok(pair.en && pair.es, where);
      assert.ok(KEYS.has(idea.cover.bg), `${where} cover bg`);
      for (const k of idea.cover.who) assert.ok(KEYS.has(k), `${where} cover ${k}`);
      const want = { little: 4, middle: 5, upper: 6 }[group];
      assert.equal(idea.pages.length, want, `${where} page count`);
      for (const p of idea.pages) {
        assert.ok(p.ask.en && p.ask.es, `${where} ask`);
        assert.ok(p.starters.length >= 1, `${where} starters`);
        for (const s of p.starters) assert.ok(s.en && s.es, `${where} starter`);
        for (const w of p.words) assert.ok(w.en && w.es, `${where} word`);
        assert.ok(KEYS.has(p.scene.bg), `${where} bg ${p.scene.bg}`);
        for (const k of p.scene.who) assert.ok(KEYS.has(k), `${where} who ${k}`);
        if (p.scene.thing) assert.ok(KEYS.has(p.scene.thing), `${where} thing ${p.scene.thing}`);
      }
    }
  }
  for (const list of Object.values(I.PICKER)) for (const k of list) assert.ok(KEYS.has(k), k);
});

test("the maker builds an ordinary book: cover + one page per step, ids kept, words and voice on the page", () => {
  const idea = I.IDEAS.middle[0];
  const s = {
    group: "middle",
    ideaId: idea.id,
    title: "The Lost Map",
    author: "Ana",
    coverId: M.newId("p"),
    cover: idea.cover,
    pages: idea.pages.map((p, i) => ({
      id: M.newId("p"),
      ...p.scene,
      text: i === 0 ? "Once upon a time there was a girl." : "",
      narration: i === 1 ? "mabc123" : "",
    })),
  };
  const book = Lay.bookFromMaker(s);
  assert.equal(book.pages.length, idea.pages.length + 1);
  assert.equal(book.pages[0].id, s.coverId);
  assert.ok(book.pages[0].elements.some((e) => e.role === "title" && /Lost Map/.test(e.html)));
  assert.ok(book.pages[0].elements.some((e) => /by Ana/.test(e.html || "")));
  assert.equal(book.pages[1].id, s.pages[0].id);
  assert.match(
    M.plainText(book.pages[1].elements.find((e) => e.type === "text").html),
    /Once upon a time/,
  );
  assert.equal(book.pages[2].narration, "mabc123");
  assert.equal(book.pages[1].bgArt, idea.pages[0].scene.bg);
  assert.ok(
    book.pages[1].elements.every((e) => e.type !== "art" || e.alt),
    "every picture has alt text",
  );
  // Survives the same normalization every import and load uses.
  assert.equal(M.normalizeBook(JSON.parse(JSON.stringify(book))).pages.length, book.pages.length);
  // Rebuilding on top of the stored book keeps its id.
  assert.equal(Lay.bookFromMaker(s, book).id, book.id);
});

test("text always fits: long pages get smaller type or the side layout, never below the minimum", () => {
  const long = "word ".repeat(140).trim();
  const page = Lay.storyPage(
    { id: "p1234", bg: "bg-park", who: ["char-leo"], thing: "", text: long },
    "upper",
  );
  const t = page.elements.find((e) => e.type === "text");
  assert.equal(t.x, 50, "side layout for a long page");
  assert.ok(t.style.size >= 1.8);
  const short = Lay.storyPage(
    { id: "p1234", bg: "bg-park", who: ["char-leo"], thing: "", text: "I like to play." },
    "little",
  );
  const st = short.elements.find((e) => e.type === "text");
  assert.equal(st.style.size, I.GROUPS.little.textSize, "K–2 keeps big type");
  assert.ok(Lay.fitSize(long, 92, 30, 3.4) < Lay.fitSize("Hi.", 92, 30, 3.4));
  assert.equal(Lay.wordCount("I like to play, ¿y tú?"), 6);
});
