// B3: lesson outlines follow the teacher. Outlines only: ids, enums and short words.
import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanLessonOutline,
  MAX_LESSON_BYTES,
  MAX_LESSONS,
  MAX_STEPS,
} from "../../../functions/_lib/workspace/sync-lesson.js";
import { DAY, subscribed, world } from "./world.mjs";

const lesson = (extra = {}) => ({
  id: "lesson-ratios-1",
  steps: [
    { kind: "read", origin: "source", support: "pictures", order: 0 },
    { kind: "model", origin: "teacher", support: "frames", order: 1 },
  ],
  ratio: { look: "paint", base: [2, 3] },
  vocabulary: ["ratio", "equivalent ratio", "per"],
  sources: [
    { kind: "strategy", ref: "sentence-sort" },
    { kind: "page", ref: "/strategies/lesson/" },
  ],
  ...extra,
});
const open = (extra) => world({ WORKSPACE_ENTITLEMENTS: "0", ...extra });
const save = (w, who, l, baseRevision = 0) =>
  w.call("sync/lesson", { who, body: { lesson: l, baseRevision } });

test("a lesson outline saves, reads back, exports and is removed", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const first = await save(w, who, lesson());
  assert.equal(first.status, 200);
  const { data } = await w.call("sync", { who });
  assert.deepEqual(data.lessons[0].lesson, lesson());
  assert.equal((await w.call("me", { who })).data.sync.lessons, 1);
  assert.equal((await w.call("sync/export", { who })).data.lessons.length, 1);
  const gone = { id: "lesson-ratios-1", kind: "lesson", baseRevision: first.data.revision };
  assert.equal((await w.call("sync/remove", { who, body: gone })).status, 200);
  assert.deepEqual((await w.call("sync", { who })).data.lessons, []);
});

test("notes, class lists, answers, titles, text and person-shaped words are refused whole", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const refused = [
    lesson({ notes: "Call home" }),
    lesson({ title: "Ratios" }),
    lesson({ answers: ["6:9"] }),
    lesson({ roster: ["A.R."] }),
    lesson({
      steps: [{ kind: "read", origin: "source", support: "pictures", order: 0, text: "Read this" }],
    }),
    lesson({
      steps: [{ kind: "read", origin: "source", support: "pictures", order: 0, answer: "6" }],
    }),
    lesson({ steps: [{ kind: "dance", origin: "source", support: "pictures", order: 0 }] }),
    lesson({ vocabulary: ["Maria Lopez"] }),
    lesson({ vocabulary: ["Student: Kai Brown"] }),
    lesson({ vocabulary: ["kai@example.com"] }),
    lesson({ vocabulary: ["555-123-4567"] }),
    lesson({ vocabulary: ["a sentence that is far too long to be a vocabulary word at all"] }),
    lesson({ vocabulary: [42] }),
    lesson({ sources: [{ kind: "page", ref: "https://elsewhere.test/" }] }),
    lesson({ sources: [{ kind: "page", ref: "//elsewhere.test/x" }] }),
    lesson({ sources: [{ kind: "file", ref: "doc" }] }),
    lesson({ ratio: { look: "paint", base: [0, 3] } }),
    lesson({ ratio: { look: "paint", base: [2, 3], answer: 6 } }),
    lesson({ id: "../x" }),
  ];
  for (const l of refused) {
    assert.equal(cleanLessonOutline(l), null, JSON.stringify(l).slice(0, 80));
    assert.equal((await save(w, who, l)).status, 400);
  }
  // A body with an extra key beside the lesson is refused too.
  const extra = await w.call("sync/lesson", {
    who,
    body: { lesson: lesson(), baseRevision: 0, note: "x" },
  });
  assert.equal(extra.status, 400);
  assert.deepEqual((await w.call("sync", { who })).data.lessons, []);
});

test("size caps: steps, words, sources and bytes", () => {
  const step = (order) => ({ kind: "read", origin: "source", support: "pictures", order });
  assert.ok(
    cleanLessonOutline(lesson({ steps: Array.from({ length: MAX_STEPS }, (_, i) => step(i)) })),
  );
  assert.equal(
    cleanLessonOutline(
      lesson({ steps: Array.from({ length: MAX_STEPS + 1 }, (_, i) => step(i % MAX_STEPS)) }),
    ),
    null,
  );
  assert.equal(
    cleanLessonOutline(lesson({ vocabulary: Array.from({ length: 25 }, () => "ratio") })),
    null,
  );
  // The largest legal outline still fits the byte cap.
  const big = lesson({
    id: "x".repeat(80),
    steps: Array.from({ length: MAX_STEPS }, (_, i) => ({
      kind: "explain",
      origin: "template",
      support: "independent",
      order: i,
    })),
    vocabulary: Array.from({ length: 24 }, () => "a".repeat(40)),
    sources: Array.from({ length: 12 }, () => ({ kind: "strategy", ref: "r".repeat(80) })),
  });
  const out = cleanLessonOutline(big);
  assert.ok(
    out === null || new TextEncoder().encode(JSON.stringify(out)).length <= MAX_LESSON_BYTES,
  );
});

test("the number of saved lessons is capped", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const all = await Promise.all(
    Array.from({ length: MAX_LESSONS + 5 }, (_, i) => save(w, who, lesson({ id: `l-${i}` }))),
  );
  assert.equal(all.filter((r) => r.status === 200).length, MAX_LESSONS);
});

test("one teacher never sees, changes or deletes another's lessons", async () => {
  const w = await open();
  const a = await w.person("teacher", 1);
  const b = await w.person("teacher", 2);
  const mine = await save(w, a, lesson());
  assert.deepEqual((await w.call("sync", { who: b })).data.lessons, []);
  // B saving the same id makes B's own copy; A's is untouched.
  assert.equal((await save(w, b, lesson({ vocabulary: ["rate"] }))).status, 200);
  const gone = { id: "lesson-ratios-1", kind: "lesson", baseRevision: mine.data.revision };
  await w.call("sync/remove", { who: b, body: gone });
  assert.deepEqual((await w.call("sync", { who: a })).data.lessons[0].lesson, lesson());
});

test("newer on another device: a conflict with the current copy, then last write wins", async () => {
  const w = await open();
  const who = await w.person("teacher");
  const first = await save(w, who, lesson());
  w.advance(1000);
  const laptop = await save(w, who, lesson({ vocabulary: ["rate"] }), first.data.revision);
  assert.equal(laptop.status, 200);
  // The phone still holds the first revision.
  const phone = await save(w, who, lesson({ vocabulary: ["unit rate"] }), first.data.revision);
  assert.equal(phone.status, 409);
  assert.equal(phone.data.error, "conflict");
  assert.deepEqual(phone.data.current.vocabulary, ["rate"]);
  // The teacher chooses to keep the phone's copy: saving over the revision it was shown wins.
  const keep = await save(w, who, lesson({ vocabulary: ["unit rate"] }), phone.data.revision);
  assert.equal(keep.status, 200);
  assert.ok(keep.data.revision > laptop.data.revision);
  assert.deepEqual((await w.call("sync", { who })).data.lessons[0].lesson.vocabulary, [
    "unit rate",
  ]);
});

test("after a subscription ends: saving stops; reading, export and delete go on", async () => {
  const w = await world();
  const { teacher: who, customer } = await subscribed(w);
  assert.equal((await save(w, who, lesson())).status, 200);
  w.advance(DAY);
  w.provider.change(customer, { status: "canceled" });
  await w.deliver(w.event("customer.subscription.deleted", { customer }));
  const refused = await save(w, who, lesson({ id: "another" }));
  assert.deepEqual([refused.status, refused.data.error], [403, "not-included"]);
  assert.equal((await w.call("sync", { who })).data.lessons.length, 1);
  assert.equal((await w.call("sync/export", { who })).data.lessons.length, 1);
  assert.equal((await w.call("sync/clear", { who, body: { confirm: true } })).status, 200);
  assert.deepEqual((await w.call("sync/export", { who })).data.lessons, []);
});

test("review fixes: vocabulary is the curated glossary only; page refs are plain paths", async () => {
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["tools/lp/workspace/build-vocab-allowlist.mjs", "--check"]);
  for (const word of ["maria lopez", "kai", "reads below grade level", "Ms Rivera", "iep"])
    assert.equal(cleanLessonOutline(lesson({ vocabulary: [word] })), null, word);
  assert.deepEqual(cleanLessonOutline(lesson({ vocabulary: ["Unit Rate", "razón"] })).vocabulary, [
    "unit rate",
    "razón",
  ]);
  for (const ref of ["/strategies/lesson/?n=Maria%20Lopez", "/strategies/#kai", "/a&b=c", "/A/B"])
    assert.equal(cleanLessonOutline(lesson({ sources: [{ kind: "page", ref }] })), null, ref);
});
