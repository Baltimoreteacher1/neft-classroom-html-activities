// The Ratio Rush pipeline must never ask for more stations than fit on its grid.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const window = { EWLExpedition: { W: 960 } };
const dir = new URL("../math/games/u3-ratio-rush/", import.meta.url);
vm.runInNewContext(readFileSync(new URL("expedition-missions.js", dir), "utf8"), { window });
const { stationCount } = window.RR_MISSIONS;

const flow = readFileSync(new URL("expedition-flow.js", dir), "utf8");
const MAX = Number(/const MAX = (\d+);/.exec(flow.slice(flow.indexOf("function pipeline(")))[1]);
assert.match(flow, /const need = M\.stationCount\(a, b, tier, MAX\);/);

let checked = 0;
for (const tier of [1, 2, 3]) {
  const maxA = tier >= 2 ? 4 : 3;
  for (let a = 1; a <= maxA; a++) {
    for (let b = 2; b <= 4; b++) {
      if (a === b) continue;
      const need = stationCount(a, b, tier, MAX);
      let onGrid = 0;
      for (let k = 1; a * k <= MAX && b * k <= MAX; k++) onGrid++;
      assert.ok(need <= onGrid, `tier ${tier} ${a}:${b} asks ${need}, grid holds ${onGrid}`);
      assert.ok(need >= 3, `tier ${tier} ${a}:${b} asks only ${need}`);
      checked++;
    }
  }
}
assert.ok(checked > 0);
console.log(`ratio pipeline stations: ${checked} recipe cases OK`);
