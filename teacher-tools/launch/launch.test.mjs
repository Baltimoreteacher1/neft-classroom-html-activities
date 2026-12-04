import assert from "node:assert/strict";
import {
  filterLessons,
  MAX_RECENTS,
  normalizeState,
  presentUrl,
  pushRecent,
  safeLink,
  safeResources,
  titleFromLink,
  toggleFavorite,
} from "./launch-model.js";

const BASE = "https://thelanguagepage.com/teacher-tools/launch/";

// links
assert.deepEqual(safeLink("/practice/", BASE), { ok: true, url: "/practice/", abs: "https://thelanguagepage.com/practice/", external: false });
assert.equal(safeLink("https://thelanguagepage.com/tools/?a=1#x", BASE).url, "/tools/?a=1#x", "same-site address becomes a path");
const ext = safeLink("https://example.org/a b".replace(" ", "%20"), BASE);
assert.equal(ext.external, true);
assert.equal(safeLink("example.org/page", BASE).url, "https://example.org/page", "a bare domain gets https");
for (const bad of ["", "   ", "javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<b>", "file:///etc/passwd", "//evil.test/x", "not a link", "hello", "/a b", "vbscript:x", "http://", "/x\u0000"]) {
  assert.equal(safeLink(bad, BASE).ok, false, `rejects ${JSON.stringify(bad)}`);
}
assert.match(safeLink("hello", BASE).reason, /https:\/\//);
assert.equal(presentUrl("/lessons/1-1/"), "/lessons/1-1/?present=1");
assert.equal(presentUrl("/a?x=1"), "/a?x=1&present=1");
assert.equal(titleFromLink("/practice/grades-2-3/reading/how-seeds-travel/"), "how seeds travel");
assert.equal(titleFromLink("https://example.org/"), "example.org");

// state
const st = normalizeState({ favs: [{ url: "/a/", title: "A" }, { url: "javascript:x" }, { url: "/a/" }, { url: "/b/" }], recents: "junk" }, BASE);
assert.deepEqual(st.favs.map((f) => [f.url, f.title]), [["/a/", "A"], ["/b/", "b"]], "bad and duplicate entries dropped, missing title derived");
assert.deepEqual(st.recents, []);
let recents = [];
for (let i = 0; i < 14; i++) recents = pushRecent(recents, { url: `/p${i}/`, title: `P${i}` }, i);
assert.equal(recents.length, MAX_RECENTS);
assert.equal(recents[0].url, "/p13/");
recents = pushRecent(recents, { url: "/p10/", title: "P10" }, 99);
assert.deepEqual(recents.slice(0, 2).map((r) => r.url), ["/p10/", "/p13/"], "reopening moves it to the front without a duplicate");
assert.equal(new Set(recents.map((r) => r.url)).size, recents.length);
let favs = toggleFavorite([], { url: "/a/", title: "A" });
assert.equal(favs.length, 1);
assert.equal(toggleFavorite(favs, { url: "/a/", title: "A" }).length, 0);

// lesson search
const lessons = [
  { id: "1-1", unit: 1, title: "Reading for details", standard: "RL.1", objective: "find evidence" },
  { id: "2-1", unit: 2, title: "Sentence frames", standard: "W.2", objective: "use reading evidence" },
  { id: "2-2", unit: 2, title: "Speaking together", standard: "SL.1", objective: "" },
];
assert.deepEqual(filterLessons(lessons, { unit: "2" }).map((l) => l.id), ["2-1", "2-2"]);
assert.deepEqual(filterLessons(lessons, { query: "reading evidence" }).map((l) => l.id), ["1-1", "2-1"], "every word must match");
assert.deepEqual(filterLessons(lessons, { query: "reading" }).map((l) => l.id), ["1-1", "2-1"], "title match ranks first");
assert.deepEqual(filterLessons(lessons, { query: "zzz" }), []);
assert.equal(filterLessons(lessons).length, 3);
assert.deepEqual(safeResources({ student: "/lessons/1-1/", notes: "javascript:x", odd: 4, pdf: "https://example.org/a.pdf" }, BASE), { student: "/lessons/1-1/", pdf: "https://example.org/a.pdf" });

console.log("launch model: all checks passed");
