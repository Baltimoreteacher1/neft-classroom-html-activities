import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assignmentNote,
  bandOfWida,
  cleanPayload,
  decodePlaylist,
  duplicateInLibrary,
  encodePlaylist,
  filterCatalog,
  groupStudents,
  levelHint,
  moveItem,
  normalizeDraft,
  payloadOf,
  playlistToCsv,
  readLibrary,
  removeFromLibrary,
  resolveHref,
  saveToLibrary,
  STARTER,
  timeText,
} from "./playlist-core.js";

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(here, "catalog.json"), "utf8"));
const byId = new Map(catalog.items.map((i) => [i.id, i]));

// catalog invariants
assert.ok(catalog.items.length >= 40, "catalog has language items");
assert.equal(byId.size, catalog.items.length, "ids are unique");
for (const id of STARTER.items) assert.ok(byId.has(id), `starter item exists: ${id}`);
for (const it of catalog.items) {
  assert.ok(!/reveal|\b6\.(NOS|RP|AT|GR|DS)\b/i.test(JSON.stringify(it)), `no Grade 6 math content: ${it.id}`);
  assert.ok(it.href.startsWith("/") && ["lp", "edu"].includes(it.site), `href/site: ${it.id}`);
  assert.ok(!/^(moved|redirecting)/i.test(it.title), `no redirect stub titles: ${it.id}`);
}
assert.ok(!catalog.items.some((i) => i.topic === "Math" && i.grade === "6-8"), "no Grade 6-8 math practice sets");

// link encoding
const payload = { v: 1, title: "Lunes: ¿Qué tal? 你好", note: "n", date: "2026-12-07", items: ["a", "b"] };
assert.deepEqual(decodePlaylist(encodePlaylist(payload)), cleanPayload(payload));
assert.equal(decodePlaylist("not-a-link!!"), null);
assert.equal(decodePlaylist(encodePlaylist({ items: "x" })), null);
const oldLink = encodePlaylist({ v: 1, title: "Old", note: "", date: "", items: ["lesson-1-1"] });
assert.deepEqual(decodePlaylist(oldLink).items, ["lesson-1-1"], "links from earlier versions still decode");
assert.equal(cleanPayload({ items: [], g: "9" }).g, undefined);
assert.equal(cleanPayload({ items: [], mode: "choice", pick: "3" }).pick, 3);

// filters
const all = catalog.items;
assert.ok(filterCatalog(all, { skills: ["reading"] }).every((i) => i.skill === "reading"));
assert.ok(filterCatalog(all, { grades: ["4-5"], skills: ["writing"] }).length >= 3);
assert.ok(filterCatalog(all, { time: "short" }).every((i) => i.minutes <= 10));
assert.ok(filterCatalog(all, { query: "bridge" }).some((i) => i.id.includes("4-5-reading")));
assert.equal(filterCatalog(all, { query: "zzzzqq" }).length, 0);
assert.equal(filterCatalog(all, {}).length, all.length);

// draft normalisation drops unknown ids and says how many
const { draft, dropped } = normalizeDraft({ title: "T", items: ["lp-grades-4-5-reading-1", "lesson-1-1", "lp-grades-4-5-reading-1"] }, (id) => byId.has(id));
assert.deepEqual(draft.items, ["lp-grades-4-5-reading-1"]);
assert.equal(dropped, 2);
assert.equal(normalizeDraft(null, () => true).draft.mode, "order");

// reorder
assert.deepEqual(moveItem([1, 2, 3], 0, 1), [2, 1, 3]);
assert.deepEqual(moveItem([1, 2, 3], 2, -1), [1, 3, 2]);
const same = [1, 2, 3];
assert.equal(moveItem(same, 0, -1), same, "no move at the edge");

// time and links
const starter = STARTER.items.map((id) => byId.get(id));
assert.match(timeText(starter), /^\d+ min$/);
assert.match(timeText([{ minutes: 0 }]), /^about /);
assert.equal(resolveHref({ site: "lp", href: "/x/" }, "eduwonderlab.com"), "https://thelanguagepage.com/x/");
assert.equal(resolveHref({ site: "lp", href: "/x/" }, "thelanguagepage.com"), "/x/");
assert.equal(resolveHref({ site: "edu", href: "/y/" }, "www.thelanguagepage.com"), "https://eduwonderlab.com/y/");
assert.equal(resolveHref({ site: "edu", href: "/y/" }, "eduwonderlab.com"), "/y/");

// roster-aware note
assert.equal(bandOfWida(0), "");
assert.equal(bandOfWida(2), "1-2");
assert.equal(bandOfWida(6), "5");
const g = groupStudents([{ name: "Ana", wida: 1 }, { name: "Ben", wida: 4 }, { name: "Cy", wida: 0 }, { name: "Di", wida: 2 }]);
assert.deepEqual(g.groups.map((x) => x.names), [["Ana", "Di"], ["Ben"]]);
assert.deepEqual(g.unplaced, ["Cy"]);
assert.ok(levelHint(starter[0], "1-2").includes("1-2"));
assert.equal(levelHint({ levels: false, skill: "reading" }, "1-2"), "");
const note = assignmentNote({ draft: { ...draft, title: "Mon", date: "", note: "" }, items: starter, ...g, linkFor: (b) => `L${b}` });
assert.match(note, /WIDA 1-2: Ana, Di\nLink: L1-2/);
assert.match(note, /Everyone else: Cy\nLink: L$/m);
assert.equal(payloadOf({ ...draft, mode: "choice", pick: 2 }, "3-4").g, "3-4");

// csv escaping
const csv = playlistToCsv([{ title: 'Say "hi", now', kind: "Practice set", site: "lp", href: "/p/", minutes: 10 }], "thelanguagepage.com");
assert.match(csv, /"Say ""hi"", now"/);

// library
let lib = readLibrary(null);
const first = saveToLibrary(lib, { ...draft, title: "One" }, 1);
lib = first.library;
assert.equal(lib.lists.length, 1);
const again = saveToLibrary(lib, { ...draft, id: first.id, title: "One v2" }, 2);
assert.equal(again.library.lists.length, 1, "saving an existing id updates it");
assert.equal(again.library.lists[0].draft.title, "One v2");
const dup = duplicateInLibrary(again.library, first.id, 3);
assert.equal(dup.library.lists.length, 2);
assert.ok(dup.library.lists[0].draft.title.endsWith("(copy)"));
assert.notEqual(dup.id, first.id);
assert.equal(removeFromLibrary(dup.library, first.id).lists.length, 1);
assert.equal(readLibrary({ lists: [{ id: "x" }, null] }).lists.length, 0);

console.log("playlist-builder tests passed");
