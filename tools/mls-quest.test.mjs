// Math Literacy Studio Language Quest: the pure model (access-practice-lab/src/mls/quest-model.js) and the shared art
// (quest-art.js), checked against every one of the 95 skills at every support level.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bridgeSVG, compassSVG, planksLit } from "../access-practice-lab/src/mls/quest-art.js";
import * as Q from "../access-practice-lab/src/mls/quest-model.js";

const root = new URL("../access-practice-lab/content/mls/", import.meta.url);
const inv = JSON.parse(readFileSync(new URL("inventory.json", root)));
const authored = new Map();
for (let g = 0; g <= 8; g++)
  for (const s of JSON.parse(readFileSync(new URL(`skills/g${g}.json`, root))).skills)
    authored.set(s.id, s);
// the same join mergeSkill makes for the fields the quest reads
const skills = inv.skills.map((s) => ({ ...s, ...authored.get(s.id) }));

test("every skill in the inventory has authored content", () => {
  assert.equal(skills.length, 95);
  for (const s of skills) assert.ok(authored.has(s.id), s.id);
});

test("chunkSentence keeps every word, in order, and starts a tile with because", () => {
  for (const s of skills)
    for (const n of [4, 6, 8]) {
      const c = Q.chunkSentence(s.sentence.because, n);
      assert.equal(c.join(" "), s.sentence.because.trim().split(/\s+/).join(" "), `${s.id} n=${n}`);
      assert.ok(c.length >= 2 && c.length <= n, `${s.id} n=${n} -> ${c.length}`);
      if (/\sbecause\s/i.test(s.sentence.because))
        assert.ok(
          c.some((t) => /^because\b/i.test(t)),
          `${s.id}: no tile starts with because: ${JSON.stringify(c)}`,
        );
    }
});

test("buildQuest: four complete stations for all 95 skills at every support level", () => {
  for (const s of skills)
    for (const support of Q.SUPPORTS) {
      const q = Q.buildQuest(s, { support });
      const { listen, read, speak, write } = q.stations;
      assert.ok(listen.script && listen.items.length >= 1, `${s.id} listen`);
      for (const it of listen.items)
        assert.ok(it.answer >= 0 && it.answer < it.options.length, `${s.id} ${it.id}`);
      assert.ok(read.text && read.items.length >= 2, `${s.id} read`);
      for (const [i, it] of read.items.entries()) {
        assert.equal(
          it.options[it.answer],
          s.reading.questions[i].a,
          `${s.id} read ${i} answer points at its own answer`,
        );
        assert.equal(new Set(it.options).size, it.options.length, `${s.id} read options distinct`);
      }
      assert.ok(
        speak.items.length >= 2,
        `${s.id} speak has ${speak.items.length} connective items`,
      );
      for (const it of speak.items) {
        assert.equal(it.options[it.answerIndex], it.answer);
        assert.ok(it.before && it.after, `${s.id} ${it.id} blank`);
      }
      assert.ok(
        write.chunks.length >= 2 && write.order.length === write.chunks.length,
        `${s.id} write`,
      );
      assert.ok(
        write.order.some((v, i) => v !== i),
        `${s.id} tiles start out of order`,
      );
      for (const d of ["listen", "read", "speak", "write"])
        assert.match(
          q.stations[d].skill,
          /^I /,
          `${s.id} ${d} student wording: ${q.stations[d].skill}`,
        );
      if (support === "more" && s.reading.simple) assert.equal(read.text, s.reading.simple);
    }
});

test("support changes scaffolds, never the mathematics", () => {
  const s = skills.find((x) => x.id === "g6.ratios");
  const more = Q.buildQuest(s, { support: "more" });
  const ext = Q.buildQuest(s, { support: "extension" });
  assert.ok(more.stations.write.chunks.length < ext.stations.write.chunks.length);
  assert.equal(more.stations.write.sentence, ext.stations.write.sentence);
  assert.deepEqual(
    more.stations.listen.items.map((i) => i.answer),
    ext.stations.listen.items.map((i) => i.answer),
  );
  assert.equal(ext.stations.write.wordBank.length, 0);
  assert.ok(more.stations.write.wordBank.length > 0);
});

test("answers: a miss counts a try and never marks done; a hit marks done once", () => {
  const s = skills.find((x) => x.id === "g6.ratios");
  const q = Q.buildQuest(s);
  let p = Q.emptyProgress();
  const it = q.stations.listen.items[0];
  const wrong = (it.answer + 1) % it.options.length;
  let r = Q.answerItem(q, p, "listen", it.id, wrong);
  assert.equal(r.correct, false);
  assert.equal(r.progress.tries[it.id], 1);
  assert.equal(Q.stationShare(q, r.progress, "listen"), 0);
  r = Q.answerItem(q, r.progress, "listen", it.id, it.answer);
  r = Q.answerItem(q, r.progress, "listen", it.id, it.answer);
  assert.equal(r.correct, true);
  assert.deepEqual(r.progress.done.listen, [it.id]);
  p = r.progress;
  assert.equal(Q.stationShare(q, p, "listen"), 1 / q.stations.listen.items.length);
  assert.deepEqual(Q.emptyProgress().done, {}, "answerItem does not mutate");
});

test("speak: the connective item is right only for its own word", () => {
  for (const s of skills) {
    const q = Q.buildQuest(s);
    for (const it of q.stations.speak.items)
      for (let c = 0; c < 3; c++)
        assert.equal(
          Q.answerItem(q, Q.emptyProgress(), "speak", it.id, c).correct,
          c === it.answerIndex,
          `${s.id} ${it.id}`,
        );
  }
});

test("write: tiles go on only in order; the bridge completes; a wrong tile wobbles (counts a try)", () => {
  for (const s of skills) {
    const q = Q.buildQuest(s, { support: "extension" });
    const { chunks, order } = q.stations.write;
    let p = Q.emptyProgress();
    // a tile that is not next is refused (when one exists)
    const notNext = order.find((t) => chunks[t] !== chunks[0]);
    if (notNext !== undefined) {
      const r = Q.placeTile(q, p, notNext);
      assert.equal(r.ok, false, s.id);
      assert.equal(r.progress.tries["w-bridge"], 1);
    }
    for (let k = 0; k < chunks.length; k++) {
      const t = order.find((x) => !p.placed.includes(x) && chunks[x] === chunks[k]);
      const r = Q.placeTile(q, p, t);
      assert.ok(r.ok, `${s.id} tile ${k}`);
      assert.equal(r.complete, k === chunks.length - 1);
      p = r.progress;
    }
    assert.equal(Q.bridgeProgress(chunks, p.placed), 1);
    assert.equal(Q.stationShare(q, p, "write"), 1);
  }
});

test("questComplete, nextStation and the compass values follow the stations", () => {
  const s = skills.find((x) => x.id === "g3.fracline") || skills[30];
  const q = Q.buildQuest(s);
  let p = Q.emptyProgress();
  assert.equal(Q.nextStation(q, p), "listen");
  for (const st of ["listen", "read", "speak"])
    for (const it of q.stations[st].items)
      p = Q.answerItem(q, p, st, it.id, st === "speak" ? it.answerIndex : it.answer).progress;
  assert.equal(Q.nextStation(q, p), "write");
  assert.equal(Q.questComplete(q, p), false);
  for (let k = 0; k < q.stations.write.chunks.length; k++) {
    const t = q.stations.write.order.find(
      (x) => !p.placed.includes(x) && q.stations.write.chunks[x] === q.stations.write.chunks[k],
    );
    p = Q.placeTile(q, p, t).progress;
  }
  assert.equal(Q.questComplete(q, p), true);
  assert.deepEqual(Q.questValues(q, p), { listen: 1, speak: 1, read: 1, write: 1 });
  assert.equal(Q.nextStation(q, p), null);
  assert.match(Q.progressSentence(q, p), /Listen: done\. Read: done\. Speak: done\. Write: done\./);
  assert.deepEqual(["listen", "speak", "read", "write"].map(Q.focusIndex), [1, 2, 3, 4]);
});

test("checkOwnSentence gives feedback from reason words and math words", () => {
  const terms = ["ratio", "equivalent ratios"];
  assert.equal(
    Q.checkOwnSentence("The ratios are equivalent ratios because both were doubled.", terms).status,
    "right",
  );
  assert.equal(Q.checkOwnSentence("I doubled both because it works", terms).status, "partly");
  assert.equal(Q.checkOwnSentence("yes", terms).status, "notyet");
});

test("blankConnective splits the authored sentences", () => {
  assert.deepEqual(Q.blankConnective("A is true because B is true.", "because"), {
    before: "A is true",
    after: "B is true.",
    answer: "because",
  });
  assert.deepEqual(Q.blankConnective("A looks big, but B is bigger.", "but"), {
    before: "A looks big,",
    after: "B is bigger.",
    answer: "but",
  });
  assert.equal(Q.blankConnective("nothing here", "so"), null);
});

test("static art: compass and bridge SVGs state the values they are given", () => {
  const svg = compassSVG({ listen: 1, speak: 0.5, read: 0, write: 0, focus: 2 });
  assert.match(svg, /^<svg[^>]+aria-hidden="true"/);
  assert.equal((svg.match(/<polyline/g) || []).length, 1, "one done badge");
  assert.equal(planksLit(0.5), 4);
  assert.equal(planksLit(1), 8);
  const b = bridgeSVG({ progress: 0.25 });
  assert.equal((b.match(/fill="#a5670a"/g) || []).length, 2, "two planks lit");
});

test("tiles never split a number phrase like '2 to 3' and never end on 'the', 'to' or 'by'", () => {
  for (const s of skills)
    for (const n of [4, 6, 8]) {
      const c = Q.chunkSentence(s.sentence.because, n);
      for (let i = 0; i < c.length - 1; i++) {
        assert.ok(
          !(/\d$/.test(c[i]) && /^(to|of)\b/.test(c[i + 1])),
          `${s.id} n=${n}: ${JSON.stringify(c)}`,
        );
        assert.ok(!/\b(the|to|by)$/i.test(c[i]), `${s.id} n=${n}: ${JSON.stringify(c)}`);
      }
    }
  assert.deepEqual(Q.chunkSentence(skills.find((x) => x.id === "g6.ratios").sentence.because, 6), [
    "The ratios 2 to 3",
    "and 4 to 6",
    "are equivalent",
    "because both quantities",
    "in 2 to 3",
    "were multiplied by 2.",
  ]);
});
