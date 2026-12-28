// The in-tool bar's role switch must say what it does, in the page's language: "S" and "T" explained only by a
// hover title were unreadable on a phone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(
  new URL("../assets/curriculum-utility-bar.js", import.meta.url),
  "utf8",
);

function mount(initial) {
  let lang = initial;
  const listeners = {};
  const roleButtons = ["student", "teacher"].map((role) => ({
    textContent: "",
    addEventListener() {},
    setAttribute() {},
    getAttribute: () => role,
  }));
  const bar = {
    innerHTML: "",
    getAttribute: () => "",
    querySelector: () => null,
    querySelectorAll: (selector) => (selector === "[data-mini-role]" ? roleButtons : []),
  };
  const window = {
    location: { search: "", hash: "" },
    addEventListener: (name, handler) => (listeners[name] = handler),
    CurriculumShell: {
      getLanguage: () => lang,
      isTeacher: () => false,
      getSupports: () => false,
    },
  };
  const document = {
    readyState: "complete",
    title: "Lab",
    body: { classList: { add() {} } },
    querySelector: () => bar,
  };
  vm.runInNewContext(source, { window, document, URLSearchParams });
  const rendered = [...bar.innerHTML.matchAll(/data-mini-role="\w+"[^>]*>([^<]*)</g)].map((m) =>
    m[1].trim(),
  );
  return {
    rendered,
    switchTo(next) {
      lang = next;
      listeners["curriculum:state-change"]();
      return roleButtons.map((button) => button.textContent);
    },
  };
}

const english = mount("en");
assert.deepEqual(english.rendered, ["Student", "Teacher"]);
assert.deepEqual(mount("es").rendered, ["Estudiante", "Maestro"]);
assert.deepEqual(
  english.switchTo("es"),
  ["Estudiante", "Maestro"],
  "labels must follow the language switch",
);
assert.deepEqual(english.switchTo("en"), ["Student", "Teacher"]);

console.log("utility-bar-labels: the role switch is spelled out in both languages.");
