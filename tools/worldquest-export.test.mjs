// WorldQuest + Language Museum export integration checks.
// Reads the committed data and the built bundles; needs no browser and no network.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(`${root}${p}`, "utf8");
const WQ_OUT = "access-practice-lab/future-language/worldquest";
const LM_OUT = "access-practice-lab/future-language/language-museum";

test("WorldQuest keeps 40 unique missions across every continent and key language use", () => {
  const data =
    read("scripts/app-exports/worldquest/src/worldquest/missionsPartA.ts") +
    read("scripts/app-exports/worldquest/src/worldquest/missionsPartB.ts");
  const codes = [...data.matchAll(/code:\s*'WQ-(\d\d)'/g)].map((m) => m[1]);
  assert.equal(codes.length, 40, "mission count");
  assert.equal(new Set(codes).size, 40, "codes are unique");
  const continents = new Set([...data.matchAll(/continent:\s*'([^']+)'/g)].map((m) => m[1]));
  assert.deepEqual([...continents].sort(), [
    "Africa",
    "Antarctica",
    "Asia",
    "Europe",
    "North America",
    "Oceania",
    "South America",
  ]);
  for (const use of ["Narrate", "Inform", "Explain", "Argue"]) {
    assert.ok(data.includes(`widaKeyUse: '${use}'`), `key use ${use}`);
  }
  for (const band of ["K-2", "3-5", "6-8", "9-12"]) {
    assert.ok(data.includes(`gradeBand: '${band}'`), `grade band ${band}`);
  }
});

test("every mission declares the five language-domain tasks and a family extension", () => {
  const data =
    read("scripts/app-exports/worldquest/src/worldquest/missionsPartA.ts") +
    read("scripts/app-exports/worldquest/src/worldquest/missionsPartB.ts");
  for (const key of [
    "briefing:",
    "k2AudioStory:",
    "audioScript:",
    "excerpt:",
    "geoPrompt:",
    "dilemma:",
    "speakingPrompt:",
    "twrPrompt:",
    "vocab:",
    "familyEn:",
  ]) {
    const count = [...data.matchAll(new RegExp(`^    ${key}`, "gm"))].length;
    assert.equal(count, 40, `${key} appears once per mission`);
  }
});

test("every artwork file the WorldQuest app asks for is in the built bundle", () => {
  const registry = read("scripts/app-exports/worldquest/src/worldquest/assets.ts");
  const files = [...registry.matchAll(/'([a-z0-9_]+\.jpg)'/g)].map((m) => m[1]);
  assert.ok(files.length >= 10, "artwork registry");
  for (const file of files) {
    const built = `${WQ_OUT}/src/assets/images/${file}`;
    assert.ok(statSync(`${root}${built}`).size > 1000, `${built} exists`);
  }
});

test("both built apps have an entry page and a hashed bundle", () => {
  for (const out of [WQ_OUT, LM_OUT]) {
    assert.ok(existsSync(`${root}${out}/index.html`), `${out}/index.html`);
    const assets = readdirSync(`${root}${out}/assets`);
    assert.ok(
      assets.some((f) => f.endsWith(".js")),
      `${out} js bundle`,
    );
    assert.ok(
      assets.some((f) => f.endsWith(".css")),
      `${out} css bundle`,
    );
    const html = read(`${out}/index.html`);
    assert.ok(html.includes(`/${out}/assets/`), `${out} serves its own hashed assets`);
    assert.ok(
      !/https:\/\/fonts\.(googleapis|gstatic)\.com/.test(html),
      `${out} has no CDN font host`,
    );
  }
});

test("the Future of Language hub links both exports and the museum card", () => {
  const hub = read("access-practice-lab/src/future-language/hub-top.js");
  assert.match(hub, /href="\$\{BASE\}\/future-language\/worldquest\/"/);
  assert.match(hub, /href="\$\{BASE\}\/future-language\/language-museum\/"/);
  assert.match(hub, /WorldQuest — Global Language Adventures/);
  assert.match(hub, /Language Museum & TWR Studio/);
});

test("the lab function lets the two app URLs through to their own page", () => {
  const fn = read("functions/access-practice-lab/[[path]].js");
  // The pattern is written across two lines in the function; match either layout.
  const m = fn.match(/const STATIC_APP\s*=\s*(\/[^\n]*\/);/);
  assert.ok(m, "STATIC_APP pattern exists");
  const re = eval(m[1]);
  for (const app of ["worldquest", "language-museum"]) {
    assert.ok(re.test(`/access-practice-lab/future-language/${app}/`));
    assert.ok(re.test(`/access-practice-lab/future-language/${app}`));
  }
  assert.ok(!re.test("/access-practice-lab/future-language/"));
  assert.match(fn, /STATIC_APP\.test\(url\.pathname\)/);
});

test("a teacher can deep-link one mission", () => {
  const app = read("scripts/app-exports/worldquest/src/App.tsx");
  assert.match(app, /params\.get\('mission'\)/);
  assert.match(app, /initialMissionId=\{link\.missionId\}/);
  const embed = read(
    "scripts/app-exports/worldquest/src/worldquest/components/WorldQuestEmbed.tsx",
  );
  assert.match(embed, /initialMissionId/);
});

test("the AI guide proxy validates input, caps calls and never carries a key to the browser", () => {
  const guide = read("functions/api/worldquest/guide.js");
  assert.match(guide, /MODES\.has/);
  assert.match(guide, /rateLimit: \{ max: 8/);
  assert.match(guide, /allowGemini: true/);
  assert.match(guide, /route: "worldquest\/guide"/);
  assert.doesNotMatch(guide, /GEMINI_API_KEY\s*[,;)]/);
  const status = read("functions/api/worldquest/status.js");
  assert.doesNotMatch(status, /GEMINI_API_KEY:\s*env/);
  assert.match(status, /aiAvailable/);
});
