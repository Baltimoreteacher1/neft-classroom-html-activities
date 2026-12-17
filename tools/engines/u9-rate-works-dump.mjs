// Dump generated Rate Works jobs as JSON for the independent SymPy check
// (tools/engines/u9-rate-works-sympy.py). Run: node tools/engines/u9-rate-works-dump.mjs > /tmp/rw.json
import { LEVELS, MACHINE_BY_ID } from "../../math/games/engines/u9-rate-works/content.js";
import { makeChallenge } from "../../math/games/engines/u9-rate-works/logic.js";

const out = [];
for (let seed = 1; seed <= 300; seed++)
  for (const regen of [0, 1])
    for (const level of [2, 3, 4])
      for (let i = 0; i < LEVELS[level].count; i++) {
        const ch = makeChallenge(level, i, seed, regen);
        if (ch.machine)
          ch.letters = {
            x: MACHINE_BY_ID[ch.machine].x.letter,
            y: MACHINE_BY_ID[ch.machine].y.letter,
          };
        out.push(ch);
      }
process.stdout.write(JSON.stringify(out));
