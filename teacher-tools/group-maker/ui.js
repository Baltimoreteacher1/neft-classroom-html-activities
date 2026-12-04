// Group & Seating Maker page (teacher-tools/group-maker/ui.js). Names, levels, and languages stay in this browser.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { activeClass, onRoster, parseRosterText } from "/assets/tt-kit/roster.js";
import { checkGroups, makeGroups, moveStudent, reconcile, STRATEGIES } from "./grouping.js";
import { createRules } from "./rules-panel.js";
import { createSaved } from "./saved-panel.js";
import { fitState, renderSeating, reseat } from "./seating-ui.js";
import { KEY, loadState, saveState } from "./store.js";

const EXAMPLE_TEXT = `Amira, 2, Arabic
Diego, 4, Spanish
Mei, 3, Mandarin
Jamal, 1, Arabic
Sofia, 5, Spanish
Luca, 6, Italian
Anh, 2, Vietnamese
Elena, 3, Spanish
Omar, 4, Arabic
Priya, 1, Hindi
Tomas, 2, Spanish
Hana, 5, Korean
Marcus, 6
Lina, 3, Arabic
Yusuf, 1, Somali
Camila, 4, Spanish
Noor, 2, Arabic
Kenji, 3, Japanese
Grace, 6
Rosa, 1, Spanish`;

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const toast = (m) => globalThis.ttKit?.toast(m);

const loaded = loadState();
const state = loaded.state;
let storageOk = loaded.ok;
let students = [];
let byId = new Map();

function save() {
  storageOk = saveState(state);
  $("storage-note").hidden = storageOk;
}

const groupOf = (id) => state.groups.findIndex((g) => g.includes(id));
const ids = () => students.map((s) => s.id);
const label = () => (state.size === 2 && !state.count ? "Pair" : "Group");
const metaText = (s) => [s.wida ? `L${s.wida}` : "", s.lang, s.note].filter(Boolean).join(" - ");

function currentStudents() {
  return state.source === "class" ? activeClass()?.students || [] : state.manual;
}

function pruneRules() {
  const have = new Set(ids());
  const both = (p) => have.has(p[0]) && have.has(p[1]);
  state.keepApart = state.keepApart.filter(both);
  state.keepTogether = state.keepTogether.filter(both);
  for (const id of Object.keys(state.locks)) if (!have.has(id)) delete state.locks[id];
}

/** Makes saved groups and seats match the current student list; builds groups when there are none. */
function sync() {
  students = currentStudents();
  byId = new Map(students.map((s) => [s.id, s]));
  pruneRules();
  const flat = state.groups.flat();
  if (!state.groups.length || !flat.some((id) => byId.has(id))) {
    state.groups = [];
    state.seats = [];
    if (students.length >= 2) generate(false);
    return;
  }
  const { groups } = reconcile(state.groups, ids());
  state.groups = groups;
  fitState(state, ids());
}

function generate(bump = true) {
  if (bump) state.seed += 1;
  const result = makeGroups({
    students,
    strategy: state.strategy,
    size: state.size,
    count: state.count,
    seed: state.seed,
    keepApart: state.keepApart,
    keepTogether: state.keepTogether,
    locks: state.locks,
  });
  state.groups = result.groups;
  for (const [id, g] of Object.entries(state.locks)) if (g >= result.k) delete state.locks[id];
  reseat(state, ids());
}

function radios(host, name, items, current, onPick) {
  host.replaceChildren(
    ...items.map((item) => {
      const input = el("input", {
        type: "radio",
        name,
        value: item.id,
        checked: item.id === current,
      });
      input.addEventListener("change", () => onPick(item.id));
      return el("label", {}, input, el("span", { textContent: item.label }));
    }),
  );
}

function renderSource() {
  radios(
    $("source-choices"),
    "source",
    [
      { id: "class", label: "My class" },
      { id: "manual", label: "Type a list" },
    ],
    state.source,
    (id) => {
      state.source = id;
      sync();
      save();
      renderAll();
    },
  );
  $("source-manual").hidden = state.source !== "manual";
  const host = $("source-class");
  host.hidden = state.source !== "class";
  const cls = activeClass();
  if (state.source === "class") {
    const open = el("button", {
      type: "button",
      className: "tt-btn",
      textContent: cls ? "Edit class list" : "Add your class",
    });
    open.addEventListener("click", () => globalThis.ttKit?.open("class"));
    host.replaceChildren(
      cls
        ? el("p", {
            className: "tt-note",
            textContent: `${cls.name}: ${cls.students.length} students from Class & tools.`,
          })
        : el("div", {
            className: "tt-empty",
            textContent:
              "No class yet. Add one in Class & tools, or choose Type a list, or try the example.",
          }),
      open,
    );
  }
  const withLevel = students.filter((s) => s.wida).length;
  const withLang = students.filter((s) => s.lang).length;
  $("student-count").textContent = students.length
    ? `${students.length} students. ${withLevel} have a WIDA level, ${withLang} have a home language.`
    : "";
}

function renderStrategy() {
  radios($("strategy-choices"), "strategy", STRATEGIES, state.strategy, (id) => {
    state.strategy = id;
    if (students.length > 1) generate();
    save();
    renderOutput();
    renderStrategy();
  });
  $("strategy-note").textContent = STRATEGIES.find((s) => s.id === state.strategy)?.note || "";
  const size = $("size");
  size.replaceChildren(
    ...[2, 3, 4, 5, 6].map(
      (n) => new Option(n === 2 ? "Pairs (2)" : String(n), String(n), false, n === state.size),
    ),
  );
  $("count").value = state.count || "";
}

const app = {
  state,
  el,
  toast,
  $,
  save,
  ids,
  get students() {
    return students;
  },
  get byId() {
    return byId;
  },
  get storageOk() {
    return storageOk;
  },
  generate,
  renderOutput: () => renderOutput(),
  renderAll: () => renderAll(),
};
const { renderRules, addRule } = createRules(app);
const { renderSaved, saveArrangement } = createSaved(app);

function renderMessages() {
  const { violations, notes } = checkGroups({
    students,
    groups: state.groups,
    keepApart: state.keepApart,
    keepTogether: state.keepTogether,
    strategy: state.strategy,
  });
  const parts = [];
  if (violations.length) {
    parts.push(
      el(
        "div",
        { className: "tt-note" },
        "Some rules could not be met:",
        el("ul", {}, ...violations.map((v) => el("li", { textContent: v.message }))),
      ),
    );
  }
  if (notes.length) {
    parts.push(
      el(
        "div",
        { className: "tt-note is-info" },
        el("ul", {}, ...notes.map((n) => el("li", { textContent: n.message }))),
      ),
    );
  }
  $("messages").replaceChildren(...parts);
}

function moveTo(id, to) {
  state.groups = moveStudent(state.groups, id, to);
  state.locks[id] = to;
  reseat(state, ids());
  save();
  toast(`Moved ${byId.get(id).name} to ${label()} ${to + 1} and pinned them there.`);
  renderOutput();
}

function studentRow(s, gi) {
  const pinned = state.locks[s.id] === gi;
  const pin = el("button", {
    type: "button",
    className: "pin",
    textContent: pinned ? "Pinned" : "Pin",
  });
  pin.setAttribute("aria-pressed", String(pinned));
  pin.setAttribute("aria-label", `Pin ${s.name} to this ${label().toLowerCase()}`);
  pin.addEventListener("click", () => {
    if (pinned) delete state.locks[s.id];
    else state.locks[s.id] = gi;
    save();
    renderOutput();
  });
  const move = el("select");
  move.setAttribute("aria-label", `Move ${s.name} to another ${label().toLowerCase()}`);
  move.append(new Option("Move", ""));
  state.groups.forEach((_, g) => {
    if (g !== gi) move.append(new Option(`${label()} ${g + 1}`, String(g)));
  });
  move.addEventListener("change", () => move.value !== "" && moveTo(s.id, Number(move.value)));
  const row = el(
    "li",
    { className: `gm-student${pinned ? " is-pinned" : ""}` },
    el("span", { className: "nm", textContent: s.name }),
    pin,
    move,
  );
  if (metaText(s)) row.append(el("span", { className: "meta", textContent: metaText(s) }));
  return row;
}

function renderGroups() {
  const host = $("groups-view");
  if (students.length < 2) {
    host.replaceChildren(
      el("div", {
        className: "tt-empty",
        textContent:
          "Add at least two students to make groups. Choose Try an example class to see how it works.",
      }),
    );
    return;
  }
  host.replaceChildren(
    el(
      "div",
      { className: "gm-groups" },
      ...state.groups.map((g, gi) =>
        el(
          "section",
          { className: `gm-group g${gi % 8}` },
          el(
            "h3",
            {},
            el("span", { textContent: `${label()} ${gi + 1}` }),
            el("span", { textContent: String(g.length) }),
          ),
          g.length
            ? el(
                "ul",
                {},
                ...g
                  .map((id) => byId.get(id))
                  .filter(Boolean)
                  .map((s) => studentRow(s, gi)),
              )
            : el("p", { className: "gm-empty-group", textContent: "Empty" }),
        ),
      ),
    ),
  );
}

function renderOutput() {
  const out = $("output");
  out.classList.toggle("no-meta", !state.showMeta);
  out.classList.toggle("hide-meta", !state.printMeta);
  out.classList.toggle("hide-meta-print", !state.printMeta);
  $("groups-view").hidden = state.view !== "groups";
  $("seats-view").hidden = state.view !== "seats";
  renderMessages();
  if (state.view === "groups") renderGroups();
  else renderSeating($("seats-view"), state, { students, byId, groupOf, toast, save });
}

function renderViews() {
  radios(
    $("view-choices"),
    "view",
    [
      { id: "groups", label: "Groups" },
      { id: "seats", label: "Seating chart" },
    ],
    state.view,
    (id) => {
      state.view = id;
      save();
      renderOutput();
    },
  );
}

function renderAll() {
  renderSource();
  renderStrategy();
  renderRules();
  renderViews();
  $("manual-text").value = state.manualText;
  $("show-meta").checked = state.showMeta;
  $("print-meta").checked = state.printMeta;
  renderOutput();
  renderSaved();
}

function onManualInput(text) {
  const prior = new Map(state.manual.map((s) => [s.name.toLowerCase(), s.id]));
  state.manualText = text;
  state.manual = parseRosterText(text).map((s) => ({
    ...s,
    id: prior.get(s.name.toLowerCase()) || s.id,
  }));
  sync();
  save();
  renderRules();
  renderOutput();
  $("student-count").textContent = students.length
    ? `${students.length} students. ${students.filter((s) => s.wida).length} have a WIDA level, ${students.filter((s) => s.lang).length} have a home language.`
    : "";
}

function setProjector(on) {
  const out = $("output");
  out.classList.toggle("is-projector", on);
  document.body.style.overflow = on ? "hidden" : "";
  if (on) $("project-exit").focus();
  else $("project").focus();
}

function setHelp(open) {
  $("help").hidden = !open;
  $("help-toggle").setAttribute("aria-expanded", String(open));
}

function bind() {
  $("manual-text").addEventListener("input", (e) => onManualInput(e.target.value));
  $("size").addEventListener("change", (e) => {
    state.size = Number(e.target.value);
    state.count = 0;
    if (students.length > 1) generate();
    save();
    renderStrategy();
    renderOutput();
  });
  $("count").addEventListener("change", (e) => {
    state.count = Math.max(0, Math.min(40, Math.floor(Number(e.target.value) || 0)));
    if (students.length > 1) generate();
    save();
    renderStrategy();
    renderOutput();
  });
  $("make").addEventListener("click", () => {
    if (students.length < 2) return toast("Add at least two students first.");
    generate();
    save();
    renderOutput();
  });
  $("clear-pins").addEventListener("click", () => {
    state.locks = {};
    save();
    renderOutput();
  });
  $("apart-add").addEventListener("click", () => addRule("apart", "keepApart", "keepTogether"));
  $("together-add").addEventListener("click", () =>
    addRule("together", "keepTogether", "keepApart"),
  );
  $("show-meta").addEventListener("change", (e) => {
    state.showMeta = e.target.checked;
    save();
    renderOutput();
  });
  $("print-meta").addEventListener("change", (e) => {
    state.printMeta = e.target.checked;
    save();
    renderOutput();
  });
  $("print").addEventListener("click", () => print());
  $("project").addEventListener("click", () => setProjector(true));
  $("project-exit").addEventListener("click", () => setProjector(false));
  $("save").addEventListener("click", saveArrangement);
  $("example").addEventListener("click", () => {
    state.source = "manual";
    state.groups = [];
    state.locks = {};
    state.keepApart = [];
    state.keepTogether = [];
    onManualInput(EXAMPLE_TEXT);
    state.view = "groups";
    save();
    renderAll();
  });
  $("help-toggle").addEventListener("click", () => setHelp($("help").hidden));
  $("help-close").addEventListener("click", () => {
    state.helpSeen = true;
    save();
    setHelp(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("output").classList.contains("is-projector"))
      return setProjector(false);
    const typing = e.target.closest?.("input, textarea, select, button, [contenteditable]");
    if (
      e.key.toLowerCase() === "g" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !typing &&
      students.length > 1
    ) {
      generate();
      save();
      renderOutput();
    }
  });
}

registerKeys(KEY);
bind();
onRoster(() => {
  sync();
  save();
  renderAll();
});
setHelp(!state.helpSeen);
$("storage-note").hidden = storageOk;
