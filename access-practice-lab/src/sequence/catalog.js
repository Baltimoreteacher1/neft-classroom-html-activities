// Authored connections to the existing catalog. Native lessons cover every unit;
// extensions are offered only where a task genuinely rehearses that unit's language move.
const REFS = {
  "6-8": {
    belong: [["Speaking", "B", "speak-ask-clarifying"]],
    describe: [["Speaking", "B", "sv5-describe-science-experiment"], ["Writing", "B", "write-revise-stronger"]],
    sequence: [["Reading", "B", "rv5-info-volcano-2"]],
    "main-idea": [["Listening", "B", "main-idea-match-b"], ["Reading", "B", "read-summarize"], ["Speaking", "B", "speak-summarize-orally"]],
    compare: [["Speaking", "B", "sv5-compare-graphs"], ["Writing", "B", "v10-w-b-compare-write"]],
    evidence: [["Reading", "B", "v3-r-b-1"], ["Writing", "B", "v10-w-b-explain-evidence"]],
    argue: [["Listening", "B", "lv5-class-debate-mc"], ["Writing", "B", "write-two-sentence-evidence"]],
  },
  "3-5": {
    belong: [["Speaking", "B", "g35-s-b-map-directions"]],
    describe: [["Speaking", "B", "g35-s-b-market"], ["Writing", "B", "g35-w-b-market-scene"]],
    sequence: [["Reading", "B", "g35-r-b-bean-seed"], ["Writing", "B", "g35-w-b-water-cycle"]],
    "main-idea": [["Listening", "B", "g35-l-b-recycle-day"], ["Reading", "B", "g35-r-b-reading-challenge"]],
    compare: [["Reading", "B", "g35-r-b-turtles-frogs"], ["Speaking", "B", "g35-s-b-compare-pets"]],
    cause: [["Listening", "B", "g35-l-b-muddy-field"], ["Reading", "B", "g35-r-b-bats"]],
    evidence: [["Writing", "B", "g35-w-b-story-character"]],
    argue: [["Speaking", "B", "g35-s-b-field-trip"], ["Writing", "B", "g35-w-b-field-trip"]],
  },
  K: { sequence: [["Listening", "B", "gk-l-b-garden-steps"], ["Speaking", "B", "gk-s-b-story-first-last"]] },
  1: { belong: [["Speaking", "A", "g1-s-a-ask-for-book"]], sequence: [["Reading", "B", "g1-r-b-plant-grow"]], compare: [["Speaking", "B", "g1-s-b-compare-two-fruit"]] },
  "2-3": { belong: [["Listening", "B", "g23-l-b-playground-turns"]], sequence: [["Listening", "B", "g23-l-b-seed-order"]], "main-idea": [["Reading", "C", "g23-r-c-garden-main"]], compare: [["Speaking", "B", "g23-s-b-lunch-compare"]], cause: [["Speaking", "B", "g23-s-b-wash-why"]], argue: [["Listening", "C", "g23-l-c-recycle-reasons"]] },
};

export function extensionsFor(index, band, unit, focus = "") {
  const refs = REFS[band]?.[unit] || [];
  return refs.flatMap(([domain, level, id]) => {
    const row = index?.bands?.[band]?.domains?.[domain]?.levels?.[level]?.activities?.find((a) => a[0] === id);
    return row ? [{ domain, level, id, title: row[1], href: `/access-practice-lab/${domain}/${level}/${id}?grades=${band}&intro=sequence` }] : [];
  }).sort((a, b) => Number(b.domain === focus) - Number(a.domain === focus));
}

export { REFS };
