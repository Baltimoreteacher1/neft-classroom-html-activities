#!/usr/bin/env node
// npm run generate:talk-scenes [-- --check]
// Writes access-practice-lab/content/talk/scenes.json from src/talk/scenes.js, the one authored source. The file exists so
// the Spanish in the scenes becomes a review block (tools/lib/lp-review-build.mjs) that a native speaker can approve;
// the page never reads it. --check fails when the committed copy is stale, so an edited scene cannot keep an old review.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHARACTERS, SCENES } from "../access-practice-lab/src/talk/scenes.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = path.join(ROOT, "access-practice-lab/content/talk/scenes.json");

export const sceneJson = () =>
  `${JSON.stringify({ schema: "lp.talk.scenes/1", characters: CHARACTERS, scenes: SCENES }, null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = sceneJson();
  if (process.argv.includes("--check")) {
    const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    if (have !== want) {
      console.error(
        "stale: access-practice-lab/content/talk/scenes.json (run npm run generate:talk-scenes)",
      );
      process.exit(1);
    }
    console.log("talk scenes json: fresh");
  } else {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, want);
    console.log("talk scenes json: written");
  }
}
