#!/usr/bin/env node
// Live Class Mode over the wire, on real workerd (harness.mjs): who may open a room, what each socket is told, and that
// nothing is left after the end. Run by hand before a ship: node tools/lp/live/worker-check.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { CLASS, startLive } from "./harness.mjs";

const items = [
  {
    id: "q1",
    kind: "choice",
    prompt: "Where is the book?",
    script: "SECRET-SCRIPT the book is on the shelf.",
    options: [
      { id: "a", text: "On the desk" },
      { id: "b", text: "On the shelf" },
    ],
    answer: "b",
    why: "SECRET-WHY",
    notes: { a: "SECRET-NOTE" },
    domain: "Listening",
    level: "A",
    band: "3-5",
    skill: "Place words",
    href: "/access-practice-lab/Listening/A/q1",
  },
  {
    id: "q2",
    kind: "speak",
    prompt: "Tell about your morning.",
    domain: "Speaking",
    level: "A",
    band: "3-5",
    skill: "Tell",
    href: "",
  },
];
const live = await startLive();
const { origin, cookie } = live;
const post = (body, headers = {}) =>
  fetch(`${origin}/api/live/rooms`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ demo: "pilot-live", items, ...body }),
  });
const google = { Cookie: `__Host-tlp-connect=${cookie}` };
let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed++;
  console.log(`ok   ${what}`);
};
function socket(code, hello, headers = { Origin: origin }) {
  const ws = new WebSocket(`${origin.replace("http", "ws")}/api/live/rooms/${code}/socket`, {
    headers,
  });
  ws.binaryType = "arraybuffer";
  const got = [];
  const waiters = [];
  let closed = null;
  const push = (m) => {
    got.push(m);
    for (const w of [...waiters]) w();
  };
  ws.addEventListener("open", () => hello && ws.send(JSON.stringify(hello)));
  ws.addEventListener("message", (e) =>
    push(typeof e.data === "string" ? JSON.parse(e.data) : { t: "bytes", n: e.data.byteLength }),
  );
  ws.addEventListener("close", (e) => {
    closed = e.code;
    push({ t: "closed", code: e.code });
  });
  ws.addEventListener("error", () => {});
  return {
    ws,
    got,
    send: (m) => ws.send(m instanceof Uint8Array ? m : JSON.stringify(m)),
    closed: () => closed,
    until: (test, what) =>
      new Promise((resolve, reject) => {
        const look = () => {
          const hit = got.findLast(test);
          if (!hit) return;
          clearTimeout(timer);
          waiters.splice(waiters.indexOf(look), 1);
          resolve(hit);
        };
        const timer = setTimeout(
          () => reject(new Error(`no message: ${what}; got ${JSON.stringify(got.slice(-3))}`)),
          8000,
        );
        waiters.push(look);
        look();
      }),
  };
}

try {
  // ── who may open a room ──
  ok(
    (await (await fetch(`${origin}/api/live/status?demo=pilot-live`)).json()).open === true,
    "the room service is open with the switch on and a pilot code",
  );
  ok(
    (await (await fetch(`${origin}/api/live/status`)).json()).reason === "flag-off",
    "without a pilot code it is closed",
  );
  ok(
    (await (await fetch(`${origin}/api/live/status`, { headers: google })).json()).teacher === true,
    "a signed-in teacher is recognized",
  );
  ok((await post({})).status === 401, "a visitor who is not a teacher cannot open a room");
  ok(
    (await post({}, { ...google, Origin: "https://evil.example" })).status === 403,
    "another site cannot open a room",
  );
  ok(
    (await post({ demo: "" }, google)).status === 403,
    "a teacher without the flag cannot open a room",
  );
  ok(
    (await post({ items: [{ kind: "choice" }] }, google)).status === 400,
    "a room needs a question it can ask",
  );
  ok(
    (await post({ classCode: CLASS.code }, { "x-class-teacher": "WRONGPAS" })).status === 401,
    "a wrong class passcode is refused",
  );
  const byClass = await post({ classCode: CLASS.code }, { "x-class-teacher": CLASS.passcode });
  if (byClass.status !== 200)
    console.log(byClass.status, await byClass.text(), live.log().slice(-1500));
  ok(byClass.status === 200, "a class passcode opens a room");

  const opened = await post({ names: "choice" }, google);
  const room = await opened.json();
  ok(
    /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(room.code) &&
      /^[0-9a-f]{48}$/.test(room.hostToken),
    "a signed-in teacher gets a code and a host token",
  );

  // ── sockets ──
  const evil = socket(room.code, null, { Origin: "https://evil.example" });
  await evil.until((m) => m.t === "closed", "evil closed");
  ok(true, "a socket from another site is refused");
  const ghost = socket("ZZZZZZ", null);
  await ghost.until((m) => m.t === "closed", "ghost closed");
  ok(true, "a code with no room is refused");
  const thief = socket(room.code, { t: "host", token: "0".repeat(48) });
  ok(
    (await thief.until((m) => m.t === "closed", "thief")).code === 4403,
    "a wrong host token is refused",
  );

  const host = socket(room.code, { t: "host", token: room.hostToken });
  ok(
    (await host.until((m) => m.t === "setup", "setup")).items[0].answer === "b",
    "the host gets the questions with their answers",
  );
  const maya = socket(room.code, { t: "join" });
  await maya.until((m) => m.t === "need-name", "need-name");
  maya.send({ t: "join", name: "someone@example.com" });
  ok(
    (await maya.until((m) => m.t === "join-error", "alias")).error === "alias-contact",
    "a nickname that is an email is refused",
  );
  maya.send({ t: "join", name: "Star Maya" });
  const seat = await maya.until((m) => m.t === "joined", "joined");
  const leo = socket(room.code, { t: "join", name: "Leo" });
  await leo.until((m) => m.t === "joined", "leo");
  await host.until((m) => m.people?.length === 2, "two people");
  ok(true, "two students are in the room");

  host.send({ t: "open", index: 0 });
  await maya.until((m) => m.item?.id === "q1", "q1");
  maya.send({ t: "answer", item: "q1", value: ["b"] });
  leo.send({ t: "answer", item: "q1", value: ["a"] });
  leo.send({ t: "reveal" });
  const before = await host.until((m) => m.answered === 2, "two answers");
  ok(
    before.phase === "question" && before.counts === undefined,
    "the host sees how many answered, not what, until the reveal",
  );
  const early = JSON.stringify([...maya.got, ...leo.got]);
  ok(
    !early.includes("SECRET") && !early.includes('"answer":'),
    "no student socket carries the key, the reason or the script before the reveal",
  );
  maya.ws.close();
  await host.until((m) => m.people?.find((p) => p.name === "Star Maya")?.on === false, "maya away");
  const back = socket(room.code, { t: "join", session: seat.session });
  const same = await back.until((m) => m.item && m.mine, "same seat");
  ok(
    same.name === "Star Maya" && same.mine[0] === "b",
    "a student who comes back keeps the name and the answer",
  );
  host.send({ t: "reveal" });
  const shown = await host.until((m) => m.phase === "revealed", "revealed");
  ok(
    shown.counts.a === 1 && shown.counts.b === 1 && !JSON.stringify(shown).includes("right"),
    "the host gets class counts and nobody's result",
  );
  const result = await leo.until((m) => m.phase === "revealed", "leo result");
  ok(
    result.right === false && result.note === "SECRET-NOTE" && result.answer[0] === "b",
    "after the reveal a student gets the answer and why",
  );

  // ── voices ──
  host.send({ t: "open", index: 1 });
  await leo.until((m) => m.item?.id === "q2", "q2");
  const clip = new Uint8Array(50_000).fill(7);
  leo.send({ t: "clip", item: "q2", type: "audio/webm;codecs=opus", seconds: 5 });
  leo.send(clip);
  await host.until((m) => m.clips?.length === 1, "one clip");
  host.send({ t: "clip-get", id: "p2" });
  await host.until((m) => m.t === "clip-gone", "not yet");
  ok(!host.got.some((m) => m.t === "bytes"), "a voice cannot be played before the reveal");
  back.send({ t: "clip", item: "q2", type: "audio/webm", seconds: 5 });
  back.send(new Uint8Array(600 * 1024 + 1));
  ok(
    (await back.until((m) => m.t === "answer-error", "big")).error === "clip-too-big",
    "a clip over 600 KB is refused",
  );
  host.send({ t: "reveal" });
  await host.until((m) => m.phase === "revealed" && m.index === 1, "reveal 2");
  host.send({ t: "clip-get", id: "p2" });
  ok(
    (await host.until((m) => m.t === "bytes", "bytes")).n === clip.length,
    "the host can play a voice after the reveal",
  );
  const onDisk = () =>
    fs
      .readdirSync(live.state, { recursive: true, withFileTypes: true })
      .filter(
        (f) =>
          f.isFile() &&
          /\.sqlite/.test(f.name) &&
          !f.parentPath.includes(`${path.sep}site${path.sep}`),
      )
      .map((f) => fs.readFileSync(path.join(f.parentPath, f.name)));
  await new Promise((r) => setTimeout(r, 1800));
  ok(
    onDisk().some((b) => b.includes("Star Maya")) &&
      !onDisk().some((b) => b.includes(Buffer.alloc(2000, 7))),
    "the room is saved for a restart, without the voice",
  );

  // ── limits ──
  const loud = socket(room.code, { t: "join", name: "Loud" });
  await loud.until((m) => m.t === "joined", "loud");
  for (let i = 0; i < 60; i++) loud.ws.readyState === 1 && loud.send({ t: "ping" });
  ok(
    (await loud.until((m) => m.t === "closed", "too fast")).code === 4429,
    "a socket that floods the room is closed",
  );
  host.send({ t: "remove", id: "p2" });
  ok(
    (await leo.until((m) => m.t === "closed", "removed")).code === 4410,
    "the teacher can remove a student",
  );

  // ── the end ──
  host.send({ t: "end" });
  const ended = await host.until((m) => m.t === "ended", "ended");
  ok(
    ended.summary.rows[0].answered === 1 && !JSON.stringify(ended.summary).includes("Maya"),
    "the summary has totals and no names",
  );
  await back.until((m) => m.t === "ended", "student ended");
  const late = socket(room.code, { t: "join", session: seat.session });
  await late.until((m) => m.t === "closed", "late");
  ok(!late.got.some((m) => m.t === "joined"), "the code is dead after the end");
  ok(
    !/Maya|Leo|SECRET-(?:SCRIPT|WHY|NOTE)|[0-9a-f]{48}/.test(live.log()),
    "no name, answer or token is in the log",
  );
  console.log(`worker-check: ${passed} checks passed on workerd`);
} finally {
  live.stop();
}

const shut = await startLive({ egress: false });
try {
  const r = await fetch(`${shut.origin}/api/live/rooms`, {
    method: "POST",
    headers: {
      Origin: shut.origin,
      "Content-Type": "application/json",
      Cookie: `__Host-tlp-connect=${shut.cookie}`,
    },
    body: JSON.stringify({ demo: "pilot-live", items }),
  });
  ok(
    r.status === 403 && (await r.json()).error === "egress-off",
    "with the student content switch off, as it is today, no room opens for anyone",
  );
} finally {
  shut.stop();
}
