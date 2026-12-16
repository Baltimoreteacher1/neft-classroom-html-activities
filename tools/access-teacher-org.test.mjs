// Unit tests for Classroom Teacher Unit Finder (access-teacher/classroom/units.js)
// and ESOL Teacher Hub organization (access-teacher/esol-hub.js + access-teacher/index.html).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  domainSlug,
  extractUnitKeyWords,
  GRADES,
  normalizeActivities,
  placeOfUnit,
  SUBJECTS,
  unitStudioUrl,
  unitWorkspaceUrl,
  writingLabUrl,
} from "../access-teacher/classroom/units.js";

const CLASSROOM_HTML = readFileSync(
  new URL("../access-teacher/classroom/index.html", import.meta.url),
  "utf8",
);
const HUB_HTML = readFileSync(new URL("../access-teacher/index.html", import.meta.url), "utf8");
const ESOL_JS = readFileSync(new URL("../access-teacher/esol-hub.js", import.meta.url), "utf8");
const ESOL_VIEW_JS = readFileSync(
  new URL("../access-teacher/esol-domains-view.js", import.meta.url),
  "utf8",
);
/** The Four Studios panel source: the hub module plus its markup module (esol-domains-view.js). */
const ESOL_PANEL_JS = `${ESOL_JS}\n${ESOL_VIEW_JS}`;
const ESOL_DATA_JS = readFileSync(
  new URL("../access-teacher/esol-domains-data.js", import.meta.url),
  "utf8",
);

test("Classroom Unit Finder covers K-8 grades and all 4 core subjects", () => {
  assert.deepEqual(GRADES, ["K", "1", "2", "3", "4", "5", "6", "7", "8"]);
  assert.deepEqual(SUBJECTS, ["ELA", "Math", "Science", "Social Studies"]);
});

test("Classroom Unit Finder builds valid Language Studio, Writing Lab, and unit workspace URLs", () => {
  assert.equal(unitStudioUrl("g6-math-u1"), "/bcpss-teachers/language-studio/?unit=g6-math-u1");
  assert.equal(
    unitStudioUrl("g6-math-u1", 3),
    "/bcpss-teachers/language-studio/?unit=g6-math-u1&a=3",
  );
  assert.equal(unitWorkspaceUrl("g6-math-u1"), "/bcpss-teachers/?unit=g6-math-u1");
  assert.equal(writingLabUrl("g6-math-u1"), "/bcpss-teachers/writing-lab/?unit=g6-math-u1");
});

test("normalizeActivities sorts by activity_order and links each item into the unit studio", () => {
  const detail = {
    unit: { id: "g6-math-u2" },
    activities: [
      { id: "a2", activity_order: 2, title: "Second", domain: "Speaking", duration_minutes: 10 },
      { id: "a1", activity_order: 1, title: "First", domain: "Listening", duration_minutes: 8 },
    ],
  };
  const acts = normalizeActivities(detail);
  assert.equal(acts.length, 2);
  assert.equal(acts[0].title, "First");
  assert.equal(acts[0].href, "/bcpss-teachers/language-studio/?unit=g6-math-u2&a=1");
  assert.equal(acts[1].href, "/bcpss-teachers/language-studio/?unit=g6-math-u2&a=2");
  assert.equal(domainSlug("Listening"), "listening");
  assert.equal(domainSlug("Vocabulary"), "vocab");
});

test("extractUnitKeyWords deduplicates and caps vocabulary terms from unit connections", () => {
  const detail = {
    connections: [
      { tier2_tier3_vocab: ["ratio", { term: "Ratio" }, { word: "rate" }, "equivalent"] },
    ],
  };
  assert.deepEqual(extractUnitKeyWords(detail, 2), ["ratio", "rate"]);
});

test("Classroom page mounts the Grade-Subject-Unit finder above the custom lesson kit", () => {
  const finderPos = CLASSROOM_HTML.indexOf('id="unitFinder"');
  const formPos = CLASSROOM_HTML.indexOf('id="lcForm"');
  assert.ok(finderPos > 0 && formPos > finderPos, "unitFinder appears before lcForm");
  assert.match(CLASSROOM_HTML, /\/access-teacher\/classroom\/units\.js/);
});

test("Teacher Hub prominently links BCPSS Teachers at the top and mounts the ESOL WIDA/Activities hub", () => {
  assert.match(HUB_HTML, /class="th-role-pill is-bcpss" href="\/bcpss-teachers\/"/);
  assert.match(HUB_HTML, /id="thEsolHub"/);
  assert.match(HUB_HTML, /\/access-teacher\/esol-hub\.js/);
  for (const domain of ["Listening", "Reading", "Speaking", "Writing"]) {
    assert.ok(ESOL_JS.includes(`id: "${domain}"`), `ESOL hub defines WIDA domain ${domain}`);
  }
  assert.ok(
    ESOL_JS.includes('id="thWidaDomains"'),
    "ESOL hub has WIDA Materials by Domain section",
  );
  assert.ok(ESOL_JS.includes('id="thJustActivities"'), "ESOL hub has Just Activities section");
  assert.ok(ESOL_JS.includes('id="thDataTools"'), "ESOL hub has Data & Class Tools section");
  for (const pillar of ["access-prep", "activities", "data-tools"]) {
    assert.ok(ESOL_JS.includes(`id: "${pillar}"`), `ESOL hub defines pillar ${pillar}`);
  }
  assert.match(
    HUB_HTML,
    /<details id="thPlannerFold" class="th-more-fold/,
    "Command center is tucked in a collapsed disclosure below the focused ESOL hub",
  );
  assert.match(
    HUB_HTML,
    /<details id="thLibraryFold" class="th-more-fold/,
    "All-shortcuts directory is tucked in a collapsed disclosure below the focused ESOL hub",
  );
});

test("ESOL teacher view offers Grammar and Vocabulary for every grade band, under the six cards", () => {
  assert.equal(
    (ESOL_JS.match(/\$\{languageCards\(\)\}/g) || []).length,
    2,
    "both hub views show them",
  );
  assert.match(ESOL_JS, /href: `\$\{BASE\}\/grammar\$\{q\}`/);
  assert.match(ESOL_JS, /href: `\$\{BASE\}\/vocabulary-academy\$\{q\}`/);
  assert.match(
    ESOL_JS,
    /extra: isEarlyBand\(b\) \? null/,
    "tools with no early version stay out of early bands",
  );
});

test("the classroom page starts with grade and subject; builders wait inside a unit", () => {
  const main = CLASSROOM_HTML.slice(
    CLASSROOM_HTML.indexOf("<main"),
    CLASSROOM_HTML.indexOf("</main>"),
  );
  assert.match(main, /id="customKitSection"[^>]*hidden/);
  assert.doesNotMatch(main, /thWorkspaceStart|data-teacher-pathfinder|lc-data-card/);
  assert.deepEqual(placeOfUnit("g6-math-u2"), { grade: "6", subject: "Math" });
  assert.deepEqual(placeOfUnit("gk-ss-u1"), { grade: "K", subject: "Social Studies" });
  assert.deepEqual(placeOfUnit("nope"), { grade: "", subject: "" });
});

test("WIDA Practice Tests and WIDA Data Studio cards follow Writing in the ESOL domain grid; Data Studio also on the Classroom page", () => {
  const writing = ESOL_JS.indexOf('id: "ehPracticeTests"');
  const data = ESOL_JS.indexOf('id: "ehDataStudio"');
  assert.ok(writing > 0 && data > writing, "tests card precedes data card in the six-card grid");
  assert.ok(
    ESOL_JS.includes("${BASE}/tests?grades="),
    "tests card opens the full practice-tests list",
  );
  assert.ok(
    ESOL_JS.includes('href: "/access-teacher/predictive/') ||
      ESOL_JS.includes("/access-teacher/predictive/?grades="),
  );
  assert.match(CLASSROOM_HTML, /<nav class="lc-more[\s\S]*href="\/access-teacher\/predictive\/"/);
  assert.ok(
    !ESOL_JS.includes('label: "WIDA Practice Tests"'),
    "no duplicate tests entry in More ACCESS prep",
  );
});

const DOMAINS_CSS = readFileSync(
  new URL("../access-teacher/esol-domains.css", import.meta.url),
  "utf8",
);

test("ACCESS Prep panel: six cards (4 domains, practice tests, Data Studio), Quest link and per-domain destinations", () => {
  assert.match(
    HUB_HTML,
    /href="\/access-teacher\/esol-domains\.css/,
    "hub loads the four-domains stylesheet",
  );
  assert.ok(
    ESOL_PANEL_JS.includes("${BASE}/four-domains?grades="),
    "Quest link keeps the grade band",
  );
  assert.ok(
    ESOL_PANEL_JS.includes("${BASE}/domain-lab/${d.id}${q}"),
    "Context Lab link per domain",
  );
  assert.match(ESOL_PANEL_JS, /id="ehQuestStart"/, "one-line Quest link");
  assert.match(ESOL_PANEL_JS, /class="eh-six"/, "six-card launcher");
  assert.ok(
    ESOL_PANEL_JS.includes('id: "ehDataStudio"') &&
      ESOL_PANEL_JS.includes("href: dataStudioHref(band)"),
    "Data Studio card goes straight to the Data Studio",
  );
  assert.ok(ESOL_PANEL_JS.includes('id: "ehPracticeTests"'), "Practice Tests card");
  assert.match(ESOL_PANEL_JS, /class="eh-studio is-\$\{d\.slug\}"/, "each domain is a studio tile");
  assert.match(
    ESOL_PANEL_JS,
    /class="eh-studio-go" href="\$\{d\.practiceHref\}"/,
    "one primary Practice action",
  );
  assert.match(
    ESOL_PANEL_JS,
    /data-eh-domain-filter="\$\{esc\(m\.filter\)\}"/,
    "activities link keeps the domain filter",
  );
  assert.match(
    ESOL_PANEL_JS,
    /contextLabHref: early \? ""[\s\S]*studioHref: early \? ""/,
    "early bands hide Context Lab and Studio",
  );
  assert.match(ESOL_PANEL_JS, /isEarlyBand\(bandOf\(band\)\) \? ""/, "early bands hide the Quest");
});

test("Teach it layer uses WIDA Key Language Uses, three support levels, a teacher move and a pairing", () => {
  for (const use of ["Narrate", "Inform", "Explain", "Argue"])
    assert.ok(ESOL_DATA_JS.includes(`${use}:`), use);
  assert.ok(ESOL_DATA_JS.includes('"Entering · Emerging", "Developing · Expanding", "Bridging"'));
  for (const domain of ["Listening", "Reading", "Speaking", "Writing"]) {
    const block = ESOL_DATA_JS.slice(ESOL_DATA_JS.indexOf(`  ${domain}: {\n    uses:`));
    assert.match(block, /move: "[^"]+"/, `${domain} teacher move`);
    assert.match(block, /pair: "(Listening|Reading|Speaking|Writing)"/, `${domain} pairing`);
    assert.match(
      block,
      /early: \[[^\]]+\][\s\S]*"3-5": \[[\s\S]*"6-8": \[/,
      `${domain} frames per band`,
    );
  }
  assert.match(
    ESOL_PANEL_JS,
    /<details class="eh-teach"/,
    "Teach it sits behind progressive disclosure",
  );
  for (const src of [ESOL_PANEL_JS, ESOL_DATA_JS])
    assert.doesNotMatch(
      src,
      /\b(predict|proficiency score)\b/i,
      "no score or proficiency predictions",
    );
});

test("Four-domains stylesheet stays on palette (no purple) and holds a still pose for reduced motion", () => {
  const hue = (hex) => {
    const n = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1, 7);
    const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(n.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (d < 0.08) return -1;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  for (const hex of DOMAINS_CSS.match(/#[0-9a-f]{3,8}\b/gi) || []) {
    const h = hue(hex);
    assert.ok(h < 250 || h > 330, `${hex} is not purple/violet/indigo`);
  }
  assert.match(DOMAINS_CSS, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(DOMAINS_CSS, /html\[data-a11y-motion="reduce"\]/);
});
