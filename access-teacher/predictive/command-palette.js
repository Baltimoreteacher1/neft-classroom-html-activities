// Accessible Quick Jump Command Palette (Cmd/Ctrl+K or toolbar button) for WIDA Data Studio.
// Native <dialog>.showModal(), keyboard navigation (ArrowUp/ArrowDown/Enter/Esc), zero external
// calls, zero student names in URLs or logs.
import { searchStudio } from "./command-search.js";
import { clear, h } from "./dom.js";
import { openStudentDrawer } from "./drawer.js";

let dialog = null;
let opener = null;
let installedKey = false;

function ensureDialog() {
  if (dialog?.isConnected) return dialog;
  dialog = h("dialog", {
    class: "pi-cmdk",
    id: "piCommandPalette",
    "aria-labelledby": "piCmdTitle",
  });
  dialog.addEventListener("close", () => {
    const back = opener;
    opener = null;
    if (back?.isConnected) back.focus();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  });
  document.body.append(dialog);
  return dialog;
}

const KIND_BADGE = {
  workflow: "Quick workflow",
  student: "Student",
  section: "Section",
};

/** Open the Quick Jump palette bound to the active studio workspace `ws`. */
export function openCommandPalette(ws) {
  const d = ensureDialog();
  if (!d.open) opener = document.activeElement;
  let query = "";
  let activeIdx = 0;

  const list = h("ul", { class: "pi-cmdk-list", role: "listbox", id: "piCmdList", "aria-label": "Search results" });
  const input = h("input", {
    type: "search",
    class: "pi-cmdk-input",
    id: "piCmdInput",
    placeholder: "Jump to a student, report, usage view, or tool…",
    autocomplete: "off",
    "aria-autocomplete": "list",
    "aria-controls": "piCmdList",
  });

  const runItem = (item) => {
    opener = null;
    d.close();
    if (item.kind === "student") {
      openStudentDrawer(ws, item.studentId);
      return;
    }
    if (item.sub) ws.sub = { ...ws.sub, ...item.sub };
    if (item.tab) ws.go(item.tab);
  };

  let items = [];
  const drawList = () => {
    items = searchStudio(query, ws.students);
    if (activeIdx >= items.length) activeIdx = 0;
    clear(list);
    if (!items.length) {
      list.append(h("li", { class: "pi-cmdk-empty" }, "No matching students, views, or workflows."));
      return;
    }
    items.forEach((it, idx) => {
      const btn = h(
        "button",
        {
          type: "button",
          class: `pi-cmdk-item${idx === activeIdx ? " is-active" : ""}`,
          role: "option",
          "aria-selected": String(idx === activeIdx),
          on: {
            click: () => runItem(it),
            mouseenter: () => {
              activeIdx = idx;
              list.querySelectorAll(".pi-cmdk-item").forEach((el, j) => {
                el.classList.toggle("is-active", j === idx);
                el.setAttribute("aria-selected", String(j === idx));
              });
            },
          },
        },
        h("span", { class: `pi-cmdk-badge is-${it.kind}` }, KIND_BADGE[it.kind]),
        h(
          "span",
          { class: "pi-cmdk-copy" },
          h("strong", {}, it.title),
          h("span", { class: "fine" }, it.subtitle || ""),
        ),
      );
      list.append(h("li", {}, btn));
    });
  };

  input.addEventListener("input", () => {
    query = input.value;
    activeIdx = 0;
    drawList();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length) activeIdx = (activeIdx + 1) % items.length;
      drawList();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length) activeIdx = (activeIdx - 1 + items.length) % items.length;
      drawList();
    } else if (e.key === "Enter" && items[activeIdx]) {
      e.preventDefault();
      runItem(items[activeIdx]);
    }
  });

  clear(d).append(
    h(
      "div",
      { class: "pi-cmdk-panel" },
      h(
        "div",
        { class: "pi-cmdk-head" },
        h("h2", { id: "piCmdTitle", class: "pi-cmdk-title" }, "Quick jump"),
        h(
          "button",
          {
            type: "button",
            class: "btn small ghost",
            "aria-label": "Close Quick jump",
            on: { click: () => d.close() },
          },
          "Esc",
        ),
      ),
      h("label", { for: "piCmdInput", class: "visually-hidden" }, "Search students, reports, and tools"),
      input,
      list,
      h(
        "p",
        { class: "pi-cmdk-foot fine" },
        "Runs 100% locally on this device · Arrow keys + Enter to open · Esc to close",
      ),
    ),
  );
  drawList();
  if (!d.open) d.showModal();
  input.focus();
}

/** Register global Cmd+K / Ctrl+K shortcut once for the studio. */
export function bindCommandShortcut(getWs) {
  if (installedKey) return;
  installedKey = true;
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette(getWs());
    }
  });
}
