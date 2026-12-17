// Talk to Bridge City (/access-practice-lab/talk-worlds): scene graphs, on-device understanding, recasts, memory,
// honesty flags and character copy. Run: node --test tools/talk-city.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import {
  noteSupport,
  respond,
  sceneSpanishWords,
  startConversation,
} from "../access-practice-lab/src/talk-city/engine.js";
import { findRecast } from "../access-practice-lab/src/talk-city/recast.js";
import { summarize } from "../access-practice-lab/src/talk-city/summary.js";
import {
  isRepair,
  isSpanish,
  understand,
} from "../access-practice-lab/src/talk-city/understand.js";
import {
  BANDS,
  characterCopy,
  engineCopy,
  PERSONAL_INFO,
  SCORE_WORDS,
  validateScene,
} from "../access-practice-lab/src/talk-city/validate.js";

const DIR = new URL("../access-practice-lab/content/talk-city/", import.meta.url);
const INDEX = JSON.parse(readFileSync(new URL("index.json", DIR), "utf8"));
const SCENES = readdirSync(new URL("scenes/", DIR))
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(new URL(`scenes/${f}`, DIR), "utf8")));
const byId = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const CAST = INDEX.cast.map((c) => c.id);
const ask = (scene, nodeId, text) =>
  understand(text, scene.nodes[nodeId], scene.slots, { spanishWords: sceneSpanishWords(scene) });

test("at least 24 valid scenes across all four bands, six characters, and an index that matches the files", () => {
  assert.ok(SCENES.length >= 24, `${SCENES.length} scenes`);
  for (const band of BANDS) assert.ok(SCENES.filter((s) => s.band === band).length >= 6, band);
  assert.equal(CAST.length, 6);
  for (const s of SCENES) {
    const v = validateScene(s, CAST);
    assert.equal(v.ok, true, `${s.id}: ${v.errors.join("; ")}`);
  }
  assert.deepEqual(INDEX.scenes.map((s) => s.id).sort(), SCENES.map((s) => s.id).sort());
  for (const entry of INDEX.scenes) assert.equal(entry.band, byId[entry.id].band, entry.id);
  const klus = new Set(SCENES.map((s) => s.klu));
  for (const k of [
    "ask-for-help",
    "give-directions",
    "explain-process",
    "opinion-reason",
    "retell",
    "compare",
  ])
    assert.ok(klus.has(k), k);
  const domains = new Set(SCENES.map((s) => s.domain));
  for (const d of ["school", "community", "science", "social-studies", "everyday"])
    assert.ok(domains.has(d), d);
});

test("the validator rejects broken graphs: dead ends, unreachable nodes, missing Spanish", () => {
  const good = structuredClone(byId["market-snack"]);
  assert.equal(validateScene({ id: "bad" }).ok, false);
  const dead = structuredClone(good);
  dead.nodes.count.intents = [];
  assert.match(validateScene(dead, CAST).errors.join(), /dead end/);
  const orphan = structuredClone(good);
  orphan.nodes.extra = structuredClone(good.nodes.why);
  assert.match(validateScene(orphan, CAST).errors.join(), /unreachable/);
  const noEs = structuredClone(good);
  noEs.nodes.why.simpler.es = "";
  assert.match(validateScene(noEs, CAST).errors.join(), /simpler needs en and es/);
  const loop = structuredClone(good);
  loop.nodes.why.intents[0].next = "fruit";
  assert.match(validateScene(loop, CAST).errors.join(), /cannot reach the end/);
});

test("every authored example is understood as its own intent (every branch of every graph is reachable)", () => {
  let n = 0;
  for (const s of SCENES)
    for (const [nodeId, node] of Object.entries(s.nodes))
      for (const intent of node.intents)
        for (const ex of intent.examples) {
          const u = ask(s, nodeId, ex);
          assert.equal(u.kind, "match", `${s.id}.${nodeId} "${ex}" → ${u.kind}`);
          assert.equal(u.best.intent.id, intent.id);
          n++;
        }
  assert.ok(n >= 200, `${n} examples`);
});

// 60+ fresh utterances, not copied from the scene files.
const FRESH = [
  ["market-snack", "fruit", "can I have some strawberries", "match"],
  ["market-snack", "fruit", "pears please", "match"],
  ["market-snack", "fruit", "I like pizza", "partial"],
  ["market-snack", "count", "five", "match"],
  ["market-snack", "count", "I want 2", "match"],
  ["market-snack", "why", "they taste delicious", "match"],
  ["market-snack", "why", "because", "partial"],
  ["library-animals", "ask", "do you have books on horses", "match"],
  ["library-animals", "ask", "a book please", "partial"],
  ["library-animals", "size", "big or small", "unsure"],
  ["library-animals", "size", "the little one", "match"],
  ["library-animals", "thanks", "thanks so much", "match"],
  ["bus-ride", "place", "to the museum please", "match"],
  ["bus-ride", "seat", "front", "match"],
  ["bus-ride", "stop", "stop here please", "match"],
  ["coach-warmup", "first", "stretching", "match"],
  ["coach-warmup", "first", "run or jump", "unsure"],
  ["coach-warmup", "body", "I move my hands", "match"],
  ["coach-warmup", "feel", "I feel great", "match"],
  ["science-plant", "need", "plants need sunlight", "match"],
  ["science-plant", "effect", "it will die", "match"],
  ["science-plant", "help", "give it water", "match"],
  ["student-meet", "like", "I love music", "match"],
  ["student-meet", "where", "it's next to the office", "match"],
  ["student-meet", "play", "hide and seek", "match"],
  ["market-salad", "buy", "grapes and mangoes", "match"],
  ["market-salad", "first", "we clean the fruit", "match"],
  ["market-salad", "next", "we stir it", "match"],
  ["library-return", "topic", "it was about my grandma", "match"],
  ["library-return", "beginning", "the dog ran away", "match"],
  ["library-return", "ending", "they found the treasure", "match"],
  ["bus-stops", "cross", "at the corner with the light", "match"],
  ["bus-stops", "turn", "turn right", "match"],
  ["coach-game", "pick", "basketball", "match"],
  ["coach-game", "why", "because it is exciting", "match"],
  ["coach-game", "deal", "we can vote", "match"],
  ["science-ice", "change", "it melts", "match"],
  ["science-ice", "why", "the heat", "match"],
  ["science-ice", "keep", "in the fridge", "match"],
  ["student-tour", "way", "turn right and go upstairs", "match"],
  ["student-tour", "do", "we borrow books", "match"],
  ["market-compare", "different", "bananas are yellow and apples are red", "match"],
  ["market-compare", "choose", "I pick apples", "partial"],
  ["market-compare", "choose", "apples because they are sweet", "match"],
  ["library-fox", "problem", "she lost her map", "match"],
  ["library-fox", "solve", "a bird helped her get home", "match"],
  ["bus-museum", "street", "River Road", "partial"],
  ["bus-museum", "street", "main street", "match"],
  ["bus-museum", "turn", "left", "partial"],
  ["coach-relay", "handoff", "they give the stick", "match"],
  ["science-water", "evap", "it turns into vapor", "match"],
  ["science-water", "fall", "snow", "match"],
  ["student-fractions", "which", "one fourth", "partial"],
  ["student-fractions", "which", "a half is bigger", "match"],
  ["student-fractions", "stuck", "ask a classmate", "match"],
  ["market-hours", "stance", "I disagree", "match"],
  ["market-hours", "stance", "it should not", "match"],
  ["market-hours", "reason", "the neighbors need to sleep", "match"],
  ["library-research", "topic", "pyramids", "match"],
  ["library-research", "source", "books or websites", "unsure"],
  ["library-research", "check", "look at the author", "match"],
  ["bus-route", "pick", "route b", "match"],
  ["coach-review", "plan", "defense", "match"],
  ["science-metal", "which", "the wood one", "partial"],
  ["science-metal", "why", "metal is a good conductor", "match"],
  ["student-project", "format", "a poster or a video", "unsure"],
  ["student-project", "counter", "we could combine them", "match"],
];

test("intent matching on 60+ fresh utterances: the right intent, a follow-up, or a clarifying question", () => {
  assert.ok(FRESH.length >= 60);
  for (const [id, node, text, want] of FRESH) {
    const u = ask(byId[id], node, text);
    assert.equal(u.kind, want, `${id}.${node} "${text}" → ${u.kind}`);
  }
  assert.equal(ask(byId["market-hours"], "stance", "it should not").best.filled.stance[0], "no");
});

const OFF_TOPIC = [
  "My shoes are blue.",
  "What time is it?",
  "Pencils are yellow.",
  "Hello.",
  "Purple elephants dance.",
  "I don't like Mondays.",
  "asdf qwer",
  "Elephants are gray.",
  "I can snap my fingers.",
  "Can I go to the bathroom?",
  "The sky is falling.",
  "I have a red backpack.",
];

test("off-topic turns never produce a confident match, in any turn of any scene", () => {
  let checked = 0;
  for (const s of SCENES)
    for (const nodeId of Object.keys(s.nodes))
      for (const text of OFF_TOPIC) {
        const u = ask(s, nodeId, text);
        assert.notEqual(
          u.kind,
          "match",
          `${s.id}.${nodeId} "${text}" matched ${u.best?.intent?.id}`,
        );
        checked++;
      }
  assert.ok(checked > 800);
});

test("repair requests and Spanish turns are recognised", () => {
  for (const t of [
    "Can you say that again?",
    "I don't understand",
    "what?",
    "No entiendo",
    "otra vez por favor",
    "slower please",
  ])
    assert.equal(isRepair(t), true, t);
  for (const t of ["Repeat the test with more ice", "I want apples"])
    assert.equal(isRepair(t), false, t);
  const words = sceneSpanishWords(byId["market-snack"]);
  assert.equal(isSpanish("Quiero manzanas, por favor", words), true);
  assert.equal(isSpanish("me gustan las uvas", words), true);
  assert.equal(isSpanish("I want mangoes", words), false);
  assert.equal(
    isSpanish("Mango!", words),
    false,
    "a word that is English too is not a Spanish turn",
  );
  assert.equal(isSpanish("Video!", sceneSpanishWords(byId["student-project"])), false);
});

test("the Spanish branch: understood, English model with the remembered slot, invitation to try in English", () => {
  const scene = byId["market-snack"];
  const state = startConversation(scene);
  const r = respond(scene, state, "Quiero manzanas, por favor");
  assert.equal(r.branch, "spanish");
  assert.equal(state.node, "fruit", "stays on the turn so the learner can try in English");
  assert.deepEqual(state.memory.fruit, ["apples"]);
  assert.match(r.lines[0].en, /“I want apples, please\.” Can you try it in English\?/);
  assert.match(r.lines[0].es, /inglés/);
  const next = respond(scene, state, "I want apples please");
  assert.equal(next.branch, "match");
  const sum = summarize(scene, state, "Mr. Ortiz");
  assert.ok(sum.observations.some((o) => o.id === "english"));
});

test("recasts: high-confidence detectors only, one per turn, never the words error or wrong", () => {
  const cases = [
    ["she go to the store", "she goes to the store"],
    ["Yesterday I go to the park.", "yesterday you went to the park"],
    ["I goed to the library", "you went to the library"],
    ["I want two apple", "you want two apples"],
    ["I want a apple please", "you want an apple"],
    ["My brother have a dog", "your brother has a dog"],
    ["They is my friends", "they are your friends"],
  ];
  for (const [said, echo] of cases) assert.equal(findRecast(said)?.echo, echo, said);
  for (const clean of [
    "I like apples because they are sweet",
    "She goes to the store.",
    "Because they are juicy.",
  ])
    assert.equal(findRecast(clean), null, clean);
  assert.equal(
    findRecast("He like soccer and she go home"),
    null,
    "two slips: no echo that would model one of them",
  );
  const scene = byId["market-snack"];
  const state = startConversation(scene);
  respond(scene, state, "Apples");
  respond(scene, state, "I want two apple");
  const r = state.transcript.at(-2);
  assert.match(r.en, /^Oh, you want two apples\? Here you go/);
  assert.doesNotMatch(r.en, /error|wrong|incorrect/i);
});

test("slot memory: a value said early comes back in later lines", () => {
  const scene = byId["market-snack"];
  const state = startConversation(scene);
  respond(scene, state, "I would like some grapes");
  assert.match(state.transcript.at(-1).en, /How many grapes do you want\?/);
  respond(scene, state, "three please");
  assert.match(state.transcript.at(-2).en, /Here you go: 3 grapes!/);
  assert.match(state.transcript.at(-1).en, /Why do you like grapes\?/);
  const last = respond(scene, state, "because they are juicy");
  assert.equal(last.done, true);
  assert.match(last.lines[0].en, /grapes are so juicy/);
  assert.match(last.lines[0].es, /jugosas/);
});

test("partial answers get exactly one follow-up; off-topic gets a steer, then frames, then a model", () => {
  const scene = byId["market-compare"];
  const s1 = startConversation(scene);
  respond(scene, s1, "Apples are red but bananas are yellow");
  respond(scene, s1, "They are both fruit");
  const p = respond(scene, s1, "I pick apples");
  assert.equal(p.branch, "partial");
  assert.match(p.lines[0].en, /reason/);
  const done = respond(scene, s1, "because they are crunchy");
  assert.equal(done.branch, "match");
  assert.equal(done.done, true);
  const s2 = startConversation(scene);
  assert.equal(respond(scene, s2, "My dog is brown.").branch, "offtopic");
  const second = respond(scene, s2, "What time is it?");
  assert.equal(second.offerFrames, true);
  const third = respond(scene, s2, "Purple elephants dance.");
  assert.equal(third.branch, "move-on");
  assert.equal(s2.node, "same");
  const rep = respond(scene, s2, "Can you say that again?");
  assert.equal(rep.branch, "repair");
  assert.equal(rep.offerFrames, true);
});

test("supported vs independent: any opened support marks the conversation supported", () => {
  const scene = byId["science-water"];
  const own = startConversation(scene, { independent: true });
  assert.equal(own.supported, false);
  noteSupport(own, "frames");
  assert.equal(own.supported, true);
  assert.deepEqual(own.supports, ["frames"]);
  const helped = startConversation(scene, { independent: false });
  assert.equal(helped.supported, true);
  const st = startConversation(scene);
  for (const t of ["It evaporates", "clouds", "first it rains because the clouds are heavy"])
    respond(scene, st, t);
  const sum = summarize(scene, st, "Dr. Patel");
  assert.equal(sum.independent, true);
  assert.ok(sum.observations.length >= 2 && sum.observations.length <= 3);
  assert.equal(sum.best, "first it rains because the clouds are heavy");
  for (const o of sum.observations)
    assert.doesNotMatch(`${o.en} ${o.es}`, /score|%|wrong|correct|level/i);
});

test("no character line asks for personal information or carries a score, a percentage or 'wrong'", () => {
  const lines = [...SCENES.flatMap(characterCopy), ...engineCopy()];
  assert.ok(lines.length > 700);
  for (const { where, text } of lines) {
    assert.doesNotMatch(text, PERSONAL_INFO, where);
    assert.doesNotMatch(text, SCORE_WORDS, where);
  }
  for (const bad of [
    "What is your last name?",
    "What's your address?",
    "¿Dónde vives?",
    "Tell me your phone number",
  ])
    assert.match(bad, PERSONAL_INFO, bad);
  for (const bad of ["Your score is 3", "That is wrong", "80%"])
    assert.match(bad, SCORE_WORDS, bad);
});
