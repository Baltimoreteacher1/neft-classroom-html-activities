// Panel View (graphic-novels/_shared/gn-cinema.js): how pages become shots, where lettering goes, and that the
// hand-made tables (boards, speakers) and the HD packs still match the books.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import { BOARDS } from "../graphic-novels/_shared/gn-boards.js";
import {
  cutShots,
  placeBalloon,
  readPack,
  SPEAKERS,
  seatSigns,
  shotForPage,
  tailFor,
  toSpeech,
  voiceFor,
} from "../graphic-novels/_shared/gn-cinema.js";
import { artBooks } from "./inject-gn-art.mjs";
import { NOVEL_DIR } from "./lib/gn-layer.mjs";

// ---- every book, cut the way the browser cuts it: nothing a page says may be missing from the shots
const known = new Set();
const frames = {};
for (const b of artBooks()) {
  const html = readFileSync(b.file, "utf8");
  const slug = basename(b.file, ".html");
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    virtualConsole: new VirtualConsole(),
    url: "http://localhost/graphic-novels/axiom-city/book.html",
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    },
  });
  const { document } = dom.window;
  const pages = JSON.parse(dom.window.eval("JSON.stringify(PAGES)"));
  const art = JSON.parse(dom.window.eval("JSON.stringify(GN_ART)"));
  frames[slug] = art.f;
  known.add(slug);
  const parse = (h) => {
    const root = document.createElement("div");
    root.innerHTML = h;
    return root;
  };
  const shots = cutShots(pages, parse);
  assert.equal(shots.at(-1).type, "end", `${slug}: ends on the end card`);
  assert.deepEqual(
    shots.filter((s) => s.type === "gate").map((s) => s.gate),
    pages.filter((p) => p.gate).map((p) => p.gate),
    `${slug}: every gate has one shot, in order`,
  );
  const drawn = pages.reduce((n, p) => n + parse(p.html).querySelectorAll(".gn-panel").length, 0);
  const shown =
    shots.filter((s) => s.type === "panel").length +
    shots.filter((s) => s.type === "gate" && s.panel).length;
  assert.equal(shown, drawn, `${slug}: every panel is a shot`);
  for (const [i, s] of shots.entries())
    if (i) assert.ok(s.page >= shots[i - 1].page, `${slug}: shots follow the pages`);
  assert.equal(shots[shotForPage(shots, 0)].page, 0);
  assert.equal(shotForPage(shots, 999), shots.length - 1);
  dom.window.close();

  // the HD pack was made from this atlas and holds these frames
  const file = join(NOVEL_DIR, "art/hd", `${slug}.bin`);
  assert.ok(existsSync(file), `${slug}: no HD pack; run tools/gn-art-hd.py upscale, then pack`);
  const buf = readFileSync(file);
  assert.ok(buf.length < 25e6, `${slug}: HD pack is over the host's 25 MB file limit`);
  const bytes = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
  const pack = readPack(bytes, art.src.split("?v=")[1]);
  assert.ok(pack, `${slug}: HD pack was made from another atlas; run tools/gn-art-hd.py`);
  assert.deepEqual([...pack.keys()].sort(), Object.keys(art.f).sort(), `${slug}: HD frames`);
  for (const [id, { bytes: im }] of pack)
    assert.equal(
      Buffer.from(im.subarray(4, 12)).toString(),
      "ftypavif",
      `${slug}/${id}: not an AVIF`,
    );
  assert.equal(readPack(bytes, "another"), null, "a pack for another atlas is refused");
  assert.equal(
    readPack(bytes.slice(0, buf.length - 50), art.src.split("?v=")[1]),
    null,
    "a cut-off pack is refused",
  );
}
assert.ok(known.size > 60, "expected the whole collection");

// ---- the tables name real books and frames, and boards lie on the panel
for (const [book, boards] of Object.entries(BOARDS)) {
  assert.ok(known.has(book), `gn-boards: no book ${book}`);
  for (const [id, e] of Object.entries(boards)) {
    assert.ok(frames[book][id], `gn-boards: ${book} has no frame ${id}`);
    assert.ok(e.all || e.near || e.at, `gn-boards: ${book}/${id} says nothing`);
    for (const [l, t, w, h, light] of [...(e.all ? [e.all] : []), ...(e.near || [])]) {
      assert.ok(
        l >= 0 && t >= 0 && w > 4 && h > 4 && l + w <= 100 && t + h <= 100,
        `gn-boards: ${book}/${id} leaves the panel`,
      );
      assert.ok(light === 0 || light === 1, `gn-boards: ${book}/${id} is neither light nor dark`);
    }
  }
}
for (const [key, who] of Object.entries(SPEAKERS)) {
  const [book, id] = key.split("/");
  assert.ok(frames[book]?.[id], `SPEAKERS: no frame ${key}`);
  // null: the speaker is not in the picture, so the balloon has no tail
  for (const [x, y] of Object.values(who).filter(Boolean))
    assert.ok(x > 0 && x < 100 && y > 0 && y < 100, key);
}

// ---- signs find their board, or none
assert.deepEqual(seatSigns(undefined, [[1, 1]]), [-1]);
assert.deepEqual(seatSigns({ at: [[1, 1]] }, [[1, 1]]), [-1]);
assert.deepEqual(
  seatSigns({ all: [0, 0, 9, 9, 1] }, [
    [90, 90],
    [1, 1],
  ]),
  [0, 0],
);
assert.deepEqual(
  seatSigns(
    {
      near: [
        [0, 0, 10, 10, 1],
        [50, 50, 10, 10, 1],
      ],
    },
    [
      [55, 48],
      [5, 5],
      [90, 10],
    ],
  ),
  [1, 0, -1],
);

// ---- balloons stay put when they can, move off a face, and give up when nothing is clean
const panel = { w: 1000, h: 500, faces: [], taken: [] };
const box = { x: 40, y: 40, w: 300, h: 90 };
assert.deepEqual(placeBalloon(box, panel), box);
const face = { x: 60, y: 30, w: 120, h: 120 };
const moved = placeBalloon(box, { ...panel, faces: [face] });
assert.ok(moved.x >= face.x + face.w || moved.y >= face.y + face.h, "off the face");
assert.equal(
  placeBalloon(
    { ...box, w: 900, h: 450 },
    { ...panel, faces: [{ x: 300, y: 150, w: 300, h: 250 }] },
  ),
  null,
);
const tail = tailFor(box, { x: 200, y: 400 });
assert.ok(
  tail.tip.y > box.y + box.h && tail.a.y <= box.y + box.h,
  "the tail leaves the balloon's own edge",
);
assert.ok(
  tailFor({ ...box, y: 380 }, { x: 200, y: 100 }).tip.y < 380,
  "and points up from the foot",
);

// ---- read aloud says the maths, and keeps its place in the printed text
const say = (t) => toSpeech(t).say;
assert.equal(say("3 × 4 = 12"), "3 times 4 equals 12");
assert.equal(say("Down to −8 tonight"), "Down to negative 8 tonight");
assert.equal(say("9 − 4"), "9 minus 4");
assert.equal(say("mix 2:3 now"), "mix 2 to 3 now");
const { map } = toSpeech("a −8 b");
assert.deepEqual(map[2], { at: "a negative 8 ".length, from: 5, to: 6 });
assert.deepEqual(voiceFor("Maya"), voiceFor("MAYA "));

console.log(
  `gn-cinema: ${known.size} books, ${Object.values(frames).reduce((n, f) => n + Object.keys(f).length, 0)} HD panels OK`,
);
