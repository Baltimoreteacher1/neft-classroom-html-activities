// Which family lesson pages may open straight on a problem, and that the generated pages agree with that rule.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  opensOnProblem,
  PILOT_LESSONS,
  withProblemStart,
} from "../curriculum/family-connections/shared/try-first.js";
import { lessonPath, listLessonDirs } from "./lib/curriculum-source.mjs";

const ROOT = new URL("../", import.meta.url);
const pages = listLessonDirs().filter((id) => existsSync(lessonPath(id, "homework.html")));
const html = (id) => readFileSync(lessonPath(id, "homework.html"), "utf8");
const TAG = /<script src="\/assets\/homework\/(homework-try-[0-9a-f]{10}\.bundle\.js)" defer>/;

test("the pilot list matches the Math at the table lessons", () => {
  const onDisk = readdirSync(new URL("assets/family-table/lessons/", ROOT))
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -5));
  assert.deepEqual([...PILOT_LESSONS].sort(), onDisk.sort());
});

test("Units 1 and 10 and the pilot lessons are held", () => {
  for (const id of ["1-1", "1-1-part2", "10-2", ...PILOT_LESSONS])
    assert.equal(opensOnProblem(id), false, id);
  for (const id of ["2-1", "6-6", "6-10-part2", "9-1"]) assert.equal(opensOnProblem(id), true, id);
  assert.equal(withProblemStart("/a/?lang=es"), "/a/?lang=es&start=problem");
  assert.equal(withProblemStart("/a/"), "/a/?start=problem");
});

test("a page carries the script exactly when the hub may send a family straight to a problem", () => {
  let tagged = 0;
  for (const id of pages) {
    const tag = html(id).match(TAG);
    assert.equal(Boolean(tag), opensOnProblem(id), `${id}: page and hub disagree`);
    if (!tag) continue;
    tagged += 1;
    assert.ok(existsSync(new URL(`assets/homework/${tag[1]}`, ROOT)), `${id}: ${tag[1]} missing`);
    assert.match(html(id), /class="problem-section/, `${id}: no problem to open on`);
  }
  assert.ok(tagged > 100, `only ${tagged} pages were compared`);
});
