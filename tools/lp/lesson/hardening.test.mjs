// Regression pins for the independent review of 2026-12-15: hostile or broken saved data, links and imports.
import assert from "node:assert/strict";
import test from "node:test";
import zlib from "node:zlib";
import { makeBudget } from "../../../lp/assets/strategies/curriculum/limits.js";
import { parseXml } from "../../../lp/assets/strategies/curriculum/xml.js";
import { approve, approved, needed } from "../../../lp/assets/strategies/lesson/edit.js";
import { teacherPaper } from "../../../lp/assets/strategies/lesson/paper.js";
import { act } from "../../../lp/assets/strategies/lesson/ratio.js";
import { cleanLesson } from "../../../lp/assets/strategies/lesson/schema.js";
import {
  createWorkspace,
  EXPORT_FORMAT,
  migrateWorkspace,
} from "../../../lp/assets/strategies/workspace-store.js";
import { sameTaste } from "./samples.mjs";

globalThis.addEventListener ??= () => {}; // lib.js is a page module; only its link coding is used here
globalThis.document ??= {
  addEventListener() {},
  documentElement: { lang: "en", dataset: {}, getAttribute: () => null },
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => null,
};
const { decodeShare, encodeShare } = await import("../../../lp/assets/lib.js");

const shim = (init = {}) => {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    m,
  };
};
const lesson = () => cleanLesson(typeof sameTaste === "function" ? sameTaste() : sameTaste);

test("broken saved records never stop the workspace from opening", () => {
  const raw = {
    schemaVersion: 1,
    plans: [{ id: "p", from: { curriculumId: "c", lessonIds: 5 } }],
    lessons: [{ id: "x", scenes: [] }, 7],
    curricula: [
      { id: "c" },
      {
        id: "d",
        units: [{ id: "u", lessons: [{ id: "l" }, { id: "m", facts: { title: { v: {} } } }] }],
      },
    ],
  };
  const w = createWorkspace(shim({ "lp:workspace": JSON.stringify(raw) }));
  assert.equal(w.state.plans.length, 1);
  assert.ok(w.state.lessons.every((l) => l.title.en && l.teacher.approvals));
  assert.ok(w.state.curricula.every((c) => Array.isArray(c.units)));
});
test("unreadable saved text is set aside before anything is written", () => {
  const s = shim({ "lp:workspace": "{oops" });
  createWorkspace(s).update((x) => {
    x.favorites.push("a");
  });
  assert.equal(s.m.get("lp:workspace:damaged"), "{oops");
});
test("an imported lesson is a draft, even when the file says it was approved", () => {
  let l = lesson();
  for (const k of needed(l)) l = approve(l, k, true);
  assert.ok(approved(l));
  const w = createWorkspace(shim());
  const p = w.previewImport(
    JSON.stringify({
      format: EXPORT_FORMAT,
      version: 1,
      schemaVersion: 1,
      workspace: { ...migrateWorkspace({}), lessons: [l] },
    }),
  );
  assert.ok(p.ok, JSON.stringify(p));
  w.applyImport(p);
  assert.equal(w.state.lessons.length, 1);
  assert.equal(approved(cleanLesson(w.state.lessons[0])), false);
});
test("a step cannot lead back, so a lesson always ends", () => {
  const l = lesson();
  l.scenes.at(-1).route = { next: l.scenes[0].id, right: l.scenes.at(-1).id };
  assert.deepEqual(cleanLesson(l).scenes.at(-1).route, {});
});
test("a link that unpacks to gigabytes is refused; a real one round-trips", async () => {
  assert.deepEqual(await decodeShare(await encodeShare({ a: "é" })), { a: "é" });
  const bomb = `z${zlib.deflateRawSync(Buffer.from(`"${"a".repeat(3e7)}"`)).toString("base64url")}`;
  assert.equal(await decodeShare(bomb), null);
});
test("dividing both parts keeps the ratio when the result does not end", () => {
  assert.equal(act({ op: "divide", n: [3, 3] }, [2, 3]).same, true);
  assert.equal(act({ op: "divide", n: [3, 2] }, [2, 3]).same, false);
});
test("a long tag with no equals sign is read in linear time", () => {
  const t = Date.now();
  parseXml(`<a ${"b".repeat(400000)}>x</a>`, makeBudget());
  assert.ok(Date.now() - t < 1500);
});
test("the key prints for a lesson with no ratio model", () => {
  const l = cleanLesson({ ...lesson(), world: { kind: "none" } });
  assert.match(
    teacherPaper(l, (k) => k),
    /lxp-key/,
  );
});
