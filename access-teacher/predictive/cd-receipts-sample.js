// A fictional batch of completion codes for trying the Class data import: one set of real lab activities, sixteen
// made-up tags, a repeated code, one more complete code for the same tag, one mistyped code and one stray line.
import { encodeReceipt } from "../../shared/assign-receipt/code.js";
import { setIdOf, setQuery } from "../../shared/assign-receipt/set.js";

const WANTED = ["g35-l-a-classroom-place", "g35-l-a-math-supplies", "g35-l-a-playground-where", "g35-l-a-classroom-place"];

/** Text to paste: a set link, then codes. `registry` is registryFromIndex(...). */
export function sampleReceiptText(registry) {
  const ids = [...new Set(WANTED)].filter((id) => registry.has(id));
  const label = "Sample listening set";
  const setId = setIdOf(ids);
  const n = ids.length;
  const at = (tag, results) => encodeReceipt({ setId, results: results.slice(0, n), tag });
  const pattern = [
    [4, 4, 4], [4, 4, 3], [4, 3, 3], [3, 3, 2], [4, 4, 4], [4, 3, 2], [3, 2, 2], [2, 2, 2],
    [4, 4, 3], [4, 3, 3], [3, 3, 3], [4, 2, 2], [4, 4, 4], [3, 3, 2], [4, 0, 0], [0, 0, 0],
  ];
  const lines = [`https://thelanguagepage.com/access-practice-lab/set?${setQuery({ ids, label })}`];
  pattern.forEach((r, i) => lines.push(at(String(i + 1).padStart(2, "0"), r)));
  lines.push(at("15", [4, 4, 3])); // a later, more complete code for tag 15
  lines.push(lines[2]); // the same code pasted twice
  const typo = lines[3].replace(/.$/, (c) => (c === "7" ? "8" : "7"));
  lines.push(typo, "ask Ms. R for her code");
  return lines.join("\n");
}
