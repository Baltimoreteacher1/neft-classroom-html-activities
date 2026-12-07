import assert from "node:assert/strict";
import { test } from "node:test";
import { jsonImageRefs, PRIVACY_EXCLUDE, parseImgs, resolveSrc } from "./inventory.mjs";

test("parseImgs separates missing, empty and present alt, and notices linked images with no text", () => {
  const html = `<a href="/x"><img src="/a.png"></a>
    <a href="/y"><img src="/b.png" alt="">Read more</a>
    <figure><img src="c.png" alt="A chart"><figcaption>c</figcaption></figure>
    <img src="d.png" alt="" aria-hidden="true" class="bg-sparkle">`;
  const [a, b, c, d] = parseImgs(html);
  assert.equal(a.alt, null);
  assert.ok(a.inControl && !a.controlHasText);
  assert.equal(b.alt, "");
  assert.ok(b.inControl && b.controlHasText);
  assert.equal(c.alt, "A chart");
  assert.ok(c.figure);
  assert.ok(d.ariaHidden);
  assert.equal(d.cls, "bg-sparkle");
});

test("parseImgs flags script-built src as templated", () => {
  assert.ok(parseImgs('<img src="${w.img}" alt="">')[0].isTemplate);
});

test("resolveSrc handles absolute, relative, query strings, svg, data and external", () => {
  const tracked = new Set(["assets/a.png", "lessons/1-1/pic.jpg"]);
  assert.deepEqual(resolveSrc("lessons/1-1/index.html", "/assets/a.png?v=3", tracked), {
    kind: "file",
    path: "assets/a.png",
  });
  assert.deepEqual(resolveSrc("lessons/1-1/index.html", "pic.jpg", tracked), {
    kind: "file",
    path: "lessons/1-1/pic.jpg",
  });
  assert.equal(resolveSrc("a.html", "gone.png", tracked).kind, "missing");
  assert.equal(resolveSrc("a.html", "x.svg", tracked).kind, "not-raster");
  assert.equal(resolveSrc("a.html", "data:image/png;base64,AA", tracked).kind, "data");
  assert.equal(resolveSrc("a.html", "https://x.example/a.png", tracked).kind, "external");
});

test("jsonImageRefs pairs an image key with its sibling alt and finds ancestor-relative paths", () => {
  const tracked = new Set([
    "lessons/2-7/reveal-assets/launch-problem.png",
    "blood/art/botr/s1.webp",
  ]);
  const refs = jsonImageRefs(
    "lessons/2-7/config.json",
    {
      launch: {
        problemImage: "/lessons/2-7/reveal-assets/launch-problem.png",
        problemImageAlt: "An order form.",
      },
    },
    tracked,
  );
  assert.equal(refs.length, 1);
  assert.equal(refs[0].alt, "An order form.");
  assert.equal(refs[0].path, "lessons/2-7/reveal-assets/launch-problem.png");
  const rel = jsonImageRefs(
    "blood/art/scene-prompts.json",
    [{ image: "art/botr/s1.webp" }],
    tracked,
  );
  assert.equal(rel[0].path, "blood/art/botr/s1.webp");
  assert.equal(rel[0].alt, null);
});

test("privacy pattern matches the credits tooling's exclusion list", () => {
  for (const p of [
    "a/roster/x.png",
    "student-work/y.png",
    "grades.png",
    "x/submissions/z.png",
    "private/a.png",
    "backup/b.png",
    "export/c.png",
  ])
    assert.ok(PRIVACY_EXCLUDE.test(p), p);
  assert.equal(PRIVACY_EXCLUDE.test("lessons/1-1/reveal-assets/notice-wonder.jpg"), false);
});
