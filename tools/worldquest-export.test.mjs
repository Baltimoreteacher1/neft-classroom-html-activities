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
  assert.match(hub, /Language Museum & TWR Studio/);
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
