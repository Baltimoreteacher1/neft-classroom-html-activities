import assert from "node:assert/strict";
import test from "node:test";
import {
  RHYTHM_DRILLS,
  renderMouthDiagramSvg,
  SOUND_FAMILIES,
  totalMinimalPairs,
} from "../shared/award/say-it-right-data.js";

test("Say It Right Studio includes all 8 sound families and 30+ minimal pairs", () => {
  assert.equal(SOUND_FAMILIES.length, 8);
  assert.ok(totalMinimalPairs() >= 30, `expected >= 30 pairs, got ${totalMinimalPairs()}`);
  for (const fam of SOUND_FAMILIES) {
    assert.ok(fam.contrastNoteEn && fam.contrastNoteEs, `bilingual contrast note on ${fam.id}`);
    assert.ok(fam.pairs.length >= 4, `pairs on ${fam.id}`);
    const svg = renderMouthDiagramSvg(fam.id);
    assert.match(svg, /<svg[^>]+role="img"/);
    assert.match(svg, /background:white/);
  }
  assert.ok(RHYTHM_DRILLS.length >= 4);
});
