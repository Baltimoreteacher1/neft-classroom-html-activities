// Live Class Mode and the Presenter Toolkit, the rules without a browser: the Live item, the room, the front door
// (functions/api/live) and the toolkit's small tools. The real sockets are tools/lp/live/worker-check.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  cleanLiveItem,
  cleanLiveItems,
  itemFromActivity,
  LIVE_GAMES,
  LIVE_KINDS,
  LIVE_LIMITS,
} from "../access-practice-lab/src/live-class/items.js";
import {
  addPoint,
  freeCorner,
  newBoard,
  parseNames,
  pickName,
  undo,
} from "../access-practice-lab/src/presenter/state.js";
import { dispatchLive } from "../functions/api/live/[[path]].js";
import * as R from "../workers/live-room/room.js";
import { blockedText, blockedWord } from "../workers/live-room/words.js";

const ITEMS = [
  {
    id: "c",
    kind: "choice",
    prompt: "Where?",
    script: "S3CRET",
    options: [
      { id: "a", text: "Here" },
      { id: "b", text: "There" },
    ],
    answer: "b",
    why: "S3CRET why",
    notes: { a: "S3CRET note" },
  },
  {
    id: "m",
    kind: "multi",
    prompt: "Which two?",
    options: [
      { id: "a", text: "1" },
      { id: "b", text: "2" },
      { id: "c", text: "3" },
    ],
    answer: ["a", "c"],
  },
  {
    id: "e",
    kind: "evidence",
    prompt: "Prove it.",
    sentences: [
      { id: "s1", text: "One." },
      { id: "s2", text: "Two." },
    ],
    answer: ["s2"],
  },
  { id: "t", kind: "text", prompt: "Why?" },
  { id: "s", kind: "speak", prompt: "Tell us." },
];
function room(more = {}) {
  const made = R.makeRoom({
    code: "ABC234",
    hostHash: "h",
    items: ITEMS,
    now: 1000,
    names: "choice",
    ...more,
  });
  assert.ok(made.ok);
  let n = 0;
  const add = (name) => {
    const r = R.join(made.room, { name, sessionHash: `s${++n}`, now: 1000 });
    assert.ok(r.ok, r.error);
    return r.person?.id ?? r.id;
  };
  return { room: made.room, add };
}

test("a Live item keeps only known fields and refuses what a room cannot ask", () => {
  assert.equal(cleanLiveItems(ITEMS).length, 5);
  assert.deepEqual([...new Set(cleanLiveItems(ITEMS).map((i) => i.kind))], [...LIVE_KINDS]);
  assert.equal(cleanLiveItem({ ...ITEMS[0], answer: "z" }), null, "a key that is not an option");
  assert.equal(cleanLiveItem({ ...ITEMS[0], options: [ITEMS[0].options[0]] }), null, "one option");
  assert.equal(cleanLiveItem({ ...ITEMS[0], href: "https://evil.example/" }).href, "");
  assert.equal(
    cleanLiveItem({ ...ITEMS[0], picture: { src: "https://evil.example/x.svg", alt: "x" } })
      .picture,
    undefined,
  );
  assert.equal("extra" in cleanLiveItem({ ...ITEMS[0], extra: 1 }), false);
  assert.equal(cleanLiveItems(Array(40).fill(ITEMS[3])).length, LIVE_LIMITS.items);
});

// The page's own loaders, reading the lab's files from disk.
const LAB = new URL("../access-practice-lab/", import.meta.url);
globalThis.location ??= {
  href: "http://localhost/",
  origin: "http://localhost",
  search: "",
  pathname: "/",
  hostname: "localhost",
};
globalThis.fetch = async (url) =>
  new Response(
    fs.readFileSync(
      new URL(
        String(url)
          .replace(/^.*access-practice-lab\//, "")
          .split("?")[0],
        LAB,
      ),
    ),
  );
const sources = await import("../access-practice-lab/src/live-class/sources.js");
const index = JSON.parse(fs.readFileSync(new URL("content/index.json", LAB), "utf8"));

test("the lab's own activities and games become questions with a key that exists", async () => {
  let asked = 0;
  for (const [band, b] of Object.entries(index.bands))
    for (const domain of ["Reading", "Listening", "Writing", "Speaking"])
      for (const level of Object.keys(b.domains[domain]?.levels || {}))
        for (const item of await sources.itemsOfRoom(band, domain, level)) {
          asked++;
          assert.deepEqual(cleanLiveItem(item), item, `${item.id} is already clean`);
        }
  assert.ok(asked > 150, `only ${asked} activities can be asked`);
  for (const id of Object.keys(LIVE_GAMES))
    for (const band of ["3-5", "6-8"])
      assert.ok((await sources.itemsOfGame(id, band)).length > 4, `${id} ${band}`);
});

test("a question the class found hard leads to more practice of the same skill", async () => {
  const [item] = await sources.itemsOfRoom("3-5", "Reading", "B");
  const [next] = await sources.nextPractice([{ id: item.id, percent: 20 }], [item]);
  assert.equal(next.skill, item.skill);
  assert.match(next.href, /^\/access-practice-lab\//);
  assert.deepEqual(await sources.nextPractice([{ id: item.id, percent: 90 }], [item]), []);
});

test("nothing that gives the answer away reaches a student before the reveal", () => {
  const { room: r, add } = room();
  const ana = add("Ana Star");
  assert.ok(R.open(r, 0).ok);
  const before = JSON.stringify(R.studentView(r, ana));
  assert.ok(!before.includes("S3CRET") && !before.includes('"answer"'), before);
  assert.equal(R.hostView(r).counts, undefined);
  assert.ok(R.submit(r, ana, { itemId: "c", value: ["a"], now: 2 }).ok);
  assert.ok(R.reveal(r).ok);
  const after = R.studentView(r, ana);
  assert.equal(after.right, false);
  assert.equal(after.note, "S3CRET note");
  assert.deepEqual(
    R.submit(r, ana, { itemId: "c", value: ["b"], now: 3 }).ok,
    false,
    "closed after the reveal",
  );
});

test("the presenter never sees a result beside a name", () => {
  const { room: r, add } = room();
  const ana = add("Ana Star");
  add("Ben Sun");
  R.open(r, 0);
  R.submit(r, ana, { itemId: "c", value: ["b"], now: 2 });
  R.reveal(r);
  const view = R.hostView(r);
  assert.deepEqual(view.counts.b, 1);
  for (const p of view.people)
    assert.deepEqual(
      Object.keys(p).filter((k) => !["id", "name", "team", "on"].includes(k)),
      [],
    );
  assert.ok(!JSON.stringify(R.summary(r)).includes("Ana"));
});

test("the room judges each kind", () => {
  const [c, m, e, t] = cleanLiveItems(ITEMS);
  assert.equal(R.judge(c, ["b"]), true);
  assert.equal(R.judge(m, ["c", "a"]), true);
  assert.equal(R.judge(m, ["a", "b"]), false);
  assert.equal(R.judge(e, ["s2"]), true);
  assert.notEqual(R.judge(t, "hello"), false, "a written answer is never wrong");
});

test("teams are off unless the teacher asks, and a point is the share of the team", () => {
  const { room: r, add } = room();
  assert.deepEqual(R.hostView(r).teams, []);
  const ids = ["Ana", "Ben", "Cam"].map(add);
  assert.ok(R.setTeams(r, 2).ok);
  R.open(r, 0);
  R.submit(r, ids[0], { itemId: "c", value: ["b"], now: 2 });
  R.submit(r, ids[2], { itemId: "c", value: ["a"], now: 2 });
  R.reveal(r);
  const totals = Object.fromEntries(R.hostView(r).teams.map((x) => [x.id, x.total]));
  assert.equal(totals.circle, 50);
  assert.ok(Object.values(totals).every((n) => n >= 0));
});

test("names: assigned names are unique, and a typed one follows the class rules", () => {
  const { room: r } = room({ names: "assigned" });
  const names = new Set();
  for (let i = 0; i < R.ROOM.people; i++) {
    assert.ok(R.join(r, { sessionHash: `x${i}`, now: 1 }).ok);
  }
  for (const p of R.hostView(r).people) names.add(p.name);
  assert.equal(names.size, R.ROOM.people);
  assert.equal(R.join(r, { sessionHash: "late", now: 1 }).error, "full");
  const typed = room().room;
  assert.ok(R.join(typed, { name: "Ana", sessionHash: "1", now: 1 }).ok);
  for (const name of ["ana", "a@b.co", "", "x"])
    assert.equal(R.join(typed, { name, sessionHash: "2", now: 1 }).ok, false, name);
});

test("the word list blocks the word and not the words that contain it", () => {
  assert.ok(blockedWord("shit") && blockedText("oh SHIT no"));
  for (const word of ["class", "passage", "glass", "assess", "Scunthorpe", "grape"])
    assert.equal(blockedWord(word), false, word);
});

// ── functions/api/live ──
const call = (path, { method = "GET", headers = {}, body, env = {} } = {}) =>
  dispatchLive({
    request: new Request(`https://thelanguagepage.com/api/live/${path}`, { method, headers, body }),
    env,
    params: { path: path.split("?")[0].split("/") },
  });

test("the front door is shut unless the Live Class flag is on for the request", async () => {
  // student_content_egress is on in production (owner decision 2026-12-16); live_class is not, except for pilot-live.
  const status = await (await call("status")).json();
  assert.deepEqual([status.open, status.teacher, status.reason], [false, false, "flag-off"]);
  const pilot = await (await call("status?demo=pilot-live")).json();
  assert.equal(
    pilot.reason,
    "no-room-service",
    "a pilot link passes both switches and stops at the missing binding",
  );
  const origin = { Origin: "https://thelanguagepage.com", "Content-Type": "application/json" };
  assert.equal(
    (
      await call("rooms", {
        method: "POST",
        headers: origin,
        body: JSON.stringify({ items: ITEMS }),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call("rooms", {
        method: "POST",
        headers: { ...origin, Origin: "https://evil.example" },
        body: "{}",
      })
    ).status,
    403,
  );
  assert.equal((await call("rooms", { method: "POST", headers: origin, body: "no" })).status, 400);
  assert.equal((await call("rooms/ABC234/socket")).status, 426);
  const ws = { Upgrade: "websocket" };
  assert.equal(
    (await call("rooms/ABC234/socket", { headers: { ...ws, Origin: "https://evil.example" } }))
      .status,
    403,
  );
  assert.equal(
    (
      await call("rooms/ABC234/socket", {
        headers: { ...ws, Origin: "https://thelanguagepage.com" },
      })
    ).status,
    503,
    "no room Worker is bound",
  );
  assert.equal((await call("nothing")).status, 404);
});

test("the Worker is private: reached by the service binding only", () => {
  const pages = fs.readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
  assert.match(pages, /\[\[services\]\]\s*\nbinding = "LIVE_ROOM"\s*\nservice = "tlp-live-room"/);
  const worker = fs.readFileSync(
    new URL("../workers/live-room/wrangler.jsonc", import.meta.url),
    "utf8",
  );
  assert.match(worker, /"name": "tlp-live-room"/);
  assert.match(worker, /"workers_dev": false/);
  assert.doesNotMatch(worker, /"routes?":/);
});

// ── presenter toolkit ──
test("the name picker calls everyone once before it repeats", () => {
  const names = parseNames("Ana, Ben\nana\n  Cam  ");
  assert.deepEqual(names, ["Ana", "Ben", "Cam"]);
  let called = [];
  const order = [];
  for (let i = 0; i < 9; i++) {
    const r = pickName(names, called, () => (i * 0.37) % 1);
    called = r.called;
    order.push(r.name);
  }
  for (let i = 0; i < 9; i += 3) assert.equal(new Set(order.slice(i, i + 3)).size, 3);
  order.forEach((n, i) => assert.notEqual(n, order[i - 1]));
  assert.deepEqual(pickName([], []), { name: "", called: [] });
});

test("team points only go up, and a mistaken tap can be taken back", () => {
  let b = newBoard(3);
  assert.deepEqual(undo(b), b);
  b = addPoint(addPoint(addPoint(b, "circle"), "square"), "star");
  assert.deepEqual(b.totals, { circle: 1, triangle: 0, square: 1 });
  assert.deepEqual(undo(b).totals, { circle: 1, triangle: 0, square: 0 });
});

test("the toolkit leaves a corner that holds a main button", () => {
  const view = { width: 400, height: 800, top: 0 };
  const size = { width: 48, height: 48 };
  const button = { left: 300, right: 400, top: 740, bottom: 800 };
  assert.equal(freeCorner("end-bottom", size, view, []), "end-bottom");
  assert.equal(freeCorner("end-bottom", size, view, [button]), "start-bottom");
  assert.equal(
    freeCorner("end-bottom", size, view, [{ left: 0, right: 400, top: 740, bottom: 800 }]),
    "start-top",
  );
});

test("a full room frees closed tabs, keeps removed names taken and ignores unsafe ids", () => {
  const { room: r, add } = room();
  for (let i = 0; i < R.ROOM.people; i++) add(`Kid${i}`);
  for (const p of Object.values(r.people)) p.on = i0(p);
  function i0(p) {
    return p.id === "p1"; // everyone but one student closed their tab and never answered
  }
  assert.ok(
    R.join(r, { name: "Newcomer", sessionHash: "new", now: 2000 }).ok,
    "a ghost seat is reused",
  );
  const gone = Object.values(r.people).find((p) => p.on === false && !p.removed);
  assert.ok(R.remove(r, gone.id).ok);
  assert.equal(
    R.join(r, { name: gone.name, sessionHash: "again", now: 3000 }).error,
    "alias-taken",
  );
  assert.equal(R.remove(r, "__proto__").error, "no-person");
  assert.equal(R.hideAnswer(r, "__proto__").error, "no-answer");
  assert.equal(Object.prototype.removed, undefined);
  assert.equal(Object.prototype.hidden, undefined);
});
