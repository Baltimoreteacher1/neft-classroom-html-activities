// The curriculum hub offers nothing physical to print, cut out or handle. The masters page keeps its address
// for anyone holding a link, but the hub does not send students or teachers to it.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const hub = readFileSync(new URL("curriculum/index.html", root), "utf8");

assert.doesNotMatch(
  hub,
  /href="\/curriculum\/manipulatives\//,
  "the hub links the printable manipulative masters",
);
const visible = hub.replace(
  /<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>/g,
  " ",
);
assert.doesNotMatch(
  visible,
  /manipulative|hands-on math models|cut-out|tactile/i,
  "the hub names a physical tool",
);
assert.ok(
  existsSync(new URL("curriculum/manipulatives/index.html", root)),
  "the masters address must keep working",
);

console.log("curriculum-hub-no-physical: no physical materials offered on the hub.");
