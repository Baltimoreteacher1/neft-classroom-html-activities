// The talk in every Future Language Lab mission: whole-word matching, the listener's authored lines, and replies.
import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateResponse,
  matchesAny,
  normalize,
  wordsThatDidIt,
} from "../access-practice-lab/src/future-language/action-engine.js";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import { LISTENER_IDS, listenerFor } from "../access-practice-lab/src/future-language/listeners.js";
import {
  addTurn,
  litMessage,
  MAX_TURNS,
  replyText,
  replyTo,
  talkHTML,
} from "../access-practice-lab/src/future-language/talk.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const I = makeI18n("en");
const classic = ALL_MISSIONS.filter((m) => LISTENER_IDS.includes(m.id));
const both = (line, at) => {
  assert.ok(line?.en?.trim() && line?.es?.trim(), at);
  assert.notEqual(line.en, line.es, at);
};

test("matching reads whole words: a keyword inside another word does not count", () => {
  assert.equal(matchesAny(normalize("The soil is dry"), ["so"]), false);
  assert.equal(matchesAny(normalize("It is dry, so we water it"), ["so"]), true);
  assert.equal(matchesAny(normalize("We planted trees"), ["plant"]), true);
  assert.equal(matchesAny(normalize("I am ready"), ["read"]), false);
});

test("every mission without its own listen-loop page has a named listener with English and Spanish lines", () => {
  assert.equal(classic.length, 67);
  assert.equal(ALL_MISSIONS.length - classic.length, 4);
  for (const m of classic) {
    const who = listenerFor(m);
    assert.ok(who.name && who.roleEn && who.roleEs, m.id);
    both(who.open, `${m.id} open`);
    both(who.done, `${m.id} done`);
    for (const c of m.rubric.contentConcepts) {
      both(who.concepts[c.id]?.got, `${m.id} ${c.id} got`);
      both(who.concepts[c.id]?.ask, `${m.id} ${c.id} ask`);
    }
  }
});

test("the reply names what arrived, then asks for one thing, and ends when every idea is there", () => {
  for (const m of classic) {
    const who = listenerFor(m);
    assert.deepEqual(replyTo(m, null), [{ kind: "ask", ...who.open }], m.id);
    const off = replyTo(m, evaluateResponse("Hello there my friend", m));
    assert.ok(off.length <= 2 && off.at(-1).kind !== "done", m.id);
    for (const line of off) both(line, m.id);
  }
  const m = classic.find((x) => x.id === "w23-reef-rescue") || classic[0];
  const all = m.rubric.contentConcepts.map((c) => c.keywords[0]).join(" and ");
  const kinds = replyTo(
    m,
    evaluateResponse(`${all} because the animals need it to live here safely.`, m),
  ).map((l) => l.kind);
  assert.equal(kinds.at(-1), "done");
});

test("the student's own words are lit, and never become markup", () => {
  const m = classic.find((x) => x.rubric.contentConcepts.length > 1);
  const word = m.rubric.contentConcepts[0].keywords[0];
  const text = `<img src=x onerror=alert(1)> We need ${word} here`;
  const spans = wordsThatDidIt(text, m.rubric.contentConcepts);
  assert.ok(spans.some(([a, b]) => text.slice(a, b).toLowerCase() === word.toLowerCase()));
  const out = litMessage(text, m)
    .map((p) => toHtml(p))
    .join("");
  assert.match(out, /class="fl-lit"/);
  const page = toHtml(talkHTML(m, { I, evalRes: evaluateResponse(text, m), turns: [text] }));
  assert.doesNotMatch(page, /<img src=x/);
  assert.match(page, /made-up character/);
  assert.match(page, /data-fl-reply/);
});

test("earlier messages are kept: no repeats, newest last, a fixed limit", () => {
  let turns = addTurn(undefined, "one");
  turns = addTurn(turns, " one ");
  assert.deepEqual(turns, ["one"]);
  for (let i = 0; i < 10; i++) turns = addTurn(turns, `m${i}`);
  assert.equal(turns.length, MAX_TURNS);
  assert.equal(turns.at(-1), "m9");
  assert.deepEqual(addTurn(["a", 3, null], ""), ["a"]);
  assert.equal(
    replyText(
      [
        { en: "A", es: "B" },
        { en: "C", es: "D" },
      ],
      (en) => en,
    ),
    "A C",
  );
});
