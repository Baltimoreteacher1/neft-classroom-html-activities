// Canonical resource metadata: every tagged id exists in the site map or prep list, tags agree with the
// site map's own skill field, finders return only real resources, and every deep link answers on the
// source tree (served the way Pages serves it). No student data may appear in a link.
import assert from "node:assert/strict";
import test from "node:test";
import { DEST_BY_ID } from "../access-practice-lab/src/sitemap.js";
import {
  allResources,
  findResources,
  KLUS,
  missingResourceIds,
  RESOURCE_TAGS,
  resourceById,
} from "../access-teacher/predictive/resource-meta.js";
import { serveAccess } from "./lib/access-serve.mjs";

test("every tagged resource exists and has a title and a deep link", () => {
  assert.deepEqual(missingResourceIds(), []);
  const all = allResources();
  assert.equal(all.length, Object.keys(RESOURCE_TAGS).length);
  for (const r of all) {
    assert.ok(r.title, r.id);
    assert.match(r.href, /^\/access-practice-lab\//, r.id);
    assert.ok(r.domains.length && r.support.length && r.minutes > 0, r.id);
    assert.ok(
      r.klu.every((k) => KLUS.includes(k)),
      `${r.id} klu`,
    );
  }
  assert.ok(all.length >= 25);
});

test("tags agree with the site map's own skill field", () => {
  for (const r of allResources().filter((x) => x.source === "language-page")) {
    const skill = DEST_BY_ID[r.id].skill;
    if (["Listening", "Speaking", "Reading", "Writing"].includes(skill))
      assert.ok(
        r.domains.includes(skill),
        `${r.id} is ${skill} on the site map but tagged ${r.domains}`,
      );
  }
});

test("finders return real, matching resources and only the grade band in the link", () => {
  const w = findResources({ domain: "Writing", grade: 6, skill: "sentence-combining" });
  assert.ok(
    w.length &&
      w.every((r) => r.skills.includes("sentence-combining") && r.domains.includes("Writing")),
  );
  assert.ok(w.every((r) => resourceById(r.id)));
  assert.match(w[0].href, /grades=6-8$/);
  const arg = findResources({ klu: "Argue", band: "6-8" });
  assert.ok(arg.length && arg.every((r) => r.klu.includes("Argue")));
  assert.deepEqual(findResources({ domain: "Writing", skill: "no-such-skill" }), []);
  for (const r of allResources())
    assert.doesNotMatch(r.href, /student|name=|id=|score|level=/i, r.id);
});

test("every resource link answers on the served source tree", async () => {
  const { server, base } = await serveAccess();
  try {
    const bad = [];
    for (const r of allResources()) {
      const res = await fetch(new URL(r.href, base));
      if (res.status !== 200) bad.push(`${r.id} ${res.status}`);
    }
    assert.deepEqual(bad, []);
  } finally {
    server.close();
  }
});
