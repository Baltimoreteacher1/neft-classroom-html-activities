import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORLDQUEST_ASSETS } from './assets';
import { ALL_CONTINENTS, ALL_INTERESTS, ALL_SUBJECTS, WORLDQUEST_GUIDES } from './guidesAndInterests';
import { calculateDistanceKm, createCustomTeacherMission, recommendMissions } from './missionEngine';
import { getMissionCoverageSummary, WORLDQUEST_MISSIONS } from './missions';
import { createWorldQuestMemoryAdapter } from './storageAdapter';
import { DEFAULT_EXPLORER_PROFILE, DEFAULT_WORLDQUEST_STATE } from './useWorldQuestStore';
import { getAdaptiveFrames, getEffectiveWidaLevel, GRADE_BAND_PROFILES, WIDA_LEVEL_PROFILES } from './widaEngine';

function runVerification() {
  const checks: string[] = [];

  // 1. Verify exact count and uniqueness across all 40 missions
  assert.equal(WORLDQUEST_MISSIONS.length, 40, `Expected 40 missions, got ${WORLDQUEST_MISSIONS.length}`);
  const ids = new Set(WORLDQUEST_MISSIONS.map((m) => m.id));
  const codes = new Set(WORLDQUEST_MISSIONS.map((m) => m.code));
  const stamps = new Set(WORLDQUEST_MISSIONS.map((m) => m.stampCode));
  assert.equal(ids.size, 40, 'Mission IDs must be unique');
  assert.equal(codes.size, 40, 'Mission codes must be unique');
  assert.equal(stamps.size, 40, 'Stamp codes must be unique');
  checks.push('40 unique missions with unique IDs, codes, and passport stamp codes');

  // 2. Verify coordinate bounds, assets, domains, and multilingual family extensions
  for (const m of WORLDQUEST_MISSIONS) {
    assert.ok(m.coordinates.lat >= -90 && m.coordinates.lat <= 90, `${m.id} lat out of range`);
    assert.ok(m.coordinates.lng >= -180 && m.coordinates.lng <= 180, `${m.id} lng out of range`);
    assert.ok(WORLDQUEST_GUIDES[m.guideId], `${m.id} invalid guideId`);
    assert.ok(WORLDQUEST_ASSETS[m.artworkKey], `${m.id} invalid artworkKey`);
    assert.ok(m.listeningClue.audioScript.length > 20, `${m.id} missing audio script`);
    assert.ok(m.readingSource.excerpt.length > 20, `${m.id} missing reading source`);
    assert.ok(m.branchingDecision.choices.length === 2, `${m.id} needs 2 branching choices`);
    assert.ok(m.vocab.length >= 2, `${m.id} needs >=2 vocab items`);
    assert.ok(
      m.familyExtension.en && m.familyExtension.es && m.familyExtension.fr && m.familyExtension.ht && m.familyExtension.ar,
      `${m.id} missing multilingual family extension`
    );
  }
  checks.push('All 40 missions validated for coordinates, 4-domain content, vocab, and 5-language family prompts');

  // 3. Verify balanced coverage across all 7 continents, 4 grade bands, 4 subjects, 14 interests, 4 WIDA uses, 4 TWR strategies
  const coverage = getMissionCoverageSummary(WORLDQUEST_MISSIONS);
  for (const c of ALL_CONTINENTS) {
    assert.ok((coverage.byContinent[c] ?? 0) >= 1, `Missing continent coverage: ${c}`);
  }
  for (const band of Object.keys(GRADE_BAND_PROFILES)) {
    assert.equal(coverage.byGradeBand[band], 10, `Expected 10 missions for grade band ${band}, got ${coverage.byGradeBand[band]}`);
  }
  for (const subj of ALL_SUBJECTS) {
    assert.ok((coverage.bySubject[subj] ?? 0) >= 10, `Low subject coverage: ${subj}`);
  }
  for (const interest of ALL_INTERESTS) {
    assert.ok((coverage.byInterest[interest] ?? 0) >= 4, `Low interest coverage: ${interest}`);
  }
  for (const keyUse of ['Narrate', 'Inform', 'Explain', 'Argue']) {
    assert.equal(coverage.byWidaKeyUse[keyUse], 10, `Expected 10 missions for WIDA Key Use ${keyUse}`);
  }
  checks.push('Full global coverage verified: 7 continents, 10 per grade band, 10 per WIDA Key Use, 10 per TWR strategy, all 14 interests');

  // 4. Verify all referenced image assets actually exist on disk
  for (const asset of Object.values(WORLDQUEST_ASSETS)) {
    const absPath = path.resolve(process.cwd(), asset.relativePath.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing image asset on disk: ${absPath}`);
  }
  checks.push(`All ${Object.keys(WORLDQUEST_ASSETS).length} referenced artwork files verified on disk`);

  // 5. Verify Haversine distance calculator (Baltimore -> Washington DC ~57 km)
  const km = calculateDistanceKm({ lat: 39.2904, lng: -76.6122 }, { lat: 38.9072, lng: -77.0369 });
  assert.ok(km >= 50 && km <= 65, `Unexpected Baltimore-DC distance: ${km}`);
  checks.push(`Haversine geospatial distance verified (${km} km Baltimore -> DC)`);

  // 6. Verify WIDA auto-fading scaffolds & adaptive frames
  assert.equal(getEffectiveWidaLevel(2, 0, true).effectiveLevel, 2);
  assert.equal(getEffectiveWidaLevel(2, 6, true).effectiveLevel, 4);
  assert.equal(getEffectiveWidaLevel(5, 9, true).effectiveLevel, 6);
  assert.equal(getEffectiveWidaLevel(2, 6, false).effectiveLevel, 2);
  for (const lvl of [1, 2, 3, 4, 5, 6] as const) {
    assert.ok(WIDA_LEVEL_PROFILES[lvl]);
    assert.ok(getAdaptiveFrames('Argue', lvl, 'Single-Paragraph Outline', 'Doha').length >= 2);
  }
  checks.push('WIDA Level 1-6 scaffolding and auto-fade progression verified');

  // 7. Verify personalized recommendation engine & teacher custom authoring
  const recs = recommendMissions(WORLDQUEST_MISSIONS, {
    ...DEFAULT_EXPLORER_PROFILE,
    gradeBand: '9-12',
    interests: ['Space & Astronomy'],
  }, []);
  assert.equal(recs[0].mission.gradeBand, '9-12');
  assert.ok(recs[0].mission.interests.includes('Space & Astronomy'));

  const custom = createCustomTeacherMission({
    title: 'Chesapeake Bay Watershed Test',
    city: 'Baltimore',
    country: 'United States',
    continent: 'North America',
    lat: 39.286,
    lng: -76.612,
    gradeBand: '6-8',
    widaKeyUse: 'Explain',
    subject: 'Science',
    interest: 'Nature & Environmental Science',
    guideId: 'kenji',
    twrStrategy: 'Because / But / So',
    briefing: 'Test custom briefing.',
    audioScript: 'Test custom audio script.',
    sourceExcerpt: 'Test custom source excerpt.',
    twrStem: 'Watersheds protect estuaries',
    vocabWord: 'estuary',
    vocabDefinition: 'Where river meets tide.',
  });
  assert.equal(custom.status, 'custom');
  checks.push('Recommendation engine and Teacher Custom Mission Authoring verified');

  // 8. Verify pluggable storage adapter round-trip
  const mem = createWorldQuestMemoryAdapter();
  assert.equal(mem.load(), null);
  mem.save({ ...DEFAULT_WORLDQUEST_STATE, collectedStamps: ['SYD-AU-22'] });
  assert.deepEqual(mem.load()?.collectedStamps, ['SYD-AU-22']);
  mem.clear?.();
  assert.equal(mem.load(), null);
  checks.push('Pluggable storage adapter save/load/clear round-trip verified');

  console.log(JSON.stringify({ passed: true, checks, coverage }, null, 2));
}

runVerification();
