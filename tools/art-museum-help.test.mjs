// Language help in the art activities (src/art-museum/language-help.js): three levels that differ, for every activity
// and every real artwork; and an artwork with a look-closely question for every studio task (src/lang/studio-art.js).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import {
  artistExample,
  artistWords,
  KITS,
  languageHelp,
  WORD_GROUPS,
} from "../access-practice-lab/src/art-museum/language-help.js";
import { WORKS } from "../access-practice-lab/src/art-museum/masters-model.js";
import { GRADE_BANDS } from "../access-practice-lab/src/art-museum/model.js";
import {
  ROOTS,
  SOUND_SIGNAL_TRACKS,
  TWR_BBS_PROMPTS,
} from "../access-practice-lab/src/lang/language-studio-data.js";
import { STUDIO_ART } from "../access-practice-lab/src/lang/studio-art.js";
import { fillBlank } from "../access-practice-lab/src/views/art-museum-help.js";

const both = (o) => Boolean(o?.en?.trim() && o?.es?.trim());

test("every kit is bilingual and points at real word groups", () => {
  for (const g of Object.values(WORD_GROUPS))
    assert.ok(both(g.title) && g.words.every((w) => both(w) && w.pic));
  for (const [id, kit] of Object.entries(KITS)) {
    for (const g of kit.groups) assert.ok(WORD_GROUPS[g], `${id}: ${g}`);
    for (const f of kit.frames) assert.ok(both(f) && f.en.includes("___"), `${id}: ${f.en}`);
    if (kit.example) assert.ok(both(kit.example) && !kit.example.en.includes("___"), id);
  }
});

test("the three levels give different help in every activity and grade", () => {
  for (const id of Object.keys(KITS))
    for (const band of GRADE_BANDS) {
      const [light, some, full] = [1, 2, 3].map((t) =>
        languageHelp(id, band, t, { example: id.includes("become") ? { en: "x", es: "y" } : null }),
      );
      assert.equal(light.open, false, `${id}: Stretch starts closed`);
      assert.equal(light.frames.length, 0, `${id}: Stretch has no frames`);
      assert.ok(some.open && full.open, `${id}: Core and Starter start open`);
      assert.equal(some.example, null, `${id}: only Starter gets an example`);
      assert.ok(full.example, `${id}: Starter gets an example`);
    }
});

test("every artwork gives words at every station, and only Starter sees the answers of Bring it back", () => {
  for (const w of WORKS) {
    assert.ok(artistWords(w, "brush", 3).words.length >= 5, w.id);
    assert.equal(artistWords(w, "brush", 2), null, w.id);
    for (const q of [0, 1, 2]) {
      assert.ok(artistWords(w, "become", 2, q).words.length >= 2, `${w.id} question ${q + 1}`);
      const example = artistExample(w, q);
      assert.ok(
        both(example) && !example.en.startsWith(`${w.artist}:`),
        `${w.id}: own answer shown`,
      );
    }
  }
});

test("every Language Museum and TWR task has an artwork that exists", () => {
  const keys = [
    ...SOUND_SIGNAL_TRACKS.map((t) => t.id),
    ...ROOTS.map((r) => `root:${r.id}`),
    ...["bbs", "expansion", "combining", "spo"].flatMap((l) =>
      ["2–3", "4–5", "6–8"].map((b) => `${l}:${b}`),
    ),
    ...["r1", "r2", "r3"].map((r) => `match:${r}`),
    "journal",
  ];
  assert.ok(TWR_BBS_PROMPTS.length);
  for (const key of keys) {
    const row = STUDIO_ART[key];
    assert.ok(row && both(row.ask) && row.frame.includes("___"), key);
    assert.ok(
      WORKS.some((w) => w.id === row.work),
      `${key}: ${row.work}`,
    );
    assert.ok(
      existsSync(new URL(`../access-practice-lab/masterworks/${row.work}.webp`, import.meta.url)),
      key,
    );
  }
});

test("a tapped word fills the blank and reads as English", () => {
  assert.equal(
    fillBlank("There is a ___ at the top.", "the moon"),
    "There is the moon at the top.",
  );
  assert.equal(fillBlank("It feels ___ because ___.", "calm"), "It feels calm because ___.");
  assert.equal(fillBlank("I see ___.", "the hills"), "I see the hills.");
});
