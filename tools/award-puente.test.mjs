import assert from "node:assert/strict";
import test from "node:test";
import {
  addFreeWords,
  detectCognates,
  FALSE_FRIENDS,
  getFreeWords,
  PUENTE_PATTERNS,
  scanPuente,
} from "../shared/award/puente-engine.js";

test("PUENTE ships 60+ distinct Spanish-transfer patterns, each matching its own fixture", () => {
  assert.ok(PUENTE_PATTERNS.length >= 60, `expected >= 60 patterns, got ${PUENTE_PATTERNS.length}`);
  const ids = new Set(PUENTE_PATTERNS.map((p) => p.id));
  assert.equal(ids.size, PUENTE_PATTERNS.length);

  for (const p of PUENTE_PATTERNS) {
    assert.ok(p.fixture, `missing fixture on ${p.id}`);
    assert.equal(p.quickPractice.length, 3, `expected 3 practice items on ${p.id}`);
    assert.ok(p.reasonEn && p.reasonEs, `bilingual reason on ${p.id}`);
    // Asset-based tone check: never call Spanish-influenced English "wrong" or "error"
    assert.doesNotMatch(`${p.titleEn} ${p.reasonEn}`, /\b(wrong|error|incorrect)\b/i);
    const res = scanPuente(p.fixture);
    assert.ok(
      res.bridges.some((b) => b.id === p.id),
      `pattern ${p.id} did not match its own fixture: "${p.fixture}"`,
    );
  }
});

test("PUENTE false-positive rate is < 5% on a 40-sentence neutral school-English sample", () => {
  const neutralSamples = [
    "I am 10 years old and I live in Baltimore.",
    "The red car stopped near the big green tree.",
    "It is raining outside, so we stayed indoors.",
    "She does not like spicy soup, but she loves fresh fruit.",
    "My backpack is bigger than yours and much easier to carry.",
    "That was the best science experiment of the semester.",
    "I agree with my partner because the data is clear.",
    "The outcome depends on how much sunlight the plant gets.",
    "May I ask a question about the fraction model?",
    "Please explain the second step to me.",
    "He goes to the library every Tuesday afternoon.",
    "Yesterday we walked to the community garden.",
    "I have been in this class since September.",
    "We want you to share your observation with the table.",
    "I like to read informational books about oceans.",
    "She studies every night to prepare for the discussion.",
    "They are waiting for the bus at the corner.",
    "The mixture consists of water, salt, and sand.",
    "He is good at explaining math strategies.",
    "We have music class on Wednesday.",
    "Life in a rainforest is full of diverse species.",
    "I like pizza and roasted vegetables for lunch.",
    "Plants are important because they produce oxygen.",
    "Many students brought their notebooks to the lab.",
    "My sister's notebook has a blue cover.",
    "Where do you live in the neighborhood?",
    "What do you think will happen next?",
    "Why are you smiling at the chart?",
    "Owls hunt at night using sharp hearing.",
    "You are right about the perimeter of the rectangle.",
    "Students pay attention when the demonstration begins.",
    "Our team made a careful decision based on evidence.",
    "We took a short walk around the courtyard.",
    "Can we read that paragraph again?",
    "I practice speaking English every day.",
    "How do you say volcano in Spanish?",
    "I can help my classmate organize the cards.",
    "People are welcoming in our school community.",
    "There are many books on the bottom shelf.",
    "She is cold because she forgot her jacket.",
  ];
  let falsePositives = 0;
  for (const s of neutralSamples) {
    const res = scanPuente(s);
    if (res.bridges.length > 0) falsePositives += 1;
  }
  const rate = falsePositives / neutralSamples.length;
  assert.ok(
    rate < 0.05,
    `false-positive rate ${(rate * 100).toFixed(1)}% exceeded 5% (${falsePositives}/${neutralSamples.length})`,
  );
});

test("False-Friend Detector and Cognate Superpower work and save Free Words", () => {
  assert.ok(FALSE_FRIENDS.length >= 20);
  const res = scanPuente(
    "I felt embarrassed at the library during the scientific observation about curiosity.",
  );
  assert.ok(res.falseFriends.some((f) => f.en === "embarrassed"));
  assert.ok(res.falseFriends.some((f) => f.en === "library"));
  const cogs = detectCognates("The celebration of curiosity was marvelous and naturally creative.");
  assert.ok(cogs.some((c) => c.en === "celebration" && c.esTwin === "celebración"));
  assert.ok(cogs.some((c) => c.en === "curiosity" && c.esTwin === "curiosidad"));

  const map = new Map();
  const store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  addFreeWords(cogs, store);
  assert.ok(getFreeWords(store).length >= 2);
});
