import assert from "node:assert/strict";
import test from "node:test";
import { exploreSceneHTML } from "../access-practice-lab/src/adventures/explore.js";
import { toHtml } from "../access-practice-lab/src/util.js";
import { newsroomDeskHTML } from "../access-practice-lab/src/views/newsroom-scene.js";

const I = { S: (en) => en, T: (en) => en };
test("explorable clue scene reflects collected evidence without revealing the answer", () => {
  const world = { id: "mystery-museum", guide: { name: "Ms. Ortega" } };
  const scene = {
    need: 1,
    clues: [
      {
        id: "lock",
        text: { en: "The lock is <closed>." },
        relevant: true,
        keys: ["lock"],
        why: { en: "w", es: "w" },
      },
      {
        id: "wrapper",
        text: { en: "A candy wrapper." },
        relevant: false,
        why: { en: "Visitors sit here.", es: "x" },
      },
    ],
  };
  const fresh = toHtml(exploreSceneHTML(I, world, scene, {}));
  assert.equal(
    (fresh.match(/data-adv-inspect=/g) || []).length,
    2,
    "every clue is an inspectable object",
  );
  assert.doesNotMatch(fresh, /The lock is/, "clue text appears only after inspecting");
  assert.doesNotMatch(fresh, /relevant|correct answer|Visitors sit here/);
  const kept = toHtml(
    exploreSceneHTML(I, world, scene, {
      picked: ["lock"],
      seen: ["lock"],
      lens: "lock",
      last: "lock",
    }),
  );
  assert.match(kept, /is-kept/);
  assert.match(kept, /On your board/);
  assert.match(kept, /The lock is &lt;closed&gt;\./, "lens text is escaped");
  assert.match(kept, /adv-x-thread/, "a kept clue is threaded to the evidence lamp");
});
test("newsroom desk reports actual local notes and word counts, never publication success", () => {
  const markup = toHtml(
    newsroomDeskHTML(
      I,
      {
        w5: { who: "Students", what: "Plant a garden" },
        draft: { lead: "Students planted a garden." },
        fmt: "article",
      },
      "draft",
    ),
  );
  assert.match(markup, /data-nr-desk-notes>2/);
  assert.match(markup, /data-nr-desk-words>4/);
  assert.match(markup, /Shape your report/);
  assert.match(markup, /work stays on this device/);
  assert.doesNotMatch(markup, /Published successfully|WIDA score/);
});

test("scene paintings stay within delivery budgets and remain available in the offline pack", async () => {
  const { readFileSync, statSync } = await import("node:fs");
  const worker = readFileSync(new URL("../access-practice-lab/sw.js", import.meta.url), "utf8");
  for (const scene of ["museum-gallery", "newsroom-editorial"]) {
    for (const [suffix, budget] of [
      ["", 320000],
      ["-640", 90000],
    ]) {
      const asset = `access-practice-lab/pictures/premium/${scene}${suffix}.jpg`;
      assert.ok(
        statSync(new URL(`../${asset}`, import.meta.url)).size <= budget,
        `${asset}: delivery budget`,
      );
      assert.ok(worker.includes(`/${asset}`), `${asset}: optional offline coverage`);
    }
  }
});
