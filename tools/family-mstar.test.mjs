import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { hasWorksheet, itemPriority } from "../assets/family-studio/mstar.mjs";
import { itemProblems, lessonMstarItems } from "../scripts/lib/mstar-items.mjs";
import { lessonPath, listLessonDirs, loadLessonConfig } from "./lib/curriculum-source.mjs";

test("MSTAR practice prefers standalone challenges over references to unseen material", () => {
  const apply = itemPriority("apply", "Find the area.");
  assert.ok(itemPriority("deeper", "Find the area.") < apply);
  assert.ok(itemPriority("deeper", "Use the diagram below.") > apply);
  assert.ok(itemPriority("unknown", "Find the area.") > apply);
});

test("every homework page supports a bilingual rehearsal and links only to its own student worksheet", () => {
  const ids = listLessonDirs().filter((id) => existsSync(lessonPath(id, "homework.html")));
  assert.ok(ids.length >= 169);
  for (const id of ids) {
    assert.equal(hasWorksheet(id), existsSync(lessonPath(id, "mstar-worksheet.html")), id);
    if (hasWorksheet(id)) {
      const item = lessonMstarItems(loadLessonConfig(id))?.find((q) => q.type === "ebsr");
      assert.ok(item, id);
      assert.equal(itemProblems(item, id), null);
      assert.ok(item.partA.explanation && item.partB.explanation, id);
    }
    const html = readFileSync(lessonPath(id, "homework.html"), "utf8");
    const candidates = html
      .split('<section class="problem-section card"')
      .slice(1)
      .flatMap((block) => {
        const set = block.match(/data-set-id="([^"]+)"/)?.[1];
        const stem = block.match(/class="problem-stem".*?class="lang-en">([^<]+)/)?.[1];
        const attrs = block.match(/class="mc-options" ([^>]+)/)?.[1];
        return set && stem && attrs ? [{ attrs, priority: itemPriority(set, stem) }] : [];
      });
    const best = candidates.sort((a, b) => a.priority - b.priority)[0];
    assert.ok(best && best.priority < 10, id);
    assert.match(best.attrs, /data-explanation="[^"]+"/, id);
    assert.match(best.attrs, /data-explanation-es="[^"]+"/, id);
    assert.match(best.attrs, /data-correct="\d+"/, id);
  }
});
