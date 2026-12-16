// Interview the artist: a question gets an answer about what was asked, built only from the painting's own data.
import assert from "node:assert/strict";
import test from "node:test";
import { BANDS_CONTENT } from "../access-practice-lab/src/art-museum/content.js";
import { HOTSPOTS } from "../access-practice-lab/src/art-museum/hotspots.js";
import {
  addKind,
  analyzeQuestion,
  artistAnswer,
  colorsOf,
} from "../access-practice-lab/src/art-museum/interview-model.js";

const ARTWORKS = Object.entries(BANDS_CONTENT).flatMap(([band, c]) =>
  c.rooms.flatMap((r) => r.artworks.map((art) => ({ band, art }))),
);
const ask = (band, art, text) => {
  const q = analyzeQuestion(text, art);
  return { q, ans: artistAnswer(band, art, q) };
};

test("every painting: title, detail location, unknown facts and contractions get relevant answers", () => {
  assert.ok(ARTWORKS.length >= 16);
  for (const { band, art } of ARTWORKS) {
    const title = ask(band, art, "What's the title?");
    assert.equal(title.ans.kind, "title", art.id);
    assert.ok(title.ans.en.includes(art.title.en), `${art.id} title answer names the painting`);

    const [, , word] = HOTSPOTS[art.id][0];
    const where = ask(band, art, `Where is the ${word}?`);
    assert.equal(where.q.word, word, art.id);
    assert.equal(where.ans.kind, "detail", art.id);
    assert.match(where.ans.en, /look (in the middle|at the|on the)/, `${art.id} says where`);

    for (const text of ["How old are you?", "Where do you live?", "When did you paint it?"]) {
      const { ans } = ask(band, art, text);
      assert.equal(ans.kind, null, `${art.id}: "${text}" is not on the museum card`);
      assert.match(ans.en, /pretend artist/);
      assert.ok(ans.es.length > 10);
    }
  }
});

test("an unanswerable question never counts toward finishing the interview", () => {
  const { band, art } = ARTWORKS[0];
  const { ans } = ask(band, art, "How old are you?");
  const res = addKind([], ans.kind);
  assert.equal(res.fresh, false);
  assert.deepEqual(res.kinds, []);
});

test("colour questions answer yes or no from the painting's own colours", () => {
  const found = ARTWORKS.find(({ art }) => colorsOf(art).length >= 2);
  const { band, art } = found;
  const [have] = colorsOf(art);
  const yes = ask(band, art, `Did you use ${have}?`).ans;
  assert.match(yes.en, new RegExp(`^Yes, I used ${have}`));
  const none = [
    "red",
    "orange",
    "yellow",
    "green",
    "blue",
    "purple",
    "pink",
    "brown",
    "black",
    "white",
    "gray",
    "gold",
  ].find((c) => !colorsOf(art).includes(c));
  assert.match(ask(band, art, `Did you use ${none}?`).ans.en, new RegExp(`do not see ${none}`));
  assert.equal(ask(band, art, "What colors did you use?").ans.kind, "colors");
});

test("who, feelings and making questions reach their own answer", () => {
  const { band, art } = ARTWORKS[0];
  assert.equal(ask(band, art, "Who made this?").ans.kind, "about");
  assert.equal(ask(band, art, "Do you like it?").ans.kind, "feeling");
  assert.equal(ask(band, art, "How did you make it?").ans.kind, "style");
  assert.equal(ask(band, art, "Where's the title?").ans.kind, "title");
  assert.equal(analyzeQuestion("Who's the artist?", art).form, "ok");
});
