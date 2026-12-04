// Sentence Frame Builder page (teacher-tools/sentence-frames/app.js). Work stays in this browser.
import { registerKeys } from "/assets/tt-kit/backup.js";
import { activeClass, onRoster } from "/assets/tt-kit/roster.js";
import { BANDS, EXAMPLE, FUNCTIONS, LAYOUTS } from "./frames-data.js";
import {
  BLANK,
  defaultTitle,
  findBand,
  findFunction,
  normalizeSet,
  normalizeSets,
  parseWords,
  suggestedBank,
  suggestedFrames,
  toText,
  upsertSet,
} from "./frames-logic.js";

const KEY = "ttkit:v1:sentence-frames";
const $ = (id) => document.getElementById(id);

const blank = () => ({
  fn: "describe",
  band: "3-4",
  topic: "",
  wordsText: "",
  frames: [],
  bankText: "",
  framesEdited: false,
  bankEdited: false,
  title: "",
  layout: "strips",
  sets: [],
  helpSeen: false,
});
let state = blank();
let storageOk = true;
let students = [];

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && typeof raw === "object") {
      state = { ...blank(), ...raw, sets: normalizeSets(raw.sets) };
      state.frames = Array.isArray(raw.frames) ? raw.frames.map(String) : [];
    }
  } catch {
    storageOk = false;
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
  $("storage-note").hidden = storageOk;
}

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}

function toast(message) {
  globalThis.ttKit?.toast(message);
}

const topicWords = () => parseWords(state.wordsText);

function refill({ frames = !state.framesEdited, bank = !state.bankEdited } = {}) {
  const args = { fn: state.fn, band: state.band, topic: state.topic, words: topicWords() };
  if (frames) state.frames = suggestedFrames(args);
  if (bank) state.bankText = suggestedBank(args).join(", ");
}

function radioGroup(host, name, items, current, onPick) {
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

function renderChoices() {
  radioGroup($("fn-choices"), "fn", FUNCTIONS, state.fn, (id) => pick({ fn: id }));
  radioGroup($("band-choices"), "band", BANDS, state.band, (id) => pick({ band: id }));
  radioGroup($("layout-choices"), "layout", LAYOUTS, state.layout, (id) => {
    state.layout = id;
    save();
    renderSheet();
    renderNotes();
  });
  renderNotes();
}

function renderNotes() {
  const band = findBand(state.band);
  $("fn-ask").textContent = findFunction(state.fn).ask;
  $("band-can").textContent = `${band.names}. ${band.canDo}`;
  $("band-tip").textContent = `Teaching move: ${band.tip}`;
  $("layout-note").textContent = LAYOUTS.find((l) => l.id === state.layout)?.note || "";
  renderRosterNote();
}

function renderRosterNote() {
  const [lo, hi] = state.band.split("-").map(Number);
  const here = students.filter((s) => s.wida >= lo && s.wida <= hi);
  const cls = activeClass();
  $("roster-note").textContent = here.length
    ? `${cls?.name || "Your class"}: ${here.length} student${here.length === 1 ? "" : "s"} at levels ${lo}-${hi} (${here.map((s) => s.name).join(", ")}).`
    : "";
}

function pick(patch) {
  if (state.framesEdited && !confirm("Replace the frames you edited with new suggestions?")) {
    renderChoices();
    return;
  }
  Object.assign(state, patch, { framesEdited: false });
  refill();
  save();
  renderAll();
}

function renderFrames() {
  const list = $("frames");
  if (!state.frames.length) {
    list.replaceChildren(
      el("li", {
        className: "tt-empty",
        textContent: "No frames yet. Add one, or reset to the suggested frames.",
      }),
    );
    return;
  }
  list.replaceChildren(...state.frames.map(frameRow));
}

function frameRow(text, i) {
  const input = el("input", {
    className: "tt-field",
    value: text,
    maxLength: 200,
    autocomplete: "off",
  });
  input.setAttribute("aria-label", `Frame ${i + 1}`);
  input.addEventListener("input", () => {
    state.frames[i] = input.value;
    state.framesEdited = true;
    save();
    renderSheet();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addFrame(i + 1);
    } else if (e.key === "Backspace" && !input.value) {
      e.preventDefault();
      removeFrame(i, Math.max(0, i - 1));
    }
  });
  const btn = (label, aria, fn, disabled = false) => {
    const b = el("button", { type: "button", className: "tt-btn", textContent: label, disabled });
    b.setAttribute("aria-label", `${aria} frame ${i + 1}`);
    b.addEventListener("click", fn);
    return b;
  };
  return el(
    "li",
    {},
    input,
    btn("Up", "Move up", () => moveFrame(i, -1), i === 0),
    btn("Down", "Move down", () => moveFrame(i, 1), i === state.frames.length - 1),
    btn("Remove", "Remove", () => removeFrame(i, i)),
  );
}

function focusFrame(i) {
  $("frames").querySelectorAll("input")[i]?.focus();
}

function frameChanged(focus) {
  state.framesEdited = true;
  save();
  renderFrames();
  renderSheet();
  if (focus !== undefined) focusFrame(focus);
}

function addFrame(at = state.frames.length) {
  if (state.frames.length >= 12) return toast("12 frames is the most one sheet holds.");
  state.frames.splice(at, 0, "");
  frameChanged(at);
}

function removeFrame(i, focus) {
  state.frames.splice(i, 1);
  frameChanged(Math.min(focus, state.frames.length - 1));
}

function moveFrame(i, dir) {
  const [f] = state.frames.splice(i, 1);
  state.frames.splice(i + dir, 0, f);
  frameChanged(i + dir);
}

/** Text with "____" runs turned into printable blanks. Built with DOM nodes, never innerHTML. */
function withBlanks(text) {
  return String(text)
    .split(/(_{3,})/)
    .map((part) => (/^_{3,}$/.test(part) ? el("span", { className: "blank" }) : part));
}

const sheetTitle = () =>
  state.title.trim() || defaultTitle({ fn: state.fn, band: state.band, topic: state.topic });
const sheetFrames = () => state.frames.map((f) => f.trim()).filter(Boolean);
const sheetBank = () => parseWords(state.bankText);

function bankBlock(bank) {
  if (!bank.length) return "";
  return el(
    "div",
    { className: "sf-bank" },
    el("h4", { textContent: "Word bank" }),
    el("ul", {}, ...bank.map((w) => el("li", { textContent: w }))),
  );
}

function renderSheet() {
  const sheet = $("sheet");
  sheet.dataset.layout = state.layout;
  const frames = sheetFrames();
  const bank = sheetBank();
  const title = el("h3", { textContent: sheetTitle() });
  if (!frames.length) {
    sheet.replaceChildren(
      title,
      el("p", { className: "sf-empty", textContent: "Add a frame to see the sheet." }),
    );
    return;
  }
  const body =
    state.layout === "strips"
      ? el("ul", { className: "sf-strips" }, ...frames.map((f) => el("li", {}, ...withBlanks(f))))
      : el(
          "ol",
          { className: "sf-card-frames" },
          ...frames.map((f) => el("li", {}, ...withBlanks(f))),
        );
  sheet.replaceChildren(title, body, bankBlock(bank));
}

async function copyAsText() {
  const text = toText({ title: sheetTitle(), frames: sheetFrames(), bank: sheetBank() }).replaceAll(
    BLANK,
    "______",
  );
  try {
    await navigator.clipboard.writeText(text);
    $("copy-fallback").hidden = true;
    toast("Copied. Paste it into a slide, doc, or message.");
  } catch {
    const box = $("copy-text");
    $("copy-fallback").hidden = false;
    box.value = text;
    box.focus();
    box.select();
  }
}

function saveSet() {
  const set = normalizeSet({
    name: sheetTitle(),
    fn: state.fn,
    band: state.band,
    topic: state.topic,
    words: topicWords(),
    frames: sheetFrames(),
    bank: sheetBank(),
    savedAt: Date.now(),
  });
  const { sets, full } = upsertSet(state.sets, set);
  if (full) return toast("You have 40 saved sets. Delete one to save another.");
  state.sets = sets;
  save();
  renderSaved();
  toast(
    storageOk ? `Saved "${set.name}".` : "Saved for this visit only: browser storage is blocked.",
  );
}

function loadSet(set) {
  Object.assign(state, {
    fn: set.fn,
    band: set.band,
    topic: set.topic,
    wordsText: set.words.join(", "),
    frames: [...set.frames],
    bankText: set.bank.join(", "),
    framesEdited: true,
    bankEdited: true,
    title: set.name === defaultTitle(set) ? "" : set.name,
  });
  save();
  renderAll();
  toast(`Loaded "${set.name}".`);
}

function deleteWithConfirm(btn, set) {
  if (btn.dataset.armed) {
    state.sets = state.sets.filter((s) => s.id !== set.id);
    save();
    renderSaved();
    return;
  }
  btn.dataset.armed = "1";
  btn.textContent = "Confirm delete";
  setTimeout(() => {
    if (btn.isConnected) {
      delete btn.dataset.armed;
      btn.textContent = "Delete";
    }
  }, 3500);
}

function renderSaved() {
  const host = $("saved");
  if (!state.sets.length) {
    host.replaceChildren(
      el("div", {
        className: "tt-empty",
        textContent: "No saved sets yet. Build a sheet and choose Save this set.",
      }),
    );
    return;
  }
  const items = state.sets.map((set) => {
    const load = el("button", { type: "button", className: "tt-btn", textContent: "Load" });
    load.setAttribute("aria-label", `Load ${set.name}`);
    load.addEventListener("click", () => loadSet(set));
    const del = el("button", {
      type: "button",
      className: "tt-btn is-danger",
      textContent: "Delete",
    });
    del.setAttribute("aria-label", `Delete ${set.name}`);
    del.addEventListener("click", () => deleteWithConfirm(del, set));
    const meta = `${findFunction(set.fn).label}, ${findBand(set.band).label}, ${set.frames.length} frames`;
    return el(
      "li",
      {},
      el("span", {}, el("strong", { textContent: set.name }), el("small", { textContent: meta })),
      el("span", { className: "tt-row" }, load, del),
    );
  });
  host.replaceChildren(el("ul", { className: "sf-saved-list" }, ...items));
}

function renderAll() {
  renderChoices();
  $("topic").value = state.topic;
  $("words").value = state.wordsText;
  $("bank").value = state.bankText;
  $("title").value = state.title;
  $("title").placeholder = defaultTitle(state);
  renderFrames();
  renderSheet();
  renderSaved();
}

function setHelp(open) {
  $("help").hidden = !open;
  $("help-toggle").setAttribute("aria-expanded", String(open));
}

function onTopicInput() {
  state.topic = $("topic").value;
  state.wordsText = $("words").value;
  refill();
  if (!state.framesEdited) renderFrames();
  $("bank").value = state.bankText;
  $("title").placeholder = defaultTitle(state);
  save();
  renderSheet();
}

function bind() {
  $("topic").addEventListener("input", onTopicInput);
  $("words").addEventListener("input", onTopicInput);
  $("bank").addEventListener("input", () => {
    state.bankText = $("bank").value;
    state.bankEdited = true;
    save();
    renderSheet();
  });
  $("title").addEventListener("input", () => {
    state.title = $("title").value;
    save();
    renderSheet();
  });
  $("add-frame").addEventListener("click", () => addFrame());
  $("reset-frames").addEventListener("click", () => {
    state.framesEdited = false;
    state.bankEdited = false;
    refill();
    save();
    renderAll();
  });
  $("print").addEventListener("click", () => {
    if (!sheetFrames().length) return toast("Add a frame first.");
    print();
  });
  $("copy").addEventListener("click", copyAsText);
  $("save").addEventListener("click", saveSet);
  $("example").addEventListener("click", () => {
    Object.assign(state, {
      fn: EXAMPLE.fn,
      band: EXAMPLE.band,
      topic: EXAMPLE.topic,
      wordsText: EXAMPLE.words,
      framesEdited: false,
      bankEdited: false,
      title: "",
    });
    refill();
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
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveSet();
    }
  });
}

load();
registerKeys(KEY);
if (!state.frames.length && !state.framesEdited) refill();
bind();
renderAll();
setHelp(!state.helpSeen);
$("storage-note").hidden = storageOk;
onRoster((roster) => {
  students = activeClass(roster)?.students || [];
  renderRosterNote();
});
