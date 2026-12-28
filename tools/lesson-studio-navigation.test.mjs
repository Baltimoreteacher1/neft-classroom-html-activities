import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  availableResources,
  normalizeStudioState,
  phaseCounts,
  safeResourcePath,
  sessionIncludes,
  studioUrl,
} from "../assets/curriculum-studio/studio-navigation.mjs";

const catalog = JSON.parse(
  readFileSync(new URL("../data/lesson-resource-catalog.json", import.meta.url)),
);
const lessons = catalog.lessons;
const params = (s) => new URLSearchParams(s);

test("shared lesson and valid URL state take precedence over saved context", () => {
  assert.deepEqual(
    normalizeStudioState(lessons, params("lesson=3-2&phase=practice&session=2"), {
      lessonId: "1-1",
      session: "1",
      phase: "teach",
    }),
    { lessonId: "3-2", phase: "practice", session: "2" },
  );
  assert.deepEqual(normalizeStudioState(lessons, params("lesson=1-1&phase=bad&session=2")), {
    lessonId: "1-1",
    phase: "all",
    session: "all",
  });
  assert.equal(normalizeStudioState([], params("")), null);
});

test("session filtering retains shared resources and all sessions exposes the inventory", () => {
  const lesson = lessons.find((l) => l.id === "3-2");
  const first = availableResources(lesson, "1");
  const second = availableResources(lesson, "2");
  assert.ok(first.some((r) => r.key === "lesson"));
  assert.ok(!first.some((r) => r.key === "worksheet2"));
  assert.ok(second.some((r) => r.key === "worksheet2"));
  assert.ok(second.some((r) => r.key === "handout"));
  assert.equal(
    availableResources(lesson).length,
    lesson.resources.length +
      (lesson.variants || [])
        .filter((v) => v.kind === "partTwo")
        .reduce((n, v) => n + v.resources.length, 0),
  );
  assert.ok(second.some((r) => r.href === "/lessons/3-2-part2/" && r.phase === "teach"));
  assert.equal(
    Object.values(phaseCounts(lesson, "all")).reduce((a, b) => a + b, 0),
    availableResources(lesson).length,
  );
  assert.equal(sessionIncludes({ session: "bad" }, "1"), false);
});

test("unsafe and missing destinations never become links", () => {
  for (const path of [
    "//evil.example",
    "/\\evil",
    "javascript:alert(1)",
    "https://evil.example",
    "/a\nb",
    "/a/../teacher-tools/",
    "/%2e%2e/teacher-tools/",
    "/%5cevil",
  ]) {
    assert.equal(safeResourcePath(path), null);
  }
  assert.equal(safeResourcePath("/lessons/3-2/#reflect"), "/lessons/3-2/#reflect");
  assert.deepEqual(availableResources({ resources: [{ href: "/x", exists: false }] }), []);
});

test("URL retains unrelated query parameters and round trips", () => {
  const state = { lessonId: "3-2", phase: "assess", session: "2" };
  const url = studioUrl("https://example.org/curriculum/lesson-materials/?ref=hub", state);
  assert.equal(url.searchParams.get("ref"), "hub");
  assert.deepEqual(normalizeStudioState(lessons, url.searchParams), state);
});
