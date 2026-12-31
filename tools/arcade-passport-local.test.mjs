// The arcade passport QR is the student's play record: it must be drawn on the device.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../curriculum/arcade/index.html", import.meta.url), "utf8");
const beamer = page.slice(
  page.indexOf("window.openPassportBeamer"),
  page.indexOf("window.closePassportBeamer"),
);
assert.ok(beamer.length > 200, "found the passport beamer");
assert.doesNotMatch(
  beamer,
  /https?:\/\/(?!eduwonderlab\.com)/,
  "no other host receives the passport",
);
assert.match(beamer, /window\.qrcode\(/);
assert.match(page, /<script src="\/lp\/assets\/vendor\/qrcode\.js" defer><\/script>/);
console.log("arcade passport QR: drawn on device OK");
