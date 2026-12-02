// Real-DOM test for the Flexible Groups view, driving it the way a teacher would.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.localStorage = dom.window.localStorage;

const { encodeCode } = await import("../bcpss-teachers/studio/core/evidence.js");
const { renderFlexibleGroups } = await import("../bcpss-teachers/studio/views/flexible-groups.js");
const { addClassEvidence } = await import("../bcpss-teachers/studio/core/evidence.js");

function freshClassId() {
  return `test-class-${Math.random().toString(36).slice(2)}`;
}

test("flag off by default: no groups render even with evidence present", () => {
  localStorage.clear();
  const classId = freshClassId();
  addClassEvidence(
    classId,
    encodeCode({ aid: "a1", items: [{ id: "i1", tags: ["listening-rung:key-words"] }] }),
  );
  const root = document.createElement("div");
  document.body.append(root);
  renderFlexibleGroups({ root, classId });
  assert.equal(
    root.querySelector(".fg-groups"),
    null,
    "groups must not render while the flag is off",
  );
  const checkbox = root.querySelector('input[type="checkbox"]');
  assert.ok(checkbox, "the one teacher-facing control must be present even when off");
  assert.equal(checkbox.checked, false);
});

test("toggling the control on renders real groups from real pasted evidence, no names anywhere", () => {
  const classId = freshClassId();
  addClassEvidence(
    classId,
    encodeCode({ aid: "a1", items: [{ id: "i1", tags: ["listening-rung:key-words"] }] }),
  );
  addClassEvidence(
    classId,
    encodeCode({ aid: "a2", items: [{ id: "i2", tags: ["misconception:net-color"] }] }),
  );
  const root = document.createElement("div");
  document.body.append(root);
  renderFlexibleGroups({ root, classId });
  const checkbox = root.querySelector('input[type="checkbox"]');
  checkbox.checked = true;
  checkbox.dispatchEvent(new window.Event("change"));
  const groups = root.querySelectorAll(".fg-group");
  assert.ok(
    groups.length >= 2,
    "at least 2 distinct groups should render from 2 distinct dominant tags",
  );
  assert.ok(root.textContent.includes("#1"));
  assert.ok(root.textContent.includes("#2"));
  assert.ok(
    !/[A-Z][a-z]+ [A-Z][a-z]+/.test(root.textContent),
    "no name-shaped text anywhere in the panel",
  );
});

test("print button opens a window and calls document.write with real station-card HTML", () => {
  const classId = freshClassId();
  addClassEvidence(
    classId,
    encodeCode({ aid: "a1", items: [{ id: "i1", tags: ["listening-rung:key-words"] }] }),
  );
  const root = document.createElement("div");
  document.body.append(root);
  renderFlexibleGroups({ root, classId });
  root
    .querySelector('input[type="checkbox"]')
    .dispatchEvent(Object.assign(new window.Event("change"), {}));
  root.querySelector('input[type="checkbox"]').checked = true;
  root.querySelector('input[type="checkbox"]').dispatchEvent(new window.Event("change"));
  let written = "";
  const fakeWin = { document: { write: (html) => (written = html), close: () => {} } };
  const realOpen = window.open;
  window.open = () => fakeWin;
  try {
    const printBtn = [...root.querySelectorAll("button")].find((b) =>
      b.textContent.includes("Print"),
    );
    assert.ok(printBtn, "print button must exist once groups are shown");
    printBtn.click();
  } finally {
    window.open = realOpen;
  }
  assert.match(written, /Station 1/);
});
