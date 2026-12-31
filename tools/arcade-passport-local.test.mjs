// The arcade passport QR is the student's play record: it must be drawn on the device.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../curriculum/arcade/index.html", import.meta.url), "utf8");
const source = page.slice(
  page.indexOf("window.openPassportBeamer"),
  page.indexOf("window.closePassportBeamer"),
);
assert.ok(source.length > 200, "found the passport beamer");
assert.doesNotMatch(
  source,
  /https?:\/\/(?!eduwonderlab\.com)/,
  "no other host receives the passport",
);

// Run the page's own function against the real vendored library.
const shown = [];
const display = {
  style: {},
  textContent: "",
  replaceChildren: (...nodes) => shown.push(...nodes),
  appendChild: (node) => shown.push(node),
};
const nodes = {
  "beamer-modal": { classList: { add() {} } },
  "beamer-qr-display": display,
  "beamer-token-input": {},
};
const window = {};
const load = (path) => import(new URL(`..${path}`, import.meta.url).href);
new Function("window", "document", "records", "Image", "load", source.replace("import(", "load("))(
  window,
  { getElementById: (id) => nodes[id] },
  {},
  class {
    style = {};
  },
  load,
);
await window.openPassportBeamer();
assert.match(shown[0]?.src ?? "", /^data:image\/gif;base64,/, "a QR image is drawn");
console.log("arcade passport QR: drawn on device OK");
