import assert from "node:assert/strict";
import test from "node:test";
import { mission, validateMission } from "../../access-practice-lab/living-evidence/mission.js";
import {
  clear,
  initialState,
  load,
  restore,
  save,
  transition,
} from "../../access-practice-lab/living-evidence/model.js";

test("scenario references and dialogue are complete", () => {
  assert.deepEqual(validateMission(mission), []);
  assert.ok(validateMission({ ...mission, dialogue: [{ id: "bad" }] }).length);
});
test("only visited evidence can be selected and dialogue clarification follows a question", () => {
  let s = initialState();
  s = transition(s, { type: "select", id: "bed", value: true });
  assert.deepEqual(s.selected, []);
  s = transition(s, { type: "see", id: "bed" });
  s = transition(s, { type: "select", id: "bed", value: true });
  s = transition(s, { type: "clarify", id: "sure" });
  assert.deepEqual(s.clarified, []);
  s = transition(s, { type: "ask", id: "sure" });
  s = transition(s, { type: "clarify", id: "sure" });
  assert.deepEqual(s.clarified, ["sure"]);
  assert.deepEqual(s.selected, ["bed"]);
});
test("save, restore, revision, a legacy saved mode field and deletion preserve boundaries", () => {
  const data = new Map();
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  let s = initialState();
  for (const a of [
    { type: "write", id: "original", value: "First idea" },
    { type: "write", id: "revised", value: "New idea" },
    { type: "stage", value: "transfer" },
  ])
    s = transition(s, a);
  assert.equal(save(storage, s), true);
  assert.deepEqual(load(storage).state, s);
  const legacy = restore({ ...s, mode: "3d" });
  assert.equal("mode" in legacy, false, "old saved 2D/3D choice is dropped, not carried forward");
  assert.equal(legacy.original, "First idea");
  s = transition(load(storage).state, { type: "stage", value: "explain" });
  assert.equal(s.original, "First idea");
  assert.equal(s.revised, "New idea");
  assert.equal(clear(storage), true);
  assert.deepEqual(load(storage).state, initialState());
  assert.deepEqual(restore({ version: 999 }), initialState());
  assert.equal(
    save(
      {
        setItem() {
          throw Error();
        },
      },
      s,
    ),
    false,
  );
});
test("all authored evidence and branches can be revisited in any order", () => {
  let s = initialState();
  for (const e of [...mission.evidence].reverse()) s = transition(s, { type: "see", id: e.id });
  for (const d of [...mission.dialogue].reverse()) {
    s = transition(s, { type: "ask", id: d.id });
    s = transition(s, { type: "clarify", id: d.id });
  }
  assert.deepEqual(new Set(s.seen), new Set(mission.evidence.map((e) => e.id)));
  assert.deepEqual(new Set(s.asked), new Set(mission.dialogue.map((d) => d.id)));
  assert.deepEqual(new Set(s.clarified), new Set(s.asked));
  const resumed = restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(resumed, s);
});
test("stage, supports and open responses survive restore without scoring", () => {
  let s = initialState();
  s = transition(s, { type: "support", value: false });
  for (const id of ["because", "but", "so"])
    s = transition(s, { type: "sentence", id, value: `My own ${id} sentence.` });
  s = transition(s, { type: "write", id: "transfer", value: "Ask how fast the ground drains." });
  s = transition(s, { type: "stage", value: "transfer" });
  const resumed = restore(JSON.parse(JSON.stringify(s)));
  assert.equal(resumed.support, false);
  assert.equal(resumed.stage, "transfer");
  assert.equal(resumed.sentences.but, "My own but sentence.");
  assert.equal(resumed.transfer, "Ask how fast the ground drains.");
  assert.equal("score" in resumed, false);
});
test("unknown identifiers, broken saves, and unavailable storage are contained", () => {
  let s = initialState();
  for (const action of [
    { type: "stage", value: "bad" },
    { type: "mode", value: "bad" },
    { type: "see", id: "missing" },
    { type: "ask", id: "missing" },
    { type: "sentence", id: "__proto__", value: "x" },
  ])
    s = transition(s, action);
  assert.deepEqual(s, initialState());
  assert.deepEqual(
    restore({ version: 1, seen: ["bed", "bed", "bogus"], selected: ["bed", "drain"] }).selected,
    ["bed"],
  );
  assert.deepEqual(
    load({
      getItem() {
        return "{";
      },
    }),
    { state: initialState(), available: false },
  );
  assert.equal(
    clear({
      removeItem() {
        throw Error("denied");
      },
    }),
    false,
  );
});

import { plain, ui } from "../../access-practice-lab/living-evidence/i18n.js";
import {
  missionEs,
  validateTranslation,
} from "../../access-practice-lab/living-evidence/mission-es.js";

test("Spanish content covers every English id and has no empty strings", () => {
  assert.deepEqual(validateTranslation(mission, missionEs), []);
  for (const [k, v] of Object.entries(ui))
    assert.ok(
      Array.isArray(v) &&
        v.length === 2 &&
        v.flat(2).every((x) => typeof x === "string" && x.length),
      `ui.${k}`,
    );
});
test("language preference is restored, validated and reset safely", () => {
  assert.equal(restore({ version: 1, lang: "es" }).lang, "es");
  assert.equal(restore({ version: 1, lang: "fr" }).lang, "en");
  assert.equal(transition(initialState(), { type: "lang", value: "both" }).lang, "both");
  assert.equal(transition(initialState(), { type: "lang", value: "xx" }).lang, "en");
  assert.equal(plain("both", "deleted"), "Local work deleted. / Se borró el trabajo local.");
});
