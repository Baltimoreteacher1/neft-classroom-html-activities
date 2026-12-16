// WorldQuest + Language Museum export integration checks.
// Reads the committed data and the built bundles; needs no browser and no network.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(`${root}${p}`, "utf8");
const WQ_OUT = "access-practice-lab/future-language/worldquest";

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

test("the WorldQuest build has an entry page and a hashed bundle", () => {
  for (const out of [WQ_OUT]) {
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

test("the Future of Language hub links WorldQuest and the museum's native Studio Wing", () => {
  const hub = read("access-practice-lab/src/future-language/hub-top.js");
  assert.match(hub, /href: `\$\{BASE\}\/future-language\/worldquest\/`/);
  assert.match(hub, /href: `\$\{BASE\}\/language-museum\?grades=/);
  assert.doesNotMatch(hub, /future-language\/language-museum/);
  assert.match(hub, /WorldQuest — Global Language Adventures/);
  // Joel, 2026-12-16: these are not art activities, so they sit under Practice and Make and play.
  assert.match(hub, /I\.T\("Language Museum"/);
  const art = hub.slice(hub.indexOf("const ART_TILES"), hub.indexOf("const caseFilesHTML"));
  assert.doesNotMatch(art, /worldquest|language-museum|twr-labs/);
});

test("the lab function serves WorldQuest's own page and moves the old museum app URL", async () => {
  // functions/access-practice-lab/[[path]].js runs before _redirects, so routing for these URLs lives there.
  const { onRequest } = await import(`${root}functions/access-practice-lab/[[path]].js`);
  const fetched = [];
  const env = {
    ASSETS: {
      fetch: async (req) => {
        fetched.push(new URL(req.url).pathname);
        return new Response("ok", { status: 200 });
      },
    },
  };
  const call = (path) => onRequest({ request: new Request(`https://example.test${path}`), env });

  for (const path of [
    "/access-practice-lab/future-language/worldquest",
    "/access-practice-lab/future-language/worldquest/",
  ]) {
    fetched.length = 0;
    await call(path);
    assert.deepEqual(fetched, [path], `${path} reaches WorldQuest, not the lab shell`);
  }

  for (const path of [
    "/access-practice-lab/future-language/language-museum",
    "/access-practice-lab/future-language/language-museum/",
    "/access-practice-lab/future-language/language-museum/assets/index-old.js",
  ]) {
    const moved = await call(path);
    assert.equal(moved.status, 301, path);
    assert.equal(
      new URL(moved.headers.get("Location")).pathname,
      "/access-practice-lab/language-museum",
    );
  }

  fetched.length = 0;
  await call("/access-practice-lab/language-museum");
  assert.deepEqual(fetched, ["/access-practice-lab/app-shell"], "the Studio Wing is a lab route");

  assert.ok(
    !existsSync(`${root}access-practice-lab/future-language/language-museum`),
    "no second museum bundle",
  );
  assert.doesNotMatch(read("_redirects"), /future-language\/(?:worldquest|language-museum)/);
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

test("a student's sentence never goes to Google, even when a Gemini key is bound", async () => {
  const { onRequest } = await import("../functions/api/worldquest/guide.js");
  const real = globalThis.fetch;
  const hosts = [];
  globalThis.fetch = async (url) => {
    hosts.push(new URL(String(url?.url || url)).host);
    return new Response("{}", { status: 500 });
  };
  try {
    const res = await onRequest({
      env: { GEMINI_API_KEY: "made-up", ANTHROPIC_API_KEY: "made-up" },
      request: new Request("https://example.test/api/worldquest/guide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "adaptive_hint",
          missionTitle: "Harbor Mystery",
          studentInput: "What does the word harbor mean?",
        }),
      }),
    });
    assert.equal(res.status, 503, "no model answered, so the built-in help is used");
  } finally {
    globalThis.fetch = real;
  }
  assert.deepEqual([...new Set(hosts)], ["api.anthropic.com"]);
});

test("the AI guide proxy validates input, caps calls and never carries a key to the browser", () => {
  const guide = read("functions/api/worldquest/guide.js");
  assert.match(guide, /MODES\.has/);
  assert.match(guide, /rateLimit: \{ max: 8/);
  assert.doesNotMatch(guide, /allowGemini/, "student text never goes to Gemini (18+ terms)");
  assert.match(guide, /route: "worldquest\/guide"/);
  assert.doesNotMatch(guide, /GEMINI_API_KEY\s*[,;)]/);
  const status = read("functions/api/worldquest/status.js");
  assert.doesNotMatch(status, /GEMINI_API_KEY:\s*env/);
  assert.doesNotMatch(status, /GEMINI/);
  assert.match(status, /aiAvailable/);
});

test("Writing Studio supports change with the learner's WIDA level, for every mission", async () => {
  const { runnerImport } = await import("vite");
  const base = `${root}scripts/app-exports/worldquest/src/worldquest/`;
  const load = async (f) =>
    (await runnerImport(`${base}${f}`, { configFile: false, logLevel: "silent" })).module;
  const { getLevelSupport, LEVEL_56_CONNECTORS } = await load("widaEngine.ts");
  const { WORLDQUEST_MISSIONS } = await load("missions.ts");
  const { WQ_LEVEL_EXTRAS } = await load("levelExtras.ts");
  const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;
  assert.equal(WORLDQUEST_MISSIONS.length, 40);
  for (const m of WORLDQUEST_MISSIONS) {
    const x = WQ_LEVEL_EXTRAS[m.id];
    assert.ok(x, `${m.id}: level extras`);
    const [low, mid, high] = [1, 3, 5].map((lvl) => getLevelSupport(m, lvl, x));
    assert.ok(
      low.frames.length >= 3 && low.frames.every((f) => /_{2,}/.test(f)),
      `${m.id}: L1-2 frames are fill-in`,
    );
    assert.ok(
      mid.frames.length >= 3 && mid.frames.every((f) => !/_{2,}/.test(f) && f.includes("…")),
      `${m.id}: L3-4 starters`,
    );
    assert.ok(
      LEVEL_56_CONNECTORS[m.widaKeyUse].every((c) => high.frames[0].includes(c)),
      `${m.id}: L5-6 connectors`,
    );
    assert.ok(
      low.frames.some((f) => f.includes(m.city) || f.includes(m.twrTask.stem.slice(0, 20))),
      `${m.id}: frames use the mission`,
    );
    // Word bank: the mission vocab plus every speaking target term, each with a short definition and Spanish.
    const bank = new Map(low.wordBank.map((w) => [w.word.toLowerCase(), w]));
    for (const t of m.speakingTask.targetTerms)
      assert.ok(bank.has(t.toLowerCase()), `${m.id}: word bank has ${t}`);
    for (const w of low.wordBank)
      assert.ok(w.definition && w.definition.length <= 140 && w.es, `${m.id}: ${w.word} defined`);
    // Models grow with the level, and the Levels 5-6 model uses a connector for its language use.
    assert.ok(
      words(low.model) <= 20 && words(low.model) < words(mid.model),
      `${m.id}: L1-2 model is short`,
    );
    assert.ok(words(high.model) >= words(mid.model), `${m.id}: L5-6 model`);
    assert.ok(
      LEVEL_56_CONNECTORS[m.widaKeyUse].some((c) =>
        high.model.toLowerCase().includes(c.replace(/,$/, "").toLowerCase()),
      ),
      `${m.id}: L5-6 model uses a connector`,
    );
    // A model may not state a number the mission never gives.
    const facts = JSON.stringify(m).replace(/,(?=\d{3})/g, "");
    for (const model of [low.model, high.model])
      for (const n of model.replace(/,(?=\d{3})/g, "").match(/\d+(?:\.\d+)?/g) || [])
        assert.match(
          facts,
          new RegExp(`(^|[^\\d.])${n.replace(".", "\\.")}(?![\\d])`),
          `${m.id}: model states ${n}`,
        );
  }
});

test("every place has a real photo with a credit, and its map pins sit inside the picture", async () => {
  const { runnerImport } = await import("vite");
  const base = `${root}scripts/app-exports/worldquest/src/worldquest/`;
  const load = async (f) =>
    (await runnerImport(`${base}${f}`, { configFile: false, logLevel: "silent" })).module;
  const { PLACES } = await load("places.ts");
  const { WORLDQUEST_MISSIONS } = await load("missions.ts");
  const art = `${root}${WQ_OUT}/src/assets`;
  for (const m of WORLDQUEST_MISSIONS) {
    const p = PLACES[m.id];
    assert.ok(p?.alt.length > 20 && p.credit, `${m.id}: alt text and credit`);
    assert.match(p.license, /^(CC0|CC BY(-SA)? \d|Public domain)/, `${m.id}: open licence`);
    assert.match(p.source, /^https:\/\/commons\.wikimedia\.org\//, `${m.id}: source`);
    assert.ok(statSync(`${art}/places/${m.id}.webp`).size < 400_000, `${m.id}: photo size`);
    if (!p.map) {
      assert.equal(
        m.continent,
        "Antarctica",
        `${m.id}: only Antarctic places have no satellite map`,
      );
      continue;
    }
    assert.ok(statSync(`${art}/maps/${m.id}.webp`).size < 400_000, `${m.id}: map size`);
    for (const v of [...p.map.start, ...p.map.goal])
      assert.ok(v > 5 && v < 95, `${m.id}: pin ${v}`);
    // North is up, so a goal above the start must be named as north, and one to the right as east.
    const [dx, dy] = [p.map.goal[0] - p.map.start[0], p.map.start[1] - p.map.goal[1]];
    if (/north/.test(p.direction)) assert.ok(dy > 0, `${m.id}: ${p.direction}`);
    if (/south/.test(p.direction)) assert.ok(dy < 0, `${m.id}: ${p.direction}`);
    if (/east/.test(p.direction)) assert.ok(dx > 0, `${m.id}: ${p.direction}`);
    if (/west/.test(p.direction)) assert.ok(dx < 0, `${m.id}: ${p.direction}`);
  }
});

test("the right answer is not always in the same place, and students see no setup notes", () => {
  const card = read("scripts/app-exports/worldquest/src/worldquest/components/QuestionCard.tsx");
  assert.match(card, /shuffled\(question\.options, seed\)/);
  const bundle = readdirSync(`${root}${WQ_OUT}/assets`)
    .filter((f) => f.endsWith(".js"))
    .map((f) => read(`${WQ_OUT}/assets/${f}`))
    .join("");
  assert.doesNotMatch(bundle, /GOOGLE_MAPS|maps\.googleapis|JS SDK/);
});
