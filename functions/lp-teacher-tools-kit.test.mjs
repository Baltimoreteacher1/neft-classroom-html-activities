#!/usr/bin/env node
/**
 * lp-teacher-tools-kit.test.mjs — the shared teacher-tools kit (assets/tt-kit): roster parsing and storage, backup
 * export/restore, and that the host serves the kit's files on thelanguagepage.com.
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { languagePageRoute } from "./_lib/language-page.js";

const mem = () => {
  const m = new Map();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
  };
};
globalThis.localStorage = mem();
globalThis.location = { origin: "https://example.test" };

const roster = await import("../assets/tt-kit/roster.js");
const backup = await import("../assets/tt-kit/backup.js");

let passed = 0;
const t = async (name, fn) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};

await t("parseRosterText reads names, WIDA level, language and note; drops blanks and duplicates", () => {
  const out = roster.parseRosterText("Maria Lopez, 2, Spanish, new in Oct\n\nAhmed Hassan\t3\tArabic\nmaria lopez\nGarcia, Luis\nBad Level, 9, French");
  assert.deepEqual(
    out.map((s) => [s.name, s.wida, s.lang, s.note]),
    [
      ["Maria Lopez", 2, "Spanish", "new in Oct"],
      ["Ahmed Hassan", 3, "Arabic", ""],
      ["Garcia, Luis", 0, "", ""],
      ["Bad Level", 0, "9", "French"],
    ],
  );
});

await t("normalizeRoster repairs bad input and keeps a valid active class", () => {
  assert.deepEqual(roster.normalizeRoster(null), { v: 1, activeId: "", classes: [] });
  const r = roster.normalizeRoster({ activeId: "missing", classes: [{ id: "a", name: " ", students: [{ name: " Zed " }, { name: "" }] }] });
  assert.equal(r.activeId, "a");
  assert.equal(r.classes[0].name, "Class");
  assert.deepEqual(r.classes[0].students.map((s) => s.name), ["Zed"]);
});

await t("writeRoster/readRoster round-trip and rosterNames follows the active class", () => {
  const c = roster.addClass("Period 3", roster.parseRosterText("A\nB"));
  roster.addClass("Period 4", roster.parseRosterText("C"));
  assert.deepEqual(roster.rosterNames(), ["C"]);
  roster.setActive(c.id);
  assert.deepEqual(roster.rosterNames(), ["A", "B"]);
  assert.equal(roster.readRoster().classes.length, 2);
});

await t("studentsToText feeds parseRosterText back unchanged", () => {
  const students = roster.parseRosterText("Ana, 4, Portuguese\nBo");
  assert.deepEqual(roster.parseRosterText(roster.studentsToText(students)).map((s) => s.name), ["Ana", "Bo"]);
});

await t("backup exports tool keys, never secrets, and restores both modes", () => {
  localStorage.setItem("nt-parent-contact-log-v1", "[1]");
  localStorage.setItem("neft.teacher.key", "SECRET");
  localStorage.setItem("unrelated", "x");
  const file = backup.collectBackup();
  assert.ok("nt-parent-contact-log-v1" in file.data && "ttkit:v1:roster" in file.data);
  assert.ok(!("neft.teacher.key" in file.data) && !("unrelated" in file.data));
  localStorage.setItem("nt-parent-contact-log-v1", "[2]");
  assert.equal(backup.restoreBackup(file, "keep").written, 0, "keep skips keys that exist");
  assert.equal(localStorage.getItem("nt-parent-contact-log-v1"), "[2]");
  backup.restoreBackup(file, "replace");
  assert.equal(localStorage.getItem("nt-parent-contact-log-v1"), "[1]");
});

await t("restore refuses foreign files and ignores secret keys smuggled into a backup", () => {
  assert.equal(backup.inspectBackup({ format: "other" }).ok, false);
  const evil = { format: "teacher-tools-backup", version: 1, data: { "neft.teacher.key": "x", "ttkit:v1:roster": "{}" } };
  assert.deepEqual(backup.inspectBackup(evil).keys, ["ttkit:v1:roster"]);
});

await t("registerKeys adds a tool's own prefix to the backup", () => {
  backup.registerKeys("neft-participation-");
  localStorage.setItem("neft-participation-v1", "{}");
  assert.ok("neft-participation-v1" in backup.collectBackup().data);
});

await t("the lab host serves every kit file", () => {
  for (const f of readdirSync(new URL("../assets/tt-kit/", import.meta.url))) {
    const r = languagePageRoute(new URL(`https://thelanguagepage.com/assets/tt-kit/${f}`));
    assert.equal(r.kind, "serve", `/assets/tt-kit/${f} must be served on thelanguagepage.com`);
  }
});

console.log(`lp-teacher-tools-kit: ${passed} passed`);
