// Shared bits for the Class data planning views: downloads, copy with a visible fallback, an action bar with one status
// line, a project-file picker, and the empty state. Nothing here sends data anywhere; files are made in the browser.
import { clear, h } from "./dom.js";

export function downloadText(filename, text, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = h("a", { href: url, download: filename, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export async function copyToClipboard(text) {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const say = (ws, msg) => ws.announce?.(msg);

/** Change class data through the workspace's own setter (it merges, saves and re-renders) when it has one. */
export function patchClassData(ws, patch, { render = true } = {}) {
  if (typeof ws.cdSet === "function") return ws.cdSet(patch, { render });
  Object.assign(ws.cd, patch);
  const saved = ws.cdSave();
  if (render) ws.rerender();
  return saved;
}

/**
 * Buttons with one polite status line. Item shapes:
 *   { label, primary, copy: () => text, field?: textarea to select if copying fails, done: "Copied." }
 *   { label, primary, download: () => ({ name, text, type }), done }
 *   { label, primary, run: () => void, done? }
 * A failed copy is never silent: the text appears selected in a box, with the keys to press.
 */
export function actionBar(ws, items, className = "") {
  const status = h("p", { class: "cd-status", role: "status" });
  const fallback = h("div", { class: "cd-fallback", hidden: true });
  const report = (msg) => {
    status.textContent = msg;
    say(ws, msg);
  };
  const showFallback = (text, field) => {
    const box = field || h("textarea", { class: "cd-fallback-text", readonly: true, rows: 8, "aria-label": "Text to copy" }, text);
    if (!field) {
      clear(fallback).append(
        h("p", {}, "Your browser did not allow copying. The text is selected below: press Ctrl+C (Command+C on a Mac) to copy it."),
        box,
        h("button", { type: "button", class: "btn", on: { click: () => (fallback.hidden = true) } }, "Close"),
      );
      fallback.hidden = false;
    }
    box.focus();
    box.select?.();
    report("Copy did not work automatically. The text is selected: press Ctrl+C or Command+C.");
  };
  const click = async (item) => {
    if (item.copy) {
      const text = item.copy();
      if (await copyToClipboard(text)) report(item.done || "Copied.");
      else showFallback(text, item.field);
    } else if (item.download) {
      const f = item.download();
      downloadText(f.name, f.text, f.type);
      report(item.done || `Downloaded ${f.name}.`);
    } else {
      item.run();
      if (item.done) report(item.done);
    }
  };
  return h(
    "div",
    { class: `cd-actions no-print ${className}`.trim() },
    h(
      "div",
      { class: "cd-actions-row" },
      items.map((item) =>
        h("button", { type: "button", class: item.primary ? "btn btn-primary" : "btn", on: { click: () => click(item) } }, item.label),
      ),
    ),
    status,
    fallback,
  );
}

/** A visible, labelled file picker (44px) that hands the chosen file's text to onText. */
export function filePicker(ws, { id, label, accept, onText }) {
  return h(
    "div",
    { class: "pi-field cd-file no-print" },
    h("label", { for: id }, label),
    h("input", {
      id,
      type: "file",
      accept,
      on: {
        change: async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            onText(await file.text(), file.name);
          } catch {
            say(ws, "That file could not be read.");
          }
          e.target.value = "";
        },
      },
    }),
  );
}

export const privacyNote = () =>
  h(
    "p",
    { class: "cd-notice" },
    h("strong", {}, "Student names are in this page and in what you copy or download. "),
    "Nothing leaves this device unless you copy or download it. Store files with your other student records.",
  );

export const noClassData = () =>
  h(
    "div",
    { class: "pi-empty cd-empty" },
    h("h2", {}, "No class data yet"),
    h("p", {}, "Import scores or open the Sample class first. Plans, groups and reports appear here once there are scores to work from."),
  );
